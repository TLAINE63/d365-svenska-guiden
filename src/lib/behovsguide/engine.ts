// Behovsguiden 2.3: skärmflöde och rekommendation. Ren och deterministisk: samma svar och regler ger samma resultat.
// Tre sorters data hålls isär (Del 5): uppgivet av besökaren (stated_), härlett av guiden (engine_) och observerat
// beteende, som aldrig blandas in här.
import {
  AI_USES, AREA_LABEL, AVGRANSA, COMPANIES, CRM_AREAS, DEEP, EMPLOYEES, ERP_AREAS, G1, G2, IN_MIND, INDUSTRIES, PHASE, PRODUCT_FULL, PRODUCT_LABEL, PRODUCT_PATH,
  PROBLEMS, SCOPE_CRM, SCOPE_ERP, SYS_CRM, SYS_ERP, SYS_SERVICE, TIMELINE, U1, USERS, VET_INTE, WHY, labelOf, labelsOf,
  type Answers, type Area, type DeepQuestion, type ProductId,
} from "./config";
import { DEFAULT_RULES, type GuideRules } from "./rules";

const one = (a: Answers, id: string): string | undefined => a[id]?.[0];
const many = (a: Answers, id: string): string[] => a[id] ?? [];
const has = (a: Answers, id: string, v: string) => many(a, id).includes(v);
const uniq = <T,>(list: T[]) => [...new Set(list)];
const lower = (s: string) => (s ? s.charAt(0).toLowerCase() + s.slice(1) : s);
const list = (items: string[]) => (items.length <= 1 ? items.join("") : `${items.slice(0, -1).join(", ")} och ${items[items.length - 1]}`);

// ── Skärmar (nivå 1) ───────────────────────────────────────────────────────────────────────────
export type S2Variant = "2A" | "2B" | "2AB" | "2C" | "2D" | "2E";
export type ScreenId = "s1" | "s2" | "s3" | "s4" | "s5" | "s6";
export interface Screen { id: ScreenId; step: string; title: string }

export function s2Variant(a: Answers): S2Variant | null {
  const g1 = one(a, "g1"), g2 = one(a, "g2");
  if (g1 === "utveckla") return "2D";
  if (g2 === "ai") return "2E";
  if (g1 === "problem" || g1 === "utforska" || g2 === "omrade" || g2 === VET_INTE) return "2C";
  if (g2 === "erp") return "2A";
  if (g2 === "crm") return "2B";
  if (g2 === "bada") return "2AB";
  return null;
}

/** AI-flaggan: AI är huvudämne, ett valt problem eller en orsak. Då ingår AI i fördjupningen och i resultatet. */
export function aiFlag(a: Answers): boolean {
  return one(a, "g2") === "ai" || has(a, "problems", "ai_borja") || has(a, "why", "ai");
}

const areasFrom = (opts: { id: string; areas?: Area[] }[], ids: string[]) => ids.flatMap((id) => opts.find((o) => o.id === id)?.areas ?? []);

/** Valda verksamhetsområden i den ordning de valdes. */
export function areasOf(a: Answers): Area[] {
  const v = s2Variant(a);
  const erp = () => (has(a, "erpScope", AVGRANSA) ? (["ekonomi"] as Area[]) : areasFrom(SCOPE_ERP, many(a, "erpScope")));
  const crm = () => (has(a, "crmScope", AVGRANSA) ? (["salj"] as Area[]) : areasFrom(SCOPE_CRM, many(a, "crmScope")));
  const base: Area[] =
    v === "2A" ? erp() : v === "2B" ? crm() : v === "2AB" ? [...erp(), ...crm()]
    : v === "2C" ? areasFrom(PROBLEMS, many(a, "problems"))
    : v === "2D" ? areasFrom([...SCOPE_ERP, ...SCOPE_CRM], many(a, "u2"))
    : v === "2E" ? ["ai"] : [];
  return uniq(base);
}

/** Omfattning som behöver kartläggas: "Hela verksamheten", "Hela kundresan" eller hjälp att avgränsa. */
export function scopeToMap(a: Answers): string[] {
  const out: string[] = [];
  const v = s2Variant(a);
  if (v === "2A" || v === "2AB") {
    if (has(a, "erpScope", "hela") || has(a, "erpScope", AVGRANSA)) out.push(...(["inkop_order", "lager"] as Area[]).filter((x) => !areasOf(a).includes(x)).map((x) => AREA_LABEL[x]));
  }
  if (v === "2B" || v === "2AB") {
    if (has(a, "crmScope", "hela_kundresan") || has(a, "crmScope", AVGRANSA)) out.push(...(["marknad", "kundservice"] as Area[]).filter((x) => !areasOf(a).includes(x)).map((x) => AREA_LABEL[x]));
  }
  return uniq(out);
}

export type SysRow = "sysErp" | "sysCrm" | "sysService" | "sysProject";
/** Raderna på skärm 3. Ekonomi visas alltid; övriga när området är valt (för Utveckla utifrån vad det handlar om). */
export function sysRows(a: Answers): SysRow[] {
  const areas = areasOf(a);
  const g2 = one(a, "g2");
  if (s2Variant(a) === "2D") return g2 === "erp" ? ["sysErp"] : g2 === "crm" ? ["sysErp", "sysCrm", "sysService"] : ["sysErp", "sysCrm"];
  if (s2Variant(a) === "2E") return ["sysErp", "sysCrm"];
  const rows: SysRow[] = ["sysErp"];
  if (areas.some((x) => x === "salj" || x === "marknad")) rows.push("sysCrm");
  if (areas.some((x) => ["kundservice", "kontaktcenter", "faltservice", "service_eftermarknad"].includes(x))) rows.push("sysService");
  if (areas.includes("projekt")) rows.push("sysProject");
  return rows;
}

const STEP: Record<S2Variant, string> = { "2A": "skarm2A", "2B": "skarm2B", "2AB": "skarm2AB", "2C": "skarm2C", "2D": "skarm2D", "2E": "skarm2E" };

