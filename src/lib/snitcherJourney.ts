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

// ── Köpresesteg 1–5 för CRM-paketet (nya kolumner sist i snitcher-besokare.csv) ──────────────────────────────

export type PageType = "artikel" | "guide" | "kalkyl" | "partnerval" | "kontakt";

/**
 * Sidtyper, första träffen gäller. Sökvägen är i gemener utan avslutande snedstreck.
 * Sidor som inte träffar någon rad (startsida, om oss, villkor, partnerprogram, interna sidor) får ingen typ.
 */
export const PAGE_TYPE_RULES: { type: PageType; label: string; pattern: RegExp }[] = [
  { type: "kontakt", label: "Skickat formulär, bokningsklick, mejlat resultat eller nedladdning med e-post",
    pattern: /^\/(tack|hamtat)\/|^\/bokning\/klick$|\/(skickad|resultat-skickat|nedladdad)$|^\/bekrafta-forfragan(\/|$)/ },
  { type: "kalkyl", label: "Kostnadssidor, kalkylatorer och verktyg",
    pattern: /^\/(kostnad|implementationskalkylator|kostnadskalkylator|priser|verksamhetsvardering|kom-igang|behovsanalys|erpbehovsanalys|crmbehovsanalys|salj-marknad-behovsanalys|kundservice-behovsanalys|beslutsmognad|beslutsmognadsindex|befintlig-kund|ai-readiness|ai-mognad|ai-mognadsanalys|underlag)(\/|$)|\/(roi-kalkylator|matchningstest|kostnad|priser|licenser)(\/|$)/ },
  { type: "partnerval", label: "Partnerlistor, partnerprofiler, partnerjämförelse och tilläggslösningar",
    pattern: /^\/(partner|basic|valjdynamics365partner|valj-partner|valjpartner|alla-d365-partners|jamfor-partners|compare|kortlista|shortlist|kompetens|partners-per-bransch|affarssystem\/partners|dynamics-365-partners-in-sweden|tillagg|isv)(\/|$)|-partners-sverige(\/|$)/ },
  { type: "artikel", label: "Artiklar, Aktuellt, Partnernytt, Kunskapscenter, video och AI-nav",
    pattern: /^\/(artiklar|blogg|nyheter|aktuellt|partnernytt|kunskapscenter|d365-inside|video|videor|ai|aioversikt|ai-oversikt|ai-sok|aisok|fraga-ai|copilot|agents|events|webinar|webinarier)(\/|$)/ },
  { type: "guide", label: "Köpguider, kravspecifikation, produktsidor, branschsidor och systemjämförelser",
    pattern: /^\/(guider|roller|branscher|bransch|branschlosningar|jamfor|upphandlingsguiden|second-opinion|byta-partner|forfragan|systemval|nav-till-business-central|kravspecifikation[^/]*|erp|affarssystem|crm|businesscentral|business-central|finance-supply-chain[^/]*|d365[a-z-]+|customer-engagement|erp-koparguiden|crm-koparguiden)(\/|$)/ },
];

export function pageType(path: string): PageType | null {
  if (!path || INTERNAL.test(path) || VENDOR_PROFILE.test(path) || PROGRAM.test(path)) return null;
  return PAGE_TYPE_RULES.find((rule) => rule.pattern.test(path))?.type ?? null;
}

export const JOURNEY_STEP_LABEL: Record<number, string> = {
  1: "Orienterar", 2: "Utvärderar", 3: "Räknar på kostnad", 4: "Jämför partners", 5: "Har tagit kontakt",
};

const PARTNER_PROFILE = /^\/(partner|basic)\/([^/]+)$/;
const PARTNER_COMPARE = /^\/(jamfor-partners|compare|kortlista|shortlist)(\/|$)/;
const PARTNER_LIST = /^\/(valjdynamics365partner|valj-partner|valjpartner|alla-d365-partners|kompetens|tillagg)$/;
const PARTNER_FILTERED_PAGE = /-partners-sverige$|^\/partners-per-bransch\/.+|^\/affarssystem\/partners\/.+/;
const TOOL_NAME: [RegExp, string][] = [
  [/roi-kalkylator/, "ROI-kalkyl"], [/matchningstest/, "matchningstest"], [/^\/(kostnad|kostnadskalkylator)/, "kostnadskalkyl"],
  [/^\/implementationskalkylator/, "implementationskalkyl"], [/^\/verksamhetsvardering/, "verksamhetsvärdering"],
  [/^\/kom-igang/, "Kom igång"], [/behovsanalys/, "behovsanalys"], [/^\/beslutsmognad/, "beslutsmognadsindex"],
  [/^\/befintlig-kund/, "diagnos för befintlig kund"], [/^\/ai-/, "AI-mognadsanalys"], [/^\/underlag/, "Min D365-plan"],
];
const CONTACT_NAME: [RegExp, string][] = [
  [/^\/bokning\/klick$/, "mötesbokning"], [/^\/second-opinion\/skickad$|^\/tack\/second-opinion$/, "second opinion skickad"],
  [/^\/forfragan\/skickad$|^\/tack\/partnermatchning$|^\/bekrafta-forfragan/, "partnerförfrågan skickad"],
  [/^\/tack\/radgivning$|^\/kontakt\/skickad$|^\/tack\/kontakt$/, "fråga eller rådgivning skickad"],
  [/^\/tack\/kompetens$/, "kompetensbehov skickat"], [/resultat-skickat$/, "resultat mejlat"],
  [/^\/hamtat\/|\/nedladdad$|^\/tack\/(underlag|skicka-underlag)$/, "underlag hämtat eller skickat"],
];

export interface JourneyStep { stage: number | null; label: string; signals: string[] }

