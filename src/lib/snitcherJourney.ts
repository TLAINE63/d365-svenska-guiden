/**
 * Köpresesteg och fokusområden för ett identifierat företag, härlett enbart ur de sidor företaget besökt på d365.se.
 * Det är en observation av beteende, aldrig en bekräftad projektavsikt, och används bara i CRM-exporten.
 */
export type JourneyStageKey = "vendor_profile" | "planning" | "partner" | "cost" | "program" | "exploring";

export const JOURNEY_STAGE_LABEL: Record<JourneyStageKey, string> = {
  vendor_profile: "Leverantör (egen profil)",
  planning: "Behov och planering",
  partner: "Partnerutvärdering",
  cost: "Kalkyl och budget",
  program: "Intresse för partnerprogram",
  exploring: "Utforskar",
};

const INTERNAL = /^\/(redaktion|admin|login|auth|konto|reset-password|lead-admin|partner-admin)(\/|$)/;
const VENDOR_PROFILE = /^\/(partner-update|isv-profil|partner-events|partner-performance|partnersvar)(\/|$)/;
const PROGRAM = /^\/(partnerprogram|isvprogram|isv-program|partnerstatistik|partner-statistik|avtalssida|partner-avtal)(\/|$)/;
const PLANNING = /^\/(kom-igang|underlag|plan|min-plan|behovsanalys|erpbehovsanalys|crmbehovsanalys|salj-marknad-behovsanalys|kundservice-behovsanalys|kravspecifikation[^/]*|guider\/kravspecifikation-[^/]*|beslutsmognad|beslutsmognadsindex|second-opinion|befintlig-kund|forfragan|upphandlingsguiden|kunskapscenter\/upphandlingsresan|nav-till-business-central|ai-readiness|ai-mognad|ai-mognadsanalys)(\/|$)|\/matchningstest(\/|$)/;
const PARTNER = /^\/(partner|basic|valjdynamics365partner|valj-partner|valjpartner|alla-d365-partners|jamfor-partners|compare|kortlista|shortlist|kompetens|partners-per-bransch|affarssystem\/partners|byta-partner|guider\/byta-dynamics-partner|guider\/valja-[^/]*|dynamics-365-partners-in-sweden)(\/|$)|-partners-sverige(\/|$)/;
const COST = /^\/(kostnad|implementationskalkylator|kostnadskalkylator|priser|verksamhetsvardering|businesscentral\/kostnad)(\/|$)|\/roi-kalkylator(\/|$)/;

const AREAS: [string, RegExp][] = [
  ["Business Central", /businesscentral|business-central|\/bc-/],
  ["Finance & Supply Chain", /finance-supply-chain|fscm/],
  ["Sales", /d365-?sales|dynamics-?365-sales|kravspecifikation-sales|kunskapscenter\/sales/],
  ["Customer Insights", /d365-?marketing|customer-insights|dynamics-365-marketing|kravspecifikation-marketing/],
  ["Customer Service", /customer-?service|kundservice/],
  ["Field Service", /field-?service|faltservice/],
  ["Contact Center", /contact-?center/],
  ["Project Operations", /project-?operations/],
  ["Commerce", /d365commerce/],
  ["Human Resources", /humanresources|human-resources/],
  ["AI och Copilot", /copilot|\/agents(\/|$)|^\/ai(\/|-|$)|aioversikt|ai-sok|aisok|fraga-ai/],
  ["Tilläggslösningar (ISV)", /tillagg|^\/isv\//],
  ["CRM (allmänt)", /^\/crm(\/|$)|crmbehovsanalys|crm-koparguiden|customer-engagement|salj-marknad-behovsanalys|kravspecifikation-crm/],
  ["Affärssystem (ERP, allmänt)", /^\/(erp|affarssystem)(\/|$)|erpbehovsanalys|kravspecifikation-erp|kravspecifikation-affarssystem|erp-koparguiden|^\/kravspecifikation(\/|$)/],
];

/** Sökväg i gemener utan värdnamn, fråga, ankare och avslutande snedstreck. */
export function journeyPath(raw: string): string {
  let p = String(raw || "").trim();
  try { if (/^https?:\/\//i.test(p)) p = new URL(p).pathname; } catch { /* behåll som den är */ }
  if (!p.startsWith("/")) return "";
  try { p = decodeURIComponent(p); } catch { /* behåll som den är */ }
  return p.split(/[?#]/)[0].toLowerCase().replace(/\/+$/, "") || "/";
}

/** Längst nådda steg. Egen profillänk vinner alltid; partnerprogrammet räknas bara när inga köparsteg finns. */
export function journeyStage(urls: string[]): JourneyStageKey {
  const paths = [...new Set(urls.map(journeyPath).filter((p) => p && !INTERNAL.test(p)))];
  if (paths.some((p) => VENDOR_PROFILE.test(p))) return "vendor_profile";
  if (paths.some((p) => PLANNING.test(p))) return "planning";
  if (paths.some((p) => PARTNER.test(p))) return "partner";
  if (paths.some((p) => COST.test(p))) return "cost";
  if (paths.some((p) => PROGRAM.test(p))) return "program";
  return "exploring";
}

/** Upp till tre områden, flest unika sidor först. Tomt när inga produktsidor besökts. */
export function focusAreas(urls: string[], max = 3): string[] {
  const paths = [...new Set(urls.map(journeyPath).filter((p) => p && !INTERNAL.test(p)))];
  const count = new Map<string, number>();
  for (const p of paths) for (const [label, re] of AREAS) if (re.test(p)) count.set(label, (count.get(label) || 0) + 1);
  const order = AREAS.map(([l]) => l);
  return [...count.entries()].sort((a, b) => b[1] - a[1] || order.indexOf(a[0]) - order.indexOf(b[0])).slice(0, max).map(([l]) => l);
}