/** Skärmarna för de här svaren, högst sex. För Utveckla kommer nuläget före omfattningen; för AI ingår nuläget i skärm 2. */
export function screensFor(a: Answers): Screen[] {
  const v = s2Variant(a);
  const s1: Screen = { id: "s1", step: "skarm1", title: "Vad vill ni göra, och vad handlar det om?" };
  if (!v) return [s1];
  const s2: Screen = { id: "s2", step: STEP[v], title: v === "2C" ? "Vilka av de här problemen känner ni igen?" : v === "2D" ? "Vad vill ni utveckla?" : v === "2E" ? "Vad vill ni att AI ska hjälpa till med?" : "Vad ska ingå?" };
  const s3: Screen = { id: "s3", step: "skarm3", title: "Vad använder ni i dag?" };
  const s4: Screen = { id: "s4", step: "skarm4", title: "Vad är viktigast att börja med?" };
  const s5: Screen = { id: "s5", step: "skarm5", title: "Om er" };
  const s6: Screen = { id: "s6", step: "skarm6", title: "Varför nu, och var är ni i processen?" };
  const head = v === "2D" ? [s1, s3, s2] : v === "2E" ? [s1, s2] : [s1, s2, s3];
  return [...head, ...(priorityOptions(a).length >= 2 ? [s4] : []), s5, s6];
}

/** Områden att prioritera mellan på skärm 4. Integrationer är en fråga till partners, inget eget spår. */
export function priorityOptions(a: Answers): Area[] {
  return areasOf(a).filter((x) => x !== "integration");
}

export function screenComplete(a: Answers, id: ScreenId): boolean {
  const v = s2Variant(a);
  switch (id) {
    case "s1": return !!one(a, "g1") && !!one(a, "g2");
    case "s2":
      if (v === "2A") return many(a, "erpScope").length > 0;
      if (v === "2B") return many(a, "crmScope").length > 0;
      if (v === "2AB") return many(a, "erpScope").length > 0 && many(a, "crmScope").length > 0;
      if (v === "2C") return many(a, "problems").length > 0;
      if (v === "2D") return many(a, "u1").length > 0 && many(a, "u2").length > 0;
      if (v === "2E") return many(a, "aiUses").length > 0 && !!one(a, "sysErp");
      return false;
    case "s3": return !!one(a, "sysErp");
    case "s4": return !!one(a, "priority");
    case "s5": return ["industry", "employees", "users", "companies"].every((k) => !!one(a, k));
    case "s6": return many(a, "why").length > 0 && !!one(a, "phase") && (one(a, "phase") === "undersoker" || !!one(a, "timeline"));
  }
}

/** Index för första skärm som inte är besvarad; lika med antalet skärmar när nivå 1 är klar. */
export function firstOpenScreen(a: Answers): number {
  const screens = screensFor(a);
  const i = screens.findIndex((s) => !screenComplete(a, s.id));
  return i === -1 ? screens.length : i;
}
export const level1Done = (a: Answers) => !!s2Variant(a) && firstOpenScreen(a) === screensFor(a).length;

/** Tar bort svar som inte längre hör till vägen när skärm 1 ändras, så att gamla val inte påverkar resultatet. */
export function pruneAnswers(a: Answers): Answers {
  const v = s2Variant(a);
  const keep: Record<string, boolean> = {
    erpScope: v === "2A" || v === "2AB", crmScope: v === "2B" || v === "2AB", problems: v === "2C", u1: v === "2D", u2: v === "2D", aiUses: v === "2E",
  };
  const out = Object.fromEntries(Object.entries(a).filter(([k]) => keep[k] !== false));
  const prio = one(out, "priority");
  if (prio && prio !== "lika" && prio !== VET_INTE && !priorityOptions(out).includes(prio as Area)) delete out.priority;
  if (one(out, "phase") === "undersoker") delete out.timeline;
  return out;
}

// ── Bedömning ──────────────────────────────────────────────────────────────────────────────────
export type Strength = "stark" | "preliminar" | "osaker";
export const STRENGTH_LABEL: Record<Strength, string> = { stark: "Stark rekommendation", preliminar: "Preliminär rekommendation", osaker: "Osäker rekommendation" };
export type HeadlineKind = "product" | "develop" | "partner_review" | "modernize" | "not_now" | "ai" | "explore" | "unclear";
export interface Link { label: string; href?: string }
export interface Alternative { label: string; when: string; href?: string }
export interface Complement { label: string; reason: string; href?: string }
export interface AiSection { notMicrosoft: boolean; useCases: { use: string; suggestion: string }[]; mainMessage?: string; notes: string[]; partnerQuestions: string[]; links: Link[] }

export interface ErpVerdict { product: "bc" | "fscm" | "oklart"; count: number; reasons: string[] }

export interface GuideResult {
  kind: HeadlineKind;
  /** Rubriken för huvudspåret, t.ex. "Dynamics 365 Business Central" eller "Utveckla er nuvarande lösning". */
  title: string;
  mainArea: Area | null;
  mainProducts: ProductId[];
  message?: string;
  messageLinks: Link[];
  strength: Strength;
  strengthNote: string;
  why: string[];
  alternatives: Alternative[];
  inMindComment?: string;
  complements: Complement[];
  ai?: AiSection;
  scopeToMap: string[];
  openQuestions: string[];
  actionPlan: Link[];
  secondOpinion: boolean;
  existingCustomerConfirmed: boolean;
  aiFlag: boolean;
  deepDone: boolean;
  erp?: ErpVerdict;
}

export interface EvalEnv { /** Branscher (slug) som har branschlösningar i tilläggskatalogen. */ addonIndustries?: Set<string> }

const FSCM_SHORT = "Finance & Supply Chain Management";
const isD365Erp = (s?: string) => s === "bc" || s === "fscm";
const sysLabel = (a: Answers) => labelOf(SYS_ERP, one(a, "sysErp"));

