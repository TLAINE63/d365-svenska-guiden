// Genomförda köparaktiviteter som signaler (köpresan Del F). En genomförd aktivitet får en egen fast adress
// som byts in med history.pushState, så att besöksmätningen och Snitcher ser den som en sidvisning.
// Adresserna innehåller aldrig svar, resultatvärden eller kontaktuppgifter.
export const BUYER_EVENT_TYPES = [
  "tool_started", "tool_completed", "partner_compare", "shortlist_created", "kravspec_downloaded", "plan_saved",
  "send_result_submitted", "request_submitted", "second_opinion_submitted", "contact_submitted", "booking_click",
  "newsletter_submitted",
] as const;
export type BuyerEventType = (typeof BUYER_EVENT_TYPES)[number];

/**
 * Mäthändelser i Behovsguiden (instruktion 2.3 Del 6): visad skärm och genomförd fördjupning. De har ingen egen
 * adress, ger inga signalpoäng och sparar aldrig svar; tool_step har skärmens namn i fältet step.
 */
export const BUYER_MEASURE_TYPES = ["tool_step", "tool_deepened"] as const;
export type BuyerMeasureType = (typeof BUYER_MEASURE_TYPES)[number];
export const GUIDE_STEPS = [
  "skarm1", "skarm2A", "skarm2B", "skarm2AB", "skarm2C", "skarm2D", "skarm2E", "skarm3", "skarm4", "skarm5", "skarm6", "resultat",
  "A1", "A2", "A3", "A4", "S1", "S2", "S3", "V1", "V2", "V3", "AI1", "AI2", "AI3", "AI4", "P1", "P2",
] as const;
/** Mäthändelser tas bara emot för verktyg som har dem, med ett känt skärmnamn. */
export function measureEventOk(type: string, tool: string, step: string): boolean {
  if (tool !== "kom-igang") return false;
  if (type === "tool_deepened") return step === "";
  return type === "tool_step" && (GUIDE_STEPS as readonly string[]).includes(step);
}

/** Poänggrupp för genomförda verktyg (Del G): behovsanalyser och diagnoser väger tyngre än kalkyler och tester. */
export type BuyerToolKind = "analysis" | "calc" | "other";

export interface BuyerEventTool {
  /** Verktygets huvudsida. Direkta anrop av aktivitetsadresserna skickas hit. */
  base: string;
  kind: BuyerToolKind;
  /** Fast adress per händelse. Händelser utan adress registreras inte för verktyget. */
  paths: Partial<Record<BuyerEventType, string>>;
}

type Extra = "started" | "download" | "sent";
function tool(base: string, kind: BuyerToolKind, extras: Extra[] = []): BuyerEventTool {
  const paths: BuyerEventTool["paths"] = { tool_completed: `${base}resultat/` };
  if (extras.includes("started")) paths.tool_started = `${base}paborjad/`;
  if (extras.includes("download")) paths.kravspec_downloaded = `${base}nedladdad/`;
  if (extras.includes("sent")) paths.send_result_submitted = `${base}resultat-skickat/`;
  return { base, kind, paths };
}

/** Verktyg och formulär som ingår (F.6). Systemkollen läggs till när sidan publiceras. */
export const BUYER_EVENT_TOOLS: Record<string, BuyerEventTool> = {
  "kom-igang": tool("/kom-igang/", "analysis", ["started", "sent"]),
  "erp-behovsanalys": tool("/ERPbehovsanalys/", "analysis", ["started", "sent"]),
  "crm-behovsanalys": tool("/CRMbehovsanalys/", "analysis", ["started", "sent"]),
  "kundservice-behovsanalys": tool("/kundservice-behovsanalys/", "analysis", ["started", "sent"]),
  "kravspec-erp": tool("/kravspecifikation/", "analysis", ["started", "download", "sent"]),
  "kravspec-sales": tool("/kravspecifikation-sales/", "analysis", ["started", "download", "sent"]),
  "kravspec-marketing": tool("/kravspecifikation-marketing/", "analysis", ["started", "download", "sent"]),
  "kravspec-kundservice": tool("/kravspecifikation-kundservice/", "analysis", ["started", "download", "sent"]),
  beslutsmognad: tool("/beslutsmognad/", "analysis", ["started", "sent"]),
  "befintlig-kund": tool("/befintlig-kund/", "analysis", ["started", "sent"]),
  kostnad: tool("/kostnad/", "calc", ["sent"]),
  implementationskalkylator: tool("/implementationskalkylator/", "calc", ["sent"]),
  verksamhetsvardering: tool("/verksamhetsvardering/", "calc", ["sent"]),
  "roi-bc": tool("/businesscentral/roi-kalkylator/", "calc", ["sent"]),
  "roi-sales": tool("/d365sales/roi-kalkylator/", "calc", ["sent"]),
  "roi-fscm": tool("/finance-supply-chain/roi-kalkylator/", "calc", ["sent"]),
  "roi-customer-service": tool("/d365customerservice/roi-kalkylator/", "calc", ["sent"]),
  "roi-marketing": tool("/d365marketing/roi-kalkylator/", "calc", ["sent"]),
  "roi-contact-center": tool("/d365contactcenter/roi-kalkylator/", "calc", ["sent"]),
  "roi-field-service": tool("/d365fieldservice/roi-kalkylator/", "calc", ["sent"]),
  "matchningstest-bc": tool("/businesscentral/matchningstest/", "calc", ["sent"]),
  "matchningstest-crm": tool("/crm/matchningstest/", "calc", ["sent"]),
  "matchningstest-fscm": tool("/finance-supply-chain-management/matchningstest/", "calc", ["sent"]),
  "matchningstest-sales": tool("/d365sales/matchningstest/", "calc", ["sent"]),
  "matchningstest-customer-service": tool("/d365customerservice/matchningstest/", "calc", ["sent"]),
  "matchningstest-marketing": tool("/d365marketing/matchningstest/", "calc", ["sent"]),
  "matchningstest-field-service": tool("/d365fieldservice/matchningstest/", "calc", ["sent"]),
  "matchningstest-contact-center": tool("/d365contactcenter/matchningstest/", "calc", ["sent"]),
  "jamfor-partners": { base: "/jamfor-partners/", kind: "other", paths: { partner_compare: "/jamfor-partners/resultat/" } },
  kortlista: { base: "/kortlista/", kind: "other", paths: { shortlist_created: "/kortlista/klar/" } },
  "min-plan": { base: "/underlag/", kind: "other", paths: { plan_saved: "/konto/plan-sparad/" } },
  forfragan: { base: "/forfragan/", kind: "other", paths: { request_submitted: "/forfragan/skickad/" } },
  "second-opinion": { base: "/second-opinion/", kind: "other", paths: { second_opinion_submitted: "/second-opinion/skickad/" } },
  kontakt: { base: "/kontakt/", kind: "other", paths: { contact_submitted: "/kontakt/skickad/" } },
  bokning: { base: "/", kind: "other", paths: { booking_click: "/bokning/klick/" } },
};

