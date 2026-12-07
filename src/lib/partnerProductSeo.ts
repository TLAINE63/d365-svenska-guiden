import pages from "@/data/partnerProductPages.json";
import { META_DESCRIPTION_MAX } from "@/lib/metaDescription";
import { brandName } from "@/lib/premiumProfileView";

/**
 * Produktadresser (/partner/:slug/:produkt/) som är egna sökbara sidor, godkända av Thomas 2026-12-07.
 * partnerProductPages.json listar bara VILKA adresser som är egna sidor. Titel och beskrivning byggs här
 * ur partnerns egna produktvisa uppgifter, så att de följer med när partnern ändrar via sin profileringslänk.
 * Alla andra produktadresser visar samma innehåll för köparen men pekar på huvudprofilen som canonical.
 */
export interface ProductPageSeo { title: string; description: string }

const APPROVED = new Set(pages as string[]);

/** Produktadress → rubrikled och nycklar i partnerns produktvisa uppgifter (product_filters). */
const PRODUCT: Record<string, { label: string; keys: string[] }> = {
  "business-central": { label: "Business Central-partner", keys: ["bc"] },
  "finance-supply-chain": { label: "Dynamics 365 F&SCM-partner", keys: ["fsc"] },
  crm: { label: "Dynamics 365 CRM-partner", keys: ["sales", "service", "crm"] },
};

interface SeoPartner { slug?: string | null; name?: string | null; product_filters?: unknown }

function listOf(pf: Record<string, any>, keys: string[], field: string): string[] {
  const out = new Set<string>();
  for (const k of keys) for (const v of Array.isArray(pf[k]?.[field]) ? pf[k][field] : []) if (typeof v === "string" && v.trim()) out.add(v.trim());
  return [...out];
}

function joinSv(items: string[]): string {
  return items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} och ${items[items.length - 1]}`;
}

export function isOwnProductPage(partnerSlug: string | undefined | null, productSlug: string | undefined | null): boolean {
  return Boolean(partnerSlug && productSlug && APPROVED.has(`${partnerSlug}/${productSlug.toLowerCase()}`));
}

/** Titel och beskrivning för en godkänd produktsida, eller null när adressen ska följa huvudprofilen. */
export function productPageSeo(partner: SeoPartner | undefined | null, productSlug: string | undefined | null): ProductPageSeo | null {
  const product = productSlug ? PRODUCT[productSlug.toLowerCase()] : undefined;
  if (!partner?.slug || !partner.name || !product || !isOwnProductPage(partner.slug, productSlug)) return null;
  const pf = (partner.product_filters || {}) as Record<string, any>;
  // Har partnern tagit bort produktområdet finns ingen egen sökbar sida kvar, även om adressen är godkänd.
  if (!product.keys.some((k) => pf[k] && typeof pf[k] === "object")) return null;
  // Bara produktområdets egna branscher och kunder: inget lånas från partnerns övriga områden.
  const industries = listOf(pf, product.keys, "industries").slice(0, 3);
  const closing = listOf(pf, product.keys, "customerExamples").length > 0
    ? "Se kunder, leveransmodell och kontaktväg."
    : "Se leveransmodell, målgrupp och kontaktväg.";
  const name = brandName(partner.name);
  const base = `${name} som ${product.label}`;
  let description = `${base}. ${closing}`;
  // Så många av partnerns fokusbranscher som ryms i en hel beskrivning.
  for (let n = industries.length; n > 0; n--) {
    const candidate = `${base} med fokus på ${joinSv(industries.slice(0, n))}. ${closing}`;
    if (candidate.length <= META_DESCRIPTION_MAX) { description = candidate; break; }
  }
  return { title: `${name}: ${product.label}`, description };
}

/** Sökvägar till alla egna sökbara produktsidor, med avslutande snedstreck. */
export const INDEXABLE_PRODUCT_PATHS: string[] = [...APPROVED].map((k) => `/partner/${k}/`);
