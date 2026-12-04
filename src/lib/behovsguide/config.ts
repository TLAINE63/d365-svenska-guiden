// Behovsguiden (/kom-igang/), version 2.3: frågor och svarsalternativ. Bara dialogstruktur, inga regler.
// Reglerna för rekommendationen finns i rules.ts (startvärden, ändras i admin) och engine.ts.
import { STANDARD_INDUSTRIES } from "@/data/standardIndustries";

export const GUIDE_VERSION = "behovsguide-2.3";

export interface Opt {
  id: string;
  label: string;
  /** Exklusivt mot övriga svar ("Vet inte", "Vi behöver hjälp att avgränsa"). */
  exclusive?: boolean;
  /** Visas under "Fler alternativ". */
  more?: boolean;
  /** Rubrik för grupperade alternativ (problemlistan). */
  group?: string;
  areas?: Area[];
}

export type Area =
  | "ekonomi" | "inkop_order" | "lager" | "produktion" | "projekt" | "service_eftermarknad" | "handel" | "hr"
  | "salj" | "marknad" | "kundservice" | "kontaktcenter" | "faltservice" | "automatisering" | "data" | "ai" | "integration";

export const AREA_LABEL: Record<Area, string> = {
  ekonomi: "Ekonomi och redovisning", inkop_order: "Inköp och order", lager: "Lager och logistik", produktion: "Produktion",
  projekt: "Projekt och resurser", service_eftermarknad: "Service och eftermarknad", handel: "Handel och e-handel", hr: "Personal och HR",
  salj: "Sälj", marknad: "Marknad", kundservice: "Kundservice", kontaktcenter: "Kontaktcenter (telefon, chatt, mejl)",
  faltservice: "Service ute hos kund", automatisering: "Automatisering", data: "Data och beslutsstöd", ai: "AI, Copilot och agenter",
  integration: "Integrationer mellan system",
};
export const ERP_AREAS: Area[] = ["ekonomi", "inkop_order", "lager", "produktion", "handel"];
export const CRM_AREAS: Area[] = ["salj", "marknad", "kundservice", "kontaktcenter", "faltservice"];

export const VET_INTE = "vet_inte";
const vetInte: Opt = { id: VET_INTE, label: "Vet inte", exclusive: true };

// ── Skärm 1 ──
export const G1: Opt[] = [
  { id: "byta", label: "Byta eller införa ett nytt system" },
  { id: "utveckla", label: "Utveckla eller komplettera det vi har" },
  { id: "problem", label: "Lösa ett problem, men vi vet inte hur" },
  { id: "utforska", label: "Utforska vilka möjligheter som finns" },
];
export const G2: Opt[] = [
  { id: "erp", label: "Affärssystem (ERP): ekonomi, order, lager, produktion" },
  { id: "crm", label: "CRM: sälj, marknad, kundservice" },
  { id: "bada", label: "Både CRM- och affärssystem (ERP)" },
  { id: "ai", label: "AI, Copilot och agenter" },
  { id: "omrade", label: "Ett visst verksamhetsområde" },
  { id: VET_INTE, label: "Vet inte" },
];
export type ProductId = "bc" | "fscm" | "sales" | "ci" | "cs" | "cc" | "fs" | "po" | "commerce";
export const PRODUCT_LABEL: Record<ProductId, string> = {
  bc: "Business Central", fscm: "Finance & Supply Chain Management", sales: "Sales", ci: "Customer Insights", cs: "Customer Service",
  cc: "Contact Center", fs: "Field Service", po: "Project Operations", commerce: "Commerce",
};
export const PRODUCT_FULL: Record<ProductId, string> = Object.fromEntries(
  (Object.keys(PRODUCT_LABEL) as ProductId[]).map((id) => [id, `Dynamics 365 ${PRODUCT_LABEL[id]}`]),
) as Record<ProductId, string>;
export const PRODUCT_PATH: Record<ProductId, string> = {
  bc: "/businesscentral/", fscm: "/finance-supply-chain/", sales: "/d365sales/", ci: "/d365marketing/", cs: "/d365customerservice/",
  cc: "/d365contactcenter/", fs: "/d365fieldservice/", po: "/d365projectoperations/", commerce: "/d365commerce/",
};
export const IN_MIND: Opt[] = [
  ...(Object.keys(PRODUCT_LABEL) as ProductId[]).map((id) => ({ id, label: PRODUCT_LABEL[id] })),
  { id: "annat", label: "Ett annat system än Dynamics 365" },
];

