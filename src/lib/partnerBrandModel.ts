import type { DatabasePartner } from "@/hooks/usePartners";
import type { PartnerBrandTheme } from "@/data/partnerBrandThemePrototype";
import { productionBrandTheme } from "@/data/premiumProfileRollout";
import { D365_PRODUCT_BRANDING } from "@/data/d365ProductBranding";
import { buildTabData, getAvailableTabs, TAB_META } from "@/components/partner/PartnerProductTabs";
import { guardHeroCopy } from "@/lib/editorialCopyCheck";
import { hasDatedVerification } from "@/lib/publicationLevel";
import { orderedGeography } from "@/lib/premiumCard";
import { brandName } from "@/lib/premiumProfileView";
import { PARTNER_BRAND_SCHEMA_VERSION, type BrandCopy, type PartnerBrand } from "@/components/partner-brand/types";

/**
 * d365.se som master för Partner Design System: bygger den gemensamma varumärkesmodellen ur befintliga fält.
 * Inga nya fält och ingen ny lagring. Fältkartan står i docs/PARTNER-DESIGN-SYSTEM.md.
 */
type PartnerRow = Pick<DatabasePartner, "id" | "slug" | "name"> & Partial<DatabasePartner> & Record<string, unknown>;

/** Bilder i projektets bildlager har relativa adresser; andra sajter behöver hela adressen. */
export const absoluteUrl = (url: string | null | undefined, origin?: string): string | null =>
  !url ? null : origin && url.startsWith("/") ? `${origin.replace(/\/$/, "")}${url}` : url;

/**
 * Ren avbildning från partnerns uppgifter och (om det finns) det godkända varumärkestemat.
 * `registered` är partnerns registrerade produktområden och geografi: med dem släpps bara redaktionell text
 * igenom som stöds av partnerns uppgifter, samma regel som på profilen.
 */
export function partnerBrandFromD365(partner: PartnerRow, theme?: PartnerBrandTheme, opts: { registered?: { products: string[]; geography: string[] }; origin?: string } = {}): PartnerBrand {
  const compact = theme?.compact;
  const guarded = compact && opts.registered ? guardHeroCopy(compact, partner, opts.registered) : null;
  const ownPoints = ((partner.key_differentiators as string[] | null | undefined) ?? []).filter(Boolean);
  const copy: BrandCopy = compact
    ? { headline: guarded ? guarded.headline : compact.headline, intro: guarded ? guarded.intro : compact.intro, differentiators: guarded ? guarded.differentiators : compact.differentiators }
    : { headline: (partner.positioning_statement as string | null | undefined) ?? null, intro: null, differentiators: ownPoints };
  const apps = (partner.applications as string[] | undefined) ?? [];
  const image = compact?.image;
  return {
    schemaVersion: PARTNER_BRAND_SCHEMA_VERSION,
    partnerId: partner.id ?? null, slug: partner.slug, name: partner.name,
    displayName: compact?.name ?? brandName(partner.name),
    logo: { url: absoluteUrl(partner.logo_url as string | null, opts.origin), plainUrl: absoluteUrl(compact?.logo, opts.origin), onDark: Boolean(partner.logo_dark_bg) },
    colors: theme ? { tone: theme.tone, background: theme.background, primary: theme.primary, secondary: theme.secondary } : null,
    image: image ? { url: absoluteUrl(image.url, opts.origin)!, alt: image.alt, position: image.position, kind: "illustration" } : null,
    productImages: {},
    copy, productCopy: {},
    applications: apps.map((a) => ({ key: a, label: a.replace(/\s*\(.*\)$/, ""), icon: absoluteUrl(D365_PRODUCT_BRANDING[a]?.icon, opts.origin) ?? undefined })),
    status: { verified: hasDatedVerification(partner as never), verifiedAt: (partner.information_verified_at as string | null | undefined)?.slice(0, 10) ?? null, premium: partner.is_featured === true },
    sources: {
      colors: { origin: "publik-kalla", confirmedByPartner: false, note: "Avlästa från partnerns publika webbplats av d365.se." },
      copy: compact ? { origin: "redaktion", confirmedByPartner: false, note: "Sammanställt av d365.se ur partnerns uppgifter." } : { origin: partner.key_differentiators_source === "partner" ? "partner" : "redaktion", confirmedByPartner: partner.key_differentiators_source === "partner" },
      image: { origin: "illustration", confirmedByPartner: false, note: "Illustration framtagen av d365.se. Visar inte partnerns medarbetare eller kundprojekt." },
      logo: { origin: "partner", confirmedByPartner: true },
    },
    locales: {},
  };
}

/** Varumärkesmodellen för en publicerad partner, med det tema som är aktiverat för publicerade profiler. */
export function d365PartnerBrand(partner: DatabasePartner, opts: { origin?: string } = {}): PartnerBrand {
  return partnerBrandFromD365(partner as unknown as PartnerRow, productionBrandTheme(partner.slug), { registered: registeredFacts(partner), origin: opts.origin });
}

/** Partnerns registrerade produktområden och geografi, över alla produktområden. Samma underlag som profilen använder. */
export function registeredFacts(partner: DatabasePartner): { products: string[]; geography: string[] } {
  const tabs = getAvailableTabs(partner);
  return { products: tabs.map((k) => TAB_META[k].short), geography: orderedGeography([...((partner.geography as string[] | undefined) || []), ...tabs.flatMap((k) => buildTabData(partner, k).geography)]) };
}