/** 3.2: indikatorer för Finance & Supply Chain Management, med besökarens egna svar som skäl. */
export function erpVerdict(a: Answers, rules: GuideRules = DEFAULT_RULES): ErpVerdict {
  const reasons: string[] = [];
  const users = one(a, "users"), emp = one(a, "employees");
  if ((users && rules.fscm.userBands.includes(users)) || (emp && rules.fscm.employeeBands.includes(emp))) {
    reasons.push(users && rules.fscm.userBands.includes(users) ? `ni är ${labelOf(USERS, users).toLowerCase()} användare` : `ni är ${labelOf(EMPLOYEES, emp).toLowerCase()} anställda`);
  }
  if (one(a, "companies") === "lander_olika") reasons.push("ni har bolag i flera länder med olika arbetssätt eller regelverk");
  if (has(a, "a1", "koncern") && has(a, "a1", "valutor")) reasons.push("ekonomin behöver klara koncernredovisning, flera valutor och olika länders regler");
  if ((has(a, "a2", "automatiserat") || has(a, "a2", "3pl")) && has(a, "a2", "flera_lager")) reasons.push("ni har flera lager med automatisering eller extern logistikpartner");
  if (has(a, "a3", "recept") || (has(a, "a3", "flera_fabriker") && has(a, "a3", "planering"))) reasons.push(has(a, "a3", "recept") ? "ni har recept- och processtillverkning" : "ni har flera fabriker med planering av kapacitet och material");
  const sys = one(a, "sysErp");
  if (sys && rules.fscm.systems.includes(sys)) reasons.push(`ni använder ${sysLabel(a)} i dag`);
  let count = reasons.length;
  // Skiljefrågan A4 avgör ett oklart läge åt endera hållet.
  if (one(a, "a4") === "komplext") { count += 1; reasons.push("ni behöver ett system som klarar många bolag, länder och komplexa flöden"); }
  if (one(a, "a4") === "snabbt") count -= 1;
  const product = count <= rules.fscm.bcMax ? "bc" : count >= rules.fscm.fscmMin ? "fscm" : "oklart";
  return { product, count, reasons };
}

const moduleOf = (area: Area | null): DeepQuestion["module"] | null =>
  !area ? null : ERP_AREAS.includes(area) ? "erp" : area === "salj" || area === "marknad" ? "sales"
  : ["kundservice", "kontaktcenter", "faltservice", "service_eftermarknad"].includes(area) ? "service" : area === "projekt" ? "projekt" : area === "ai" ? "ai" : null;

/** Huvudspårets område: besökarens prioritering, annars den konfigurerade ordningen, annars första valda. */
export function mainAreaOf(a: Answers, rules: GuideRules = DEFAULT_RULES): Area | null {
  const areas = priorityOptions(a);
  const prio = one(a, "priority") as Area | undefined;
  if (prio && areas.includes(prio)) return prio;
  return rules.mainOrder.find((x) => areas.includes(x)) ?? areas[0] ?? null;
}

/**
 * Fördjupningens frågor (nivå 2): huvudspårets modul får alla sina frågor, övriga moduler bara sin första,
 * skiljefrågan A4 läggs till när 3.2 är oklar och AI1 när AI-flaggan är satt men AI inte är huvudspår.
 */
export function deepQuestions(a: Answers, rules: GuideRules = DEFAULT_RULES): DeepQuestion[] {
  const areas = areasOf(a);
  const main = moduleOf(mainAreaOf(a, rules));
  const kind = one(a, "g1") === "utveckla" ? developKind(a) : null;
  // Att utveckla det som finns eller se över partnern avgörs inte av produktfrågor.
  if (kind === "partner_review" || kind === "develop") return [];
  const ids: string[] = [];
  const full = (m: DeepQuestion["module"]) => main === m;
  const erpRelevant = areas.some((x) => ERP_AREAS.includes(x)) || one(a, "g2") === "erp" || one(a, "g2") === "bada";
  if (erpRelevant) {
    ids.push("a1");
    if (full("erp") || main === null) { if (areas.includes("lager")) ids.push("a2"); if (areas.includes("produktion")) ids.push("a3"); }
    // A4 ställs bara när bedömningen är oklar utan den.
    if (erpVerdict({ ...a, a4: [] }, rules).product === "oklart") ids.push("a4");
  }
  if (areas.some((x) => x === "salj" || x === "marknad")) ids.push("s1", ...(full("sales") ? ["s2", "s3"] : []));
  if (areas.some((x) => moduleOf(x) === "service")) {
    ids.push("v1");
    if (full("service")) { ids.push("v2"); if (areas.some((x) => x === "faltservice" || x === "service_eftermarknad")) ids.push("v3", "v3b"); }
  }
  if (areas.includes("projekt")) ids.push("p1", ...(full("projekt") ? ["p2"] : []));
  if (aiFlag(a)) {
    // AI1 har samma alternativ som skärm 2E och hoppas över när den redan är besvarad.
    if (!many(a, "aiUses").length) ids.push("ai1");
    if (main === "ai") ids.push("ai2", "ai3", "ai4");
  }
  return ids.map((id) => DEEP[id]);
}
/** Fördjupningens skärmar: högst två frågor per skärm och högst fem skärmar. */
export function deepScreens(a: Answers, rules: GuideRules = DEFAULT_RULES): DeepQuestion[][] {
  const qs = deepQuestions(a, rules).slice(0, 10);
  const out: DeepQuestion[][] = [];
  for (let i = 0; i < qs.length; i += 2) out.push(qs.slice(i, i + 2));
  return out;
}
export const deepDone = (a: Answers, rules: GuideRules = DEFAULT_RULES) => {
  const qs = deepQuestions(a, rules);
  return qs.length > 0 && qs.every((q) => many(a, q.id).length > 0);
};

type DevelopKind = "modernize" | "partner_review" | "develop" | null;
/** 3.4 Utveckla befintlig lösning: vad som blir huvudbudskap. */
export function developKind(a: Answers): DevelopKind {
  const sys = one(a, "sysErp");
  const d365 = isD365Erp(sys) || one(a, "sysCrm") === "d365" || one(a, "sysService") === "d365";
  if (has(a, "u1", "gammalt") && (sys === "nav" || sys === "ax")) return "modernize";
  if (has(a, "u1", "partnern")) return "partner_review";
  if (d365 && (has(a, "u1", "inte_fullt_ut") || has(a, "u1", "saknas"))) return "develop";
  return d365 ? "develop" : null;
}

const aiUses = (a: Answers) => (many(a, "aiUses").length ? many(a, "aiUses") : many(a, "ai1")).filter((x) => x !== VET_INTE);

