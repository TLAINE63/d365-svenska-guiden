// Genomförda köparaktiviteter som signaler (köpresan Del F). En genomförd aktivitet får en egen fast adress
// som byts in med history.pushState, så att besöksmätningen och Snitcher ser den som en sidvisning.
// Adresserna innehåller aldrig svar, resultatvärden eller kontaktuppgifter.
export const BUYER_EVENT_TYPES = [
  "tool_started", "tool_completed", "partner_compare", "shortlist_created", "kravspec_downloaded", "plan_saved",
  "send_result_submitted", "request_submitted", "second_opinion_submitted", "contact_submitted", "booking_click",
  "newsletter_submitted",
] as const;
export type BuyerEventType = (typeof BUYER_EVENT_TYPES)[number];

export interface BuyerEventTool { base: string; started: string | null; completed: string }

/** Verktyg som ingår. Piloten omfattar bara Kom igång; övriga läggs till efter godkänd pilot (F.6). */
export const BUYER_EVENT_TOOLS: Record<string, BuyerEventTool> = {
  "kom-igang": { base: "/kom-igang/", started: "/kom-igang/paborjad/", completed: "/kom-igang/resultat/" },
};

const withSlash = (p: string) => (p.endsWith("/") ? p : `${p}/`);

/** Den fasta adressen för en händelse, eller null när händelsen inte har någon. */
export function buyerEventPath(type: string, tool: string): string | null {
  const t = BUYER_EVENT_TOOLS[tool];
  if (!t) return null;
  if (type === "tool_started") return t.started;
  if (type === "tool_completed") return t.completed;
  return null;
}

/** Aktivitetsadresser som bara får nås via pushState; direkta anrop skickas till verktygets huvudsida. */
export const ACTIVITY_REDIRECTS: { from: string; to: string }[] = Object.values(BUYER_EVENT_TOOLS).flatMap((t) =>
  [t.started, t.completed].filter((p): p is string => !!p).map((from) => ({ from, to: t.base })),
);

/** Huvudsidan för en aktivitetsadress, annars null. */
export function activityRedirectTarget(path: string): string | null {
  const p = withSlash(path.split(/[?#]/)[0]);
  return ACTIVITY_REDIRECTS.find((r) => r.from === p)?.to ?? null;
}
