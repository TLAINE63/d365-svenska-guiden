/**
 * Gemensam marknadsöversikt på /aktuellt/: flikar per innehållstyp och produktområden.
 * Bara visning och filtrering. Datakällorna (analyser, partnernytt, INSIDE, event) är
 * oförändrade och blandas aldrig i samma lista, så avsändaren framgår alltid.
 */
import type { AktuelltArticle } from "@/lib/aktuellt";
import type { PartnerNewsItem, PartnerNewsProductArea, PartnerNewsType } from "@/hooks/usePartnerNews";

export const HUB_TABS = [
  { key: "alla", label: "Alla" },
  { key: "analys", label: "Nyheter & analyser" },
  { key: "partnernytt", label: "Partnernytt" },
  { key: "kundcase", label: "Kundcase" },
  { key: "inside", label: "INSIDE" },
  { key: "event", label: "Event" },
] as const;
export type HubTab = (typeof HUB_TABS)[number]["key"];

/** Äldre filterlänkar till /aktuellt/ (produkt, ämne m.m.) gäller analyserna. */
const ANALYSIS_PARAMS = ["produkt", "amne", "kund", "status", "bransch", "sortera"];

export function resolveHubTab(params: URLSearchParams): HubTab {
  const typ = params.get("typ");
  if (HUB_TABS.some((t) => t.key === typ)) return typ as HubTab;
  return ANALYSIS_PARAMS.some((p) => params.get(p)) ? "analys" : "alla";
}

export const hubTabPath = (tab: HubTab, area?: string | null) => {
  const q = new URLSearchParams();
  if (tab !== "alla") q.set("typ", tab);
  if (area && HUB_AREA_TABS.includes(tab)) q.set("omrade", area);
  const s = q.toString();
  return s ? `/aktuellt/?${s}` : "/aktuellt/";
};

/** Produktområden som spänner över analysernas produktnycklar och partnernyttens områden. */
export const HUB_AREAS: { key: string; label: string; aktuellt: string[]; news: PartnerNewsProductArea[] }[] = [
  { key: "business-central", label: "Business\u00A0Central", aktuellt: ["business-central"], news: ["business-central"] },
  { key: "finance-scm", label: "Finance & Supply Chain", aktuellt: ["finance", "supply-chain", "project-operations", "commerce", "human-resources"], news: ["finance-scm"] },
  { key: "crm", label: "CRM", aktuellt: ["sales", "customer-service", "field-service", "customer-insights", "contact-center"], news: ["crm-sales", "crm-service", "crm"] },
  { key: "power-platform", label: "Power Platform", aktuellt: ["power-platform", "power-bi", "fabric"], news: ["power-platform"] },
  { key: "ai", label: "AI och agenter", aktuellt: ["copilot", "copilot-studio"], news: ["microsoft-ai"] },
];

/** Flikar där produktområdet går att välja: INSIDE och event saknar produkttaggar. */
export const HUB_AREA_TABS: HubTab[] = ["alla", "partnernytt", "kundcase"];

const areaOf = (key: string | null | undefined) => HUB_AREAS.find((a) => a.key === key);

export function articleInArea(a: Pick<AktuelltArticle, "product_keys">, area: string | null | undefined): boolean {
  const def = areaOf(area);
  if (!def) return true;
  return (a.product_keys ?? []).some((k) => def.aktuellt.includes(k));
}

const newsAreas = (n: Pick<PartnerNewsItem, "product_area" | "product_areas">) =>
  n.product_areas && n.product_areas.length > 0 ? n.product_areas : [n.product_area];

export function newsInArea(n: Pick<PartnerNewsItem, "product_area" | "product_areas">, area: string | null | undefined): boolean {
  const def = areaOf(area);
  if (!def) return true;
  return newsAreas(n).some((k) => def.news.includes(k));
}

const EVENT_TYPES: PartnerNewsType[] = ["event", "webinar"];
export type NewsGroup = "partnernytt" | "kundcase" | "event";

/** Varje partnernyhet hör till exakt en grupp, så samma post aldrig visas under två rubriker. */
export function newsGroup(n: Pick<PartnerNewsItem, "news_type">): NewsGroup {
  if (n.news_type === "kundcase") return "kundcase";
  return EVENT_TYPES.includes(n.news_type) ? "event" : "partnernytt";
}

/** Bara partnernas egna poster: Microsoft-källor hör till analyserna, inte Partnernytt. */
export function partnerNewsFor<T extends Pick<PartnerNewsItem, "news_type" | "source_org" | "product_area" | "product_areas">>(
  items: T[], group: NewsGroup, area?: string | null,
): T[] {
  return items.filter((n) => n.source_org !== "microsoft" && newsGroup(n) === group && newsInArea(n, area));
}

/** Visa bara produktområden som har publicerat innehåll. */
export function availableHubAreas(
  articles: Pick<AktuelltArticle, "product_keys">[],
  news: Pick<PartnerNewsItem, "product_area" | "product_areas" | "source_org">[],
) {
  const partnerNews = news.filter((n) => n.source_org !== "microsoft");
  return HUB_AREAS.filter((a) => articles.some((x) => articleInArea(x, a.key)) || partnerNews.some((x) => newsInArea(x, a.key)));
}
