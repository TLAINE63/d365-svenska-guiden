import truvioHero from "@/assets/isv-brand/truvio-inledning.webp.asset.json";
import aritmaHero from "@/assets/isv-brand/aritma-inledning.webp.asset.json";
import smartappsHero from "@/assets/isv-brand/smartapps-inledning.webp.asset.json";
import continiaHero from "@/assets/isv-brand/continia-inledning.webp.asset.json";
import bitlogHero from "@/assets/isv-brand/bitlog-inledning.webp.asset.json";
import goldenEdiHero from "@/assets/isv-brand/golden-edi-inledning.webp.asset.json";
import xmrealityHero from "@/assets/isv-brand/xmreality-inledning.webp.asset.json";
import { PARTNER_BRAND_THEMES } from "@/data/partnerBrandThemePrototype";
import type { PartnerBrandColors } from "@/components/partner-brand/types";

/**
 * ISV Brand Theme (2026-12-09): produktutvecklarens färger och en illustrationsbild för
 * produkter med ISV Presence, i samma formspråk som Premiumpartnernas inledning.
 * Färgerna är avlästa från leverantörernas publika webbplatser och inte bekräftade av dem.
 * Bilderna är illustrationer framtagna av d365.se, aldrig leverantörens eget material eller logotyp.
 * Temat ändrar bara utseendet: märkning, logotyp, kontaktvägar, urval och ordning följer sina egna regler.
 */
export interface IsvBrandTheme {
  colors: PartnerBrandColors;
  image: { url: string; alt: string; position?: string };
}

const fourPs = PARTNER_BRAND_THEMES["4ps-sweden"];

/** Nyckel: leverantörens kortnamn (vendor_slug). */
export const ISV_BRAND_THEMES: Record<string, IsvBrandTheme> = {
  truvio: {
    colors: { tone: "dark", background: "#400685", primary: "#2bb3e6", secondary: "#f73636" },
    image: { url: truvioHero.url, alt: "Ekonomimedarbetare granskar leverantörsfakturor vid en skärm i ett ljust kontor", position: "62% 35%" },
  },
  xmreality: {
    colors: { tone: "dark", background: "#00172d", primary: "#adefd1", secondary: "#007bff" },
    image: { url: xmrealityHero.url, alt: "Servicetekniker håller upp en surfplatta mot en maskin och får vägledning på distans", position: "70% 40%" },
  },
  aritma: {
    colors: { tone: "dark", background: "#45095a", primary: "#fb8caf", secondary: "#2549d2" },
    image: { url: aritmaHero.url, alt: "Två ekonomimedarbetare går igenom betalningar och avstämning vid en skärm", position: "68% 35%" },
  },
  smartapps: {
    colors: { tone: "dark", background: "#1c1c50", primary: "#6de3c8", secondary: "#ecbdff" },
    image: { url: smartappsHero.url, alt: "Ekonomiansvarig följer nyckeltal för flera bolag på en bred skärm i ett kontor i skymningen", position: "72% 40%" },
  },
  continia: {
    colors: { tone: "dark", background: "#052975", primary: "#8ff8ff", secondary: "#00f580" },
    image: { url: continiaHero.url, alt: "Ekonomimedarbetare går igenom leverantörsfakturor och kvitton vid en skärm i ett ljust kontor", position: "68% 35%" },
  },
  bitlog: {
    colors: { tone: "dark", background: "#09090b", primary: "#5fa13d", secondary: "#8b5cf6" },
    image: { url: bitlogHero.url, alt: "Lagermedarbetare skannar en kartong vid ett pallställ i ett ljust lager", position: "72% 35%" },
  },
  "golden-edi": {
    colors: { tone: "dark", background: "#1c2733", primary: "#ecda24", secondary: "#4b657a" },
    image: { url: goldenEdiHero.url, alt: "Två medarbetare stämmer av en inkommande order vid en godsmottagning", position: "70% 35%" },
  },
  ...(fourPs?.compact ? { "4ps": { colors: { tone: fourPs.tone, background: fourPs.background, primary: fourPs.primary, secondary: fourPs.secondary }, image: fourPs.compact.image } } : {}),
};

/**
 * Leverantörer vars tema visas för besökare (2026-12-09: Truvio, XMReality, 4PS; 2026-12-11: Aritma, SmartApps;
 * 2026-12-17: Continia, Bitlog, Golden EDI).
 * Thomas 2026-12-11: varje leverantör med ISV Presence ska alltid ha egna profilfärger och en egen
 * illustrationsbild, så ett nytt tema läggs till här samtidigt som det tas fram. Att ta bort ett
 * kortnamn återställer den mörkblå standarddesignen för ISV Presence.
 */
export const ISV_BRAND_LIVE: string[] = ["truvio", "xmreality", "4ps", "aritma", "smartapps", "continia", "bitlog", "golden-edi"];
