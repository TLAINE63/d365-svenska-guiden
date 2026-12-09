import type { IsvSolution } from "@/data/bcIsvSolutions";
import { deliveryLabel, deliveryModelFromType } from "@/data/bcIsvSolutions";
import { ISV_SOLUTION_KIND_LABEL, solutionKindOf } from "@/lib/isvSolutionKind";
import { standardIndustriesFor } from "@/lib/isvIndustries";
import { matchVerifiedPartner, productExposure, type FeaturedPartnerLite } from "@/lib/isvVisibility";
import { httpsUrl } from "@/lib/isvPresentation";

/** Lösningar utan angivna produkter räknas som Business Central-tillägg. */
export const isvCardProducts = (s: Pick<IsvSolution, "products">): string[] =>
  s.products?.length ? s.products : ["Business Central"];

export type IsvCardTier = "presence" | "basic";

/**
 * Kortets kommersiella utformning följer bara produktens egen ISV Presence.
 * Verifiering och informationskälla läses separat ur informationStatus.
 */
export const isvCardTier = (s: Pick<IsvSolution, "hasPresence">, example = false): IsvCardTier =>
  example || s.hasPresence === true ? "presence" : "basic";

export interface IsvCardVendor { name?: string | null; logo_url?: string | null }

/**
 * Logotyp på kortet: bara enligt de befintliga visningsreglerna (verifierad produkt med ISV Presence),
 * produktens logotyp före leverantörens. I ett exempel för leverantören själv visas den logotyp erbjudandet bär.
 */
export function isvCardLogo(
  s: IsvSolution,
  vendor: IsvCardVendor | undefined,
  partners: FeaturedPartnerLite[],
  exampleLogo?: string | null,
): string | undefined {
  if (exampleLogo !== undefined) return httpsUrl(exampleLogo || s.logoUrl || vendor?.logo_url);
  if (!productExposure(s.informationStatus, s.hasPresence).showLogo) return undefined;
  const partner = matchVerifiedPartner(vendor?.name || s.vendor, s.vendorSlug, partners);
  return httpsUrl(s.logoUrl || vendor?.logo_url || partner?.logo_url);
}

/** Teknisk produktmodell och lösningstyp, skilda från hur produkten säljs och införs. */
export const isvCardModelLabels = (s: IsvSolution): string[] => {
  const labels = [
    deliveryLabel(s.deliveryModel || deliveryModelFromType(s.type), isvCardProducts(s)),
    ISV_SOLUTION_KIND_LABEL[solutionKindOf(s)],
  ];
  return labels.filter((v, i) => v && labels.indexOf(v) === i);
};

/** Antal produktpartners i d365.se:s register. Noll betyder bara att ingen relation är registrerad. */
export const registeredProductPartners = (s: Pick<IsvSolution, "partnerSlugs">): number =>
  new Set(s.partnerSlugs || []).size;

export const registeredProductPartnersLabel = (count: number): string =>
  `${count} ${count === 1 ? "registrerad produktpartner" : "registrerade produktpartners"}`;

export interface IsvProductContexts {
  /** Branscher där produkten listas enligt branschsidornas urvalsregel (leverantörens branschtaggar). */
  industries: { slug: string; name: string }[];
  /** Publicerade partnerprofiler som visar produkten (registrerade produktpartners). */
  partners: { slug: string; name: string }[];
}

/**
 * Var en produkt kan visas, enligt samma regler som sidorna själva använder.
 * Applikationssidornas exempel väljs redaktionellt och utlovas därför aldrig här.
 */
export function isvProductContexts(s: IsvSolution, partners: FeaturedPartnerLite[]): IsvProductContexts {
  const featured = new Map(partners.filter((p) => p.is_featured).map((p) => [p.slug, p.name]));
  return {
    industries: standardIndustriesFor(s.industryFocus || []).map((i) => ({ slug: i.slug, name: i.name })),
    partners: [...new Set(s.partnerSlugs || [])].filter((slug) => featured.has(slug)).map((slug) => ({ slug, name: featured.get(slug)! })),
  };
}

export interface IsvCardMedia {
  /** Första godkända produktbilden. */
  image?: { url: string; caption: string };
  imageCount: number;
  hasVideo: boolean;
}

/**
 * Produktbild och videodemo på kortet. Följer produktsidans regel: leverantörens eget material
 * visas bara med produktens egen ISV Presence, och bara som https-adresser. Påverkar aldrig ordning eller urval.
 */
export function isvCardMedia(s: Pick<IsvSolution, "hasPresence" | "productGallery" | "demoVideoUrl">): IsvCardMedia {
  if (s.hasPresence !== true) return { imageCount: 0, hasVideo: false };
  const images = (s.productGallery || []).filter((i) => httpsUrl(i?.url));
  return {
    image: images[0] ? { url: images[0].url, caption: images[0].caption || "" } : undefined,
    imageCount: images.length,
    hasVideo: !!httpsUrl(s.demoVideoUrl),
  };
}