// ── Skärm 2 ──
export const AVGRANSA = "avgransa";
export const SCOPE_ERP: Opt[] = [
  { id: "ekonomi", label: AREA_LABEL.ekonomi, areas: ["ekonomi"] },
  { id: "inkop_order", label: AREA_LABEL.inkop_order, areas: ["inkop_order"] },
  { id: "lager", label: AREA_LABEL.lager, areas: ["lager"] },
  { id: "produktion", label: AREA_LABEL.produktion, areas: ["produktion"] },
  { id: "projekt", label: AREA_LABEL.projekt, areas: ["projekt"] },
  { id: "service_eftermarknad", label: AREA_LABEL.service_eftermarknad, areas: ["service_eftermarknad"] },
  { id: "hela", label: "Hela verksamheten", areas: ["ekonomi"] },
  { id: "handel", label: AREA_LABEL.handel, areas: ["handel"], more: true },
  { id: "hr", label: AREA_LABEL.hr, areas: ["hr"], more: true },
  { id: AVGRANSA, label: "Vi behöver hjälp att avgränsa", exclusive: true },
];
export const SCOPE_CRM: Opt[] = [
  { id: "salj", label: AREA_LABEL.salj, areas: ["salj"] },
  { id: "marknad", label: AREA_LABEL.marknad, areas: ["marknad"] },
  { id: "kundservice", label: AREA_LABEL.kundservice, areas: ["kundservice"] },
  { id: "kontaktcenter", label: AREA_LABEL.kontaktcenter, areas: ["kontaktcenter"] },
  { id: "faltservice", label: AREA_LABEL.faltservice, areas: ["faltservice"] },
  { id: "hela_kundresan", label: "Hela kundresan", areas: ["salj"] },
  { id: AVGRANSA, label: "Vi behöver hjälp att avgränsa", exclusive: true },
];
export const PROBLEMS: Opt[] = [
  { id: "bokslut", group: "Ekonomi", label: "Bokslut och ekonomiarbete tar för mycket tid", areas: ["ekonomi"] },
  { id: "rapporter", group: "Ekonomi", label: "Rapporter till ledningen kräver mycket manuellt arbete", areas: ["ekonomi"] },
  { id: "budget_excel", group: "Ekonomi", label: "Budget och prognos görs i Excel", areas: ["ekonomi"] },
  { id: "lager_styrning", group: "Order, lager och inköp", label: "Lager, inköp och leveranser är svåra att styra", areas: ["lager", "inkop_order"] },
  { id: "produktion_manuell", group: "Produktion", label: "Produktion och planering sköts för manuellt", areas: ["produktion"] },
  { id: "affarer_overblick", group: "Sälj", label: "Affärer och prognoser är svåra att överblicka", areas: ["salj"] },
  { id: "offerter", group: "Sälj", label: "Offerter och avtal tar för lång tid", areas: ["salj"] },
  { id: "leads_tappas", group: "Marknad", label: "Leads tappas mellan marknad och sälj", areas: ["marknad", "salj"] },
  { id: "fel_budskap", group: "Marknad", label: "Vi når inte rätt kunder med rätt budskap", areas: ["marknad"] },
  { id: "arenden_mejl", group: "Kundservice och kontaktcenter", label: "Kundärenden hamnar i mejl eller olika system", areas: ["kundservice"] },
  { id: "kanaler", group: "Kundservice och kontaktcenter", label: "Kunddialogen fungerar dåligt mellan telefon, mejl och chatt", areas: ["kontaktcenter"] },
  { id: "tekniker", group: "Service ute hos kund", label: "Tekniker ute hos kund saknar rätt information", areas: ["faltservice"] },
  { id: "projekt_styrning", group: "Projekt", label: "Projekt, resurser eller marginaler är svåra att styra", areas: ["projekt"], more: true },
  { id: "handel_ihop", group: "Handel", label: "E-handel, butik och affärssystem hänger inte ihop", areas: ["handel"], more: true },
  { id: "hr_separat", group: "Personal", label: "Personal- och HR-processer sköts i separata system", areas: ["hr"], more: true },
  { id: "manuellt", group: "Automatisering", label: "Mycket manuellt arbete och många steg som borde gå automatiskt", areas: ["automatisering"], more: true },
  { id: "samlad_bild", group: "Data och beslutsstöd", label: "Vi har svårt att få en samlad bild av verksamheten i siffror", areas: ["data"], more: true },
  { id: "ai_borja", group: "AI", label: "Vi vill använda AI och Copilot men vet inte var vi ska börja", areas: ["ai"], more: true },
  { id: "dubbelregistrering", group: "Hela verksamheten", label: "Samma information registreras flera gånger i olika system", areas: ["ekonomi", "integration"], more: true },
  { id: VET_INTE, label: "Vi vet inte ännu", exclusive: true },
];
export const AI_USES: Opt[] = [
  { id: "kundservice", label: "Svara kunder snabbare och avlasta kundservice" },
  { id: "saljare", label: "Hjälpa säljare: förbereda möten, sammanfatta och följa upp" },
  { id: "ekonomi", label: "Automatisera ekonomiflöden: fakturor, utlägg och avstämningar" },
  { id: "planering", label: "Planering och prognoser" },
  { id: "hitta", label: "Hitta och sammanfatta information i våra system" },
  { id: "egna_agenter", label: "Bygga egna agenter för våra processer" },
  { id: VET_INTE, label: "Vet inte, vi vill förstå möjligheterna", exclusive: true },
];
export const U1: Opt[] = [
  { id: "saknas", label: "Funktioner vi behöver saknas" },
  { id: "inte_fullt_ut", label: "Vi använder inte systemet fullt ut" },
  { id: "anpassningar", label: "Anpassningar gör uppdateringar dyra eller riskabla" },
  { id: "gammalt", label: "Systemet är gammalt och utvecklas inte längre" },
  { id: "partnern", label: "Partnern levererar inte det vi behöver" },
  { id: "pratar_inte", label: "System som inte pratar med varandra" },
  vetInte,
];
export const U2: Opt[] = [...SCOPE_ERP, ...SCOPE_CRM].filter((o) => !o.exclusive && o.id !== "hela" && o.id !== "hela_kundresan");