function strengthOf(a: Answers, rules: GuideRules, main: DeepQuestion["module"] | null, erp: ErpVerdict | undefined): { strength: Strength; note: string } {
  // Frågor där "Vet inte" finns som svar; "Vi behöver hjälp att avgränsa" räknas på samma sätt.
  const unsureIds = ["g2", "erpScope", "crmScope", "problems", "aiUses", "u1", "sysErp", "sysCrm", "sysService", "sysProject", "priority", "users", "companies", "timeline", ...Object.keys(DEEP)];
  const answered = unsureIds.filter((id) => many(a, id).length > 0);
  const unsure = answered.filter((id) => many(a, id).some((v) => v === VET_INTE || v === AVGRANSA));
  const done = deepDone(a, rules);
  const erpUnclearAfterDeep = !!erp && erp.product === "oklart" && many(a, "a4").length > 0;
  if (answered.length > 0 && unsure.length / answered.length > rules.strength.unsureShare) return { strength: "osaker", note: "Bedömningen bygger på få säkra svar. Flera frågor är besvarade med Vet inte." };
  if (erpUnclearAfterDeep) return { strength: "osaker", note: "Svaren pekar åt båda hållen mellan Business Central och Finance & Supply Chain Management." };
  if (!done) return { strength: "preliminar", note: "Bedömningen bygger på era svar om nuläge, storlek och omfattning. Fördjupningen gör den säkrare." };
  const mainQs = deepQuestions(a, rules).filter((q) => q.module === main);
  const sure = mainQs.filter((q) => many(a, q.id).length > 0 && !has(a, q.id, VET_INTE));
  const need = Math.min(rules.strength.strongMinAnswers, mainQs.length);
  if (mainQs.length > 0 && sure.length >= need && sure.length === mainQs.length && erp?.product !== "oklart") return { strength: "stark", note: "Bedömningen bygger på era svar i både första delen och fördjupningen." };
  return { strength: "preliminar", note: "Fördjupningen är gjord, men några av huvudspårets frågor saknar säkra svar." };
}

const HREF = {
  beslutsmognad: "/beslutsmognad/", upphandling: "/upphandlingsguiden/", kostnad: "/kostnad/", kravspec: "/kravspecifikation/", partners: "/valjdynamics365partner/",
  jamforPartners: "/jamfor-partners/", secondOpinion: "/second-opinion/", bytaPartner: "/guider/byta-dynamics-partner/", optimera: "/guider/optimera-dynamics-365/",
  nav: "/nav-till-business-central/", aiReadiness: "/ai-readiness/", aiKunskap: "/kunskapscenter/copilot/", tillagg: "/kunskapscenter/dynamics-365-tillagg/",
  aiPartners: "/dynamics-365-ai-copilot-partners-sverige/",
};
export const GUIDE_LINKS = HREF;

function actionPlan(a: Answers, kind: HeadlineKind, mainIsErp: boolean, mainIsAi: boolean): Link[] {
  const phase = one(a, "phase"), sys = one(a, "sysErp");
  let plan: Link[];
  if (kind === "develop") plan = [{ label: "Gå igenom vad som används och inte", href: HREF.optimera }, { label: "Ta en second opinion på lösning och förvaltning", href: HREF.secondOpinion }, { label: "Prioritera förbättringarna" }];
  else if (kind === "partner_review") plan = [{ label: "Dokumentera vad som inte fungerar" }, { label: "Ta en second opinion", href: HREF.secondOpinion }, { label: "Jämför alternativa partners", href: HREF.bytaPartner }];
  else if (mainIsAi) plan = [{ label: "Gör AI Readiness", href: HREF.aiReadiness }, { label: "Välj ett eller två avgränsade användningsfall" }, { label: "Kontrollera underlag och behörigheter" }, { label: "Gör en pilot med en partner som har AI-erfarenhet och följ upp kostnaden", href: HREF.aiPartners }];
  else if (phase === "offerter") plan = [{ label: "Jämför offerterna på samma underlag" }, { label: "Granska offert och avtal innan ni skriver på (second opinion)", href: HREF.secondOpinion }, { label: "Ring referenser" }];
  else if (phase === "jamfor_losningar" || phase === "jamfor_partners") plan = [{ label: "Gör kravspecifikationen klar", href: HREF.kravspec }, { label: "Jämför två till tre partners", href: HREF.jamforPartners }, { label: "Be om demo med era egna processer" }, { label: "Ring referenser" }];
  else if (kind === "modernize" || (mainIsErp && (sys === "nav" || sys === "ax"))) plan = [{ label: "Kartlägg anpassningar och integrationer i nuvarande system", href: sys === "nav" ? HREF.nav : undefined }, { label: "Gör en preliminär kostnadskalkyl", href: HREF.kostnad }, { label: "Ta fram ett kravunderlag", href: HREF.kravspec }, { label: "Identifiera partners med migreringserfarenhet", href: HREF.partners }];
  else plan = [{ label: "Bli överens om vad som ska bli bättre (Beslutsmognad)", href: HREF.beslutsmognad }, { label: "Gör en preliminär kostnadskalkyl", href: HREF.kostnad }, { label: "Ta fram ett första kravunderlag", href: HREF.kravspec }, { label: "Identifiera partners med erfarenhet av er bransch", href: HREF.partners }];
  if (aiFlag(a) && (one(a, "ai4") === "nej" || one(a, "ai4") === VET_INTE)) plan = [{ label: "Ta fram riktlinjer för AI-användning" }, ...plan];
  if (aiFlag(a) && !mainIsAi) plan = [...plan, { label: "Välj ett första användningsfall för AI när grundlösningen är på plats", href: HREF.aiReadiness }];
  return plan;
}

