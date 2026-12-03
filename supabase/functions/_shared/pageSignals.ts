// Signalpoäng för en följd sidvisningar (Etapp 1 Del G som grund, instruktion 1.3 Leverans B för Partnernytt).
// Sidans stadium är inte bolagets stadium: enstaka visningar väger lätt, mönster väger tyngre.
// Ren funktion utan lagring; används av classify-pages. Samma sökväg räknas högst en gång per dag,
// samma inlägg i Partnernytt högst en gång totalt, och mönsterbonus kräver tidpunkt.
import { EXCLUDED_BUYER_STAGES, existingCustomerContextForPath, normalizeStagePath, PAGE_STAGE_NAMES, stageForPath, type PageStage, type PageStageRule } from "./pageStage.ts";
import { areaTags, isPartnerProfilePath, tagsForPath, type PageTag, type PageTagRule } from "./pageTags.ts";
import { partnerNewsContentType, type PartnerNewsContentType } from "./partnerNewsContentType.ts";

export interface SignalVisit { path: string; ts?: string | null }
export interface NewsMeta { partner_id: string | null; content_type: PartnerNewsContentType; product_tags: string[] }
export interface SignalContext {
  /** Publicerade inlägg i Partnernytt, nyckel = inläggets id (content_id) i gemener. */
  posts: Map<string, NewsMeta>;
  partnerIdBySlug: Map<string, string>;
  partnerSlugById: Map<string, string>;
  /** Aktiva taggregler (Del E). Utan dem blir direkt produktintresse tomt. */
  tagRules?: PageTagRule[];
  /** Partnerns produktområden, nyckel = partnerns id. */
  partnerAreas?: Map<string, string[]>;
  /** Tilläggslösningens produktområden, nyckel = lösningens id i adressen, i gemener. */
  isvProducts?: Map<string, string[]>;
  now?: Date;
}

/** Startvärden. Stadier utan egen rad ger 0. */
export const SIGNAL_POINTS = {
  stage1: 1,
  productPage: 2, // stadium 4–5
  profile: 4, // partnerprofil eller ISV-profil
  newsOverview: 1,
  news: 1,
  caseWithProduct: 2,
  twoCasesSamePartner: 3,
  caseThenProfile: 4,
} as const;

const BUYER = new Set(["1", "2", "3", "4", "5", "6", "7"]);
const DAY = 86_400_000;

// Partnernytts produktområden översatta till produkttaggarna i Etapp 1 Del E. Områden utan motsvarande tagg utelämnas.
const AREA_TAG: Record<string, string> = {
  "business-central": "bc",
  "finance-scm": "fscm",
  "crm-sales": "sales",
  "crm-service": "customer_service",
  crm: "crm_allmant",
  "microsoft-ai": "copilot_ai",
};
export function newsProductTags(areas: string[] | null | undefined): string[] {
  return [...new Set((areas ?? []).map((a) => AREA_TAG[a]).filter(Boolean))];
}
export function newsMeta(row: { partner_id?: string | null; news_type?: string | null; product_areas?: string[] | null }): NewsMeta {
  return { partner_id: row.partner_id ?? null, content_type: partnerNewsContentType(row.news_type), product_tags: newsProductTags(row.product_areas) };
}

export interface PartnerInterest { partner_slug: string; kundcase: number; profile_visits: number }
export interface SignalResult {
  pages: { path: string; stage: PageStage; stage_label: string; points: number; tags: PageTag[] }[];
  highest_buyer_stage: string | null;
  /** Någon besökt sida vänder sig till befintliga kunder. Ett besöksmönster, inte bekräftad kundstatus. */
  existing_customer_signal: boolean;
  /** Äldre namn på existing_customer_signal. */
  has_existing_customer_pages: boolean;
  observed: { visit_days: number; last_signal_at: string | null; partner_interest: PartnerInterest[] };
  assessed: {
    signal_score: number;
    signal_score_30d: number;
    /** Från taggreglerna på produktspecifika sidor, artiklar, verktyg och jämförelser (Etapp 1 Del E). */
    product_interest_direct: TagViews[];
    /** Från partnerprofiler, tilläggsprodukter och lästa inlägg i Partnernytt: partnerns eller produktens områden. */
    product_interest_indirect: TagViews[];
  };
  /** Samma som assessed.product_interest_direct. Innehåller bara direkt intresse. */
  product_interest: TagViews[];
  product_interest_direct: TagViews[];
  product_interest_indirect: TagViews[];
}

export interface TagViews { tag: string; views: number }
export interface ProductInterest { direct: TagViews[]; indirect: TagViews[]; page_tags: PageTag[][] }

