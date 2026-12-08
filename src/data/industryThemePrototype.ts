/**
 * Branschsidor 2027, pilot (endast förhandsvisning): bild, accentfärg och redaktionell inledning per bransch.
 * Sidans fakta (processer, utmaningar, applikationer, frågor, partners) hämtas från befintliga källor;
 * här ligger bara presentationen. Färger anges som HSL-kanaler och används via CSS-variabler.
 */
import livsmedelHero from "@/assets/industry-library/livsmedel-processindustri--1.jpg.asset.json";
import type { IndustryImageOrigin } from "@/data/industryImages";

export interface IndustryTheme {
  /** Mörk bakgrund för inledningen, i branschens ton. */
  background: string;
  /** Accentfärg på ljus yta (linjer, siffror). */
  accent: string;
  /** Accentfärg på den mörka inledningen. */
  accentOnDark: string;
  image: { url: string; alt: string; position?: string; origin: IndustryImageOrigin };
  title: string;
  question: string;
  lead: string;
}

export const INDUSTRY_THEME_PREVIEW: Record<string, IndustryTheme> = {
  "livsmedel-processindustri": {
    background: "152 38% 14%",
    accent: "152 45% 28%",
    accentOnDark: "150 45% 62%",
    image: {
      url: livsmedelHero.url,
      alt: "Två medarbetare i skyddskläder kontrollerar förpackade måltider vid en produktionslinje",
      position: "30% 40%",
      origin: "ai",
    },
    title: "Livsmedel & processindustri",
    question: "Vilken Dynamics 365-lösning och partner passar er verksamhet?",
    lead: "Från råvaruinköp och produktion till spårbarhet, kvalitet, lager och lönsamhet. Förstå vilka krav er bransch ställer på CRM\u2011 och affärssystem (ERP) och på er implementationspartner.",
  },
};
