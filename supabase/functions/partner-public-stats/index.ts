// Site-traffic stats for partners.
// Open page: returns aggregated site totals only (no PII, no single-partner figures).
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { publicPagePath } from "../_shared/publicPagePath.ts";
import { countPartnerComparisonSessions } from "./comparisons.ts";
import { countBuyerToolSessions, countD365Companies, sumGoogleImpressions } from "./reach.ts";
import { sessionRoleIsCurrent } from "../_shared/sessionRole.ts";


function isAllowedOrigin(origin: string): boolean {
  if (!origin) return false;
  const allowed = [
    "https://d365.se",
    "https://www.d365.se",
    "https://d365-svenska-guiden.lovable.app",
    "http://localhost:5173",
    "http://localhost:8080",
  ];
  if (allowed.includes(origin)) return true;
  if (/^https:\/\/[a-z0-9-]+\.lovableproject\.com$/.test(origin)) return true;
  if (/^https:\/\/[a-z0-9-]+\.lovable\.app$/.test(origin)) return true;
  return false;
}

function getCorsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("origin") || "";
  return {
    "Access-Control-Allow-Origin": isAllowedOrigin(origin) ? origin : "https://d365.se",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Credentials": "true",
  };
}

const ANALYSIS_PATHS = [
  "/behovsanalys",
  "/behovsanalys-salj-marknad",
  "/behovsanalys-kundservice",
  "/kravspecifikation",
  "/kravspecifikation-sales",
  "/kravspecifikation-customer-service",
  "/kravspecifikation-marketing",
  "/ai-readiness",
];

function b64ToBin(s: string) {
  let b = s.replace(/-/g, "+").replace(/_/g, "/");
  while (b.length % 4) b += "=";
  return atob(b);
}

async function verifyAdminJWT(token: string, secret: string): Promise<boolean> {
  try {
    const [h, p, sig] = token.split(".");
    if (!h || !p || !sig) return false;
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey(
      "raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"],
    );
    const sigBin = b64ToBin(sig);
    const sigBytes = new Uint8Array(sigBin.length);
    for (let i = 0; i < sigBin.length; i++) sigBytes[i] = sigBin.charCodeAt(i);
    const ok = await crypto.subtle.verify(
      "HMAC", key, sigBytes as unknown as BufferSource, enc.encode(`${h}.${p}`),
    );
    if (!ok) return false;
    const payload = JSON.parse(b64ToBin(p));
    if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) return false;
    if (!(await sessionRoleIsCurrent(payload))) return false;
    return payload.role === "admin";
  } catch {
    return false;
  }
}

