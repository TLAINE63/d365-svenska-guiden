// samtycke.csv till CRM-paketet: valen i samtyckesrutan per sajt och månad. Admin eller x-export-key.
import { createClient } from "npm:@supabase/supabase-js@2";
import { exportAuthOk, exportCors } from "../_shared/demandExportAuth.ts";
import { exportHeaders as baseHeaders, toCsv } from "../_shared/demandExport.ts";
import { CONSENT_CSV_COLUMNS, consentMonthlyRows, type ConsentDailyRow } from "../_shared/consent.ts";

Deno.serve(async (req) => {
  const headers = { ...baseHeaders, ...exportCors(req) };
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (req.method !== "GET") return new Response(null, { status: 405, headers });
  if (!(await exportAuthOk(req))) return new Response(null, { status: 401, headers });
  try {
    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    const rows: ConsentDailyRow[] = [];
    for (let offset = 0; ; offset += 1000) {
      const { data, error } = await db.from("consent_daily")
        .select("day,site,consent_version,shown,accepted,declined,custom,custom_marketing")
        .order("day").order("site").order("consent_version").range(offset, offset + 999);
      if (error) throw error;
      rows.push(...((data || []) as ConsentDailyRow[]));
      if (!data || data.length < 1000) break;
    }
    return new Response(toCsv(CONSENT_CSV_COLUMNS, consentMonthlyRows(rows)), { status: 200, headers: { ...headers, "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="samtycke.csv"' } });
  } catch {
    return Response.json({ error: "export_failed" }, { status: 500, headers: { ...headers, "Content-Type": "application/json" } });
  }
});