/**
 * Produktintresse för en följd sidvisningar. Direkt = taggreglerna på den besökta sidan. Indirekt = produktområdena hos en
 * besökt partnerprofil eller tilläggsprodukt och hos lästa inlägg i Partnernytt, så att en bred partner inte ser ut som
 * intresse för alla dess områden. Samma sökväg räknas högst en gång per dag, samma inlägg en gång totalt.
 * Intern trafik, partneradministration och sidor för partners räknas inte.
 */
export function productInterest(rules: PageStageRule[], visits: SignalVisit[], ctx: SignalContext): ProductInterest {
  const direct = new Map<string, number>();
  const indirect = new Map<string, number>();
  const seen = new Set<string>();
  const add = (m: Map<string, number>, tags: readonly string[]) => { for (const t of tags) m.set(t, (m.get(t) ?? 0) + 1); };
  const tagRules = ctx.tagRules ?? [];
  const page_tags = visits.map((v) => {
    const path = normalizeStagePath(v.path);
    const own = tagsForPath(tagRules, path);
    if ((EXCLUDED_BUYER_STAGES as readonly string[]).includes(stageForPath(rules, v.path))) return own;
    const parsed = v.ts ? Date.parse(v.ts) : NaN;
    const day = Number.isFinite(parsed) ? new Date(parsed).toISOString().slice(0, 10) : "utan-tid";
    const post = path.match(/^\/partnernytt\/artikel\/([^/]+)\/$/)?.[1];
    if (post) {
      if (!seen.has(`post:${post}`)) { seen.add(`post:${post}`); add(indirect, ctx.posts.get(post)?.product_tags ?? []); }
      return own;
    }
    if (seen.has(`${path}|${day}`)) return own;
    seen.add(`${path}|${day}`);
    add(direct, own);
    if (isPartnerProfilePath(path)) {
      const [, , slug, product] = path.split("/");
      // Profilens produktsida ger bara det området, annars partnerns alla områden.
      const one = areaTags([product ?? ""]);
      add(indirect, one.length ? one : areaTags(ctx.partnerAreas?.get(ctx.partnerIdBySlug.get(slug) ?? slug)));
    }
    const isv = path.match(/^\/isv\/produkt\/([^/]+)\/$/)?.[1];
    if (isv) add(indirect, areaTags(ctx.isvProducts?.get(isv)));
    return own;
  });
  const list = (m: Map<string, number>) => [...m].map(([tag, views]) => ({ tag, views })).sort((a, b) => b.views - a.views || a.tag.localeCompare(b.tag));
  return { direct: list(direct), indirect: list(indirect), page_tags };
}

