import { useSyncExternalStore } from "react";
import { type BuyerContext, getBuyerContext, clearBuyerContext } from "@/lib/buyerContext";
import { type BuyerProfile, clearProfile } from "@/lib/buyerProfile";
import { deriveCompareFilters, filtersToSearch, industrySlugFromName } from "@/lib/underlag";
import { trackFunnelEvent } from "@/utils/trackFunnelEvent";
import { clearSystemvalContext } from "@/lib/systemvalHandoff";
import { signalBuyerActivity } from "@/lib/buyerEvents";
import { getPlan2027, removePlanArtifact, savePlanArtifact, stampFields } from "@/lib/plan2027/store";
import { artifactId } from "@/lib/plan2027/model";

export type PlanArea = "erp" | "crm" | "migration" | "partner";
export type PlanPriority = "important" | "investigate";
export interface PlanCalculationRow { label: string; value: string }
export interface PlanCalculation { id: string; product: string; url: string; savedAt: string; rows: PlanCalculationRow[] }
export interface PlanMeta {
  area?: PlanArea;
  needs: string[];
  dimensions: Record<string, PlanPriority>;
  calculations?: PlanCalculation[];
  /** Senaste resultat från Behovsguiden (triage), sparat lokalt. */
  solution?: PlanSolution;
  /** Genomförda fördjupningar, t.ex. "behovsguide". */
  completedSteps?: string[];
  /** Faktiska kontaktaktiviteter som köparen själv skickat. "Skickad" är aldrig "dialog bekräftad". */
  contacts?: PlanContact[];
}
export type PlanContactType = "advisory" | "partner" | "intro";
export interface PlanContact { type: PlanContactType; date: string; partners: string[] }
export const PLAN_CONTACT_LABEL: Record<PlanContactType, string> = {
  advisory: "Rådgivning begärd hos d365.se",
  partner: "Partnerförfrågan skickad",
  intro: "Introduktion begärd via d365.se",
};
function parseContacts(v: unknown): PlanContact[] {
  return arr(v).filter((c: any) => c && ["advisory", "partner", "intro"].includes(c.type)).slice(0, 20)
    .map((c: any) => ({ type: c.type, date: String(c.date || ""), partners: arr(c.partners).filter((p) => typeof p === "string").slice(0, 3) }));
}
export interface PlanSolution {
  savedAt: string;
  areaLabel: string;
  knownProduct?: string;
  existingCustomer?: boolean;
  insufficient?: boolean;
  primary?: { label: string; reason: string };
  complements: { label: string; reason: string }[];
  explore: { label: string; path: string; reason: string }[];
  isvNote?: { text: string; path: string };
  aiSummary?: string;
  implementationNote?: string;
  openQuestions: string[];
  nextSteps: { label: string; path: string }[];
  /** Behovsguiden 2.3: rubriken för huvudspåret som den visades, styrkan i ord och det besökaren uppgett. */
  headline?: string;
  strength?: string;
  currentSystems?: string;
  companySize?: string;
  industry?: string;
}
const str = (v: unknown) => (typeof v === "string" ? v : undefined);
const arr = (v: unknown) => (Array.isArray(v) ? v : []);
function parseSolution(v: any): PlanSolution | undefined {
  if (!v || typeof v !== "object" || typeof v.areaLabel !== "string") return undefined;
  const rec = (r: any) => r && typeof r.label === "string" ? { label: r.label, reason: String(r.reason || "") } : undefined;
  const link = (r: any) => r && typeof r.label === "string" && typeof r.path === "string" && r.path.startsWith("/") ? { label: r.label, path: r.path, reason: String(r.reason || "") } : undefined;
  return {
    savedAt: String(v.savedAt || ""), areaLabel: v.areaLabel, knownProduct: str(v.knownProduct),
    existingCustomer: Boolean(v.existingCustomer), insufficient: Boolean(v.insufficient),
    primary: rec(v.primary), complements: arr(v.complements).map(rec).filter(Boolean).slice(0, 6) as PlanSolution["complements"],
    explore: arr(v.explore).map(link).filter(Boolean).slice(0, 6) as PlanSolution["explore"],
    isvNote: v.isvNote && typeof v.isvNote.text === "string" && String(v.isvNote.path || "").startsWith("/") ? { text: v.isvNote.text, path: v.isvNote.path } : undefined,
    aiSummary: str(v.aiSummary), implementationNote: str(v.implementationNote),
    headline: str(v.headline), strength: str(v.strength), currentSystems: str(v.currentSystems), companySize: str(v.companySize), industry: str(v.industry),
    openQuestions: arr(v.openQuestions).filter((q) => typeof q === "string").slice(0, 8),
    nextSteps: arr(v.nextSteps).map(link).filter(Boolean).slice(0, 6).map((l: any) => ({ label: l.label, path: l.path })),
  };
}
const KEY = "d365_plan_v1";
const EMPTY: PlanMeta = { needs: [], dimensions: {} };
let state = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();
export const isPlanArea = (v: unknown): v is PlanArea => ["erp", "crm", "migration", "partner"].includes(String(v));
export function parsePlan(raw: string | null): PlanMeta {
  try {
    const v = JSON.parse(raw || "{}");
    if (!v || typeof v !== "object") return EMPTY;
    return {
      area: isPlanArea(v.area) ? v.area : undefined,
      needs: Array.isArray(v.needs) ? v.needs.filter((n: unknown) => typeof n === "string").slice(0, 50) : [],
      calculations: Array.isArray(v.calculations) ? v.calculations.filter((c: PlanCalculation) => c && typeof c.id === "string" && typeof c.product === "string" && Array.isArray(c.rows)).slice(0, 10).map((c: PlanCalculation) => ({ id: c.id, product: c.product, url: String(c.url || ""), savedAt: String(c.savedAt || ""), rows: c.rows.filter((r) => r && typeof r.label === "string" && typeof r.value === "string").slice(0, 20) })) : [],
      solution: parseSolution(v.solution),
      completedSteps: arr(v.completedSteps).filter((x) => typeof x === "string").slice(0, 20),
      contacts: parseContacts(v.contacts),
      dimensions: Object.fromEntries(Object.entries(v.dimensions || {}).filter(([k, p]) => /^(erp|crm|partner):/.test(k) && (p === "important" || p === "investigate"))) as Record<string, PlanPriority>,
    };
  } catch { return EMPTY; }
}
function snapshot() {
  if (!loaded && typeof window !== "undefined") {
    loaded = true;
    try { state = parsePlan(localStorage.getItem(KEY)); } catch { /* memory-only fallback */ }
  }
  return state;
}
export function updatePlan(patch: Partial<PlanMeta>) {
  let existed = true;
  try { existed = localStorage.getItem(KEY) !== null; } catch { /* ignore */ }
  state = { ...snapshot(), ...patch };
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* memory-only fallback */ }
  stampFields(Object.keys(patch).map((k) => `plan.${k}`));
  if (!existed) trackFunnelEvent({ event_type: "engagement", event_name: "plan_created", metadata: { area: state.area || null } });
  listeners.forEach((l) => l());
}
export function setPlanDimension(key: string, priority: PlanPriority | null) {
  const dimensions = { ...snapshot().dimensions };
  if (priority) dimensions[key] = priority; else delete dimensions[key];
  updatePlan({ dimensions });
}
/** Sparade kalkyler i den form äldre läsare förväntar sig, hämtade ur planens beslutsunderlag. */
export function planCalculations(artifacts: { toolId: string; title: string; url: string; savedAt: string; rows: PlanCalculationRow[] }[]): PlanCalculation[] {
  return artifacts.map((a) => ({ id: a.toolId, product: a.title, url: a.url, savedAt: a.savedAt, rows: a.rows }));
}
/** Planens sparade område, om besökaren valt något. */
export const getPlanArea = () => snapshot().area;
/**
 * Sparar en kalkyl som ett eget beslutsunderlag. Varje sparning med nya siffror blir en egen version:
 * en ny kalkyl ersätter aldrig en som besökaren redan sparat. Exakt samma siffror sparas bara en gång.
 */
