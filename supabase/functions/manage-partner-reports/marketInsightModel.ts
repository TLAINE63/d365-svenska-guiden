/** D365 Market Insight: pure, import-free aggregation over visit rows. Every chart and sentence reads this one model. */
export type InsightRow = { page_path: string; session_id: string | null; ip_anonymized: string | null; visited_at: string; stage?: string | null; is_internal?: boolean | null; user_agent?: string | null; geo_country_code?: string | null };
export type InsightEvent = { event_name: string; session_id: string | null };
export type AreaKey = 'erp' | 'crm' | 'ai' | 'isv';
export const INSIGHT_AREAS: { key: AreaKey; label: string; tagline: string }[] = [
  { key: 'erp', label: 'ERP', tagline: 'Affärssystem, ekonomi, logistik och verksamhetsprocesser' },
  { key: 'crm', label: 'CRM & Customer Experience', tagline: 'Försäljning, kundrelationer, marknad och service' },
  { key: 'ai', label: 'AI & Power Platform', tagline: 'Copilot, agenter och automation' },
  { key: 'isv', label: 'ISV & tilläggslösningar', tagline: 'Specialisering och kompletterande lösningar' },
];
/** The seven fixed buying stages of d365.se (names from _shared/pageStage.ts, never redefined here). */
export const INSIGHT_STAGES: [string, string][] = [['1', 'Omvärldsorientering'], ['2', 'Problemidentifiering'], ['3', 'Förändringsbehov'], ['4', 'Behovsstrukturering'], ['5', 'Lösningsutvärdering'], ['6', 'Partnerutvärdering'], ['7', 'Beslutsförberedelse']];
/** Groups smaller than this are never shown, so no single visitor or company can be singled out. */
export const INSIGHT_MIN_GROUP = 5;
/** Older addresses that redirect to a current page are counted on the current page. */
const ALIASES: Record<string, string> = { '/business-central': '/businesscentral', '/d365-sales': '/d365sales', '/d365-marketing': '/d365marketing', '/d365-customer-service': '/d365customerservice', '/d365-field-service': '/d365fieldservice', '/d365-contact-center': '/d365contactcenter', '/valj-partner': '/valjdynamics365partner', '/branschlosningar': '/branscher', '/behovsanalys': '/erpbehovsanalys', '/ai-oversikt': '/aioversikt', '/aisok': '/fraga', '/ai-mognadsanalys': '/ai-readiness', '/ai-mognad': '/ai-readiness' };
export function insightPath(raw: string) {
  const p = ((raw || '').split(/[?#]/)[0].replace(/\/+$/, '') || '/').toLowerCase();
  if (ALIASES[p]) return ALIASES[p];
  for (const from of ['/valj-partner', '/branschlosningar']) if (p.startsWith(from + '/')) return ALIASES[from];
  return p;
}
const under = (p: string, bases: string[]) => bases.some(b => p === b || p.startsWith(b + '/'));
export const INSIGHT_PRODUCTS: { label: string; area: AreaKey; bases: string[] }[] = [
  { label: 'Business\u00a0Central', area: 'erp', bases: ['/businesscentral', '/business-central-partners-sverige', '/kunskapscenter/business-central'] },
  { label: 'Finance\u00a0&\u00a0Supply\u00a0Chain', area: 'erp', bases: ['/finance-supply-chain', '/finance-supply-chain-partners-sverige'] },
  { label: 'Dynamics\u00a0365\u00a0Sales', area: 'crm', bases: ['/d365sales'] },
  { label: 'Dynamics\u00a0365\u00a0Customer\u00a0Insights', area: 'crm', bases: ['/d365marketing', '/customerinsights', '/customer-insights'] },
  { label: 'Dynamics\u00a0365\u00a0Customer\u00a0Service', area: 'crm', bases: ['/d365customerservice', '/customer-service'] },
  { label: 'Dynamics\u00a0365\u00a0Field\u00a0Service', area: 'crm', bases: ['/d365fieldservice', '/field-service'] },
  { label: 'Dynamics\u00a0365\u00a0Contact\u00a0Center', area: 'crm', bases: ['/d365contactcenter', '/contact-center'] },
  { label: 'Copilot och agenter', area: 'ai', bases: ['/copilot', '/agents', '/kunskapscenter/copilot'] },
];
const AREA_PAGES: Record<Exclude<AreaKey, 'isv'>, string[]> = {
  erp: ['/erp', '/affarssystem', '/erpbehovsanalys'],
  crm: ['/crm', '/salj-marknad-behovsanalys', '/kundservice-behovsanalys', '/dynamics-365-crm-partners-sverige'],
  ai: ['/ai', '/aioversikt', '/ai-readiness', '/power-platform'],
};
const KNOWLEDGE = ['/artiklar', '/guider', '/kunskapscenter', '/aktuellt', '/jamfor'];
const WORDS: Record<Exclude<AreaKey, 'isv'>, string[]> = { erp: ['erp', 'affarssystem', 'ekonomisystem'], crm: ['crm', 'sales', 'kundservice', 'salesforce', 'saljstod'], ai: ['copilot', 'agent', 'agenter', 'ai'] };
/** Which solution area a page belongs to, and whether it is a product/area page (direct) or an article or guide about the area (indirect). */
export function insightArea(raw: string): { area: AreaKey; direct: boolean } | null {
  const p = insightPath(raw);
  if (/^\/isv\/(produkt|leverantor)\/[^/]+/.test(p) || p.includes('tillagg')) return { area: 'isv', direct: true };
  if (under(p, AREA_PAGES.ai)) return { area: 'ai', direct: true };
  const product = INSIGHT_PRODUCTS.find(x => under(p, x.bases));
  if (product) return { area: product.area, direct: true };
  for (const area of ['erp', 'crm'] as const) if (under(p, AREA_PAGES[area])) return { area, direct: true };
  if (under(p, KNOWLEDGE)) {
    const tokens = p.split('/').slice(2).join('-').split('-');
    if (tokens.includes('sok')) return null; // "AI-sök" is a search aid, not interest in AI products
    for (const area of ['ai', 'crm', 'erp'] as const) if (WORDS[area].some(w => tokens.includes(w))) return { area, direct: false };
    if (p.includes('business-central') || p.includes('finance-supply-chain')) return { area: 'erp', direct: false };
  }
  return null;
}
export const INSIGHT_TOOLS: { key: string; label: string; test: (p: string) => boolean }[] = [
  { key: 'search', label: 'Partnersök', test: p => under(p, ['/valjdynamics365partner']) },
  { key: 'guide', label: 'Behovsguiden', test: p => under(p, ['/kom-igang']) },
  { key: 'needs', label: 'Behovsanalyser', test: p => p.includes('behovsanalys') || under(p, ['/ai-readiness', '/beslutsmognad']) },
  { key: 'calc', label: 'Kalkyler och kostnad', test: p => p.includes('kalkyl') || under(p, ['/kostnad', '/priser']) },
  { key: 'krav', label: 'Kravspecifikationer', test: p => p.includes('kravspec') },
  { key: 'compare', label: 'Partnerjämförelse', test: p => under(p, ['/jamfor-partners']) },
  { key: 'plan', label: 'Min\u00a0D365-plan', test: p => under(p, ['/underlag']) },
];
const PRIVATE = ['/partner', '/basic', '/admin', '/redaktion', '/partner-update', '/partner-uppdatering', '/partner-events', '/partner-performance', '/partner-portal', '/isv-profil', '/isv-erbjudande', '/forhandsvisning', '/forfragan', '/partnersvar', '/avregistrera', '/nyhetsbrev', '/auth', '/login', '/konto', '/bekrafta-forfragan'];
const INTERNAL = ['/admin', '/redaktion', '/forhandsvisning'];
const BOT = /(bot|crawl|spider|headless|lighthouse|scrap|python|curl|wget|monitor)/i;
/** Shared report selection: internal visits stay, known robots do not. */
export const isReportBot = (row: { user_agent?: string | null }) => Boolean(row.user_agent && BOT.test(row.user_agent));
type Count = { label: string; views: number; visitors: number };
const who = (r: InsightRow) => r.ip_anonymized && r.ip_anonymized !== 'unknown' ? r.ip_anonymized : r.session_id;
const pct = (part: number, whole: number) => whole ? Math.round(part / whole * 1000) / 10 : 0;

/** `stageOf` gives a page's stage under the current stage rules; without it the stage stored with the visit is used. */
export function marketInsight(rows: InsightRow[], events: InsightEvent[], start: string, end: string, stageOf?: (path: string) => string) {
  let internal = 0, bots = 0, noCountry = 0, sweden = 0;
  const kept: (InsightRow & { p: string; id: string | null })[] = [];
  for (const r of rows) {
    const p = insightPath(r.page_path);
    const stage = stageOf ? stageOf(p) : r.stage || 'omarkt';
    if (isReportBot(r)) { bots++; continue; }
    if (r.is_internal || ['intern', 'partneradmin'].includes(r.stage || '') || ['intern', 'partneradmin'].includes(stage) || under(p, INTERNAL)) internal++;
    if (!r.geo_country_code) noCountry++; else if (r.geo_country_code === 'SE') sweden++;
    kept.push({ ...r, p, id: who(r), stage });
  }
  const tally = () => new Map<string, { views: number; ids: Set<string> }>();
  const bump = (m: ReturnType<typeof tally>, k: string, id: string | null) => { const c = m.get(k) || { views: 0, ids: new Set<string>() }; c.views++; if (id) c.ids.add(id); m.set(k, c); };
  const list = (m: ReturnType<typeof tally>, label: (k: string) => string = k => k): Count[] => [...m.entries()].map(([k, c]) => ({ label: label(k), views: c.views, visitors: c.ids.size })).sort((a, b) => b.views - a.views || a.label.localeCompare(b.label));
  const open = (items: Count[], n: number) => items.filter(i => i.visitors >= INSIGHT_MIN_GROUP).slice(0, n);

  const all = new Set<string>(), days = new Map<string, Set<string>>();
  const siteStages = tally(), pages = tally(), products = tally(), articles = tally(), industries = tally(), tools = tally(), months = tally(), profiles = tally();
  const area = Object.fromEntries(INSIGHT_AREAS.map(a => [a.key, { ids: new Set<string>(), views: 0, direct: 0, stages: tally(), months: tally(), pages: tally(), products: tally() }])) as Record<AreaKey, { ids: Set<string>; views: number; direct: number; stages: ReturnType<typeof tally>; months: ReturnType<typeof tally>; pages: ReturnType<typeof tally>; products: ReturnType<typeof tally> }>;
  const toolIds = Object.fromEntries(INSIGHT_TOOLS.map(t => [t.key, new Set<string>()])) as Record<string, Set<string>>;
  let profileViews = 0; const profileIds = new Set<string>();
  for (const r of kept) {
    const { p, id } = r, month = r.visited_at.slice(0, 7), stage = r.stage as string;
    if (id) { all.add(id); (days.get(id) || days.set(id, new Set()).get(id)!).add(r.visited_at.slice(0, 10)); }
    bump(months, month, id); bump(siteStages, stage, id);
    if (under(p, ['/partner', '/basic']) && p.split('/').length > 2) { profileViews++; if (id) profileIds.add(id); bump(profiles, p, id); }
    if (p !== '/' && !under(p, PRIVATE)) bump(pages, p, id);
    if (under(p, ['/branscher']) && p !== '/branscher') bump(industries, p.split('/')[2], id);
    if (under(p, ['/artiklar', '/guider', '/kunskapscenter', '/aktuellt']) && p.split('/').length > 2 && !p.includes('tillagg')) bump(articles, p, id);
    for (const t of INSIGHT_TOOLS) if (t.test(p)) { bump(tools, t.key, id); if (id) toolIds[t.key].add(id); }
    const hit = insightArea(p);
    if (!hit) continue;
    const a = area[hit.area];
    a.views++; if (hit.direct) a.direct++; if (id) a.ids.add(id);
    bump(a.stages, stage, id); bump(a.months, month, id); bump(a.pages, p, id);
    const product = INSIGHT_PRODUCTS.find(x => under(p, x.bases));
    if (product) { bump(products, product.label, id); bump(a.products, product.label, id); }
  }
  const monthKeys = [...months.keys()].sort();
  const partial = monthKeys.filter(m => (m === start.slice(0, 7) && start.slice(8) !== '01') || (m === end.slice(0, 7) && new Date(Date.parse(`${end}T00:00:00Z`) + 86400000).toISOString().slice(0, 7) === m));
  const both = (a: Set<string>, b: Set<string>) => { let n = 0; for (const x of a) if (b.has(x)) n++; return n; };
  /** stagedShare divides by the views on pages with a stage (the seven rows sum to 100); visitorShare can sum above 100 because one identity visits pages in several stages. */
  const stageRows = (m: ReturnType<typeof tally>, views: number, ids: number) => { const staged = INSIGHT_STAGES.reduce((n, [k]) => n + (m.get(k)?.views || 0), 0); return INSIGHT_STAGES.map(([k, name]) => ({ stage: k, name, views: m.get(k)?.views || 0, visitors: m.get(k)?.ids.size || 0, viewShare: pct(m.get(k)?.views || 0, views), stagedShare: pct(m.get(k)?.views || 0, staged), visitorShare: pct(m.get(k)?.ids.size || 0, ids) })); };
  const E = area.erp.ids, C = area.crm.ids, A = area.ai.ids;
  const triple = [...E].filter(x => C.has(x) && A.has(x)).length;
  const main = { erp: E, crm: C, ai: A };
  const areas = INSIGHT_AREAS.map(def => {
    const a = area[def.key];
    const staged = [...a.stages.entries()].filter(([k]) => /^[1-7]$/.test(k)).reduce((n, [, c]) => n + c.views, 0);
    const others = (['erp', 'crm', 'ai'] as const).filter(k => k !== def.key);
    const withAny = def.key === 'isv' ? 0 : [...a.ids].filter(x => others.some(o => main[o].has(x))).length;
    return {
      ...def, views: a.views, visitors: a.ids.size, viewsPerVisitor: a.ids.size ? Math.round(a.views / a.ids.size * 100) / 100 : 0,
      directViews: a.direct, indirectViews: a.views - a.direct, unstagedViews: a.views - staged,
      stages: stageRows(a.stages, a.views, a.ids.size),
      months: monthKeys.map(m => ({ label: m, views: a.months.get(m)?.views || 0, visitors: a.months.get(m)?.ids.size || 0 })),
      pages: open(list(a.pages), 6), products: open(list(a.products), 6),
      tools: INSIGHT_TOOLS.map(t => ({ key: t.key, label: t.label, visitors: both(a.ids, toolIds[t.key]), share: pct(both(a.ids, toolIds[t.key]), a.ids.size) })),
      profileVisitors: both(a.ids, profileIds), profileShare: pct(both(a.ids, profileIds), a.ids.size),
      only: def.key === 'isv' ? null : a.ids.size - withAny, onlyShare: def.key === 'isv' ? null : pct(a.ids.size - withAny, a.ids.size),
      overlaps: (['erp', 'crm', 'ai', 'isv'] as AreaKey[]).filter(k => k !== def.key).map(k => ({ key: k, label: INSIGHT_AREAS.find(x => x.key === k)!.label, visitors: both(a.ids, area[k].ids), share: pct(both(a.ids, area[k].ids), a.ids.size) })),
    };
  });
  const dayCounts = [...days.values()].map(d => d.size);
  const count = (name: string) => { const e = events.filter(x => x.event_name === name); return { events: e.length, sessions: new Set(e.map(x => x.session_id).filter(Boolean)).size }; };
  return {
    start, end,
    data: { raw: rows.length, internal, bots, pageviews: kept.length, visitors: all.size, countryKnown: kept.length - noCountry, sweden, swedenShare: pct(sweden, kept.length - noCountry), partialMonths: partial },
    engagement: { oneDay: dayCounts.filter(d => d === 1).length, twoToThree: dayCounts.filter(d => d === 2 || d === 3).length, fourPlus: dayCounts.filter(d => d >= 4).length, returningShare: pct(dayCounts.filter(d => d >= 2).length, all.size) },
    stages: stageRows(siteStages, kept.length, all.size),
    stageOther: ['neutral', 'omarkt', 'partner', 'efter'].map(k => ({ stage: k, views: siteStages.get(k)?.views || 0 })),
    months: monthKeys.map(m => ({ label: m, views: months.get(m)!.views, visitors: months.get(m)!.ids.size })),
    areas,
    cross: { erpOnly: areas[0].only!, crmOnly: areas[1].only!, aiOnly: areas[2].only!, erpCrm: both(E, C) - triple, erpAi: both(E, A) - triple, crmAi: both(C, A) - triple, all: triple, any: new Set([...E, ...C, ...A]).size },
    top: { pages: open(list(pages), 12), products: open(list(products), 8), articles: open(list(articles), 8), industries: open(list(industries), 8) },
    tools: INSIGHT_TOOLS.map(t => ({ key: t.key, label: t.label, views: tools.get(t.key)?.views || 0, visitors: tools.get(t.key)?.ids.size || 0 })),
    actions: { guideStarts: count('tool_start'), guideCompleted: count('tool_complete'), recommendations: count('kom_igang_recommendation'), compareViews: count('compare_view'), shortlistAdds: count('shortlist_add'), inquiryStarts: count('inquiry_start') },
    partners: { profileViews, profileVisitors: profileIds.size, profilesViewed: profiles.size },
  };
}
export type MarketInsight = ReturnType<typeof marketInsight>;

/** Archive rule: an approved report is the version of record, so it can be neither changed nor removed. Returns the reason, or '' when allowed. */
export function insightArchiveBlock(status: string, action: 'approve' | 'delete'): string {
  if (status !== 'approved') return '';
  return action === 'approve' ? 'Rapporten är redan godkänd.' : 'En godkänd rapport kan inte tas bort. Den ligger kvar i arkivet som den godkändes.';
}

/** One wording for identified companies in every Wrapped and in Market Insight, so the figure is never explained in two ways. */
export const IDENTIFIED_COMPANIES_TEXT = 'Identifierade företag är företag och organisationer som vi har kunnat känna igen bland besökarna, eftersom besöket kom från företagets eget nät. Varje företag räknas en gång per period, oavsett hur många personer eller besök som ligger bakom. Besök från hemnät och mobilnät går inte att känna igen. Det gäller även besökare som inte har godkänt statistik. Det verkliga antalet företag är därför högre än siffran. Ett identifierat företag har visat intresse men är inte en bekräftad köpare. Företagsnamn lämnas aldrig ut.';
const LAUNCH_MONTHS = ['januari', 'februari', 'mars', 'april', 'maj', 'juni', 'juli', 'augusti', 'september', 'oktober', 'november', 'december'];
/** The add-on catalogue's launch, said the same way wherever add-on figures are shown. `launch` is the catalogue's first day, `periodStart` the report's. */
export function addonLaunchNote(launch: string, periodStart: string) {
  const when = `${LAUNCH_MONTHS[Number(launch.slice(5, 7)) - 1]} ${launch.slice(0, 4)}`;
  const base = `Tilläggskatalogen med egna produktsidor lanserades på riktigt i ${when}.`;
  return periodStart < launch
    ? `${base} Före det fanns bara enstaka guider om tillägg. Låga siffror före ${when.split(' ')[0]} beror därför på att katalogen inte fanns, inte på ett svagare intresse. Jämför utvecklingen från ${when.split(' ')[0]} och framåt.`
    : `${base} Siffrorna gäller alltså katalogens första tid.`;
}
