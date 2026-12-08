/**
 * Påhittade exempelplaner för förhandsvisningen av Min D365-plan (Etapp 4A). Byggs med modellens egna
 * funktioner, så att förhandsvisningen visar exakt den information den publicerade planen kan innehålla.
 * Produkter och partners är verkliga registerposter; verksamhet, initiativ och siffror är exempel.
 * Läser aldrig besökarens egen plan och skriver ingenstans.
 */
import {
  type InitiativeType, type Phase, type PlanState, type SaveInput, createInitiative, emptyPlan, linkArtifact, artifactId, saveArtifact, saveItem,
  updateInitiative, updateItem, upsertSystem, itemId,
} from "./model";

export interface PlanFacts { industry?: string; size?: string }
export type Situation = "tom" | "nyfiken" | "utvarderar" | "strukturerad";
export interface PreviewScenario { id: string; situation: Situation; label: string; note: string; plan: PlanState; facts: PlanFacts }

export const SITUATIONS: { value: Situation; label: string }[] = [
  { value: "tom", label: "Tom plan" },
  { value: "nyfiken", label: "Nyfiken besökare" },
  { value: "utvarderar", label: "Aktiv utvärderare" },
  { value: "strukturerad", label: "Flera initiativ" },
];

const T = "2026-12-08T09:00:00.000Z";
const isv = (ref: string, label: string): SaveInput => ({ kind: "isv", ref, label, url: `/isv/produkt/${ref}/` });
const app = (ref: string, label: string, url: string): SaveInput => ({ kind: "ms_app", ref, label, url });
const partner = (ref: string, label: string, verified: boolean): SaveInput => ({ kind: "partner", ref, label, url: `/partner/${ref}/`, verified });
export const PREVIEW_ITEMS = {
  bc: app("business-central", "Business Central", "/businesscentral/"),
  sales: app("sales", "Dynamics 365 Sales", "/d365sales/"),
  insights: app("customer-insights", "Dynamics 365 Customer Insights", "/d365marketing/"),
  goldenEdi: isv("golden-edi", "Golden EDI"),
  aimplan: isv("aimplan", "Aimplan"),
  solver: isv("solver", "Solver for Business Central"),
  exflow: isv("exflow", "ExFlow Business Central"),
  jet: isv("jet-reports", "Jet Reports"),
  /** Används bara i spardemon och ingår inte i något exempel. */
  continia: isv("continia-document-capture", "Continia Document Capture"),
  fellowmind: partner("fellowmind", "Fellowmind", true),
  sirocco: partner("sirocco-group", "Sirocco Group", true),
  nab: partner("nab-solutions", "NAB Solutions", true),
  abs: partner("active-business-solutions", "Active Business Solutions", false),
};
const I = PREVIEW_ITEMS;

type Step = (p: PlanState) => PlanState;
const build = (...steps: Step[]) => steps.reduce((p, f) => f(p), emptyPlan());
const save = (input: SaveInput, initiativeId: string | null = null, patch?: { relation?: any; shortlisted?: boolean }): Step => (p) => {
  const next = saveItem(p, input, initiativeId, T);
  return patch ? updateItem(next, itemId(input.kind, input.ref, initiativeId), patch, T) : next;
};
const initiative = (id: string, title: string, type?: InitiativeType, phase?: Phase): Step => (p) => updateInitiative(createInitiative(p, id, title, type, T), id, phase ? { phase } : {}, T);
const calc = (toolId: string, title: string, url: string, rows: [string, string][], initiativeId?: string, savedAt = "2026-12-01", legacy = false): Step => (p) => {
  const r = rows.map(([label, value]) => ({ label, value }));
  const next = saveArtifact(p, { toolId, title, url, rows: r, savedAt, origin: legacy ? "legacy" : "explicit" }, T);
  return initiativeId ? linkArtifact(next, artifactId(toolId, r), [initiativeId], T) : next;
};
const bcSystem = (extra: Partial<Parameters<typeof upsertSystem>[1]> = {}): Step => (p) => upsertSystem(p, { id: "s:bc", category: "erp", name: "Business Central", ...extra }, T);