// ── Skärm 3 ──
export const SAMMA = "samma";
export const SYS_ERP: Opt[] = [
  ["fortnox", "Fortnox"], ["visma", "Visma"], ["nav", "Dynamics NAV / Navision"], ["ax", "Dynamics AX"], ["bc", "Business Central"],
  ["fscm", "Finance & Supply Chain"], ["monitor", "Monitor"], ["jeeves", "Jeeves"], ["sap", "SAP"], ["pyramid", "Pyramid"], ["ifs", "IFS"],
  ["annat", "Annat"], ["excel", "Excel eller manuellt"], [VET_INTE, "Vet inte"],
].map(([id, label]) => ({ id, label }));
export const SYS_CRM: Opt[] = [
  ["d365", "Dynamics 365"], ["salesforce", "Salesforce"], ["hubspot", "HubSpot"], ["lime", "Lime"], ["superoffice", "SuperOffice"], ["upsales", "Upsales"],
  ["i_affarssystemet", "CRM i affärssystemet"], ["annat", "Annat"], ["inget", "Inget särskilt"], [VET_INTE, "Vet inte"],
].map(([id, label]) => ({ id, label }));
export const SYS_SERVICE: Opt[] = [
  ["d365", "Dynamics 365"], ["zendesk", "Zendesk"], ["freshdesk", "Freshdesk"], ["servicenow", "ServiceNow"], ["i_affarssystemet", "I affärssystemet"],
  ["annat", "Annat"], ["mejl_telefon", "Mejl och telefon"], [SAMMA, "Samma system som ovan"], [VET_INTE, "Vet inte"],
].map(([id, label]) => ({ id, label }));
export const SYS_PROJECT: Opt[] = [
  ["i_affarssystemet", "I affärssystemet"], ["eget", "Eget projektverktyg"], ["branschlosning", "Branschlösning"], ["excel", "Excel"],
  [SAMMA, "Samma system som ovan"], [VET_INTE, "Vet inte"],
].map(([id, label]) => ({ id, label }));

