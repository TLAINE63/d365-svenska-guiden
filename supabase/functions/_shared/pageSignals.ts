// Signalpoäng för en följd sidvisningar (Etapp 1 Del G som grund, instruktion 1.3 Leverans B för Partnernytt).
// Sidans stadium är inte bolagets stadium: enstaka visningar väger lätt, mönster väger tyngre.
// Ren funktion utan lagring; används av classify-pages. Samma sökväg räknas högst en gång per dag,
// samma inlägg i Partnernytt högst en gång totalt, och mönsterbonus kräver tidpunkt.
import { EXCLUDED_BUYER_STAGES, existingCustomerContextForPath, normalizeStagePath, PAGE_STAGE_NAMES, stageForPath, type PageStage, type PageStageRule } from "./pageStage.ts";
import { areaTags, isPartnerProfilePath, tagsForPath, type PageTag, type PageTagRule } from "./pageTags.ts";
import { partnerNewsContentType, type PartnerNewsContentType } from "./partnerNewsContentType.ts";
import { activityForPath, CONTACT_EVENT_TYPES, isLegacyResultPage, type BuyerActivity, type BuyerEventType } from "./buyerEvents.ts";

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
  /** Poäng som ersätter startvärdena (redigeras i admin). */
  points?: Partial<SignalPoints>;
  /** Aktualitetsviktning som ersätter startvärdena (redigeras i admin). */
  recency?: RecencyBand[];
  /** Aktivitetsadresser räknas som genomförda aktiviteter först från detta datum (ÅÅÅÅ-MM-DD). */
  completionSince?: string;
}

/** Startvärden (Etapp 1 Del G.2 och Partnernytt 1.3). Stadier utan egen rad ger 0, t.ex. partnerlistor i stadium 6. */
export const SIGNAL_POINTS = {
  stage1: 1,
  stage2or3: 2,
  productPage: 2, // stadium 4–5
  repeatProductInterest: 3, // samma produkttagg en annan dag, en gång per tagg
  stage7: 4, // sidvisning i stadium 7 utan genomförd aktivitet
  profile: 4, // partnerprofil eller ISV-profil
  toolStarted: 4,
  partnerCompare: 6,
  calcCompleted: 8, // kalkyl, ROI eller matchningstest
  bookingClick: 8,
  analysisCompleted: 10, // behovsanalys, kravspec, beslutsmognad, Systemkollen eller befintlig kund-diagnos
  kravspecDownloaded: 10,
  planSaved: 10,
  shortlistCreated: 12,
  resultSent: 15,
  formSubmitted: 20, // förfrågan, second opinion eller kontaktformulär
  newsOverview: 1,
  news: 1,
  caseWithProduct: 2,
  twoCasesSamePartner: 3,
  caseThenProfile: 4,
};
export type SignalPoints = typeof SIGNAL_POINTS;
export const SIGNAL_POINT_KEYS = Object.keys(SIGNAL_POINTS) as (keyof SignalPoints)[];

/** Aktualitetsviktning (G.3): andel av poängen som räknas när signalen är högst max_days gammal. Äldre ger 0. */
export interface RecencyBand { max_days: number; weight: number }
export const RECENCY_BANDS: RecencyBand[] = [
  { max_days: 7, weight: 1 }, { max_days: 14, weight: 0.75 }, { max_days: 30, weight: 0.5 }, { max_days: 60, weight: 0.25 }, { max_days: 90, weight: 0.1 },
];
/** Vikt för en signal som är `ageDays` dagar gammal. Okänd tidpunkt ger 0. */
export function recencyWeight(ageDays: number | null, bands: RecencyBand[] = RECENCY_BANDS): number {
  if (ageDays === null) return 0;
  const age = Math.max(0, ageDays);
  for (const b of [...bands].sort((x, y) => x.max_days - y.max_days)) if (age <= b.max_days) return b.weight;
  return 0;
}

/** Från detta datum räknas aktivitetsadresser som genomförda aktiviteter. Äldre visningar av samma adresser var vanliga sidor. */
export const COMPLETION_TRACKING_SINCE = "2026-12-04";