export function scoreVisits(rules: PageStageRule[], visits: SignalVisit[], ctx: SignalContext): SignalResult {
  const now = (ctx.now ?? new Date()).getTime();
  const recent = (t: number | null) => t !== null && t >= now - 30 * DAY && t <= now + DAY;
  const events = visits.map((v, index) => {
    const path = normalizeStagePath(v.path);
    const parsed = v.ts ? Date.parse(v.ts) : NaN;
    const t = Number.isFinite(parsed) ? parsed : null;
    return { index, raw: v.path, path, stage: stageForPath(rules, v.path), t, day: t === null ? "utan-tid" : new Date(t).toISOString().slice(0, 10), points: 0 };
  });
  // Tidsordning, så att första visningen är den som räknas. Visningar utan tid behåller inbördes ordning.
  const ordered = [...events].sort((a, b) => (a.t ?? -Infinity) - (b.t ?? -Infinity) || a.index - b.index);

  const seen = new Set<string>();
  const cases = new Map<string, { id: string; t: number }[]>(); // per partner_id: första tidsatta visningen per kundcase
  const caseIds = new Map<string, Set<string>>(); // per partner_id: lästa kundcase, även utan tid
  const profiles = new Map<string, number[]>(); // per partnernyckel: tidpunkter för profilbesök
  const profileCount = new Map<string, number>();
  const slugOf = (key: string) => ctx.partnerSlugById.get(key) ?? key;

  for (const e of ordered) {
    if (!BUYER.has(e.stage)) continue; // neutral, partner, partneradmin, intern och omärkt ger 0 och räknas inte som köparintresse
    const post = e.path.match(/^\/partnernytt\/artikel\/([^/]+)\/$/)?.[1];
    const profile = e.path.match(/^\/(?:partner|basic)\/([^/]+)\//)?.[1];
    if (post) {
      const meta = ctx.posts.get(post);
      const isCase = !!meta && meta.content_type === "kundcase" && !!meta.partner_id;
      if (isCase && e.t !== null) {
        const list = cases.get(meta.partner_id!) ?? [];
        if (!list.some((c) => c.id === post)) list.push({ id: post, t: e.t });
        cases.set(meta.partner_id!, list);
      }
      if (seen.has(`post:${post}`)) continue;
      seen.add(`post:${post}`);
      if (isCase) caseIds.set(meta.partner_id!, (caseIds.get(meta.partner_id!) ?? new Set()).add(post));
      e.points = isCase && meta.product_tags.length ? SIGNAL_POINTS.caseWithProduct : SIGNAL_POINTS.news;
      continue;
    }
    if (profile) {
      const key = ctx.partnerIdBySlug.get(profile) ?? profile;
      if (seen.has(`profile:${key}|${e.day}`)) continue;
      seen.add(`profile:${key}|${e.day}`);
      profileCount.set(key, (profileCount.get(key) ?? 0) + 1);
      if (e.t !== null) profiles.set(key, [...(profiles.get(key) ?? []), e.t]);
      e.points = SIGNAL_POINTS.profile;
      continue;
    }
    if (seen.has(`${e.path}|${e.day}`)) continue;
    seen.add(`${e.path}|${e.day}`);
    if (e.path.startsWith("/partnernytt/")) e.points = e.path === "/partnernytt/" ? SIGNAL_POINTS.newsOverview : SIGNAL_POINTS.news;
    else if (e.path.startsWith("/isv/produkt/")) e.points = SIGNAL_POINTS.profile;
    else if (e.stage === "1") e.points = SIGNAL_POINTS.stage1;
    else if (e.stage === "4" || e.stage === "5") e.points = SIGNAL_POINTS.productPage;
  }

  // Mönsterbonus: kräver tidpunkter och ges en gång per partner (två kundcase: en gång per 30-dagarsperiod).
  const bonuses: { points: number; t: number }[] = [];
  for (const [partnerId, list] of cases) {
    list.sort((a, b) => a.t - b.t);
    for (let i = 0; i < list.length; ) {
      const end = list[i].t + 30 * DAY;
      const second = list.find((c, j) => j > i && c.t <= end);
      if (!second) { i++; continue; }
      bonuses.push({ points: SIGNAL_POINTS.twoCasesSamePartner, t: second.t });
      while (i < list.length && list[i].t <= end) i++;
    }
    const visit = (profiles.get(partnerId) ?? []).find((p) => list.some((c) => p > c.t && p - c.t <= 7 * DAY));
    if (visit !== undefined) bonuses.push({ points: SIGNAL_POINTS.caseThenProfile, t: visit });
  }

  const scored = events.filter((e) => e.points > 0);
  const signalTimes = [...scored.map((e) => e.t), ...bonuses.map((b) => b.t)].filter((t): t is number => t !== null);
  const partnerKeys = new Set([...caseIds.keys(), ...profileCount.keys()]);
  const buyer = events.map((e) => Number(e.stage)).filter((n) => n >= 1 && n <= 7);
  const interest = productInterest(rules, visits, ctx);
  const existingCustomer = visits.some((v) => existingCustomerContextForPath(rules, v.path));
  return {
    pages: events.map((e) => ({ path: e.raw, stage: e.stage, stage_label: PAGE_STAGE_NAMES[e.stage], points: e.points, tags: interest.page_tags[e.index] })),
    highest_buyer_stage: buyer.length ? String(Math.max(...buyer)) : null,
    existing_customer_signal: existingCustomer,
    has_existing_customer_pages: existingCustomer,
    observed: {
      visit_days: new Set(events.filter((e) => e.t !== null).map((e) => e.day)).size,
      last_signal_at: signalTimes.length ? new Date(Math.max(...signalTimes)).toISOString() : null,
      partner_interest: [...partnerKeys]
        .map((key) => ({ partner_slug: slugOf(key), kundcase: caseIds.get(key)?.size ?? 0, profile_visits: profileCount.get(key) ?? 0 }))
        .sort((a, b) => b.kundcase + b.profile_visits - (a.kundcase + a.profile_visits) || a.partner_slug.localeCompare(b.partner_slug)),
    },
    assessed: {
      signal_score: scored.reduce((s, e) => s + e.points, 0) + bonuses.reduce((s, b) => s + b.points, 0),
      signal_score_30d: scored.filter((e) => recent(e.t)).reduce((s, e) => s + e.points, 0) + bonuses.filter((b) => recent(b.t)).reduce((s, b) => s + b.points, 0),
      product_interest_direct: interest.direct,
      product_interest_indirect: interest.indirect,
    },
    product_interest: interest.direct,
    product_interest_direct: interest.direct,
    product_interest_indirect: interest.indirect,
  };
}
