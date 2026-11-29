import { createClient } from "npm:@supabase/supabase-js@2";
import { exportAuthOk, exportCors } from "../_shared/demandExportAuth.ts";
import { exportHeaders as baseHeaders, toCsv } from "../_shared/demandExport.ts";

const COLUMNS = ["month", "site", "dimension", "value", "filter_count", "search_count"];
const DIMENSIONS = ["bransch", "produkt", "geografi", "storlek"];
function stockholmMonth(iso: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Stockholm", year: "numeric", month: "2-digit" }).formatToParts(new Date(iso));
  return `${parts.find((p) => p.type === "year")?.value}-${parts.find((p) => p.type === "month")?.value}`;
}
function monthKey(date: Date): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

Deno.serve(async (req) => {
  const headers = { ...baseHeaders, ...exportCors(req) };
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (req.method !== "GET") return new Response(null, { status: 405, headers });
  if (!(await exportAuthOk(req))) return new Response(null, { status: 401, headers });
  const now = new Date();
  const first = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11, 1));
  const allowedMonths = new Set(Array.from({ length: 12 }, (_, index) => monthKey(new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + index, 1)))));
  const since = new Date(first.getTime() - 2 * 86400_000).toISOString();
  try {
    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    const events: { occurred_at: string; dimension: string; value: string; kind: string }[] = [];
    for (let offset = 0; ; offset += 1000) {
      const { data, error } = await db.from("partner_filter_events").select("occurred_at,dimension,value,kind")
        .gte("occurred_at", since).order("occurred_at").range(offset, offset + 999);
      if (error) throw error;
      events.push(...(data || []));
      if (!data || data.length < 1000) break;
    }
    const aggregate = new Map<string, { filter: number; search: number }>();
    for (const event of events) {
      const month = stockholmMonth(event.occurred_at);
      if (!allowedMonths.has(month)) continue;
      const key = `${month}|${event.dimension}|${event.value}`;
      const current = aggregate.get(key) || { filter: 0, search: 0 };
      current[event.kind === "search" ? "search" : "filter"] += 1;
      aggregate.set(key, current);
    }
    const rows = [...aggregate.entries()].map(([key, counts]) => {
      const [month, dimension, value] = key.split("|");
      return { month, site: "d365.se", dimension, value, filter_count: String(counts.filter), search_count: String(counts.search) };
    }).sort((a, b) => a.month.localeCompare(b.month) || DIMENSIONS.indexOf(a.dimension) - DIMENSIONS.indexOf(b.dimension) || a.value.localeCompare(b.value, "sv"));
    return new Response(toCsv(COLUMNS, rows), { status: 200, headers: { ...headers, "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="filterstatistik.csv"' } });
  } catch {
    return Response.json({ error: "export_failed" }, { status: 500, headers: { ...headers, "Content-Type": "application/json" } });
  }
});