// ── Skärm 5 ──
export const INDUSTRIES: Opt[] = [...STANDARD_INDUSTRIES.map((i) => ({ id: i.slug, label: i.name })), { id: "annan", label: "Annan" }];
export const EMPLOYEES: Opt[] = [
  ["lt10", "Färre än 10"], ["10_49", "10–49"], ["50_249", "50–249"], ["250_999", "250–999"], ["1000", "1 000 eller fler"],
].map(([id, label]) => ({ id, label }));
export const USERS: Opt[] = [
  ["lt10", "Färre än 10"], ["10_49", "10–49"], ["50_149", "50–149"], ["150_499", "150–499"], ["500", "500 eller fler"], [VET_INTE, "Vet inte"],
].map(([id, label]) => ({ id, label }));
export const COMPANIES: Opt[] = [
  ["ett", "Ett bolag"], ["flera_sverige", "Flera bolag i Sverige"], ["lander_lika", "Bolag i flera länder, med ungefär samma arbetssätt"],
  ["lander_olika", "Bolag i flera länder, med olika arbetssätt eller regelverk"], [VET_INTE, "Vet inte"],
].map(([id, label]) => ({ id, label }));

// ── Skärm 6 ──
export const WHY: Opt[] = [
  { id: "support_slut", label: "Nuvarande system slutar supporteras eller utvecklas" },
  { id: "vaxer", label: "Vi växer, eller har köpt eller startat bolag" },
  { id: "samla", label: "Vi vill samla flera system i ett" },
  { id: "nya_krav", label: "Ny ledning eller nya krav, till exempel från revisor eller ägare" },
  { id: "ai", label: "Vi vill kunna använda AI och automatisering" },
  { id: "inget", label: "Inget särskilt, vi undersöker" },
  { id: "annat", label: "Annat" },
];
/** Fas, med stadiet besökaren själv har angett (stated_stage). */
export const PHASE: (Opt & { stage: number })[] = [
  { id: "undersoker", label: "Vi undersöker om vi behöver något nytt", stage: 2 },
  { id: "bestamt", label: "Vi har bestämt oss för att se över systemen", stage: 3 },
  { id: "jamfor_losningar", label: "Vi jämför olika lösningar", stage: 5 },
  { id: "jamfor_partners", label: "Vi jämför partners", stage: 6 },
  { id: "offerter", label: "Vi har fått offerter", stage: 7 },
];
export const TIMELINE: Opt[] = [
  ["6m", "Inom 6 månader"], ["6_12m", "Inom 6–12 månader"], ["senare", "Senare"], [VET_INTE, "Vet inte"],
].map(([id, label]) => ({ id, label }));

