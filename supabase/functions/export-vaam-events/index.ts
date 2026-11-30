// vaam-handelser.csv till CRM-paketet: Vaam-händelser de senaste 90 dagarna. Admin eller x-export-key.
import { createClient } from "npm:@supabase/supabase-js@2";
import { exportAuthOk, exportCors } from "../_shared/demandExportAuth.ts";
import { exportHeaders as baseHeaders, toCsv } from "../_shared/demandExport.ts";
import { VAAM_CSV_COLUMNS, vaamCsvRow } from "../_shared/vaam.ts";

const FIELDS = ["id", ...VAAM_CSV_COLUMNS.filter((c) => c !== "event_id")].join(",");

Deno.serve(async (req) => {
  const headers = { ...baseHeaders, ...exportCors(req) };
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (req.method !== "GET") return new Response(null, { status: 405, headers });
  if (!(await exportAuthOk(req))) return new Response(null, { status: 401, headers });
  const since = new Date(Date.now() - 90 * 86400_000).toISOString();
  try {
    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    const rows: Record<string, string>[] = [];
    for (let offset = 0; ; offset += 1000) {
      const { data, error } = await db.from("vaam_events").select(FIELDS)
        .gte("occurred_at", since).neq("event", "webhook.test")
        .order("occurred_at").order("id").range(offset, offset + 999);
      if (error) throw error;
      for (const r of data || []) rows.push(vaamCsvRow(r as unknown as Record<string, unknown>));
      if (!data || data.length < 1000) break;
    }
    return new Response(toCsv(VAAM_CSV_COLUMNS, rows), { status: 200, headers: { ...headers, "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="vaam-handelser.csv"' } });
  } catch {
    return Response.json({ error: "export_failed" }, { status: 500, headers: { ...headers, "Content-Type": "application/json" } });
  }
});
