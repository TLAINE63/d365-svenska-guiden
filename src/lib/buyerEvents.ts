// Genomförda köparaktiviteter (köpresan Del F): högst en händelse per session och verktyg, och en fast adress
// som bara nås via pushState. Regler och adresser delas med funktionen track-buyer-event.
import { activityRedirectTarget, type BuyerEventType } from "../../supabase/functions/_shared/buyerEvents";

export { ACTIVITY_REDIRECTS, BUYER_EVENT_TOOLS, BUYER_EVENT_TYPES, activityRedirectTarget, buyerEventPath, type BuyerEventType } from "../../supabase/functions/_shared/buyerEvents";

const flagKey = (type: BuyerEventType, tool: string) => `d365_buyer_event:${type}:${tool}`;
const SESSION_KEY = "visitor_session_id";

/** Samma anonyma sessionsnyckel som besöksmätningen använder. */
export function getVisitorSessionId(): string {
  let id = sessionStorage.getItem(SESSION_KEY);
  if (!id) {
    id = `${Date.now()}-${Math.random().toString(36).substring(2, 15)}`;
    sessionStorage.setItem(SESSION_KEY, id);
  }
  return id;
}

/**
 * Registrerar händelsen en gång per session och verktyg. Svarar true första gången, annars false,
 * så att anroparen vet om adressen ska bytas. Omladdning och ny rendering ger alltså ingen ny händelse.
 */
export function recordBuyerEvent(type: BuyerEventType, tool: string, internal = false): boolean {
  if (typeof window === "undefined") return false;
  try {
    const key = flagKey(type, tool);
    if (sessionStorage.getItem(key)) return false;
    sessionStorage.setItem(key, "1");
    void fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/track-buyer-event`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY },
      body: JSON.stringify({ event_type: type, tool, session_id: getVisitorSessionId(), internal }),
      keepalive: true,
    }).catch(() => undefined);
    return true;
  } catch {
    return false;
  }
}

// Aktivitetsadressen räknas bara när den nåddes genom ett eget pushState. Bakåtknappen eller en direkt
// öppnad adress ger ingen sidvisning.
let expected: string | null = null;
const norm = (p: string) => p.replace(/\/+$/, "");

/** Anropas precis innan adressen byts till en aktivitetsadress. */
export function expectActivityPush(path: string): void {
  expected = norm(path);
}
/** Sant om adressen nyss byttes in med pushState (läser utan att förbruka). */
export function isExpectedActivityPush(path: string): boolean {
  return expected !== null && expected === norm(path);
}
/** Besöksmätningen: sant en enda gång för en adress som nyss byttes in med pushState. */
export function consumeActivityPush(path: string): boolean {
  const ok = isExpectedActivityPush(path);
  expected = null;
  return ok;
}
/** Sant för en aktivitetsadress (påbörjad eller genomförd). */
export function isActivityPath(path: string): boolean {
  return activityRedirectTarget(path) !== null;
}
