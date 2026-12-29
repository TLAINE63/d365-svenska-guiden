import { PARTNER_BRAND_THEMES, type PartnerBrandTheme } from "@/data/partnerBrandThemePrototype";
import { publishedPartnerDesign } from "@/data/publishedPartnerDesigns";
import { themeFromDesign } from "@/lib/partnerDesign";

/**
 * Stegvis aktivering av Premiumprofil 2027 på publicerade profiler (/partner/:slug/).
 * En partner får den nya profilen först när dess slug står i ACTIVE. Återställning: ta bort sluggen
 * och publicera, så visas föregående profilversion igen. Inga uppgifter i databasen berörs.
 */
/** Produktionspiloten, i aktiveringsordning. Godkänd av Thomas 2026-12-07. */
export const PILOT_PROFILES = ["fellowmind", "4ps-sweden", "bisqo"] as const;
/** Etapp 2, godkänd av Thomas 2026-12-07. Deras frågor har Thomas själv formulerat och godkänt 2026-12-07. */
export const NEXT_PROFILES = ["b3-elevate", "adbriq", "columbus", "vivicta"] as const;

/** Slutfasen: återstående 13 Premiumprofiler, publicering godkänd av Thomas 2026-12-07. Deras partnerspecifika frågor är inte godkända, så de visar bara de allmänna frågorna. */
export const FINAL_PROFILES = ["crm-konsulterna", "dizparc", "implema", "inbiz", "modia", "nab-solutions", "nexer", "norra-commerce-partner", "point-taken", "sirocco-group", "texus", "united-hours", "update-affarssystem"] as const;

/** Tillkom 2026-12-11 på Thomas begäran (alla Premiumpartner ska ha egen design). Visar bara de allmänna frågorna. */
export const ADDED_PROFILES = ["caridea-it", "cepheo", "cegeka"] as const;

/** Partner som visar den nya profilen för besökare. Alla godkända av Thomas 2026-12-07. Ta bort en slug för att återställa just den partnern. */
export const ACTIVE_PROFILES: readonly string[] = [...PILOT_PROFILES, ...NEXT_PROFILES, ...FINAL_PROFILES, ...ADDED_PROFILES];

/** Partner vars egna redaktionella frågor Thomas har godkänt. Övriga visar bara de allmänna frågorna. */
export const APPROVED_QUESTIONS: readonly string[] = [...PILOT_PROFILES, ...NEXT_PROFILES];

/**
 * Temat för en publicerad profil, eller undefined när partnern ska behålla föregående profilversion.
 * En design som aktiverats i Redaktionen (Premiumdesign) går före den som ligger i koden.
 */
export function productionBrandTheme(slug: string, active: readonly string[] = ACTIVE_PROFILES, approved: readonly string[] = APPROVED_QUESTIONS): PartnerBrandTheme | undefined {
  const edited = active === ACTIVE_PROFILES ? publishedPartnerDesign(slug) : undefined;
  const theme = edited ? themeFromDesign(edited, PARTNER_BRAND_THEMES[slug]) : PARTNER_BRAND_THEMES[slug];
  if (!theme?.compact || (!edited && !active.includes(slug))) return undefined;
  return approved.includes(slug) ? theme : { ...theme, compact: { ...theme.compact, questions: undefined } };
}
