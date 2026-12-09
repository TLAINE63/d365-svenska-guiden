/** Pure Wrapped rules. Public report models contain aggregates only. */
export type WrappedKind = 'partner' | 'total' | 'ecosystem';
export type WrappedPeriod = 'quarter' | 'half' | 'year' | 'since' | 'custom';
export function reportRange(period: WrappedPeriod, today: string, published?: string | null, customStart?: string, customEnd?: string) {
  const now = new Date(`${today}T00:00:00Z`);
  const end = period === 'custom' ? customEnd : today;
  let start: string | undefined;
  if (period === 'custom') start = customStart;
  else if (period === 'since') start = published?.slice(0, 10);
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
export function identifiedSummary(rows: { organisation_uuid?: string; company_domain?: string; company_name?: string; company_industry?: string; visited_urls?: unknown[] }[], slug?: string) {
  const companies = new Map<string, string>();
  for (const r of rows) {
    const paths = (r.visited_urls || []).map(u => ownUrl(typeof u === 'string' ? u : String((u as { url?: string })?.url || ''))).filter(Boolean);
    if (!paths.some(p => slug ? p === `/partner/${slug}` || p?.startsWith(`/partner/${slug}/`) : Boolean(p))) continue;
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
