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

/** Recipient-facing partner figures below this value are left out of Wrapped (Thomas 2026-12-11). */
export const WRAPPED_MIN_VALUE = 10;
/** Keeps only the figures a recipient may see: the listed keys with a value of at least the minimum. */
export function shownFigures<K extends string>(source: Partial<Record<K, number>> | undefined | null, keys: readonly K[], min = WRAPPED_MIN_VALUE): Partial<Record<K, number>> {
  const out: Partial<Record<K, number>> = {};
  for (const k of keys) { const n = Number(source?.[k] ?? 0); if (n >= min) out[k] = n; }
  return out;
}
/** Sister-site partner figures: one row per partner and calendar month, read in from that site's own export. */
export const BC_SITE = 'businesscentral.se';
export type SiteMonthRow = { partner_slug: string; month: string; profile_views: number; listings: number; card_views: number; comparisons: number; web_clicks: number };
const SITE_STAT_COLUMNS = ['profile_views', 'listings', 'card_views', 'comparisons', 'web_clicks'] as const;
function csvCells(line: string, sep: string) {
  const out: string[] = []; let cur = '', quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (quoted) { if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') quoted = false; else cur += c; }
    else if (c === '"') quoted = true; else if (c === sep) { out.push(cur); cur = ''; } else cur += c;
  }
  out.push(cur);
  return out.map(v => v.trim());
}
/** Reads the partner statistics file from businesscentral.se. Any other site, column set or value stops the import. */
export function parseSitePartnerStats(csv: string, site = BC_SITE): SiteMonthRow[] {
  const lines = csv.replace(/^\uFEFF/, '').split(/\r?\n/).filter(l => l.trim());
  if (lines.length < 2) throw new Error('Filen innehåller inga rader.');
  const sep = lines[0].includes(';') && !lines[0].includes(',') ? ';' : ',';
  const head = csvCells(lines[0], sep);
  const at = (name: string) => head.indexOf(name);
  for (const col of ['partner_slug', 'month', 'site', ...SITE_STAT_COLUMNS]) if (at(col) < 0) throw new Error(`Filen saknar kolumnen ${col}. Använd partnerstatistiken från ${site}.`);
  const rows = new Map<string, SiteMonthRow>();
  lines.slice(1).forEach((line, i) => {
    const c = csvCells(line, sep);
    const bad = (what: string) => new Error(`Rad ${i + 2}: ${what}.`);
    if (c[at('site')] !== site) throw bad(`sajten ska vara ${site}`);
    const partner_slug = c[at('partner_slug')], month = c[at('month')];
    if (!/^[a-z0-9-]{1,80}$/.test(partner_slug)) throw bad('ogiltig partner');
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw bad('ogiltig månad');
    const row = { partner_slug, month } as SiteMonthRow;
    for (const col of SITE_STAT_COLUMNS) { const v = c[at(col)]; if (!/^\d{1,9}$/.test(v)) throw bad(`ogiltigt värde i ${col}`); row[col] = Number(v); }
    rows.set(`${partner_slug}|${month}`, row);
  });
  return [...rows.values()];
}
/** Sums a partner's sister-site rows over the calendar months the period touches; null when nothing is read in. */
export function siteFigures(rows: SiteMonthRow[], slug: string, start: string, end: string) {
  const own = rows.filter(r => r.partner_slug === slug && r.month >= start.slice(0, 7) && r.month <= end.slice(0, 7));
  if (!own.length) return null;
  const sum = (k: typeof SITE_STAT_COLUMNS[number]) => own.reduce((n, r) => n + r[k], 0);
  return { profileViews: sum('profile_views'), listed: sum('listings'), cardViews: sum('card_views') };
}