function aiSection(a: Answers, rules: GuideRules, erpProduct: ProductId | null, salesProduct: ProductId | null, mainIsAi: boolean): AiSection {
  const uses = aiUses(a);
  const sys = one(a, "sysErp"), crm = one(a, "sysCrm");
  const inErp = erpProduct ? PRODUCT_LABEL[erpProduct] : isD365Erp(sys) ? labelOf(SYS_ERP, sys) : "affärssystemet";
  const suggestion: Record<string, string> = {
    kundservice: "Agenter och Copilot i Customer Service eller Contact Center",
    saljare: salesProduct === "bc" ? "Copilot i Business Central" : "Copilot och agenter i Sales",
    ekonomi: `Inbyggda Copilot-funktioner och agenter i ${inErp}, till exempel för utlägg och fakturor`,
    planering: "Planering i affärssystemet eller med en separat planeringslösning, tillsammans med Power BI",
    hitta: "Copilot med koppling till er verksamhetsdata",
    egna_agenter: "Copilot Studio och Power Platform",
  };
  const useCases = uses.length
    ? uses.map((u) => ({ use: labelOf(AI_USES, u), suggestion: suggestion[u] }))
    : [{ use: "Ni vill förstå möjligheterna", suggestion: "Börja med AI Readiness och kunskapscentret om Copilot och agenter" }];
  const notes: string[] = [];
  const spread = one(a, "ai3") === "spritt" || one(a, "ai3") === "excel";
  if (one(a, "ai2") === "inte_borjat") notes.push("Börja med ett eller två avgränsade användningsfall, inte en bred satsning.");
  if (one(a, "ai4") === "nej" || one(a, "ai4") === VET_INTE) notes.push("Ta fram riktlinjer för hur AI får användas innan ni går vidare.");
  if (uses.includes("egna_agenter")) notes.push("Egna agenter kräver Copilot Studio. Det som finns inbyggt i produkten behöver ni inte bygga själva.");
  // Rakt besked när nuvarande system inte är Microsoft-baserade och inget byte är valt.
  const microsoft = isD365Erp(sys) || sys === "nav" || sys === "ax" || crm === "d365";
  const notMicrosoft = mainIsAi && !!sys && sys !== VET_INTE && !microsoft;
  return {
    notMicrosoft,
    useCases,
    mainMessage: spread ? rules.texts.aiDataFirst : undefined,
    notes,
    partnerQuestions: ["Vad kostar agenterna i drift (förbrukning av Copilot-krediter) och hur följer vi upp kostnaden?", "Vilka behörigheter får agenterna i våra system?"],
    links: [{ label: "AI Readiness", href: HREF.aiReadiness }, { label: "Kunskapscentret om Copilot och agenter", href: HREF.aiKunskap }],
  };
}

const BUILD_INDUSTRIES = ["bygg-entreprenad", "konsulttjanster"];

