/** Pure Wrapped rules. Public report models contain aggregates only. */
import { needForCategory } from '../_shared/isvBuyerNeeds.ts';
/** The add-on catalogue with product pages went live in November 2026; earlier months only had guides. */
export const ADDON_CATALOG_START = '2026-11-01';
export type WrappedKind = 'partner' | 'total' | 'ecosystem' | 'isv';
export type WrappedPeriod = 'quarter' | 'half' | 'year' | 'since' | 'custom' | 'addons';
export function reportRange(period: WrappedPeriod, today: string, published?: string | null, customStart?: string, customEnd?: string) {
  const now = new Date(`${today}T00:00:00Z`);
  const end = period === 'custom' ? customEnd : today;
  let start: string | undefined;
  if (period === 'custom') start = customStart;
  else if (period === 'since') start = published?.slice(0, 10);
  else if (period === 'addons') start = ADDON_CATALOG_START;
  else {
    const months = period === 'quarter' ? 3 : period === 'half' ? 6 : 12;
    const target = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - months, 1));
    const last = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
    target.setUTCDate(Math.min(now.getUTCDate(), last));
    start = target.toISOString().slice(0, 10);
  }
  const valid = (s?: string): s is string => Boolean(s && /^\d{4}-\d{2}-\d{2}$/.test(s) && new Date(`${s}T00:00:00Z`).toISOString().slice(0, 10) === s);
  if (!valid(start) || !valid(end) || start > end || end > today) throw new Error('Välj en giltig period som slutar senast idag.');
  return { start, end, until: new Date(Date.parse(`${end}T00:00:00Z`) + 86400000).toISOString() };
}
export function normalizeEmails(values: string[]) {
  return [...new Set(values.map(v => v.trim().toLowerCase()))];
}
export function allowedPartnerRecipients(requested: string[], registered: string[], blocked: string[]) {
  const valid = new Set(normalizeEmails(registered));
  const deny = new Set(normalizeEmails(blocked));
  const chosen = normalizeEmails(requested);
  if (!chosen.length || chosen.some(e => !valid.has(e) || deny.has(e))) throw new Error('Välj bara aktiva registrerade mottagare hos denna partner.');
  return chosen;
}
const ownUrl = (raw: string): string | null => {
  try {
    const u = new URL(raw, 'https://d365.se');
    return ['d365.se', 'www.d365.se'].includes(u.hostname) ? u.pathname.replace(/\/$/, '') || '/' : null;
  } catch { return null; }
};
/** `scope` narrows to one partner profile (slug) or to any page test, such as the add-on pages. */
export function identifiedSummary(rows: { organisation_uuid?: string; company_domain?: string; company_name?: string; company_industry?: string; visited_urls?: unknown[] }[], scope?: string | ((path: string) => boolean)) {
  const slug = scope;
  const companies = new Map<string, string>();
  for (const r of rows) {
    const paths = (r.visited_urls || []).map(u => ownUrl(typeof u === 'string' ? u : String((u as { url?: string })?.url || ''))).filter(Boolean);
    if (!paths.some(p => typeof scope === 'function' ? scope(p as string) : slug ? p === `/partner/${slug}` || p?.startsWith(`/partner/${slug}/`) : Boolean(p))) continue;
    const key = r.organisation_uuid || r.company_domain?.toLowerCase() || r.company_name?.toLowerCase();
    if (key) companies.set(key, r.company_industry || '');
  }
  const industries = new Map<string, number>();
  for (const industry of companies.values()) if (industry) industries.set(industry, (industries.get(industry) || 0) + 1);
  return { count: companies.size, industries: [...industries.entries()].filter(([, n]) => n >= (slug ? 2 : 5)).sort((a,b) => b[1] - a[1]).slice(0,5).map(([label,count]) => ({ label, count })) };
}
export const WRAPPED_PRODUCTS = [
  { label: 'Business\u00a0Central', paths: ['/businesscentral', '/business-central-partners-sverige'] },
  { label: 'Finance & Supply Chain', paths: ['/finance-supply-chain', '/finance-supply-chain-partners-sverige'] },
  { label: 'Sales', paths: ['/d365sales'] },
  { label: 'Customer Insights', paths: ['/d365marketing', '/customerinsights', '/customer-insights'] },
  { label: 'Customer Service', paths: ['/d365customerservice', '/customer-service'] },
  { label: 'Field Service', paths: ['/d365fieldservice', '/field-service'] },
  { label: 'Contact Center', paths: ['/d365contactcenter', '/contact-center'] },
];
export function appPageviews(rows: { page_path: string }[]) {
  return WRAPPED_PRODUCTS.map(app => ({ label: app.label, count: rows.filter(r => app.paths.includes(r.page_path.split(/[?#]/)[0].replace(/\/$/, ''))).length })).filter(r => r.count > 0).sort((a,b) => b.count - a.count);
}

/** ISV Wrapped: pages about add-on solutions (catalogue, guides, product and vendor pages). */
const cleanPath = (raw: string) => raw.split(/[?#]/)[0].replace(/\/$/, '') || '/';
const productId = (raw: string) => cleanPath(raw).match(/^\/isv\/produkt\/([^/]+)$/)?.[1];
export const addonPath = (raw: string) => { const p = cleanPath(raw); return /^\/isv\/(produkt|leverantor)\/[^/]+/.test(p) || p.includes('tillagg'); };
export type AddonSolution = { solution_id: string; vendor_slug: string | null; name: string; products: string[] | null; category?: string | null };
/** A vendor's own pages: its vendor page and the product pages of its own solutions, never another vendor's. */
export function vendorPath(solutions: AddonSolution[], slug: string) {
  const own = new Set(solutions.filter(s => s.vendor_slug === slug).map(s => s.solution_id));
  return (raw: string) => cleanPath(raw) === `/isv/leverantor/${slug}` || own.has(productId(raw) || '');
}
export function addonSummary(rows: { page_path: string; session_id: string | null; ip_anonymized: string | null; visited_at: string }[], solutions: AddonSolution[], vendorSlug?: string) {
  const who = (r: { ip_anonymized: string | null; session_id: string | null }) => r.ip_anonymized && r.ip_anonymized !== 'unknown' ? r.ip_anonymized : r.session_id;
  const byId = new Map(solutions.map(s => [s.solution_id, s]));
  const isOwn = vendorSlug ? vendorPath(solutions, vendorSlug) : null;
  const all = new Set<string>(), addon = new Set<string>(), ownVisitors = new Set<string>();
  const months = new Map<string, number>(), systems = new Map<string, number>(), areas = new Map<string, number>(), ownProducts = new Map<string, number>();
  let addonViews = 0, productViews = 0, ownProductViews = 0, ownVendorViews = 0;
  const bump = (m: Map<string, number>, k: string) => m.set(k, (m.get(k) || 0) + 1);
  for (const r of rows) {
    const id = who(r);
    if (id) all.add(id);
    if (!addonPath(r.page_path)) continue;
    addonViews++; if (id) addon.add(id);
    bump(months, r.visited_at.slice(0, 7));
    const pid = productId(r.page_path);
    if (pid) { productViews++; const cat = byId.get(pid)?.category; if (cat) bump(areas, needForCategory(cat).label); for (const sys of byId.get(pid)?.products || []) bump(systems, sys.replace(/ /g, '\u00a0')); }
    if (isOwn?.(r.page_path)) {
      if (id) ownVisitors.add(id);
      if (pid) { ownProductViews++; bump(ownProducts, byId.get(pid)?.name || pid); } else ownVendorViews++;
    }
  }
  const list = (m: Map<string, number>) => [...m.entries()].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count);
  return {
    visitors: all.size, addonVisitors: addon.size, addonViews, productViews, catalogViews: addonViews - productViews,
    months: [...months.entries()].sort().map(([label, count]) => ({ label, count })), systems: list(systems).slice(0, 8), areas: list(areas).slice(0, 8),
    ...(vendorSlug ? { own: { productViews: ownProductViews, vendorViews: ownVendorViews, visitors: ownVisitors.size, products: list(ownProducts).slice(0, 10) } } : {}),
  };
}
