// sokprestanda.csv till CRM-paketet: sökfrågor per månad och källa ur search_perf_daily (Search Console + Bing).
// Bara summor per sökfråga; positionen vägs med visningar så att den stämmer med redaktionens sökflik.

export type SearchPerfRow = { source: string; day: string; query: string; page: string; group_tag: string | null; impressions: number | null; clicks: number | null; position: number | null };
export type SearchPerfMonth = { month: string; source: string; query: string; group: string; impressions: number; clicks: number; avg_position: string; top_page: string };

export const SEARCH_PERF_COLUMNS = ["month", "site", "source", "query", "group", "impressions", "clicks", "avg_position", "top_page"];

const SOURCE_LABEL: Record<string, string> = { gsc: "google", bing: "bing" };

/** En rad per månad, källa och sökfråga; flest visningar först inom varje månad och källa. */
export function monthlySearchPerf(rows: SearchPerfRow[], months: string[]): SearchPerfMonth[] {
  const wanted = new Set(months);
  type Agg = { month: string; source: string; query: string; group: string; impressions: number; clicks: number; posSum: number; posWeight: number; pages: Map<string, number> };
  const agg = new Map<string, Agg>();
  for (const r of rows) {
    const month = String(r.day || "").slice(0, 7);
    const query = String(r.query || "").trim();
    if (!wanted.has(month) || !query) continue;
    const source = SOURCE_LABEL[r.source] || r.source;
    const key = `${month}|${source}|${query}`;
    let a = agg.get(key);
    if (!a) { a = { month, source, query, group: r.group_tag || "Övrigt", impressions: 0, clicks: 0, posSum: 0, posWeight: 0, pages: new Map() }; agg.set(key, a); }
    const imp = Number(r.impressions) || 0;
    a.impressions += imp;
    a.clicks += Number(r.clicks) || 0;
    if (r.position != null && Number(r.position) > 0) {
      const w = Math.max(imp, 1);
      a.posSum += Number(r.position) * w;
      a.posWeight += w;
    }
    if (r.page) a.pages.set(r.page, (a.pages.get(r.page) || 0) + imp);
  }
  return [...agg.values()]
    .sort((a, b) => a.month.localeCompare(b.month) || a.source.localeCompare(b.source) || b.impressions - a.impressions || b.clicks - a.clicks || a.query.localeCompare(b.query))
    .map((a) => ({
      month: a.month, source: a.source, query: a.query, group: a.group, impressions: a.impressions, clicks: a.clicks,
      avg_position: a.posWeight ? (Math.round((a.posSum / a.posWeight) * 10) / 10).toFixed(1) : "",
      top_page: [...a.pages.entries()].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0]))[0]?.[0] || "",
    }));
}