/** Rekommendationen för de här svaren. */
export function evaluate(a: Answers, rules: GuideRules = DEFAULT_RULES, env: EvalEnv = {}): GuideResult {
  const areas = areasOf(a);
  const main = mainAreaOf(a, rules);
  const g1 = one(a, "g1"), g2 = one(a, "g2");
  const sys = one(a, "sysErp");
  const users = one(a, "users");
  const flag = aiFlag(a);
  const erpRelevant = areas.some((x) => ERP_AREAS.includes(x) || x === "projekt" || x === "service_eftermarknad") || g2 === "erp" || g2 === "bada";
  const erp = erpRelevant ? erpVerdict(a, rules) : undefined;
  const erpProducts: ProductId[] = !erp ? [] : erp.product === "oklart" ? ["bc", "fscm"] : [erp.product];
  // Affärssystemet är, eller rekommenderas bli, Business Central.
  const bcBase = sys === "bc" || (erp?.product === "bc" && erpRelevant);
  const crmAreas = areas.filter((x) => CRM_AREAS.includes(x));
  const smallSales = rules.enough.salesTeamBands.includes(one(a, "s3") ?? "") || rules.enough.userBands.includes(users ?? "");
  const salesInBc = bcBase && crmAreas.length === 1 && crmAreas[0] === "salj" && smallSales;
  const v1 = many(a, "v1").filter((x) => x !== VET_INTE);
  const fewTechs = rules.enough.technicianBands.includes(one(a, "v3") ?? "") && one(a, "v3b") === "nej";
  const serviceInBc = bcBase && ((v1.length > 0 && v1.every((x) => x === "mejl" || x === "telefon")) || fewTechs);
  const channels = v1.filter((x) => ["telefon", "chatt", "mejl"].includes(x)).length;
  const poFit = (has(a, "p1", "konsult") || has(a, "p1", "fastpris")) && has(a, "p2", "bemanning") && rules.po.userBands.includes(users ?? "");

  const alternatives: Alternative[] = [];
  const complements: Complement[] = [];
  const open: string[] = [];
  const why: string[] = [];
  const alt = (label: string, when: string, href?: string) => { if (!alternatives.some((x) => x.label === label)) alternatives.push({ label, when, href }); };
  const comp = (label: string, reason: string, href?: string) => { if (!complements.some((x) => x.label === label)) complements.push({ label, reason, href }); };

  /** Produkt och rubrik för ett område. */
  const forArea = (area: Area): { products: ProductId[]; title: string } | null => {
    if (ERP_AREAS.includes(area)) {
      if (area === "handel") comp("Commerce", "Butik och e-handel som hänger ihop med affärssystemet", PRODUCT_PATH.commerce);
      return { products: erpProducts, title: erpProducts.map((p) => PRODUCT_FULL[p]).join(" eller ") };
    }
    if (area === "salj") {
      if (salesInBc) { alt("Sales", "När ni behöver prognoser, längre säljprocesser eller fler säljare", PRODUCT_PATH.sales); return { products: ["bc"], title: "Kontakt- och säljstödet i Business Central" }; }
      return { products: ["sales"], title: PRODUCT_FULL.sales };
    }
    if (area === "marknad") return { products: ["ci"], title: PRODUCT_FULL.ci };
    if (area === "kundservice" || area === "kontaktcenter") {
      if (serviceInBc) { alt("Customer Service", "När ni behöver fler kanaler, kunskapsbas eller avtalade servicenivåer", PRODUCT_PATH.cs); return { products: ["bc"], title: "Service i Business Central" }; }
      if (area === "kontaktcenter" && channels >= 2) return { products: ["cc"], title: PRODUCT_FULL.cc };
      if (area === "kontaktcenter") alt("Contact Center", "Om kunderna når er via telefon, chatt och mejl och ni vill hantera allt i samma flöde", PRODUCT_PATH.cc);
      return { products: ["cs"], title: PRODUCT_FULL.cs };
    }
    if (area === "faltservice" || area === "service_eftermarknad") {
      if (serviceInBc) { alt("Field Service", "När ni behöver planera fler tekniker eller arbeta utan uppkoppling", PRODUCT_PATH.fs); return { products: ["bc"], title: "Service i Business Central" }; }
      if (area === "service_eftermarknad" && bcBase && !many(a, "v1").length) alt("Service i Business Central", "Om servicen är enkel: få tekniker och kontakt via mejl och telefon", PRODUCT_PATH.bc);
      return { products: ["fs"], title: PRODUCT_FULL.fs };
    }
    if (area === "projekt") {
      if (BUILD_INDUSTRIES.includes(one(a, "industry") ?? "")) alt("Branschlösningar för projekt", "Utvärdera även branschlösningar för er bransch", HREF.tillagg);
      if (poFit) return { products: ["po"], title: PRODUCT_FULL.po };
      alt("Project Operations", "Om ni säljer konsulttjänster eller fastprisprojekt och behöver styra bemanning och beläggning för många användare", PRODUCT_PATH.po);
      return { products: erpProducts.length ? erpProducts : ["bc"], title: `Projekt i ${erpProducts.length === 2 ? "affärssystemet" : PRODUCT_LABEL[erpProducts[0] ?? "bc"]}` };
    }
    return null;
  };
  const exploreFor: Partial<Record<Area, Complement>> = {
    hr: { label: "Human Resources", reason: "Personal och HR som område att utreda", href: "/d365humanresources/" },
    automatisering: { label: "Power Platform", reason: "Automatisering av manuella steg som område att utreda" },
    data: { label: "Power BI och dataplattform", reason: "En samlad bild av verksamheten i siffror som område att utreda" },
  };

  let kind: HeadlineKind = "unclear";
  let title = "Det går inte att peka ut ett huvudspår ännu";
  let mainProducts: ProductId[] = [];
  let message: string | undefined;
  let messageLinks: Link[] = [];
  let secondOpinion = false;
  const mainIsAi = main === "ai" && !areas.some((x) => ERP_AREAS.includes(x) || CRM_AREAS.includes(x));
  const dev = g1 === "utveckla" ? developKind(a) : null;

  if (dev === "modernize") {
    kind = "modernize";
    const target: ProductId[] = sys === "nav" ? ["bc"] : erpProducts.length ? erpProducts : ["bc", "fscm"];
    mainProducts = target;
    title = `Modernisera till ${target.map((p) => PRODUCT_LABEL[p]).join(" eller ")}`;
    why.push(`Ni använder ${sysLabel(a)} och beskriver systemet som gammalt och utan vidareutveckling.`);
    if (sys === "nav") messageLinks.push({ label: "Från NAV till Business Central", href: HREF.nav });
  } else if (dev === "partner_review") {
    kind = "partner_review"; title = "Se över partnerrelationen"; secondOpinion = true;
    why.push("Ni anger att partnern inte levererar det ni behöver. Då är det relationen och leveransen som behöver ses över, inte i första hand systemet.");
    messageLinks = [{ label: "Guiden om att byta Dynamics 365-partner", href: HREF.bytaPartner }, { label: "Second opinion", href: HREF.secondOpinion }];
  } else if (dev === "develop") {
    kind = "develop"; title = "Utveckla er nuvarande lösning"; secondOpinion = true;
    const what = labelsOf(U1, many(a, "u1").filter((x) => x === "inte_fullt_ut" || x === "saknas")).map(lower);
    why.push(`Ni har redan ${isD365Erp(sys) ? sysLabel(a) : "Dynamics 365"}${what.length ? ` och anger att ${list(what)}` : ""}. Då är det oftast klokare att utveckla det ni har än att byta.`);
    messageLinks = [{ label: "Second opinion på lösning och förvaltning", href: HREF.secondOpinion }, { label: "Få ut mer av Dynamics 365", href: HREF.optimera }];
  } else if (mainIsAi) {
    kind = "ai"; title = "AI i er nuvarande miljö";
    const cur = [isD365Erp(sys) || sys === "nav" || sys === "ax" ? sysLabel(a) : null, one(a, "sysCrm") === "d365" ? "Dynamics 365 för CRM" : null].filter(Boolean) as string[];
    why.push(cur.length ? `Ni vill använda AI i den miljö ni har: ${list(cur)}.` : `Ni vill använda AI${sys && sys !== VET_INTE ? ` och använder ${sysLabel(a)} i dag` : ""}.`);
  } else if (main) {
    const picked = forArea(main);
    if (picked) {
      kind = "product"; title = picked.title; mainProducts = picked.products;
    } else if (exploreFor[main]) {
      kind = "explore"; title = `${exploreFor[main]!.label} som område att utreda`;
    } else if (main === "integration") {
      kind = "explore"; title = "Integrationer som fråga till partners";
    }
  }

  // Övriga valda områden blir kompletterande områden, utom dem som redan täcks av huvudspåret.
  for (const area of areas) {
    if (area === main || area === "ai" || area === "integration") continue;
    const p = forArea(area);
    if (p) {
      if (p.products.some((x) => mainProducts.includes(x)) && p.products.length === mainProducts.length) continue;
      if (salesInBc && area === "salj") continue;
      comp(p.title.replace(/^Dynamics 365 /, ""), AREA_LABEL[area], p.products.length === 1 ? PRODUCT_PATH[p.products[0]] : undefined);
    } else if (exploreFor[area]) comp(exploreFor[area]!.label, exploreFor[area]!.reason, exploreFor[area]!.href);
  }
  if (has(a, "problems", "budget_excel") || has(a, "a1", "budget") || has(a, "aiUses", "planering")) comp("Planering och prognos", "I affärssystemet eller med en separat planeringslösning, som område att utreda");
  const industry = one(a, "industry");
  if (industry && industry !== "annan" && env.addonIndustries?.has(industry) && (kind === "product" || kind === "modernize")) comp("Standard eller branschtillägg?", `Det finns branschlösningar för ${labelOf(INDUSTRIES, industry)} i tilläggskatalogen`, HREF.tillagg);
  if (areas.includes("integration") || has(a, "u1", "pratar_inte")) open.push("Hur ska systemen som ska finnas kvar kopplas ihop, och vem ansvarar för integrationerna?");
  if (has(a, "u1", "anpassningar")) comp("Anpassningar", "Utred hur mycket av anpassningarna som kan ersättas med standard eller tillägg", HREF.tillagg);

  // Skälen, med besökarens egna svar.
  if (kind === "product" || kind === "explore") {
    const what = g1 ? lower(labelOf(G1, g1)) : "";
    const scope = has(a, "erpScope", "hela") ? ["hela verksamheten"] : areas.filter((x) => x !== "integration").map((x) => lower(AREA_LABEL[x]));
    if (what && scope.length) why.push(`Ni vill ${what}, och det gäller ${list(scope.slice(0, 4))}.`);
    const facts = [users && users !== VET_INTE ? `${labelOf(USERS, users).toLowerCase()} användare` : null, one(a, "companies") && one(a, "companies") !== VET_INTE ? lower(labelOf(COMPANIES, one(a, "companies"))) : null].filter(Boolean) as string[];
    if (facts.length || (sys && sys !== VET_INTE)) why.push(`${facts.length ? `Ni är ${list(facts)}` : "Ni"}${sys && sys !== VET_INTE ? `${facts.length ? " och" : ""} använder ${sysLabel(a)} i dag` : ""}.`);
    if (erp && mainProducts.some((p) => p === "bc" || p === "fscm")) {
      if (erp.product === "fscm") why.push(`Det som talar för ${FSCM_SHORT} är att ${list(erp.reasons.slice(0, 3))}.`);
      else if (erp.product === "bc") why.push(erp.reasons.length ? `Bara en sak talar för en större lösning (${erp.reasons[0]}), och det räcker inte för att välja bort Business Central.` : "Inget i svaren pekar på att ni behöver en större och mer komplex lösning än Business Central.");
      else why.push(`Två saker talar för ${FSCM_SHORT} (${list(erp.reasons.slice(0, 2))}), men det räcker inte för ett säkert besked.`);
    }
    if (salesInBc) why.push(rules.texts.bcSalesEnough);
    if (serviceInBc && moduleOf(main) === "service") why.push(rules.texts.bcServiceEnough);
  }
  if (erp && mainProducts.length === 1 && mainProducts[0] === "bc" && kind === "product" && ERP_AREAS.includes(main!)) alt(FSCM_SHORT, "Om bolagsstruktur, produktionsplanering eller lagerflöden är mer komplexa än svaren hittills visar", PRODUCT_PATH.fscm);
  if (erp && mainProducts.length === 1 && mainProducts[0] === "fscm" && kind === "product") alt("Business Central", "Om ni kan förenkla flöden och arbetssätt och vill ha ett snabbare införande", PRODUCT_PATH.bc);
  if (erp?.product === "oklart") open.push(...erp.reasons.map((r) => `Räcker Business Central när ${r}?`));

  // 3.5: Dynamics 365 passar kanske inte just nu.
  const mainIsErp = kind === "product" && mainProducts.some((p) => p === "bc" || p === "fscm");
  const small = rules.notNow.employeeBands.includes(one(a, "employees") ?? "") && rules.notNow.systems.includes(sys ?? "") && (erp?.count ?? 0) === 0 && (mainIsErp || kind === "unclear" || kind === "explore") && g1 !== "utveckla";
  const picks = s2Variant(a) === "2C" ? many(a, "problems").filter((x) => x !== VET_INTE).length : areas.length;
  const early = many(a, "why").length === 1 && has(a, "why", "inget") && one(a, "phase") === "undersoker" && picks <= rules.notNow.maxAreas && g1 !== "utveckla" && !mainIsAi;
  if (small || early) {
    if (kind === "product" || kind === "explore") alt(title, "Om ni ändå vill gå vidare är det här spåret som era svar pekar mot", mainProducts.length === 1 ? PRODUCT_PATH[mainProducts[0]] : undefined);
    kind = "not_now"; title = "Dynamics 365 passar kanske inte just nu";
    message = small ? rules.notNow.textSmall : rules.notNow.textEarly;
    messageLinks = [{ label: "Beslutsmognad", href: HREF.beslutsmognad }, { label: "Upphandlingsguiden", href: HREF.upphandling }];
  }

  // 3.6: lösning i åtanke.
  let inMindComment: string | undefined;
  const inMind = many(a, "inMind").filter((x) => x !== "annat") as ProductId[];
  if (inMind.length && (kind === "product" || kind === "modernize")) {
    const family = (p: ProductId) => (p === "bc" || p === "fscm" ? "erp" : p);
    if (inMind.some((p) => mainProducts.includes(p))) inMindComment = rules.texts.inMindSame;
    else {
      const rival = inMind.find((p) => mainProducts.some((m) => family(m) === family(p)));
      const reasons = (erp?.reasons ?? []).slice(0, 2);
      if (rival) inMindComment = `Ni nämnde ${PRODUCT_LABEL[rival]}. Utifrån era svar ser ${mainProducts.map((p) => PRODUCT_LABEL[p]).join(" eller ")} ut att passa bättre${reasons.length ? `, framför allt eftersom ${list(reasons)}` : ""}. Det kan finnas skäl vi inte känner till, så ta gärna upp det med partners.`;
      else if (inMind.some((p) => complements.some((c) => c.label === PRODUCT_LABEL[p]) || alternatives.some((c) => c.label === PRODUCT_LABEL[p]))) inMindComment = `Ni nämnde ${list(inMind.map((p) => PRODUCT_LABEL[p]))}. Det finns med bland områdena nedan.`;
    }
  }

  // Osäkra svar blir frågor att ta med till partners.
  if (one(a, "users") === VET_INTE) open.push("Hur många ska använda systemet, och i vilka roller?");
  if (one(a, "companies") === VET_INTE) open.push("Hur ser bolagsstrukturen ut, och behöver alla bolag arbeta på samma sätt?");
  if (sys === VET_INTE) open.push("Vilka system används i dag, och vilka ska finnas kvar?");
  if (one(a, "timeline") === VET_INTE) open.push("När behöver lösningen vara på plats, och vad styr tidplanen?");
  if (one(a, "priority") === "lika" || one(a, "priority") === VET_INTE) open.push("Vilket område ska införas först, och vad kan vänta?");
  if (has(a, "erpScope", AVGRANSA) || has(a, "crmScope", AVGRANSA) || has(a, "problems", VET_INTE)) open.push("Vilka delar av verksamheten ska lösningen omfatta från start?");
  for (const q of Object.values(DEEP)) if (q.id !== "a4" && has(a, q.id, VET_INTE)) open.push(`Att reda ut tillsammans med partners: ${lower(q.text)}`);
  if (kind === "unclear") { why.push("Svaren räcker inte för att peka ut ett område att börja med."); open.unshift("Vad är det viktigaste som ska bli bättre, och hur märker ni att det har blivit det?"); }

  const erpProduct = (mainProducts.find((p) => p === "bc" || p === "fscm") ?? (erp && erp.product !== "oklart" ? erp.product : null)) as ProductId | null;
  const ai = flag ? aiSection(a, rules, erpProduct, salesInBc ? "bc" : null, mainIsAi) : undefined;
  if (ai) open.push(...ai.partnerQuestions);
  if (ai && mainIsAi) message = [ai.notMicrosoft ? rules.texts.aiNotMicrosoft : "", ai.mainMessage ?? ""].filter(Boolean).join(" ") || undefined;

  const { strength, note } = strengthOf(a, rules, moduleOf(main), erp);
  return {
    kind, title, mainArea: main, mainProducts, message, messageLinks, strength, strengthNote: note, why, alternatives, inMindComment, complements, ai,
    scopeToMap: scopeToMap(a), openQuestions: uniq(open).slice(0, 10),
    actionPlan: actionPlan(a, kind, mainIsErp, mainIsAi), secondOpinion: secondOpinion || one(a, "phase") === "offerter",
    existingCustomerConfirmed: g1 === "utveckla" && (isD365Erp(sys) || one(a, "sysCrm") === "d365" || one(a, "sysService") === "d365"),
    aiFlag: flag, deepDone: deepDone(a, rules), erp,
  };
}

