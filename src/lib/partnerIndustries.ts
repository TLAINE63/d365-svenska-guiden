import type { DatabasePartner } from "@/hooks/usePartners";

const PRODUCT_KEYS = ["bc", "fsc", "sales", "service", "crm"] as const;

/**
 * Collect ALL industry names a partner is associated with.
 * Covers:
 *  - top-level industries / secondary_industries
 *  - product_filters[bc|fsc|sales|service|crm].industries + secondaryIndustries
 *
 * Single source of truth so /branscher, /partners-per-bransch and
 * useCoveredIndustries always agree.
 */
export function collectPartnerIndustries(p: DatabasePartner): Set<string> {
  const set = new Set<string>();
  (p.industries || []).forEach((i) => set.add(i));
  (p.secondary_industries || []).forEach((i) => set.add(i));
  const pf: any = p.product_filters || {};
  PRODUCT_KEYS.forEach((k) => {
    (pf?.[k]?.industries || []).forEach((i: string) => set.add(i));
    (pf?.[k]?.secondaryIndustries || []).forEach((i: string) => set.add(i));
  });
  return set;
}

/**
 * Publika listor läser ofta bara toppfältet industries. Är det tomt används partnerns egna
 * registrerade fokusbranscher per produktområde, så att partnern inte ser ut att sakna bransch.
 * Ett ifyllt toppfält ändras aldrig och inget skrivs tillbaka till databasen.
 */
export function withProductIndustries<T extends { industries?: string[] | null; product_filters?: unknown }>(p: T): T {
  if (Array.isArray(p.industries) && p.industries.length > 0) return p;
  const pf = p.product_filters && typeof p.product_filters === "object" ? (p.product_filters as Record<string, { industries?: unknown } | undefined>) : {};
  const found: string[] = [];
  PRODUCT_KEYS.forEach((k) => {
    const list = pf[k]?.industries;
    if (Array.isArray(list)) list.forEach((i) => { if (typeof i === "string" && i.trim() && !found.includes(i)) found.push(i); });
  });
  return { ...p, industries: found };
}
