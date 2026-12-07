import pages from "@/data/partnerProductPages.json";

/**
 * Produktadresser (/partner/:slug/:produkt/) som är egna sökbara sidor, godkända av Thomas 2026-12-07.
 * Alla andra produktadresser visar samma innehåll för köparen men pekar på huvudprofilen som canonical.
 * Lägg till en rad i partnerProductPages.json för att göra fler adresser till egna sidor.
 */
export interface ProductPageSeo { title: string; description: string }

const PAGES = pages as Record<string, ProductPageSeo>;

export function productPageSeo(partnerSlug: string | undefined | null, productSlug: string | undefined | null): ProductPageSeo | null {
  if (!partnerSlug || !productSlug) return null;
  return PAGES[`${partnerSlug}/${productSlug.toLowerCase()}`] ?? null;
}

/** Sökvägar till alla egna sökbara produktsidor, med avslutande snedstreck. */
export const INDEXABLE_PRODUCT_PATHS: string[] = Object.keys(PAGES).map((k) => `/partner/${k}/`);