/**
 * Högsta steg 1–5 ur företagets sidor under perioden. Adresser med frågesträng på en partnerlista räknas som
 * filtrering. Steget är en observation av beteende, aldrig bekräftad projektavsikt.
 */
export function journeyStep(urls: string[]): JourneyStep {
  const seen = new Map<string, boolean>(); // sökväg → hade frågesträng
  for (const raw of urls) {
    const path = journeyPath(raw);
    if (!path) continue;
    seen.set(path, (seen.get(path) || false) || /\?./.test(String(raw)));
  }
  const paths = [...seen.keys()];
  const typed = paths.map((path) => ({ path, type: pageType(path) })).filter((item) => item.type);
  if (!typed.length) return { stage: null, label: "", signals: [] };
  const uniq = (items: string[]) => [...new Set(items)];
  const done = (stage: number, signals: string[]): JourneyStep => ({ stage, label: JOURNEY_STEP_LABEL[stage], signals: uniq(signals) });

  const contact = typed.filter((item) => item.type === "kontakt");
  if (contact.length) return done(5, contact.map((item) => CONTACT_NAME.find(([re]) => re.test(item.path))?.[1] ?? "kontakt"));

  const partnerSignals: string[] = [];
  if (paths.some((path) => PARTNER_COMPARE.test(path))) partnerSignals.push("partnerjämförelse");
  if (paths.some((path) => PARTNER_FILTERED_PAGE.test(path) || (PARTNER_LIST.test(path) && seen.get(path)))) partnerSignals.push("partnerfiltrering");
  const profiles = uniq(paths.map((path) => PARTNER_PROFILE.exec(path)?.[2] ?? "").filter(Boolean));
  if (profiles.length >= 2) partnerSignals.push(`${profiles.length} partnerprofiler`);
  if (partnerSignals.length) return done(4, partnerSignals);

  const tools = typed.filter((item) => item.type === "kalkyl");
  if (tools.length) {
    return done(3, tools.map(({ path }) => {
      const name = TOOL_NAME.find(([re]) => re.test(path))?.[1];
      if (!name) return "kostnadssida läst";
      if (/\/resultat$/.test(path)) return `${name} slutförd`;
      if (/\/paborjad$/.test(path)) return `${name} påbörjad`;
      return `${name} öppnad`;
    }));
  }
  if (typed.some((item) => item.type === "guide")) return done(2, ["guide eller produktsida läst"]);
  if (typed.some((item) => item.type === "partnerval")) return done(2, [profiles.length ? "en partnerprofil" : "partnerlista utan filtrering"]);
  return done(1, ["artikel läst"]);
}

const INTEREST: [string, RegExp][] = [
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
  ["Copilot och AI", /copilot|\/agents(\/|$)|^\/ai(\/|-|$)|aioversikt|ai-sok|aisok|fraga-ai/],
];

/** Området som flest av företagets sidor gäller. Tomt om inget område har minst två sidor. */
export function primaryInterest(urls: string[]): string {
  const count = new Map<string, number>();
  for (const raw of urls) {
    const path = journeyPath(raw);
    if (!path || INTERNAL.test(path)) continue;
    const area = INTEREST.find(([, re]) => re.test(path))?.[0] ?? (pageType(path) === "partnerval" ? "Partnerval" : null);
    if (area) count.set(area, (count.get(area) || 0) + 1);
  }
  const order = [...INTEREST.map(([label]) => label), "Partnerval"];
  const [top] = [...count.entries()].sort((a, b) => b[1] - a[1] || order.indexOf(a[0]) - order.indexOf(b[0]));
  return top && top[1] >= 2 ? top[0] : "";
}

/** Köpvägarna heter som i kopresor.csv. */
const PATHS: [string, RegExp][] = [
  ["CRM- eller affärssystem (ERP)", /^\/(kom-igang|systemval|behovsanalys|erpbehovsanalys|crmbehovsanalys|salj-marknad-behovsanalys|kundservice-behovsanalys|beslutsmognad|beslutsmognadsindex|kravspecifikation[^/]*|underlag)(\/|$)|\/matchningstest(\/|$)/],
  ["Partner", /^\/(partner|basic|valjdynamics365partner|valj-partner|valjpartner|alla-d365-partners|jamfor-partners|compare|kortlista|shortlist|partners-per-bransch|affarssystem\/partners)(\/|$)|-partners-sverige(\/|$)/],
  ["Expert/konsult", /^\/kompetens(\/|$)/],
  ["Kostnad", COST],
  ["Befintlig Dynamics 365", /^\/(befintlig-kund|second-opinion|byta-partner|guider\/byta-dynamics-partner)(\/|$)/],
  ["ISV", /^\/(tillagg|isv)(\/|$)/],
];

/** Köpvägen företaget har gått in i: den med flest besökta sidor. Tomt när ingen köpväg berörts. */
export function journeyPathName(urls: string[]): string {
  const paths = [...new Set(urls.map(journeyPath).filter((p) => p && !INTERNAL.test(p)))];
  const count = PATHS.map(([label, re]) => ({ label, n: paths.filter((p) => re.test(p)).length }));
  const top = count.reduce((best, item) => (item.n > best.n ? item : best), { label: "", n: 0 });
  return top.label;
}

export const JOURNEY_STEP_COLUMNS = ["journey_stage", "journey_stage_label", "primary_interest", "journey_path", "journey_signals", "last_signal_at"];

/** Värdena för de sex nya kolumnerna. Senaste signal är företagets senaste besök, eftersom Snitcher inte tidsstämplar varje sida. */
export function journeyStepCells(urls: string[], lastSeen: string | null): string[] {
  const step = journeyStep(urls);
  return [step.stage ? String(step.stage) : "", step.label, primaryInterest(urls), journeyPathName(urls), step.signals.join(", "), step.stage && lastSeen ? lastSeen : ""];
}
