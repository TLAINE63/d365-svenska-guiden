// stadier.csv till CRM-paketet: sidvisningar per månad och köparstadium (6 avslutade månader + innevarande).
// Samma urval som partnerstatistikens stadieruta. Bara summor. Admin eller x-export-key.
import { createClient } from "npm:@supabase/supabase-js@2";
import { exportAuthOk, exportCors } from "../_shared/demandExportAuth.ts";
import { exportHeaders as baseHeaders, toCsv } from "../_shared/demandExport.ts";
import { exportMonths } from "../_shared/siteTraffic.ts";
import { monthlyStages, STAGE_EXPORT_COLUMNS, type StageCountRow } from "../_shared/stageExport.ts";

const SITE = "d365.se";

Deno.serve(async (req) => {
  const headers = { ...baseHeaders, ...exportCors(req) };
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (req.method !== "GET") return new Response(null, { status: 405, headers });
  if (!(await exportAuthOk(req))) return new Response(null, { status: 401, headers });

  try {
    const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    const months = exportMonths();
    const { data, error } = await sb.rpc("buyer_stage_month_counts", { _since: `${months[0]}-01T00:00:00Z` });
    if (error) throw new Error("buyer_stage_month_counts");
    const csv = toCsv(STAGE_EXPORT_COLUMNS, monthlyStages((data || []) as StageCountRow[], months)
      .map((r) => ({ month: r.month, site: SITE, stage: r.stage, stage_name: r.stage_name, pageviews: String(r.pageviews), share_pct: r.share_pct })));
    return new Response(csv, { status: 200, headers: { ...headers, "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="stadier.csv"' } });
  } catch {
    return new Response(JSON.stringify({ ok: false, error: "export_failed" }), { status: 500, headers: { ...headers, "Content-Type": "application/json; charset=utf-8" } });
  }
});