Deno.serve(async (req) => {
  const cors = getCorsHeaders(req);
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });

  try {
    const body = await req.json().catch(() => ({} as Record<string, unknown>));
    const accessCode = typeof body?.accessCode === "string" ? body.accessCode : "";
    const adminToken = typeof body?.token === "string" ? body.token : "";
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    const expectedCode = Deno.env.get("PARTNER_STATS_ACCESS_CODE") ?? "";

    // Open by design (Thomas 2026-11-25): aggregated site totals only, no PII or per-partner data.
    void accessCode; void adminToken; void serviceRoleKey; void expectedCode;

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    // Fetch page config (admin-editable)
    let pageConfig: any = {
      showUniqueVisitors: true,
      showPageViews: true,
      showTopPages: true,
      showRangeTabs: true,
      showSalesSummary: true,
      sections: [],
    };
    try {
      const { data: cfg } = await supabase
        .from("site_settings")
        .select("value")
        .eq("key", "partner_stats_page_config")
        .maybeSingle();
      if (cfg?.value) {
        const parsed = JSON.parse(cfg.value);
        pageConfig = { ...pageConfig, ...parsed };
      }
    } catch (e) {
      console.error("config fetch error", e);
    }

    const now = Date.now();
    const since90 = new Date(now - 90 * 86400000).toISOString();
    const since30 = new Date(now - 30 * 86400000).toISOString();
    const since7 = new Date(now - 7 * 86400000).toISOString();

    // Build partner exclusion sets (mirrors site-traffic-stats)
    const partnerUpdateIpPrefixes = new Set<string>();
    const { data: puVisits } = await supabase
      .from("visitor_analytics")
      .select("ip_anonymized")
      .like("page_path", "%partner-uppdatering%");
    for (const r of puVisits || []) {
      if (r.ip_anonymized && r.ip_anonymized !== "unknown") {
        partnerUpdateIpPrefixes.add(r.ip_anonymized.split(".").slice(0, 2).join("."));
      }
    }

    const { data: pubPartners } = await supabase
      .from("partners")
      .select("name, slug, website, email")
      .eq("is_featured", true);
    const partnerDomains = new Set<string>();
    const partnerNameKeywords: string[] = [];
    const slugToName: Record<string, string> = {};
    for (const p of pubPartners || []) {
      if (p.slug) slugToName[p.slug] = p.name;
      if (p.website) {
        try {
          const domain = new URL(p.website).hostname.replace(/^www\./, "").toLowerCase();
          partnerDomains.add(domain);
          const mainPart = domain.split(".")[0];
          if (mainPart && mainPart.length > 2) partnerNameKeywords.push(mainPart.toLowerCase());
        } catch { /* ignore */ }
      }
      if (p.email) {
        const emailDomain = p.email.split("@")[1]?.toLowerCase();
        if (emailDomain) partnerDomains.add(emailDomain);
      }
      if (p.name) partnerNameKeywords.push(p.name.toLowerCase());
    }

    const isPartnerOrg = (geoOrg: string | null): boolean => {
      if (!geoOrg) return false;
      const orgLower = geoOrg.toLowerCase();
      for (const k of partnerNameKeywords) if (orgLower.includes(k)) return true;
      for (const d of partnerDomains) if (orgLower.includes(d.split(".")[0])) return true;
      return false;
    };
    const isExcludedIp = (ipAnon: string | null): boolean => {
      if (!ipAnon || ipAnon === "unknown") return false;
      const prefix = ipAnon.split(".").slice(0, 2).join(".");
      if (partnerUpdateIpPrefixes.has(prefix)) return true;
      return false;
    };

    const all: {
      id?: string;
      page_path: string;
      session_id: string | null;
      visited_at: string;
      referrer: string | null;
      ip_anonymized: string | null;
      geo_org: string | null;
      time_on_page_seconds?: number | null;
    }[] = [];
    const pageSize = 1000;
    for (let from = 0; from < 200000; from += pageSize) {
      const { data, error } = await supabase
        .from("visitor_analytics")
        .select("id, page_path, session_id, visited_at, referrer, ip_anonymized, geo_org, time_on_page_seconds")
        .gte("visited_at", since90)
        .order("visited_at", { ascending: false })
        .range(from, from + pageSize - 1);
      if (error) {
        console.error("query error", error);
        return new Response(JSON.stringify({ error: "query failed" }), {
          status: 500,
          headers: { ...cors, "Content-Type": "application/json" },
        });
      }
      if (!data || data.length === 0) break;
      all.push(...data);
      if (data.length < pageSize) break;
    }

    // All recorded visits, including partners' own visits, belong in the shared totals.
    const filtered = all;

    function totals(rows: typeof filtered) {
      const s = new Set<string>();
      for (const r of rows) if (r.session_id) s.add(r.session_id);
      return { pageViews: rows.length, uniqueVisitors: s.size };
    }
    function topPages(rows: typeof filtered, limit = 20) {
      const map = new Map<string, { views: number; sessions: Set<string> }>();
      for (const r of rows) {
        const key = publicPagePath(r.page_path);
        if (!key) continue;
        let m = map.get(key);
        if (!m) {
          m = { views: 0, sessions: new Set() };
          map.set(key, m);
        }
        m.views++;
        if (r.session_id) m.sessions.add(r.session_id);
      }
      return Array.from(map.entries())
        .map(([path, v]) => ({ path, views: v.views, uniqueVisitors: v.sessions.size }))
        .sort((a, b) => b.views - a.views)
        .slice(0, limit);
    }

    const r7 = filtered.filter((r) => r.visited_at >= since7);
    const r30 = filtered.filter((r) => r.visited_at >= since30);
    const r90 = filtered;

    // ===== Säljunderlag (90 dagar) =====
    const sessions90 = new Set<string>();
    for (const r of r90) if (r.session_id) sessions90.add(r.session_id);
    const totalVisitors90 = sessions90.size;
    const totalPageViews90 = r90.length;

    const countSessions = (predicate: (path: string) => boolean) => {
      const s = new Set<string>();
      for (const r of r90) {
        if (r.page_path && predicate(r.page_path)) {
          s.add(r.session_id || r.id || `${r.visited_at}-${r.page_path}`);
        }
      }
      return s.size;
    };

    const valjPartner = countSessions((p) => p.startsWith("/valjdynamics365partner"));
    const komIgang = countSessions((p) => p.startsWith("/kom-igang"));
    const analysisTotal = countSessions((p) => ANALYSIS_PATHS.some((ap) => p === ap || p.startsWith(ap + "/")));

    // Partner profile visits (unique sessions per partner)
    const partnerProfileVisits: Record<string, Set<string>> = {};
    for (const r of r90) {
      if (r.page_path?.startsWith("/partner/")) {
        const slug = r.page_path.replace("/partner/", "").replace(/\/$/, "");
        const partnerName = slugToName[slug];
        if (partnerName) {
          if (!partnerProfileVisits[partnerName]) partnerProfileVisits[partnerName] = new Set();
          partnerProfileVisits[partnerName].add(r.session_id || r.id || "");
        }
      }
    }
    const partnerProfileVisitsTotal = Object.values(partnerProfileVisits).reduce((s, set) => s + set.size, 0);

    // Partner clicks (90 days, exkl. partner update IPs)
    const { data: clickData } = await supabase
      .from("partner_clicks")
      .select("partner_name, clicked_at, ip_address_anonymized")
      .gte("clicked_at", since90);
    let partnerClicks = 0;
    for (const c of clickData || []) {
      const ipPrefix = c.ip_address_anonymized
        ? c.ip_address_anonymized.split(".").slice(0, 2).join(".")
        : "";
      if (ipPrefix && partnerUpdateIpPrefixes.has(ipPrefix)) continue;
      partnerClicks++;
    }

    // Average time on page (cap 600s)
    const MAX_TIME = 600;
    const validTimes = r90
      .filter((r) => r.time_on_page_seconds && r.time_on_page_seconds > 0)
      .map((r) => Math.min(r.time_on_page_seconds as number, MAX_TIME));
    const avgTimeOnPage = validTimes.length > 0
      ? Math.round(validTimes.reduce((s, t) => s + t, 0) / validTimes.length)
      : 0;

    // Paginate source data: default row limits must not silently truncate totals.
    async function identifiedCompanyCount(): Promise<number | null> {
      const rows = [];
      for (let from = 0; ; from += pageSize) {
        const { data, error } = await supabase.from("snitcher_visits")
          .select("company_domain, organisation_uuid, company_name, visited_urls, session_started_at")
          .gte("session_started_at", since90).order("id").range(from, from + pageSize - 1);
        if (error) return null;
        rows.push(...(data || []));
        if (!data || data.length < pageSize) break;
      }
      return countD365Companies(rows, since90);
    }
    async function googleImpressionCount(): Promise<number | null> {
      let count = 0;
      const sinceDay = since90.slice(0, 10);
      for (let from = 0; ; from += pageSize) {
        const { data, error } = await supabase.from("search_perf_daily")
          .select("source, day, impressions").eq("source", "gsc").gte("day", sinceDay)
          .order("id").range(from, from + pageSize - 1);
        if (error) return null;
        count += sumGoogleImpressions(data || [], sinceDay);
        if (!data || data.length < pageSize) break;
      }
      return count;
    }
    const [identifiedCompanies, googleSearchImpressions, exposureResult] = await Promise.all([
      identifiedCompanyCount(), googleImpressionCount(),
      supabase.from("partner_filter_exposures").select("id", { count: "exact", head: true }).gte("viewed_at", since90),
    ]);
    const salesSummary = {
      totalVisitors: totalVisitors90,
      totalPageViews: totalPageViews90,
      valjPartner,
      analysisTotal,
      komIgang,
      partnerProfileVisits: partnerProfileVisitsTotal,
      partnerClicks,
      partnerComparisons: countPartnerComparisonSessions(r90, since90),
      identifiedCompanies,
      googleSearchImpressions,
      partnerExposures: exposureResult.error ? null : exposureResult.count,
      buyerToolSessions: countBuyerToolSessions(r90, since90),
      avgTimeOnPage,
    };

    return new Response(
      JSON.stringify({
        totals: { d7: totals(r7), d30: totals(r30), d90: totals(r90) },
        topPages: { d7: topPages(r7), d30: topPages(r30), d90: topPages(r90) },
        salesSummary,
        config: pageConfig,
      }),
      { headers: { ...cors, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("error", e);
    return new Response(JSON.stringify({ error: "internal" }), {
      status: 500,
      headers: { ...cors, "Content-Type": "application/json" },
    });
  }
});