export function savePlanCalculation(calc: Omit<PlanCalculation, "savedAt">) {
  savePlanArtifact({ toolId: calc.id, title: calc.product, url: calc.url, rows: calc.rows });
  signalBuyerActivity("plan_saved", "min-plan");
}
/** Sant när just de här siffrorna redan finns sparade i planen. */
export function isCalculationSaved(toolId: string, rows: PlanCalculationRow[]) {
  const id = artifactId(toolId, rows);
  return getPlan2027().artifacts.some((a) => a.id === id);
}
/** Sparar Behovsguidens resultat i planen och markerar steget som genomfört. */
export function savePlanSolution(solution: Omit<PlanSolution, "savedAt">, needs: string[]) {
  const done = new Set(snapshot().completedSteps || []); done.add("behovsguide");
  updatePlan({ solution: { ...solution, savedAt: new Date().toISOString().slice(0, 10) }, needs, completedSteps: [...done] });
  signalBuyerActivity("plan_saved", "min-plan");
}
/**
 * Fyller planen med Behovsguidens resultat medan besökaren går igenom guiden. Räknas inte som att planen sparats:
 * signalen "plan sparad" ges bara när besökaren själv väljer att spara.
 */
export function fillPlanFromGuide(solution: Omit<PlanSolution, "savedAt">, needs: string[]) {
  const done = new Set(snapshot().completedSteps || []); done.add("behovsguide");
  updatePlan({ solution: { ...solution, savedAt: new Date().toISOString().slice(0, 10) }, needs, completedSteps: [...done] });
}
/** Loggar en kontaktaktivitet köparen själv har skickat. */
export function recordPlanContact(type: PlanContactType, partners: string[] = []) {
  const c: PlanContact = { type, date: new Date().toISOString().slice(0, 10), partners: partners.slice(0, 3) };
  updatePlan({ contacts: [c, ...(snapshot().contacts || [])].slice(0, 20) });
}
/** Tar bort ett sparat underlag, även ur den äldre kopian, så att det inte kommer tillbaka om sajten återställs till en tidigare version. */
export function removePlanCalculation(id: string) {
  removePlanArtifact(id);
  const left = (snapshot().calculations || []).filter((c) => artifactId(c.id, c.rows) !== id);
  if (left.length !== (snapshot().calculations || []).length) updatePlan({ calculations: left });
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
export function usePlanMeta() { return useSyncExternalStore(subscribe, snapshot, () => EMPTY); }
/** Sant när planen har något sparat innehåll (behov, prioriteringar, kalkyl eller guideresultat). */
export function hasPlanStarted(meta: PlanMeta) {
  return Boolean(meta.area || meta.needs.length || Object.keys(meta.dimensions).length || meta.solution);
}
export function clearD365Plan() {
  clearBuyerContext();
  clearProfile();
  clearSystemvalContext();
  updatePlan({ area: undefined, needs: [], dimensions: {}, calculations: [], solution: undefined, completedSteps: [] });
}

/** Produkt som planen faktiskt känner till: köparens val, annars guidens huvudspår. */
export function planProductLabel(buyer: BuyerContext, meta: PlanMeta): string | null {
  return (buyer.product as string | undefined) || meta.solution?.knownProduct || meta.solution?.primary?.label || null;
}
const PLAN_APP: Record<string, string> = { "Finance & SCM": "Finance", "Finance & Supply Chain": "Finance", "Finance & Supply Chain Management": "Finance", "Customer Insights": "Customer Insights (Marketing)" };
/** Partnerurval förifyllt med planens kriterier (endast filter som partnerlistan stödjer). */
export function planPartnerListUrl(buyer: BuyerContext, meta: PlanMeta) {
  const params = new URLSearchParams();
  const product = planProductLabel(buyer, meta);
  if (product) params.set("apps", PLAN_APP[product] || product);
  const slug = industrySlugFromName(buyer.industry);
  if (slug) params.set("industry", slug);
  params.set("source", "min-d365-plan");
  return `/valjdynamics365partner/?${params}`;
}
export function planNextStep(profile: BuyerProfile, buyer: BuyerContext, meta: PlanMeta, savedCount: number) {
  const last = meta.contacts?.[0];
  if (last?.type === "partner") return { label: "Förbered partnersamtalen med frågorna nedan", to: "#plan-fragor" };
  if (last?.type === "advisory" || last?.type === "intro") return { label: "Komplettera planen inför samtalet med d365.se", to: "#komplettera" };
  if (savedCount >= 2) return { label: "Jämför era partneralternativ", to: "/kortlista/" };
  if (savedCount === 1) return { label: "Lägg till fler alternativ i kortlistan", to: planPartnerListUrl(buyer, meta) };
  if (meta.solution && !meta.solution.existingCustomer && (meta.solution.primary || meta.solution.knownProduct)) return { label: "Hitta relevanta partners", to: planPartnerListUrl(buyer, meta) };
  if (meta.solution?.nextSteps[0]) return { label: meta.solution.nextSteps[0].label, to: meta.solution.nextSteps[0].path };
  if (!meta.solution && !meta.area && !buyer.product) return { label: "Starta behovsguiden", to: "/kom-igang/?source=min-d365-plan" };
  const assessed = Boolean(profile.assessment?.fscm_level || (Array.isArray(profile.assessment?.crm_apps) && profile.assessment.crm_apps.length));
  if (assessed && meta.area !== "erp" && meta.area !== "crm" && meta.area !== "migration") return { label: "Se partners för ert underlag", to: `/valjdynamics365partner/?${filtersToSearch(deriveCompareFilters(profile))}` };
  if (meta.area === "migration") return { label: "Kartlägg nuvarande system och beroenden", to: "#komplettera" };
  if (meta.area === "crm") return { label: "Jämför CRM-alternativ och arbetssätt", to: "/crm/" };
  if (meta.area === "erp") return { label: "Jämför möjliga ERP-lösningar", to: "/jamfor/" };
  if (buyer.product) return { label: "Jämför partners för vårt behov", to: planPartnerUrl(buyer) };
  if (meta.area === "partner") return { label: "Kartlägg ert behov inför partnerjämförelsen", to: "#komplettera" };
  return { label: "Jämför möjliga ERP-lösningar", to: "/jamfor/" };
}
export function planPartnerUrl(buyer: BuyerContext = getBuyerContext()) {
  const params = new URLSearchParams();
  if (buyer.product) params.set("product", buyer.product);
  if (buyer.industry) params.set("industry", buyer.industry);
  if (buyer.size) params.set("size", buyer.size);
  params.set("source", "min-d365-plan");
  return `/kom-igang/?${params}`;
}