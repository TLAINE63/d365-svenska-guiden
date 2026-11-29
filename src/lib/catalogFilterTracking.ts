import { STANDARD_INDUSTRIES } from "@/data/standardIndustries";

export type CatalogFilterDimension = "bransch" | "produkt" | "geografi" | "storlek";
export type CatalogFilterEvent = { dimension: CatalogFilterDimension; value: string; kind: "filter" | "search" };

const PRODUCT_SEARCH_VALUES: Record<string, string> = {
  "business central": "Business Central",
  bc: "Business Central",
  "finance & supply chain management": "Finance & Supply Chain Management (F&O)",
  "finance & supply chain management (f&o)": "Finance & Supply Chain Management (F&O)",
  "finance & scm": "Finance & Supply Chain Management (F&O)",
  "f&scm": "Finance & Supply Chain Management (F&O)",
  "f&o": "Finance & Supply Chain Management (F&O)",
  sales: "Sales & Marketing",
  "sales & marketing": "Sales & Marketing",
  "customer insights": "Sales & Marketing",
  "customer service": "Service",
  "field service": "Service",
  "contact center": "Service",
  service: "Service",
};

const normalize = (value: string) => value.trim().toLocaleLowerCase("sv").replace(/\s+/g, " ");

/** Returns only known catalog dimensions; the visitor's raw search text is never retained. */
export function matchCatalogSearch(query: string): CatalogFilterEvent[] {
  const normalized = normalize(query);
  if (!normalized) return [];
  const matches: CatalogFilterEvent[] = [];
  for (const industry of STANDARD_INDUSTRIES) {
    if ([industry.name, industry.short].some((label) => normalize(label) === normalized)) {
      matches.push({ dimension: "bransch", value: industry.name, kind: "search" });
    }
  }
  const product = PRODUCT_SEARCH_VALUES[normalized];
  if (product) matches.push({ dimension: "produkt", value: product, kind: "search" });
  return matches;
}

export function catalogFilterEvents(filters: Partial<Record<CatalogFilterDimension, string | string[] | null | undefined>>): CatalogFilterEvent[] {
  const events: CatalogFilterEvent[] = [];
  for (const dimension of ["bransch", "produkt", "geografi", "storlek"] as const) {
    const selected = filters[dimension];
    const values = Array.isArray(selected) ? selected : selected ? [selected] : [];
    for (const value of values) {
      const cleaned = value.trim().slice(0, 200);
      if (cleaned) events.push({ dimension, value: cleaned, kind: "filter" });
    }
  }
  return events;
}
