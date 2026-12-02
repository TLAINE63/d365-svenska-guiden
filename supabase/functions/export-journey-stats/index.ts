// kopresor.csv till CRM-paketet: köpresor per månad och köpväg (6 avslutade månader + innevarande).
// Samma räkneregler som redaktionens köpresekort. Bara summor. Admin eller x-export-key.
import { createClient } from "npm:@supabase/supabase-js@2";
import { exportAuthOk, exportCors } from "../_shared/demandExportAuth.ts";
import { exportHeaders as baseHeaders, toCsv } from "../_shared/demandExport.ts";
import { exportMonths } from "../_shared/siteTraffic.ts";
import { JOURNEY_EXPORT_COLUMNS, monthlyJourneys, type JourneyCaseRow, type JourneyEventRow } from "../_shared/journeyExport.ts";

const SITE = "d365.se";

Deno.serve(async (req) => {
  const headers = { ...baseHeaders, ...exportCors(req) };
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (req.method !== "GET") return new Response(null, { status: 405, headers });
  if (!(await exportAuthOk(req))) return new Response(null, { status: 401, headers });

  try {
    const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    const months = exportMonths();
    const since = `${months[0]}-01T00:00:00Z`;
    // deno-lint-ignore no-explicit-any
    const page = async <T>(build: (from: number) => any, name: string): Promise<T[]> => {
      const out: T[] = [];
      for (let from = 0; from < 500000; from += 1000) {
        const { data, error } = await build(from);
        if (error) throw new Error(name);
        if (!data || data.length === 0) break;
        out.push(...(data as T[]));
        if (data.length < 1000) break;
      }
      return out;
    };
    const events = await page<JourneyEventRow>((from) => sb.from("funnel_events").select("event_name, session_id, occurred_at, metadata")
      .eq("event_type", "journey_funnel").gte("occurred_at", since).order("id", { ascending: true }).range(from, from + 999), "funnel_events");
    const cases = await page<JourneyCaseRow>((from) => sb.from("advisory_cases").select("created_at, origin_placement, need_summary")
      .gte("created_at", since).order("id", { ascending: true }).range(from, from + 999), "advisory_cases");
    const direct = await page<{ created_at: string }>((from) => sb.from("inquiries").select("created_at")
      .eq("is_advisory", false).gte("created_at", since).order("id", { ascending: true }).range(from, from + 999), "inquiries");

    const csv = toCsv(JOURNEY_EXPORT_COLUMNS, monthlyJourneys(events, cases, direct.map((d) => d.created_at), months).map((r) => {
      const row: Record<string, string> = { site: SITE };
      for (const [k, v] of Object.entries(r)) row[k] = String(v);
      return row;
    }));
    return new Response(csv, { status: 200, headers: { ...headers, "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="kopresor.csv"' } });
  } catch {
    return new Response(JSON.stringify({ ok: false, error: "export_failed" }), { status: 500, headers: { ...headers, "Content-Type": "application/json; charset=utf-8" } });
  }
});