// ── Nivå 2: fördjupning ──
export interface DeepQuestion { id: string; module: "erp" | "sales" | "service" | "ai" | "projekt"; text: string; type: "single" | "multi"; options: Opt[] }
const o = (pairs: [string, string][], withVetInte = true): Opt[] => [...pairs.map(([id, label]) => ({ id, label })), ...(withVetInte ? [vetInte] : [])];
export const DEEP: Record<string, DeepQuestion> = Object.fromEntries(([
  { id: "a1", module: "erp", type: "multi", text: "Vad behöver ekonomin klara?", options: o([
    ["vanlig", "Vanlig redovisning och rapportering"], ["dimensioner", "Uppföljning per avdelning, projekt eller produkt (dimensioner)"],
    ["koncern", "Koncernredovisning och affärer mellan egna bolag"], ["valutor", "Flera valutor och olika länders regler"], ["budget", "Budget och prognos"]]) },
  { id: "a2", module: "erp", type: "multi", text: "Hur ser lager och logistik ut?", options: o([
    ["ett_lager", "Ett lager med enkla flöden"], ["flera_lager", "Flera lager"], ["plock", "Plock, pack och streckkod"],
    ["sparbarhet", "Spårbarhet med batch- eller serienummer"], ["3pl", "Lager som sköts av en extern logistikpartner (3PL)"],
    ["automatiserat", "Automatiserat lager eller egen transportplanering"]]) },
  { id: "a3", module: "erp", type: "multi", text: "Hur ser produktionen ut?", options: o([
    ["montering", "Enkel montering"], ["styckelistor", "Tillverkning med styckelistor, mot order eller lager"], ["planering", "Planering av kapacitet och material"],
    ["recept", "Recept och processtillverkning, till exempel livsmedel eller kemi"], ["flera_fabriker", "Flera fabriker"],
    ["kvalitet", "Kvalitetskontroll och certifiering"]]) },
  { id: "a4", module: "erp", type: "single", text: "Vad stämmer bäst?", options: o([
    ["snabbt", "Vi vill ha ett system som går snabbt att införa och är lätt att förvalta, även om vi får anpassa arbetssätt"],
    ["komplext", "Vi behöver ett system som klarar många bolag, länder och komplexa flöden, även om införandet blir större"]]) },
  { id: "s1", module: "sales", type: "multi", text: "Hur säljer ni?", options: o([
    ["b2b", "Direkt till företag (B2B)"], ["b2c", "Till konsumenter (B2C)"], ["aterforsaljare", "Via återförsäljare eller partners"],
    ["langa", "Långa affärer med många kontakter"], ["manga_sma", "Många mindre affärer"], ["abonnemang", "Abonnemang eller avtal som förnyas"]]) },
  { id: "s2", module: "sales", type: "multi", text: "Vad ska systemet hjälpa er med?", options: o([
    ["overblick", "Överblick över affärer och prognos"], ["offerter", "Offerter och avtal"], ["outlook", "Säljarnas arbete i Outlook och Teams"],
    ["leads", "Leads från webb och kampanjer"], ["utskick", "Utskick och segmentering"], ["event", "Event och webinarier"]]) },
  { id: "s3", module: "sales", type: "single", text: "Hur många arbetar med sälj och marknad?", options: o([["lt5", "Färre än 5"], ["5_19", "5–19"], ["20_49", "20–49"], ["50", "50 eller fler"]], false) },
  { id: "v1", module: "service", type: "multi", text: "Hur kontaktar kunderna er?", options: o([
    ["mejl", "Mejl"], ["telefon", "Telefon"], ["chatt", "Chatt eller sociala medier"], ["portal", "Kundportal eller självservice"], ["pa_plats", "Vi besöker kunden på plats"]]) },
  { id: "v2", module: "service", type: "multi", text: "Vad är viktigast att förbättra?", options: o([
    ["samla", "Samla alla ärenden på ett ställe"], ["sla", "Svarstider och avtalade servicenivåer (SLA)"], ["kunskapsbas", "Kunskapsbas för medarbetare och kunder"],
    ["fordela", "Fördela samtal och ärenden till rätt person"], ["planera", "Planera tekniker och besök"], ["reservdelar", "Reservdelar och utrustningens historik"]]) },
  { id: "v3", module: "service", type: "single", text: "Hur många tekniker arbetar ute hos kund?", options: o([["lt10", "Färre än 10"], ["10_49", "10–49"], ["50", "50 eller fler"]], false) },
  { id: "v3b", module: "service", type: "single", text: "Behöver teknikerna arbeta utan uppkoppling?", options: o([["ja", "Ja"], ["nej", "Nej"]]) },
  { id: "ai1", module: "ai", type: "multi", text: "Vad ska AI göra i er verksamhet?", options: AI_USES },
  { id: "ai2", module: "ai", type: "single", text: "Hur långt har ni kommit med AI?", options: o([
    ["inte_borjat", "Vi har inte börjat"], ["m365", "Vi använder Copilot i Microsoft 365 (Outlook, Teams, Word)"],
    ["testar", "Vi testar Copilot eller agenter i Dynamics 365"], ["i_drift", "Vi har agenter i drift"]]) },
  { id: "ai3", module: "ai", type: "single", text: "Hur ser underlaget ut?", options: o([
    ["samlat", "Det mesta finns samlat i ett eller två system"], ["spritt", "Det är spritt över flera system"], ["excel", "Mycket finns i Excel, mejl och dokument"]]) },
  { id: "ai4", module: "ai", type: "single", text: "Finns det riktlinjer för hur AI får användas hos er?", options: o([["ja", "Ja"], ["pa_gang", "Håller på att tas fram"], ["nej", "Nej"]]) },
  { id: "p1", module: "projekt", type: "multi", text: "Vilka slags projekt har ni?", options: o([
    ["konsult", "Konsulttjänster på löpande räkning"], ["fastpris", "Fastprisprojekt"], ["material", "Projekt med material och inköp"],
    ["langa", "Långa leveransprojekt"], ["interna", "Interna projekt"]]) },
  { id: "p2", module: "projekt", type: "multi", text: "Vad behöver ni kunna styra?", options: o([
    ["offert", "Offert och kalkyl"], ["bemanning", "Bemanning och beläggning"], ["tid", "Tid och utlägg"], ["fakturering", "Fakturering och marginal"],
    ["uppfoljning", "Uppföljning för ekonomin"]]) },
] as DeepQuestion[]).map((q) => [q.id, q]));

