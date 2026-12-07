import type { TabKey } from "@/components/partner/types";

/**
 * Paketerade erbjudanden, förslag till valfri del i Premiumprofilen (endast förhandsvisningen).
 * Sammanställs redaktionellt av d365.se från partnerns publika sidor; partnern registrerar ingenting.
 * Bara det som står på källsidan tas med, och inga priser anges. Ingen databastabell används.
 */
export interface PackagedOffer {
  name: string;
  summary: string;
  /** "Passar er som", enligt partnerns sida. */
  fits: string[];
  /** Vad erbjudandet innehåller, enligt partnerns sida. */
  includes: string[];
  url: string;
}

export interface PackagedOfferSet {
  /** Produktområdet erbjudandena hör till; visas bara där. */
  tab: TabKey;
  /** Datum då d365.se läste källsidorna (ÅÅÅÅ-MM-DD). */
  checked: string;
  offers: PackagedOffer[];
}

export const PARTNER_PACKAGED_OFFERS: Record<string, PackagedOfferSet> = {
  bisqo: {
    tab: "bc",
    checked: "2026-12-07",
    offers: [
      {
        name: "FastTrack",
        summary: "Bisqos metodik för att gå från ett äldre affärssystem till Business Central Online, med standardfunktioner först och er egen data i systemet från start.",
        fits: ["Sitter kvar i ett äldre affärssystem", "Vill ha en snabb väg till molnet", "Vill undvika stora investeringar i början"],
        includes: ["Korta projekt", "Fast pris", "Standard först, sedan utbyggnad efter behov"],
        url: "https://www.bisqo.se/fast-track-business-central/",
      },
      {
        name: "Elevate",
        summary: "För er som redan kör Dynamics NAV eller Business Central på egen server och vill flytta till Business Central Online. Bisqo börjar med en analys av er nuvarande miljö och en migreringsplan.",
        fits: ["Kör NAV eller Business Central On-Premise", "Vill modernisera utan ett stort förändringsprojekt", "Söker en flytt med definierad omfattning"],
        includes: ["Migrering av data och anpassningar", "Konfiguration av Business Central Online", "Utbildning och förändringsledning", "Fast pris"],
        url: "https://www.bisqo.se/elevate-business-central/",
      },
    ],
  },
};
