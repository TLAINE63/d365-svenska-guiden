/**
 * Sprint Conversion & Trust, steg 3: CTA-hierarki per sidtyp.
 * Primär = sidans naturliga handling, sekundär = Prata med d365.se för den som är osäker.
 */
export const PARTNER_PROFILE_CTA = {
  primary: "Kontakta partner",
  secondary: "Prata med d365.se om du är osäker på valet",
  /** Kort knapptext där rubriken ovanför redan ställer frågan, så knappen ryms på en rad. */
  secondaryShort: "Prata med d365.se",
  /** Testas i den kompakta inledningen (förhandsvisning): beskriver nyttan i stället för avsändaren. */
  helpChoose: "Få hjälp att välja partner",
} as const;

export const PARTNER_COMPARE_CTA = {
  primary: "Kontakta valda partners",
  secondary: "Prata med d365.se om alternativen",
} as const;

export const COMPETENCE_CTA = {
  primary: "Beskriv kompetensbehovet",
  secondary: "Prata med d365.se",
} as const;
