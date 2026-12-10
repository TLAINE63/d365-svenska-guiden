import { createContext, useContext, type CSSProperties } from "react";
import { ISV_BRAND_LIVE, ISV_BRAND_THEMES, type IsvBrandTheme } from "@/data/isvBrandThemes";
import { PB_FALLBACK_COLORS, PB_FOREGROUND, mixHex, partnerBrandVars } from "@/components/partner-brand/brandVars";
import { INDUSTRY_IMAGES_LARGE } from "@/data/industryImages";
import { needForCategory } from "@/lib/isvBuyerNeeds";
import { standardIndustriesFor } from "@/lib/isvIndustries";
import type { PartnerBrandColors } from "@/components/partner-brand/types";

/** Sant bara inuti förhandsvisningen: där visas även teman som ännu inte är godkända. */
export const IsvBrandPreviewContext = createContext(false);

/**
 * Temat för en leverantör. Kräver att produkten eller profilen redan visas med ISV Presence
 * och att temat är godkänt (ISV_BRAND_LIVE) eller att sidan är förhandsvisningen.
 * Betalning väljer bara utseendet; inget annat läser den här funktionen.
 */
export function isvBrandTheme(vendorSlug: string | null | undefined, presence: boolean, preview = false, live: string[] = ISV_BRAND_LIVE): IsvBrandTheme | null {
  if (!presence || !vendorSlug) return null;
  const theme = ISV_BRAND_THEMES[vendorSlug];
  if (!theme) return null;
  return preview || live.includes(vendorSlug) ? theme : null;
}

export function useIsvBrand(vendorSlug: string | null | undefined, presence: boolean): IsvBrandTheme | null {
  return isvBrandTheme(vendorSlug, presence, useContext(IsvBrandPreviewContext));
}

/** "#rrggbb" till "h s% l%", formatet sajtens färgvariabler använder. */
export function hexToHslTriplet(hex: string): string {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return "0 0% 0%";
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
  let h = 0;
  if (d) h = max === r ? ((g - b) / d + (g < b ? 6 : 0)) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  return `${Math.round(h * 60)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
}

/**
 * Kortets färgvariabler i leverantörens färger. Samma variabler som den mörkblå standarddesignen sätter,
 * så kortets innehåll är oförändrat. Huvudknappen behåller d365.se:s färg.
 */
export function isvBrandCardVars(colors: PartnerBrandColors): CSSProperties {
  const fg = PB_FOREGROUND[colors.tone], bg = colors.background;
  const t = (hex: string) => hexToHslTriplet(hex);
  return {
    ...partnerBrandVars(colors),
    "--background": t(bg), "--foreground": t(fg),
    "--card": t(mixHex(fg, bg, 10)), "--card-foreground": t(fg),
    "--muted": t(mixHex(fg, bg, 10)), "--muted-foreground": t(mixHex(fg, bg, 78)),
    "--border": t(mixHex(fg, bg, 24)), "--accent": t(colors.primary),
  } as CSSProperties;
}

/**
 * Illustrationsbild per behovsområde för kampanjexempel utan eget leverantörstema.
 * Bilderna är sajtens befintliga branschillustrationer, så inga nya bilder om leverantören tas fram.
 */
const CAMPAIGN_IMAGE_BY_NEED: Record<string, string> = {
  ekonomi: "finans-forsakring", lager: "logistik-transport", handel: "retail-ehandel", projekt: "tillverkning",
  rapportering: "konsulttjanster", dokument: "konsulttjanster", salj: "konsulttjanster", marknad: "media-publishing",
  kundservice: "telekom-it-tjanster", falt: "energi-utilities", bransch: "tillverkning", data: "telekom-it-tjanster", ovrigt: "utbildning",
};

/**
 * Temat i det personliga ISV Presence-erbjudandet och kampanjbilden: leverantörens godkända tema,
 * annars d365.se:s mörkblå reservfärger med en branschillustration (produktens egen bransch först,
 * annars behovsområdet). Exemplet visar alltid Presence-utseendet; publika statusar ändras inte.
 */
export function isvCampaignTheme(input: { vendorSlug?: string | null; category?: string | null; industries?: (string | null | undefined)[] }, preview = false, live: string[] = ISV_BRAND_LIVE): IsvBrandTheme {
  const own = isvBrandTheme(input.vendorSlug, true, preview, live);
  if (own) return own;
  const need = needForCategory(input.category ?? "");
  const industry = standardIndustriesFor(input.industries ?? []).find((i) => INDUSTRY_IMAGES_LARGE[i.slug]);
  const slug = industry?.slug ?? CAMPAIGN_IMAGE_BY_NEED[need.id] ?? "konsulttjanster";
  return {
    colors: PB_FALLBACK_COLORS,
    image: { url: INDUSTRY_IMAGES_LARGE[slug], alt: industry ? `Illustration av en verksamhet inom ${industry.name.toLowerCase()}` : `Illustration för ${need.label.toLowerCase()}`, position: "50% 40%" },
  };
}

export function useIsvCampaignTheme(input: { vendorSlug?: string | null; category?: string | null; industries?: (string | null | undefined)[] }): IsvBrandTheme {
  return isvCampaignTheme(input, useContext(IsvBrandPreviewContext));
}