export const PREVIEW_SCENARIOS: PreviewScenario[] = [
  { id: "tom", situation: "tom", label: "Helt tom plan", note: "Första besöket. Inget är sparat och inget behöver fyllas i.", plan: emptyPlan(), facts: {} },
  { id: "en-partner", situation: "nyfiken", label: "En sparad partner", note: "Besökaren har sparat en partner från partnersökningen. Ingen verksamhet och inget initiativ är angivet.", plan: build(save(I.fellowmind)), facts: {} },
  { id: "en-tillaggsprodukt", situation: "nyfiken", label: "En sparad tilläggsprodukt", note: "Besökaren har sparat en tilläggsprodukt från katalogen.", plan: build(save(I.goldenEdi)), facts: {} },
  {
    id: "tidigare-sparat", situation: "nyfiken", label: "Tidigare sparat", note: "Uppgifter som sparades före den nya planen. De visas neutralt och har inte tolkats som val eller beslut.",
    plan: build(
      save({ ...I.bc, origin: "legacy" }), save({ ...I.nab, origin: "legacy", shortlisted: true }),
      calc("implementation", "Business Central, införandekalkyl", "/implementationskalkylator/", [["Uppskattat införande", "450 000 kr"], ["Användare", "25"]], undefined, "2026-10-14", true),
    ),
    facts: {},
  },
  {
    id: "bc-kund-tillagg", situation: "utvarderar", label: "Business Central-kund som söker tillägg", note: "En befintlig Business Central-kund som undersöker lösningar för budget och prognos.",
    plan: build(
      bcSystem(), initiative("init-budget", "Modernare budget och prognos", "addon", "explore"),
      save(I.aimplan, "init-budget"), save(I.solver, "init-budget"),
    ),
    facts: {},
  },
  {
    id: "nytt-crm", situation: "utvarderar", label: "Nytt CRM vid sidan av affärssystemet", note: "Affärssystemet ska vara kvar. CRM-frågan är ett eget initiativ och påverkar inte nuläget.",
    plan: build(
      bcSystem({ intention: "keep", satisfaction: "satisfied" }), initiative("init-crm", "Nytt CRM-system", "new_solution", "decide"),
      save(I.sales, "init-crm", { relation: "evaluating" }),
      save(I.fellowmind, "init-crm", { shortlisted: true }), save(I.sirocco, "init-crm", { shortlisted: true }),
      calc("roi-sales", "Dynamics 365 Sales, kostnadskalkyl", "/d365sales/roi-kalkylator/", [["Användare", "40"], ["Licenser per år", "456 000 kr"], ["Uppskattat införande", "600 000 kr"]], "init-crm"),
    ),
    facts: { industry: "Grossist & Distribution" },
  },
  {
    id: "flera-initiativ", situation: "strukturerad", label: "Affärssystem, budget och AI samtidigt", note: "Tre parallella initiativ med egna alternativ, partners och underlag samt två kalkyler för samma produkt.",
    plan: build(
      bcSystem({ satisfaction: "partly", intention: "develop", partnerSlug: "nab-solutions", partnerName: "NAB Solutions", partnerSatisfaction: "satisfied" }),
      initiative("init-erp", "Vidareutveckla affärssystemet", "extension", "evolve"),
      initiative("init-budget", "Budget och prognos", "addon", "frame"),
      initiative("init-ai", "AI och agenter", "ai", "explore"),
      save(I.bc, "init-erp", { relation: "develop" }), save(I.exflow, "init-erp", { relation: "evaluating" }), save(I.nab, "init-erp", { relation: "existing" }),
      save(I.aimplan, "init-budget", { relation: "evaluating" }), save(I.solver, "init-budget"), save(I.jet, "init-budget"),
      save(I.goldenEdi), save(I.abs),
      calc("roi-bc", "Business Central, nyttokalkyl", "/businesscentral/roi-kalkylator/", [["Användare", "60"], ["Årlig nytta", "1 150 000 kr"], ["Återbetalningstid", "19 månader"]], "init-erp", "2026-11-12"),
      calc("roi-bc", "Business Central, nyttokalkyl", "/businesscentral/roi-kalkylator/", [["Användare", "85"], ["Årlig nytta", "1 620 000 kr"], ["Återbetalningstid", "16 månader"]], "init-erp", "2026-12-03"),
      calc("implementation", "Business Central, införandekalkyl", "/implementationskalkylator/", [["Uppskattat införande", "780 000 kr"], ["Tillval", "Lager, tillverkning"]], "init-erp", "2026-12-03"),
    ),
    facts: { industry: "Grossist & Distribution", size: "100–249 anställda" },
  },
];
export const scenarioById = (id: string | null) => PREVIEW_SCENARIOS.find((s) => s.id === id) ?? PREVIEW_SCENARIOS[0];
