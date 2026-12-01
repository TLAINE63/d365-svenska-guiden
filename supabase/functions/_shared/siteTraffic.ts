// Sajttrafik: samma urval och samma unika besökare för redaktionens trafikkort (site-traffic-stats)
// och CRM-exporten (export-traffic-stats), så att siffrorna aldrig skiljer sig åt.
// deno-lint-ignore-file no-explicit-any
import { isInternalPath } from "./partnerMonthlyMetrics.ts";

export type TrafficRow = { page_path: string; session_id: string | null; visited_at: string; referrer: string | null; ip_anonymized: string | null; geo_org: string | null };

/** Unik besökare = anonymiserad IP + dag (reserv: sessions-id + dag). */
export function visitorKey(r: { ip_anonymized: string | null; session_id: string | null; visited_at: string }): string | null {
  const day = (r.visited_at || "").slice(0, 10);
  const base = r.ip_anonymized && r.ip_anonymized !== "unknown" ? r.ip_anonymized : r.session_id;
  return base ? `${base}|${day}` : null;
}

/** Besök i [sinceIso, untilIso) utan interna sidor, förhandsvisningar, partners egna nät och adminsessionens nät. */
export async function loadSiteTraffic(supabase: any, sinceIso: string, untilIso: string | null, adminIp = ""): Promise<TrafficRow[]> {
  const prefix = (ip: string) => ip.split(".").slice(0, 2).join(".");
  const adminPrefix = adminIp ? prefix(adminIp) : "";

  const partnerUpdatePrefixes = new Set<string>();
  const { data: puVisits } = await supabase.from("visitor_analytics").select("ip_anonymized").like("page_path", "%partner-uppdatering%");
  for (const r of puVisits || []) if (r.ip_anonymized && r.ip_anonymized !== "unknown") partnerUpdatePrefixes.add(prefix(r.ip_anonymized));

  const { data: pubPartners } = await supabase.from("partners").select("name, website, email").eq("is_featured", true);
  const partnerDomains = new Set<string>();
  const partnerNameKeywords: string[] = [];
  for (const p of pubPartners || []) {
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
    const org = geoOrg.toLowerCase();
    for (const k of partnerNameKeywords) if (org.includes(k)) return true;
    for (const d of partnerDomains) if (org.includes(d.split(".")[0])) return true;
    return false;
  };
  const isExcludedIp = (ip: string | null): boolean => {
    if (!ip || ip === "unknown") return false;
    const p = prefix(ip);
    return (!!adminPrefix && p === adminPrefix) || partnerUpdatePrefixes.has(p);
  };

  const all: TrafficRow[] = [];
  for (let from = 0; from < 200000; from += 1000) {
    let q = supabase.from("visitor_analytics").select("page_path, session_id, visited_at, referrer, ip_anonymized, geo_org")
      .gte("visited_at", sinceIso).order("visited_at", { ascending: false }).range(from, from + 999);
    if (untilIso) q = q.lt("visited_at", untilIso);
    const { data, error } = await q;
    if (error) throw new Error("visitor_analytics");
    if (!data || data.length === 0) break;
    all.push(...data);
    if (data.length < 1000) break;
  }
  return all.filter((r) => {
    if (isInternalPath(r.page_path)) return false;
    if (r.referrer) {
      const ref = r.referrer.toLowerCase();
      if (ref.includes("lovableproject.com") || ref.includes("lovable.dev") || ref.includes("lovable.app")) return false;
    }
    return !isPartnerOrg(r.geo_org) && !isExcludedIp(r.ip_anonymized);
  });
}

/** ÅÅÅÅ-MM för de `back` senaste avslutade månaderna plus innevarande, äldst först (UTC som mätningen). */
export function exportMonths(now: Date = new Date(), back = 6): string[] {
  const out: string[] = [];
  for (let i = back; i >= 0; i--) out.push(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1)).toISOString().slice(0, 7));
  return out;
}

const HIDDEN_TOP = /^\/(redaktion|admin|login|auth)(\/|$)/i;

/** Sökväg för topplistan: utan fråga/ankare, alltid med avslutande snedstreck; interna sidor och adresser med värdnamn ger null. */
export function topPagePath(raw: string | null | undefined): string | null {
  let p = String(raw || "").trim();
  if (!p.startsWith("/") || p.startsWith("//")) return null;
  p = p.split(/[?#]/)[0].replace(/\/+$/, "") + "/";
  if (HIDDEN_TOP.test(p) || isInternalPath(p.slice(0, -1))) return null;
  return p;
}

type Row = Pick<TrafficRow, "page_path" | "session_id" | "visited_at" | "ip_anonymized">;

/** En rad per månad: sidvisningar och unika besökare. Månader utan besök får 0. */
export function monthlyTraffic(rows: Row[], months: string[]): { month: string; unique_visitors: number; pageviews: number }[] {
  const agg = new Map(months.map((m) => [m, { views: 0, u: new Set<string>() }]));
  for (const r of rows) {
    const a = agg.get((r.visited_at || "").slice(0, 7)); if (!a) continue;
    a.views++;
    const k = visitorKey(r); if (k) a.u.add(k);
  }
  return months.map((m) => ({ month: m, unique_visitors: agg.get(m)!.u.size, pageviews: agg.get(m)!.views }));
}

/** De `limit` mest visade sidorna per månad; samma sida med och utan avslutande snedstreck räknas ihop. */
export function monthlyTopPages(rows: Row[], months: string[], limit = 30): { month: string; path: string; pageviews: number; unique_visitors: number }[] {
  const agg = new Map<string, Map<string, { views: number; u: Set<string> }>>(months.map((m) => [m, new Map()]));
  for (const r of rows) {
    const pages = agg.get((r.visited_at || "").slice(0, 7));
    const path = topPagePath(r.page_path);
    if (!pages || !path) continue;
    let a = pages.get(path); if (!a) { a = { views: 0, u: new Set() }; pages.set(path, a); }
    a.views++;
    const k = visitorKey(r); if (k) a.u.add(k);
  }
  return months.flatMap((m) => [...agg.get(m)!.entries()]
    .map(([path, a]) => ({ month: m, path, pageviews: a.views, unique_visitors: a.u.size }))
    .sort((x, y) => y.pageviews - x.pageviews || x.path.localeCompare(y.path)).slice(0, limit));
}