// ── Data till Min plan, resultatmejl och partnerförfrågan (Del 5) ─────────────────────────────
/** Uppgivet av besökaren. Nycklarna har prefixet stated_. Branschen skickas i verktygspostens eget fält. */
export const statedIndustry = (a: Answers) => { const v = one(a, "industry"); return v && v !== "annan" ? labelOf(INDUSTRIES, v) : ""; };
export function statedData(a: Answers): Record<string, string> {
  const scope = [...labelsOf(SCOPE_ERP, many(a, "erpScope")), ...labelsOf(SCOPE_CRM, many(a, "crmScope")), ...labelsOf(PROBLEMS, many(a, "problems")), ...labelsOf(AI_USES, many(a, "aiUses")), ...labelsOf([...SCOPE_ERP, ...SCOPE_CRM], many(a, "u2"))];
  const systems = [["Affärssystem", labelOf(SYS_ERP, one(a, "sysErp"))], ["CRM", labelOf(SYS_CRM, one(a, "sysCrm"))], ["Kundservice", labelOf(SYS_SERVICE, one(a, "sysService"))]].filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`);
  const phase = PHASE.find((p) => p.id === one(a, "phase"));
  const d365 = one(a, "g1") === "utveckla" && (isD365Erp(one(a, "sysErp")) || one(a, "sysCrm") === "d365" || one(a, "sysService") === "d365");
  const entries: [string, string][] = [
    ["stated_intent", labelOf(G1, one(a, "g1"))],
    ["stated_subject", labelOf(G2, one(a, "g2"))],
    ["stated_scope", scope.join(", ")],
    ["stated_product_interest", labelsOf(IN_MIND, many(a, "inMind")).join(", ")],
    ["stated_systems", systems.join("; ")],
    ["stated_company_structure", labelOf(COMPANIES, one(a, "companies"))],
    ["stated_employees", labelOf(EMPLOYEES, one(a, "employees"))],
    ["stated_users", labelOf(USERS, one(a, "users"))],
    ["stated_triggers", labelsOf(WHY, many(a, "why")).join(", ")],
    ["stated_stage", phase ? `${phase.stage}` : ""],
    ["stated_timeline", labelOf(TIMELINE, one(a, "timeline"))],
    ["stated_existing_customer", d365 ? "ja" : ""],
  ];
  return Object.fromEntries(entries.filter(([, v]) => v).map(([k, v]) => [k, v.slice(0, 120)]));
}
/** Härlett av guiden. Nycklarna har prefixet engine_. */
export function engineData(r: GuideResult): Record<string, string> {
  const entries: [string, string][] = [
    ["engine_recommendation", r.title],
    ["engine_strength", STRENGTH_LABEL[r.strength].replace(" rekommendation", "")],
    ["engine_alternatives", r.alternatives.map((x) => x.label).join(", ")],
    ["engine_complements", r.complements.map((x) => x.label).join(", ")],
    ["engine_action_plan", r.actionPlan.map((x, i) => `${i + 1}. ${x.label}`).join(" ")],
    ["engine_deepened", r.deepDone ? "ja" : "nej"],
  ];
  return Object.fromEntries(entries.filter(([, v]) => v).map(([k, v]) => [k, v.slice(0, 120)]));
}

/** Raderna i resultatmejlet och i sammanfattningen till rådgivningen. */
export function summaryLines(r: GuideResult): string[] {
  return [
    `${r.title} (${STRENGTH_LABEL[r.strength]})`,
    ...(r.message ? [r.message] : []),
    ...r.why.slice(0, 2),
    ...r.alternatives.slice(0, 2).map((x) => `Alternativ: ${x.label}. ${x.when}`),
    ...r.complements.slice(0, 2).map((x) => `Komplettering: ${x.label}`),
    ...r.actionPlan.map((x, i) => `Steg ${i + 1}: ${x.label}`),
    ...r.openQuestions.slice(0, 4).map((q) => `Fråga att utreda: ${q}`),
  ];
}

const FORFRAGAN_PRODUKT: Record<ProductId, string> = { bc: "business-central", fscm: "finance-supply-chain", sales: "sales", ci: "customer-insights", cs: "customer-service", cc: "contact-center", fs: "field-service", po: "project-operations", commerce: "commerce" };
// Bara entydiga värden förifylls: guidens intervall som spänner över flera av formulärets val lämnas tomma.
const FORFRAGAN_STORLEK: Record<string, string> = { lt10: "1-24", "250_999": "250-999", "1000": "1000+" };
const FORFRAGAN_TID: Record<string, string> = { "6_12m": "6-12 mån", senare: "Senare", [VET_INTE]: "Oklart" };

/** Adressen till partnerförfrågan, förifylld med produkt, bransch, storlek och tidplan där värdet är entydigt. */
export function partnerRequestUrl(a: Answers, r: GuideResult): string {
  const p = new URLSearchParams();
  if (r.mainProducts.length === 1) p.set("produkt", FORFRAGAN_PRODUKT[r.mainProducts[0]]);
  const industry = one(a, "industry");
  if (industry && industry !== "annan") p.set("bransch", industry);
  const size = FORFRAGAN_STORLEK[one(a, "employees") ?? ""];
  if (size) p.set("storlek", size);
  const time = FORFRAGAN_TID[one(a, "timeline") ?? ""];
  if (time) p.set("tidplan", time);
  if (r.aiFlag && (r.kind === "ai" || aiUses(a).length > 0)) p.set("kompetens", "ai");
  p.set("underlag", "behovsguide");
  p.set("kalla", "/kom-igang/");
  return `/forfragan/?${p}`;
}