// ── Behovskorten på startsidan (Del 1.1) ──
export interface NeedCard { key: string; label: string; g1?: string; g2: string; erpScope?: string[]; crmScope?: string[] }
export const NEED_CARDS: NeedCard[] = [
  { key: "ekonomi", label: "Ekonomi och rapportering", g1: "byta", g2: "erp", erpScope: ["ekonomi"] },
  { key: "forsaljning", label: "Försäljning och kundrelationer", g1: "byta", g2: "crm", crmScope: ["salj"] },
  { key: "supply_chain", label: "Supply chain och logistik", g1: "byta", g2: "erp", erpScope: ["lager", "inkop_order"] },
  { key: "tillverkning", label: "Tillverkning", g1: "byta", g2: "erp", erpScope: ["produktion"] },
  { key: "service", label: "Service och fältservice", g1: "byta", g2: "crm", crmScope: ["kundservice", "faltservice"] },
  { key: "projekt", label: "Projektverksamhet", g1: "byta", g2: "erp", erpScope: ["projekt"] },
  { key: "flera", label: "Flera områden", g2: "bada" },
  { key: "vet_inte", label: "Vet inte ännu", g2: VET_INTE },
];

export type Answers = Record<string, string[]>;
export const labelOf = (opts: Opt[], id: string | undefined) => opts.find((x) => x.id === id)?.label ?? "";
export const labelsOf = (opts: Opt[], ids: string[] = []) => ids.map((id) => labelOf(opts, id)).filter(Boolean);

/** Flerval med exklusiva alternativ: ett exklusivt val tömmer övriga, och tvärtom. */
export function toggle(current: string[], opt: Opt, opts: Opt[]): string[] {
  if (current.includes(opt.id)) return current.filter((v) => v !== opt.id);
  if (opt.exclusive) return [opt.id];
  const exclusive = new Set(opts.filter((x) => x.exclusive).map((x) => x.id));
  return [...current.filter((v) => !exclusive.has(v)), opt.id];
}
