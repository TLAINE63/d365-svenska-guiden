// trafik.csv och toppsidor.csv till CRM-paketet: sajtens besök per månad (6 avslutade månader + innevarande).
// Samma urval som redaktionens trafikkort. Bara summor, aldrig IP, session eller besökar-id. Admin eller x-export-key.
import { createClient } from "npm:@supabase/supabase-js@2";
import { exportAdminIp, exportAuthOk, exportCors } from "../_shared/demandExportAuth.ts";
import { exportHeaders as baseHeaders, toCsv } from "../_shared/demandExport.ts";
import { exportMonths, loadSiteTraffic, monthlyTopPages, monthlyTraffic } from "../_shared/siteTraffic.ts";

const SITE = "d365.se";

Deno.serve(async (req) => {
  const headers = { ...baseHeaders, ...exportCors(req) };
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (req.method !== "GET") return new Response(null, { status: 405, headers });
  if (!(await exportAuthOk(req))) return new Response(null, { status: 401, headers });
  const json = (b: unknown, status: number) => new Response(JSON.stringify(b), { status, headers: { ...headers, "Content-Type": "application/json; charset=utf-8" } });

  const file = new URL(req.url).searchParams.get("file") || "";
  if (file !== "trafik.csv" && file !== "toppsidor.csv") return json({ ok: false, error: "invalid_file" }, 400);

  try {
    const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    const months = exportMonths();
    const rows = await loadSiteTraffic(sb, `${months[0]}-01T00:00:00.000Z`, null, exportAdminIp(req));
    const csv = file === "trafik.csv"
      ? toCsv(["month", "site", "unique_visitors", "pageviews"],
          monthlyTraffic(rows, months).map((r) => ({ month: r.month, site: SITE, unique_visitors: String(r.unique_visitors), pageviews: String(r.pageviews) })))
      : toCsv(["month", "site", "path", "pageviews", "unique_visitors"],
          monthlyTopPages(rows, months).map((r) => ({ month: r.month, site: SITE, path: r.path, pageviews: String(r.pageviews), unique_visitors: String(r.unique_visitors) })));
    return new Response(csv, { status: 200, headers: { ...headers, "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${file}"` } });
  } catch {
    return json({ ok: false, error: "export_failed" }, 500);
  }
});