/** Poäng för en aktivitet efter händelsetyp och verktygets grupp. */
export function activityPoints(a: Pick<BuyerActivity, "event_type" | "kind">, pts: SignalPoints = SIGNAL_POINTS): number {
  switch (a.event_type) {
    case "tool_started": return pts.toolStarted;
    case "tool_completed": return a.kind === "calc" ? pts.calcCompleted : pts.analysisCompleted;
    case "partner_compare": return pts.partnerCompare;
    case "booking_click": return pts.bookingClick;
    case "kravspec_downloaded": return pts.kravspecDownloaded;
    case "plan_saved": return pts.planSaved;
    case "shortlist_created": return pts.shortlistCreated;
    case "send_result_submitted": return pts.resultSent;
    case "request_submitted": case "second_opinion_submitted": case "contact_submitted": return pts.formSubmitted;
    default: return 0;
  }
}

/** Aktivitetens stadium: regeln för aktivitetsadressen, annars verktygets huvudsida. */
export function activityStage(rules: PageStageRule[], a: Pick<BuyerActivity, "path" | "base">): PageStage {
  const own = stageForPath(rules, a.path);
  return own === "omarkt" ? stageForPath(rules, a.base) : own;
}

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
  pages: { path: string; stage: PageStage; stage_label: string; existing_customer_context: boolean; points: number; tags: PageTag[] }[];
  highest_buyer_stage: string | null;
  /** Någon besökt sida vänder sig till befintliga kunder. Ett besöksmönster, inte bekräftad kundstatus. */
  existing_customer_signal: boolean;
  /** Äldre namn på existing_customer_signal. */
  has_existing_customer_pages: boolean;
  observed: {
    pages: { path: string; stage: PageStage; stage_label: string; ts: string | null }[];
    started_activities: ObservedActivity[];
    completed_activities: ObservedActivity[];
    contact_activities: ObservedActivity[];
    visit_days: number;
    last_signal_at: string | null;
    existing_customer_signal: boolean;
    product_interest_direct: TagViews[];
    product_interest_indirect: TagViews[];
    partner_interest: PartnerInterest[];
  };
  /** Preliminär bedömning. Slutlig bedömning av beslutsmognad görs i CRM. */
  indicated: {
    indicated_stage: string | null;
    stage_confidence: StageConfidence | null;
    signal_score: number;
    signal_score_weighted: number;
    has_contact_signal: boolean;
  };
  /** Alias för indicated.indicated_stage och indicated.stage_confidence. */
  assessed_stage: string | null;
  confidence: StageConfidence | null;
  signal_score: number;
  signal_score_weighted: number;
  last_signal_at: string | null;
  completion_tracking_since: string;
  assessed: {
    signal_score: number;
    signal_score_30d: number;
    signal_score_weighted: number;
    assessed_stage: string | null;
    confidence: StageConfidence | null;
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

export type StageConfidence = "låg" | "medel" | "hög";
export interface ObservedActivity { tool: string; event_type: BuyerEventType; path: string; ts: string | null }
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
  const pts: SignalPoints = { ...SIGNAL_POINTS, ...(ctx.points ?? {}) };
  const bands = ctx.recency?.length ? ctx.recency : RECENCY_BANDS;
  const since = ctx.completionSince ?? COMPLETION_TRACKING_SINCE;
  const sinceT = Date.parse(`${since}T00:00:00Z`);
  const recent = (t: number | null) => t !== null && t >= now - 30 * DAY && t <= now + DAY;
  const weight = (t: number | null) => recencyWeight(t === null ? null : Math.floor((now - t) / DAY), bands);
  const events = visits.map((v, index) => {
    const path = normalizeStagePath(v.path);
    const parsed = v.ts ? Date.parse(v.ts) : NaN;
    const t = Number.isFinite(parsed) ? parsed : null;
    // Resultatadresser som fanns som vanliga sidor före etapp 1 räknas som genomförd aktivitet bara med känd
    // tidpunkt från och med aktiveringsdatumet. Övriga aktivitetsadresser är nya och räknas alltid.
    const found = activityForPath(v.path);
    const activity = found && (!isLegacyResultPage(found) || (t !== null && t >= sinceT)) ? found : null;
    const stage = activity ? activityStage(rules, activity) : stageForPath(rules, v.path);
    return { index, raw: v.path, path, stage, activity, t, day: t === null ? "utan-tid" : new Date(t).toISOString().slice(0, 10), points: 0 };
  });
  // Tidsordning, så att första visningen är den som räknas. Visningar utan tid behåller inbördes ordning.
  const ordered = [...events].sort((a, b) => (a.t ?? -Infinity) - (b.t ?? -Infinity) || a.index - b.index);

  const seen = new Set<string>();
  const cases = new Map<string, { id: string; t: number }[]>(); // per partner_id: första tidsatta visningen per kundcase
  const caseIds = new Map<string, Set<string>>(); // per partner_id: lästa kundcase, även utan tid
  const profiles = new Map<string, number[]>(); // per partnernyckel: tidpunkter för profilbesök
  const profileCount = new Map<string, number>();
  const slugOf = (key: string) => ctx.partnerSlugById.get(key) ?? key;
  const tagDays = new Map<string, Set<string>>(); // per produkttagg: dagar med direkt intresse
  const bonuses: { points: number; t: number }[] = [];
  const stageDays = new Map<string, Set<string>>(); // per stadium: dagar med sidvisning (utan aktiviteter)
  const stageActivity = new Set<string>(); // stadier med genomförd aktivitet eller kontaktaktivitet
  const observedActs: (ObservedActivity & { contact: boolean; started: boolean })[] = [];

  for (const e of ordered) {
    if (e.activity) {
      const a = e.activity;
      if (seen.has(`${e.path}|${e.day}`)) continue;
      seen.add(`${e.path}|${e.day}`);
      e.points = activityPoints(a, pts);
      const contact = CONTACT_EVENT_TYPES.includes(a.event_type);
      const started = a.event_type === "tool_started";
      observedActs.push({ tool: a.tool, event_type: a.event_type, path: a.path, ts: e.t === null ? null : new Date(e.t).toISOString(), contact, started });
      if (!started && BUYER.has(e.stage)) stageActivity.add(e.stage);
      continue;
    }
    if (!BUYER.has(e.stage)) continue; // neutral, partner, partneradmin, intern och omärkt ger 0 och räknas inte som köparintresse
    if (e.t !== null) stageDays.set(e.stage, (stageDays.get(e.stage) ?? new Set()).add(e.day));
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
      e.points = isCase && meta.product_tags.length ? pts.caseWithProduct : pts.news;
      continue;
    }
    if (profile) {
      const key = ctx.partnerIdBySlug.get(profile) ?? profile;
      if (seen.has(`profile:${key}|${e.day}`)) continue;
      seen.add(`profile:${key}|${e.day}`);
      profileCount.set(key, (profileCount.get(key) ?? 0) + 1);
      if (e.t !== null) profiles.set(key, [...(profiles.get(key) ?? []), e.t]);
      e.points = pts.profile;
      continue;
    }
    if (seen.has(`${e.path}|${e.day}`)) continue;
    seen.add(`${e.path}|${e.day}`);
    // Återkommande direkt produktintresse: samma tagg en annan dag ger bonus en gång per tagg. Kräver tidpunkt.
    if (e.t !== null) {
      for (const tag of tagsForPath(ctx.tagRules ?? [], e.path)) {
        const days = tagDays.get(tag) ?? new Set<string>();
        if (days.size === 1 && !days.has(e.day)) bonuses.push({ points: pts.repeatProductInterest, t: e.t });
        tagDays.set(tag, days.add(e.day));
      }
    }
    if (e.path.startsWith("/partnernytt/")) e.points = e.path === "/partnernytt/" ? pts.newsOverview : pts.news;
    else if (e.path.startsWith("/isv/produkt/")) e.points = pts.profile;
    else if (e.stage === "1") e.points = pts.stage1;
    else if (e.stage === "2" || e.stage === "3") e.points = pts.stage2or3;
    else if (e.stage === "4" || e.stage === "5") e.points = pts.productPage;
    else if (e.stage === "7") e.points = pts.stage7;
  }

  // Mönsterbonus: kräver tidpunkter och ges en gång per partner (två kundcase: en gång per 30-dagarsperiod).
  for (const [partnerId, list] of cases) {
    list.sort((a, b) => a.t - b.t);
    for (let i = 0; i < list.length; ) {
      const end = list[i].t + 30 * DAY;
      const second = list.find((c, j) => j > i && c.t <= end);
      if (!second) { i++; continue; }
      bonuses.push({ points: pts.twoCasesSamePartner, t: second.t });
      while (i < list.length && list[i].t <= end) i++;
    }
    const visit = (profiles.get(partnerId) ?? []).find((p) => list.some((c) => p > c.t && p - c.t <= 7 * DAY));
    if (visit !== undefined) bonuses.push({ points: pts.caseThenProfile, t: visit });
  }

  const scored = events.filter((e) => e.points > 0);
  const signalTimes = [...scored.map((e) => e.t), ...bonuses.map((b) => b.t)].filter((t): t is number => t !== null);
  const partnerKeys = new Set([...caseIds.keys(), ...profileCount.keys()]);
  const buyer = events.map((e) => Number(e.stage)).filter((n) => n >= 1 && n <= 7);
  const interest = productInterest(rules, visits, ctx);
  const existingCustomer = visits.some((v) => existingCustomerContextForPath(rules, v.path));

  // Indikerat stadium: högsta stadium med en genomförd aktivitet eller sidvisningar under minst två dagar.
  // Många visningar i ett lägre stadium, eller en enda dag i ett högre, flyttar inte upp bolaget.
  const supported = [...BUYER].filter((st) => stageActivity.has(st) || (stageDays.get(st)?.size ?? 0) >= 2).map(Number);
  const highest = buyer.length ? String(Math.max(...buyer)) : null;
  const indicatedStage = supported.length ? String(Math.max(...supported)) : highest;
  const confidence: StageConfidence | null = !indicatedStage ? null
    : stageActivity.has(indicatedStage) ? "hög"
    : (stageDays.get(indicatedStage)?.size ?? 0) >= 2 ? "medel" : "låg";

  const score = scored.reduce((s, e) => s + e.points, 0) + bonuses.reduce((s, b) => s + b.points, 0);
  const weighted = Math.round((scored.reduce((s, e) => s + e.points * weight(e.t), 0) + bonuses.reduce((s, b) => s + b.points * weight(b.t), 0)) * 100) / 100;
  const lastSignalAt = signalTimes.length ? new Date(Math.max(...signalTimes)).toISOString() : null;
  const strip = (list: typeof observedActs): ObservedActivity[] => list.map(({ tool, event_type, path, ts }) => ({ tool, event_type, path, ts }));
  const contactActs = strip(observedActs.filter((a) => a.contact));
  return {
    pages: events.map((e) => ({ path: e.raw, stage: e.stage, stage_label: PAGE_STAGE_NAMES[e.stage], existing_customer_context: existingCustomerContextForPath(rules, e.raw), points: e.points, tags: interest.page_tags[e.index] })),
    highest_buyer_stage: highest,
    existing_customer_signal: existingCustomer,
    has_existing_customer_pages: existingCustomer,
    observed: {
      pages: events.map((e) => ({ path: e.raw, stage: e.stage, stage_label: PAGE_STAGE_NAMES[e.stage], ts: e.t === null ? null : new Date(e.t).toISOString() })),
      started_activities: strip(observedActs.filter((a) => a.started)),
      completed_activities: strip(observedActs.filter((a) => !a.started && !a.contact)),
      contact_activities: contactActs,
      visit_days: new Set(events.filter((e) => e.t !== null).map((e) => e.day)).size,
      last_signal_at: lastSignalAt,
      existing_customer_signal: existingCustomer,
      product_interest_direct: interest.direct,
      product_interest_indirect: interest.indirect,
      partner_interest: [...partnerKeys]
        .map((key) => ({ partner_slug: slugOf(key), kundcase: caseIds.get(key)?.size ?? 0, profile_visits: profileCount.get(key) ?? 0 }))
        .sort((a, b) => b.kundcase + b.profile_visits - (a.kundcase + a.profile_visits) || a.partner_slug.localeCompare(b.partner_slug)),
    },
    indicated: {
      indicated_stage: indicatedStage,
      stage_confidence: confidence,
      signal_score: score,
      signal_score_weighted: weighted,
      has_contact_signal: contactActs.length > 0,
    },
    assessed_stage: indicatedStage,
    confidence,
    signal_score: score,
    signal_score_weighted: weighted,
    last_signal_at: lastSignalAt,
    completion_tracking_since: since,
    assessed: {
      signal_score: score,
      signal_score_30d: scored.filter((e) => recent(e.t)).reduce((s, e) => s + e.points, 0) + bonuses.filter((b) => recent(b.t)).reduce((s, b) => s + b.points, 0),
      signal_score_weighted: weighted,
      assessed_stage: indicatedStage,
      confidence,
      product_interest_direct: interest.direct,
      product_interest_indirect: interest.indirect,
    },
    product_interest: interest.direct,
    product_interest_direct: interest.direct,
    product_interest_indirect: interest.indirect,
  };
}
