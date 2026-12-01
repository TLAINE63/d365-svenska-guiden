// sokprestanda.csv till CRM-paketet: sökfrågor per månad (6 avslutade månader + innevarande) från Search Console och Bing.
// Läser bara det som search-performance redan sparat; anropar aldrig sökmotorerna. Admin eller x-export-key.
import { createClient } from "npm:@supabase/supabase-js@2";
import { exportAuthOk, exportCors } from "../_shared/demandExportAuth.ts";
import { exportHeaders as baseHeaders, toCsv } from "../_shared/demandExport.ts";
import { exportMonths } from "../_shared/siteTraffic.ts";
import { monthlySearchPerf, SEARCH_PERF_COLUMNS, type SearchPerfRow } from "../_shared/searchPerfExport.ts";

const SITE = "d365.se";

Deno.serve(async (req) => {
  const headers = { ...baseHeaders, ...exportCors(req) };
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (req.method !== "GET") return new Response(null, { status: 405, headers });
  if (!(await exportAuthOk(req))) return new Response(null, { status: 401, headers });

  try {
    const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    const months = exportMonths();
    const rows: SearchPerfRow[] = [];
    for (let from = 0; from < 500000; from += 1000) {
      const { data, error } = await sb.from("search_perf_daily")
        .select("source, day, query, page, group_tag, impressions, clicks, position")
        .gte("day", `${months[0]}-01`).order("id", { ascending: true }).range(from, from + 999);
      if (error) throw new Error("search_perf_daily");
      if (!data || data.length === 0) break;
      rows.push(...(data as SearchPerfRow[]));
      if (data.length < 1000) break;
    }
    const csv = toCsv(SEARCH_PERF_COLUMNS, monthlySearchPerf(rows, months).map((r) => ({
      month: r.month, site: SITE, source: r.source, query: r.query, group: r.group,
      impressions: String(r.impressions), clicks: String(r.clicks), avg_position: r.avg_position, top_page: r.top_page,
    })));
    return new Response(csv, { status: 200, headers: { ...headers, "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="sokprestanda.csv"' } });
  } catch {
    return new Response(JSON.stringify({ ok: false, error: "export_failed" }), { status: 500, headers: { ...headers, "Content-Type": "application/json; charset=utf-8" } });
  }
});
