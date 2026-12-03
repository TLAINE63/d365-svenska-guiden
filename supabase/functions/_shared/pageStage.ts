// Stadiemärkning av sidor: en regel = sökvägsmönster (* som jokertecken) + stadium. Första aktiva regeln i prioritetsordning gäller.
// Samma modul används i webbläsaren, vid prerender och i classify-pages; SQL-funktionen page_stage_for_path följer samma regler.

export const PAGE_STAGES = ["1", "2", "3", "4", "5", "6", "7", "efter", "partner", "partneradmin", "neutral", "omarkt"] as const;
export type PageStage = (typeof PAGE_STAGES)[number];
export const ASSIGNABLE_STAGES = PAGE_STAGES.filter((s) => s !== "omarkt");
export const BUYER_STAGES = ["1", "2", "3", "4", "5", "6", "7"] as const;

/** Stadiernas namn (koderna 1–7 är oförändrade, bara namnen byttes 2026-12-03). */
export const PAGE_STAGE_NAMES: Record<PageStage, string> = {
  "1": "Omvärldsorientering",
  "2": "Problemidentifiering",
  "3": "Förändringsbehov",
  "4": "Behovsstrukturering",
  "5": "Lösningsutvärdering",
  "6": "Partnerutvärdering",
  "7": "Beslutsförberedelse",
  efter: "Befintlig kund",
  partner: "Sidor för partners",
  partneradmin: "Partneradministration",
  neutral: "Navigation och information",
  omarkt: "Omärkt",
};

/** Köparens fråga i varje stadium. */
export const PAGE_STAGE_QUESTIONS: Partial<Record<PageStage, string>> = {
  "1": "Vad händer på marknaden?",
  "2": "Varför fungerar det inte bättre?",
  "3": "Behöver vi agera nu?",
  "4": "Vad behöver vi egentligen?",
  "5": "Vilken väg ska vi välja?",
  "6": "Vem kan hjälpa oss?",
  "7": "Hur kommer vi vidare till ett beslut?",
};

/** Namn med stadiets siffra först, för listor och väljare. */
export const PAGE_STAGE_LABELS = Object.fromEntries(
  PAGE_STAGES.map((s) => [s, /^[1-7]$/.test(s) ? `${s} ${PAGE_STAGE_NAMES[s]}` : PAGE_STAGE_NAMES[s]]),
) as Record<PageStage, string>;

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
  pages: { path: string; stage: PageStage; stage_label: string }[];
  highest_buyer_stage: string | null;
  has_existing_customer_pages: boolean;
}

/** Klassar en lista sökvägar. Högsta köparstadium räknar bara 1–7. */
export function classifyPaths(rules: PageStageRule[], paths: string[]): PageClassification {
  const pages = paths.map((path) => {
    const stage = stageForPath(rules, path);
    return { path, stage, stage_label: PAGE_STAGE_NAMES[stage] };
  });
  const buyer = pages.map((p) => Number(p.stage)).filter((n) => n >= 1 && n <= 7);
  return {
    pages,
    highest_buyer_stage: buyer.length ? String(Math.max(...buyer)) : null,
    has_existing_customer_pages: pages.some((p) => p.stage === "efter"),
  };
}

// ── Utkast, versioner och förhandsgranskning (Del H) ──────────────────────────────────────────────
// Reglerna i page_stage_rules är den aktiva versionen. Ändringar görs i utkastet (page_stage_rule_drafts)
// och gäller först när utkastet aktiveras; då skapas en ny version och sidvisningarna räknas om.

export interface StageRuleRow extends PageStageRule { id: string; comment?: string | null }
export type DraftRuleStatus = "ny" | "andrad" | "oforandrad";

// Alla fält på regeln jämförs, så nya kolumner (t.ex. existing_customer_context) räknas som ändringar utan kodändring här.
const IGNORED_RULE_KEYS = new Set(["id", "created_at", "updated_at", "status"]);
const comparable = (r: StageRuleRow) => JSON.stringify(
  Object.entries(r as unknown as Record<string, unknown>)
    .filter(([k]) => !IGNORED_RULE_KEYS.has(k))
    .map(([k, v]) => [k, k === "pattern" ? String(v).trim().toLowerCase() : k === "active" ? v !== false : v ?? ""])
    .sort(([a], [b]) => String(a).localeCompare(String(b))),
);
const sameRule = (a: StageRuleRow, b: StageRuleRow) => comparable(a) === comparable(b);

/** Skillnaden mellan aktiv version och utkast: status per utkastregel, borttagna regler och antal ändringar. */
export function diffStageRules<T extends StageRuleRow>(active: T[], draft: T[]): { status: Record<string, DraftRuleStatus>; removed: T[]; changes: number } {
  const byId = new Map(active.map((r) => [r.id, r]));
  const status: Record<string, DraftRuleStatus> = {};
  for (const r of draft) {
    const before = byId.get(r.id);
    status[r.id] = !before ? "ny" : sameRule(before, r) ? "oforandrad" : "andrad";
  }
  const draftIds = new Set(draft.map((r) => r.id));
  const removed = active.filter((r) => !draftIds.has(r.id));
  return { status, removed, changes: removed.length + Object.values(status).filter((s) => s !== "oforandrad").length };
}

export interface StagePreview {
  distribution: { stage: PageStage; active: number; draft: number }[];
  changes: { path: string; views: number; from: PageStage; to: PageStage }[];
  changed_paths: number;
  changed_views: number;
  total_views: number;
}

/** Fördelning per stadium med aktiv version och med utkastet, samt de sökvägar som byter stadium mest (flest sidvisningar först). */
export function previewStageChange(active: PageStageRule[], draft: PageStageRule[], pathViews: { path: string; views: number }[], limit = 20): StagePreview {
  const a = sortStageRules([...active]);
  const d = sortStageRules([...draft]);
  const count = Object.fromEntries(PAGE_STAGES.map((s) => [s, { active: 0, draft: 0 }])) as Record<PageStage, { active: number; draft: number }>;
  const changes: StagePreview["changes"] = [];
  let total = 0;
  for (const row of pathViews) {
    const views = Number(row.views) || 0;
    const from = stageForPath(a, row.path);
    const to = stageForPath(d, row.path);
    count[from].active += views;
    count[to].draft += views;
    total += views;
    if (from !== to) changes.push({ path: normalizeStagePath(row.path), views, from, to });
  }
  changes.sort((x, y) => y.views - x.views || x.path.localeCompare(y.path));
  return {
    distribution: PAGE_STAGES.map((stage) => ({ stage, ...count[stage] })),
    changes: changes.slice(0, limit),
    changed_paths: changes.length,
    changed_views: changes.reduce((s, c) => s + c.views, 0),
    total_views: total,
  };
}
