// Stadiemärkning av sidor: en regel = sökvägsmönster (* som jokertecken) + stadium. Första aktiva regeln i prioritetsordning gäller.
// Samma modul används i webbläsaren, vid prerender och i classify-pages; SQL-funktionen page_stage_for_path följer samma regler.

export const PAGE_STAGES = ["1", "2", "3", "4", "5", "6", "7", "efter", "partner", "neutral", "omarkt"] as const;
export type PageStage = (typeof PAGE_STAGES)[number];
export const ASSIGNABLE_STAGES = PAGE_STAGES.filter((s) => s !== "omarkt");
export const BUYER_STAGES = ["1", "2", "3", "4", "5", "6", "7"] as const;

export const PAGE_STAGE_LABELS: Record<PageStage, string> = {
  "1": "1 Fungerar, vill hålla sig uppdaterad",
  "2": "2 Friktion, oklart varifrån",
  "3": "3 Triggerhändelse tvingar fram utvärdering",
  "4": "4 Strukturera vad som behövs",
  "5": "5 Väga olika vägar framåt",
  "6": "6 Jämföra partners",
  "7": "7 Nära ett beslut",
  efter: "Befintlig kund",
  partner: "Sidor för partners",
  neutral: "Navigation och information",
  omarkt: "Omärkt",
};

export interface PageStageRule { pattern: string; stage: string; priority: number; active?: boolean }

/** Startregler i den ordning de prövas. Databasen (page_stage_rules) är källan; listan är reserv och underlag för första ifyllnaden. */
const DEFAULT_GROUPS: [PageStage, string[]][] = [
  ["partner", ["/partnerprogram/*", "/partnerprogram/", "/isvprogram/", "/partnernytt/", "/partnerstatistik/"]],
  ["neutral", ["/", "/kunskapscenter/", "/guider/", "/upphandlingsguiden/", "/om-*", "/kontakt/", "/dataskydd/", "/friskrivning/", "/agande-och-intressen/", "/lankar-till-d365/", "/partners-sitemap/", "/qa/", "/fraga/", "/konto/", "/konto/*", "/admin/*"]],
  ["3", ["/aktuellt/*migrering*"]],
  ["1", ["/aktuellt/*"]],
  ["1", ["/artiklar/copilot-*", "/artiklar/*work-iq*", "/artiklar/*frontier-firm*", "/artiklar/*owned-intelligence*", "/artiklar/*ai-skiftet*", "/artiklar/*release-wave*", "/artiklar/*flyttar-in-i-copilot*"]],
  ["1", ["/kunskapscenter/agents/*", "/kunskapscenter/copilot/*", "/copilot/", "/ai/", "/ai/exempel/", "/agents/", "/aioversikt/"]],
  ["1", ["/webinar/", "/webinar/*", "/events/", "/events/*", "/d365-inside/"]],
  ["2", ["/vad-ar-dynamics-365/", "/kunskapscenter/video/*", "/ai-readiness/", "/artiklar/ai-i-erp-riskbild/", "/systemkollen/"]],
  ["3", ["/nav-till-business-central/"]],
  ["7", ["/second-opinion/"]],
  ["efter", ["/befintlig-kund/", "/guider/byta-dynamics-partner/", "/guider/dynamics-365-support-forvaltning/", "/guider/optimera-dynamics-365/", "/guider/budget-prognos-planering-dynamics-365/"]],
  ["6", ["/valjdynamics365partner/", "/guider/valja-*", "/alla-d365-partners/", "/partners-per-bransch/", "/*-partners-sverige/", "/dynamics-365-partners-in-sweden/", "/partner/*", "/basic/*", "/jamfor-partners/", "/kompetens/", "/forfragan/", "/kunskapscenter/partners/", "/kunskapscenter/businesscentral/valja-partner/", "/artiklar/partnervalet-*", "/artiklar/valja-affarssystem-och-partner/", "/artiklar/ai-sok-dynamics-365-partners/", "/artiklar/vivicta-dynamics-365-partner/", "/artiklar/affarssystem-bygg-installation/"]],
  ["5", ["/jamfor/*", "/priser/", "/kostnad/", "/implementationskalkylator/", "/kunskapscenter/businesscentral/licenser-priser/", "/*/matchningstest/"]],
  ["5", ["/isv/produkt/*", "/business-central/tillagg/*", "/customer-engagement/tillagg/*", "/kunskapscenter/business-central-tillagg/", "/kunskapscenter/dynamics-365-tillagg/", "/kunskapscenter/businesscentral/tillagg-*", "/kunskapscenter/businesscentral/isv-tillaggsapplikationer/"]],
  ["4", ["/kom-igang/", "/ERPbehovsanalys/", "/CRMbehovsanalys/", "/kundservice-behovsanalys/", "/kravspecifikation*", "/guider/kravspecifikation-*", "/beslutsmognad/", "/verksamhetsvardering/", "/*/roi-kalkylator/"]],
  ["4", ["/affarssystem/", "/crm/", "/businesscentral/", "/finance-supply-chain/", "/d365*/", "/kundservicesystem/", "/faltservicesystem/", "/kunskapscenter/*"]],
  ["4", ["/branscher/*", "/artiklar/dynamics-365-*", "/artiklar/affarssystem-*", "/artiklar/branschkunskap-konkurrensfordelen/"]],
];

