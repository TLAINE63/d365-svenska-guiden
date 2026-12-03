// Signalpoäng för en följd sidvisningar (Etapp 1 Del G som grund, instruktion 1.3 Leverans B för Partnernytt).
// Sidans stadium är inte bolagets stadium: enstaka visningar väger lätt, mönster väger tyngre.
// Ren funktion utan lagring; används av classify-pages. Samma sökväg räknas högst en gång per dag,
// samma inlägg i Partnernytt högst en gång totalt, och mönsterbonus kräver tidpunkt.
import { existingCustomerContextForPath, normalizeStagePath, PAGE_STAGE_NAMES, stageForPath, type PageStage, type PageStageRule } from "./pageStage.ts";
import { partnerNewsContentType, type PartnerNewsContentType } from "./partnerNewsContentType.ts";

export interface SignalVisit { path: string; ts?: string | null }
export interface NewsMeta { partner_id: string | null; content_type: PartnerNewsContentType; product_tags: string[] }
export interface SignalContext {
  /** Publicerade inlägg i Partnernytt, nyckel = inläggets id (content_id) i gemener. */
  posts: Map<string, NewsMeta>;
  partnerIdBySlug: Map<string, string>;
  partnerSlugById: Map<string, string>;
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
  pages: { path: string; stage: PageStage; stage_label: string; points: number }[];
  highest_buyer_stage: string | null;
  /** Någon besökt sida vänder sig till befintliga kunder. Ett besöksmönster, inte bekräftad kundstatus. */
  existing_customer_signal: boolean;
  /** Äldre namn på existing_customer_signal. */
  has_existing_customer_pages: boolean;
  observed: { visit_days: number; last_signal_at: string | null; partner_interest: PartnerInterest[] };
  assessed: {
    signal_score: number;
    signal_score_30d: number;
    /** Från produkttaggar på sidregler (Etapp 1 Del E). Tom tills de taggarna finns. */
    product_interest_direct: { tag: string; views: number }[];
    /** Från produkttaggar på lästa inlägg i Partnernytt. */
    product_interest_indirect: { tag: string; views: number }[];
  };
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
  const tags = new Map<string, number>();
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
      for (const tag of meta?.product_tags ?? []) tags.set(tag, (tags.get(tag) ?? 0) + 1);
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
  const interest = (m: Map<string, number>) => [...m].map(([tag, views]) => ({ tag, views })).sort((a, b) => b.views - a.views || a.tag.localeCompare(b.tag));
  const existingCustomer = visits.some((v) => existingCustomerContextForPath(rules, v.path));
  return {
    pages: events.map((e) => ({ path: e.raw, stage: e.stage, stage_label: PAGE_STAGE_NAMES[e.stage], points: e.points })),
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
      product_interest_direct: [],
      product_interest_indirect: interest(tags),
    },
  };
}
