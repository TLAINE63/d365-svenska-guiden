/** Tidsresans översikt i magasinsutförande: redaktionella rubriker per del (Thomas 2026-12-18). Frågerubriken hämtas från tidsresan.json. */
export const TIDSRESAN_OVERVIEW = {
  seoTitle: "Tidsresan – 30 år med affärssystem, CRM och AI | d365.se",
  seoDescription: "Följ ett svenskt företag 2006, idag och 2036. Tio humoristiska berättelser om affärssystem, CRM, AI och arbetet som fortfarande görs för hand.",
  kicker: "Tidsresan · 2006–2036 · En serie i tio delar",
  heading: "Det var ju det här affärssystemet skulle lösa.",
  lead: "Vi följer ett och samma företag 2006, idag och 2036. Systemen byts ut. En del av problemen sitter kvar.",
  note: "Intervjuerna är påhittade och bilderna AI-genererade. Intervjuerna för idag gjordes i december 2026. 2036 är en gissning. Det som står om dagens teknik är kontrollerat.",
  start: "Börja tidsresan",
  partsHeading: "Tio avsnitt. Ett företag. En hel del att känna igen sig i.",
  readPart: "Läs avsnittet",
  readFinal: "Läs sista avsnittet",
  closingHeading: "Vilket år är det på ert företag?",
  closingText: "Ekonomiavdelningen kan använda dagens teknik medan ordermottagningen är kvar i 2006. Var befinner ni er?",
  closingCta: "Prata med d365.se",
} as const;

/** Årtalsväljaren i inledningen, i samma ordning som delens tre intervjuer (2006, idag, 2036). */
export const TIDSRESAN_YEARS = [
  { year: "2006", label: "Så gjorde vi" },
  { year: "Idag", label: "Så gör vi" },
  { year: "2036", label: "Så gör vi kanske" },
] as const;

/** Delen vars gruppbilder används i inledningen och som får seriens avslutande sektion. */
export const TIDSRESAN_FINAL_SLUG = "vem-saknas-vid-bordet";

export const TIDSRESAN_CARDS: Record<string, { area: string; title: string }> = {
  "vem-knappar-in-era-bestallningar": { area: "Order", title: "Den mänskliga integrationen" },
  "vem-testar-era-anpassningar": { area: "IT", title: "Det fungerade ju i fredags." },
  "stammer-ert-lagersaldo": { area: "Lager", title: "Enligt systemet finns den här." },
  "nar-ar-era-siffror-klara": { area: "Ekonomi", title: "Snart vet vi hur det gick förra månaden." },
  "tror-ni-pa-er-saljprognos": { area: "Försäljning", title: "Den är så gott som hemma." },
  "ringer-nagon-era-leads": { area: "Marknad", title: "Rekordmånga leads." },
  "vet-er-kundtjanst-var-teknikern-ar": { area: "Kundservice", title: "Han kommer någon gång mellan åtta och fyra." },
  "vad-gor-ni-om-kurvan-har-fel": { area: "Ledning", title: "Nästa år. Då lossnar det." },
  "vem-ager-antagandena-i-er-prognos": { area: "Controlling", title: "Den som heter slutlig är nummer 31." },
  "vem-saknas-vid-bordet": { area: "Framtiden", title: "Alla var med på mötet. Nästan." },
};