/** Resultatadresser som är egna sidor i appen: de får öppnas inne i appen, men direkta anrop skickas till huvudsidan. */
export const STANDALONE_RESULT_PAGES = [
  "/beslutsmognad/resultat/", "/d365sales/matchningstest/resultat/", "/d365customerservice/matchningstest/resultat/",
  "/d365marketing/matchningstest/resultat/", "/d365fieldservice/matchningstest/resultat/", "/d365contactcenter/matchningstest/resultat/",
];

/**
 * Verktyg vars resultatadress fanns som vanlig sida före etapp 1. För dem räknas adressen som genomförd aktivitet
 * först från aktiveringsdatumet (Del G); alla andra aktivitetsadresser är nya och kan bara ha nåtts efter en aktivitet.
 */
const LEGACY_RESULT_TOOLS = new Set([
  "kom-igang", "erp-behovsanalys", "crm-behovsanalys", "kundservice-behovsanalys", "kravspec-erp", "kravspec-sales",
  "kravspec-marketing", "kravspec-kundservice", "beslutsmognad", "befintlig-kund", "kostnad", "matchningstest-bc",
  "matchningstest-crm", "matchningstest-fscm", "matchningstest-sales", "matchningstest-customer-service",
  "matchningstest-marketing", "matchningstest-field-service", "matchningstest-contact-center",
]);
export function isLegacyResultPage(a: { tool: string; event_type: string }): boolean {
  return a.event_type === "tool_completed" && LEGACY_RESULT_TOOLS.has(a.tool);
}

/** Händelser som räknas som kontakt (Del G). */
export const CONTACT_EVENT_TYPES: readonly BuyerEventType[] = [
  "booking_click", "request_submitted", "second_opinion_submitted", "contact_submitted", "send_result_submitted",
];

const withSlash = (p: string) => (p.endsWith("/") ? p : `${p}/`);
const clean = (path: string) => withSlash(String(path ?? "").split(/[?#]/)[0]);

/** Den fasta adressen för en händelse, eller null när händelsen inte har någon. */
export function buyerEventPath(type: string, tool: string): string | null {
  return BUYER_EVENT_TOOLS[tool]?.paths[type as BuyerEventType] ?? null;
}

export interface BuyerActivity { tool: string; event_type: BuyerEventType; path: string; base: string; kind: BuyerToolKind }

/** Alla aktivitetsadresser med verktyg och händelse. */
export const BUYER_ACTIVITIES: BuyerActivity[] = Object.entries(BUYER_EVENT_TOOLS).flatMap(([id, t]) =>
  (Object.entries(t.paths) as [BuyerEventType, string][]).map(([event_type, path]) => ({ tool: id, event_type, path, base: t.base, kind: t.kind })),
);
const BY_PATH = new Map(BUYER_ACTIVITIES.map((a) => [a.path.toLowerCase(), a]));

/** Aktiviteten bakom en adress (skiftlägesoberoende, utan frågesträng), annars null. */
export function activityForPath(path: string): BuyerActivity | null {
  return BY_PATH.get(clean(path).toLowerCase()) ?? null;
}

/** Verktyget som en sida hör till: huvudsidan eller någon av dess aktivitetsadresser. */
export function buyerToolForPath(path: string): string | null {
  const p = clean(path).toLowerCase();
  const act = BY_PATH.get(p);
  if (act) return act.tool;
  for (const [id, t] of Object.entries(BUYER_EVENT_TOOLS)) if (t.base !== "/" && t.base.toLowerCase() === p) return id;
  return null;
}

/** Aktivitetsadresser som bara får nås via pushState; direkta anrop skickas till verktygets huvudsida. */
export const ACTIVITY_REDIRECTS: { from: string; to: string }[] = BUYER_ACTIVITIES.map((a) => ({ from: a.path, to: a.base }));

/** Huvudsidan för en aktivitetsadress, annars null. */
export function activityRedirectTarget(path: string): string | null {
  return activityForPath(path)?.base ?? null;
}
