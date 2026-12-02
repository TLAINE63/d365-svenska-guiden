type Visit = { page_path: string; session_id: string | null; visited_at: string; id?: string };
type CompanyVisit = { company_domain: string | null; organisation_uuid: string | null; company_name: string | null; visited_urls: unknown; session_started_at: string | null };

const TOOL_PATHS = [
  "/kom-igang", "/jamfor-partners", "/ERPbehovsanalys", "/CRMbehovsanalys",
  "/kundservice-behovsanalys", "/behovsanalys", "/behovsanalys-salj-marknad",
  "/behovsanalys-kundservice", "/salj-marknad-behovsanalys", "/ai-readiness",
  "/kravspecifikation", "/kravspecifikation-sales", "/kravspecifikation-marketing",
  "/kravspecifikation-kundservice", "/kravspecifikation-customer-service",
  "/implementationskalkylator", "/businesscentral/roi-kalkylator",
  "/d365sales/roi-kalkylator", "/finance-supply-chain/roi-kalkylator",
  "/d365customerservice/roi-kalkylator", "/d365marketing/roi-kalkylator",
  "/d365contactcenter/roi-kalkylator", "/d365fieldservice/roi-kalkylator",
];

// Visits are not completions or confirmed buying intent. A session using multiple tools counts once.
export function countBuyerToolSessions(rows: Visit[], since: string): number {
  const sessions = new Set<string>();
  for (const row of rows) {
    if (row.visited_at < since) continue;
    const path = row.page_path.split(/[?#]/)[0].replace(/\/+$/, "");
    if (!TOOL_PATHS.some(tool => path === tool || path.startsWith(`${tool}/`))) continue;
    sessions.add(row.session_id || row.id || `${row.visited_at}-${row.page_path}`);
  }
  return sessions.size;
}

export function countD365Companies(rows: CompanyVisit[], since: string): number {
  const companies = new Set<string>();
  for (const row of rows) {
    if (!row.session_started_at || row.session_started_at < since || !Array.isArray(row.visited_urls)) continue;
    const onD365 = row.visited_urls.some(item => {
      const url = typeof item === "string" ? item : item?.url;
      if (typeof url !== "string") return false;
      try {
        const parsed = new URL(url);
        return ["http:", "https:"].includes(parsed.protocol) && ["d365.se", "www.d365.se"].includes(parsed.hostname);
      } catch { return false; }
    });
    if (!onD365) continue;
    const domain = row.company_domain?.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0];
    const identity = domain ? `domain:${domain}` : row.organisation_uuid ? `org:${row.organisation_uuid}` : row.company_name?.trim().toLowerCase();
    if (identity) companies.add(identity);
  }
  return companies.size;
}

export function sumGoogleImpressions(rows: { source: string; day: string; impressions: number | null }[], sinceDay: string): number {
  return rows.reduce((total, row) => row.source === "gsc" && row.day >= sinceDay ? total + (row.impressions || 0) : total, 0);
}