export const DEFAULT_STAGE_RULES: PageStageRule[] = DEFAULT_GROUPS
  .flatMap(([stage, patterns]) => patterns.map((pattern) => ({ pattern, stage })))
  .map((r, i) => ({ ...r, priority: (i + 1) * 10, active: true }));

/** Sökväg utan frågesträng och ankare, med gemener och avslutande snedstreck. */
export function normalizeStagePath(path: string): string {
  let p = String(path ?? "").split("?")[0].split("#")[0].trim().toLowerCase();
  if (!p.startsWith("/")) p = "/" + p;
  if (!p.endsWith("/")) p += "/";
  return p;
}

const regexCache = new Map<string, RegExp>();
function patternRegex(pattern: string): RegExp {
  let re = regexCache.get(pattern);
  if (!re) {
    const src = pattern.trim().toLowerCase().split("*").map((part) => part.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join(".*");
    re = new RegExp(`^${src}$`);
    regexCache.set(pattern, re);
  }
  return re;
}

export function sortStageRules<T extends PageStageRule>(rules: T[]): T[] {
  return rules.filter((r) => r.active !== false).sort((a, b) => a.priority - b.priority || a.pattern.localeCompare(b.pattern));
}

/** Stadium för en sökväg. `rules` ska vara sorterade (sortStageRules). Ingen träff ger "omarkt". */
export function stageForPath(rules: PageStageRule[], path: string): PageStage {
  const p = normalizeStagePath(path);
  for (const r of rules) {
    if (patternRegex(r.pattern).test(p)) return (PAGE_STAGES as readonly string[]).includes(r.stage) ? (r.stage as PageStage) : "omarkt";
  }
  return "omarkt";
}

export interface PageClassification {
  pages: { path: string; stage: PageStage }[];
  highest_buyer_stage: string | null;
  has_existing_customer_pages: boolean;
}

/** Klassar en lista sökvägar. Högsta köparstadium räknar bara 1–7. */
export function classifyPaths(rules: PageStageRule[], paths: string[]): PageClassification {
  const pages = paths.map((path) => ({ path, stage: stageForPath(rules, path) }));
  const buyer = pages.map((p) => Number(p.stage)).filter((n) => n >= 1 && n <= 7);
  return {
    pages,
    highest_buyer_stage: buyer.length ? String(Math.max(...buyer)) : null,
    has_existing_customer_pages: pages.some((p) => p.stage === "efter"),
  };
}
