// Produkttaggar för sidor (Etapp 1 Del E). En taggregel = sökvägsmönster (* som jokertecken) + en eller flera taggar.
// Till skillnad från stadiereglerna (första träff gäller) kombineras alla träffar. Taggarna säger vad sidan handlar om,
// inte vad besökaren ska köpa. Partnerprofiler får inga egna taggar: deras produktområden räknas som indirekt intresse.
import { normalizeStagePath, patternRegex } from "./pageStage.ts";

export const PAGE_TAGS = [
  "bc", "fscm", "sales", "marketing", "customer_insights", "customer_service", "field_service", "contact_center",
  "project_operations", "commerce", "hr", "crm_allmant", "erp_allmant", "copilot_ai", "copilot_studio", "agents",
  "power_platform", "power_apps", "power_automate", "power_bi", "fabric", "fpaa", "integration", "isv",
] as const;
export type PageTag = (typeof PAGE_TAGS)[number];

export const PAGE_TAG_LABELS: Record<PageTag, string> = {
  bc: "Business Central",
  fscm: "Finance & Supply Chain",
  sales: "Sales",
  marketing: "Marketing",
  customer_insights: "Customer Insights",
  customer_service: "Customer Service",
  field_service: "Field Service",
  contact_center: "Contact Center",
  project_operations: "Project Operations",
  commerce: "Commerce",
  hr: "Human Resources",
  crm_allmant: "CRM allmänt",
  erp_allmant: "Affärssystem (ERP) allmänt",
  copilot_ai: "Copilot och AI",
  copilot_studio: "Copilot Studio",
  agents: "Agenter",
  power_platform: "Power Platform",
  power_apps: "Power Apps",
  power_automate: "Power Automate",
  power_bi: "Power BI",
  fabric: "Fabric",
  fpaa: "Budget, prognos och planering",
  integration: "Integration",
  isv: "Tilläggslösningar (ISV)",
};

export interface PageTagRule { pattern: string; tags: string[]; active?: boolean }

const ORDER = new Map<string, number>(PAGE_TAGS.map((t, i) => [t, i]));
/** Bara tillåtna taggar, utan dubbletter, i listans fasta ordning. */
export function normalizeTags(tags: readonly string[] | null | undefined): PageTag[] {
  return [...new Set((tags ?? []).filter((t) => ORDER.has(t)))].sort((a, b) => ORDER.get(a)! - ORDER.get(b)!) as PageTag[];
}

/** Partnerprofil (/partner/... eller /basic/...): taggas inte av regler, produktområdena är indirekt intresse. */
export function isPartnerProfilePath(path: string): boolean {
  return /^\/(?:partner|basic)\/[^/]+\//.test(normalizeStagePath(path));
}

/** Alla taggar för en sökväg: varje aktiv regel som matchar bidrar. */
export function tagsForPath(rules: PageTagRule[], path: string): PageTag[] {
  if (isPartnerProfilePath(path)) return [];
  const p = normalizeStagePath(path);
  const found: string[] = [];
  for (const r of rules) if (r.active !== false && patternRegex(r.pattern).test(p)) found.push(...r.tags);
  return normalizeTags(found);
}

// Produktområden så som de står på partners, tilläggslösningar och i partnerprofilens produktadresser.
const AREA_TAGS: Record<string, PageTag[]> = {
  "business central": ["bc"], "business-central": ["bc"],
  finance: ["fscm"], "supply chain management": ["fscm"], "f&scm": ["fscm"], "finance & scm": ["fscm"],
  "finance & supply chain management": ["fscm"], "finance & supply chain": ["fscm"], "finance-supply-chain": ["fscm"],
  sales: ["sales"],
  "customer insights (marketing)": ["marketing", "customer_insights"], "customer insights": ["marketing", "customer_insights"],
  "customer-insights": ["marketing", "customer_insights"], marketing: ["marketing", "customer_insights"],
  "customer service": ["customer_service"], "customer-service": ["customer_service"],
  "field service": ["field_service"], "field-service": ["field_service"],
  "contact center": ["contact_center"], "contact-center": ["contact_center"],
  "project operations": ["project_operations"], "project-operations": ["project_operations"],
  commerce: ["commerce"],
  "human resources": ["hr"], "human-resources": ["hr"],
  crm: ["crm_allmant"],
};
/** Taggar för en lista produktområden. Okända namn hoppas över. */
export function areaTags(names: readonly string[] | null | undefined): PageTag[] {
  return normalizeTags((names ?? []).flatMap((n) => AREA_TAGS[String(n).trim().toLowerCase()] ?? []));
}

export interface TagPreviewRow { tag: PageTag; active: number; draft: number }
/** Sidvisningar per tagg med aktiv version och med utkastet. Taggar utan sidvisningar i båda utelämnas. */
export function previewTagChange(active: PageTagRule[], draft: PageTagRule[], pathViews: { path: string; views: number }[]): TagPreviewRow[] {
  const count = new Map<PageTag, { active: number; draft: number }>(PAGE_TAGS.map((t) => [t, { active: 0, draft: 0 }]));
  for (const row of pathViews) {
    const views = Number(row.views) || 0;
    for (const t of tagsForPath(active, row.path)) count.get(t)!.active += views;
    for (const t of tagsForPath(draft, row.path)) count.get(t)!.draft += views;
  }
  return PAGE_TAGS.map((tag) => ({ tag, ...count.get(tag)! })).filter((r) => r.active || r.draft);
}
