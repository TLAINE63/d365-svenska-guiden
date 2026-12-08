// Genomförda köparaktiviteter (köpresan Del F): högst en händelse per session och verktyg, och en fast adress
// som bara nås via pushState. Regler och adresser delas med funktionen track-buyer-event.
import { activityRedirectTarget, buyerEventPath, buyerToolForPath, type BuyerEventType } from "../../supabase/functions/_shared/buyerEvents";
import type { BuyerMeasureType } from "../../supabase/functions/_shared/buyerEvents";
import { internalMarker, isInternalBrowser } from "@/lib/internalTraffic";
import { isPreviewTraffic } from "@/lib/previewTraffic";

export { ACTIVITY_REDIRECTS, BUYER_ACTIVITIES, BUYER_EVENT_TOOLS, BUYER_EVENT_TYPES, STANDALONE_RESULT_PAGES, activityForPath, activityRedirectTarget, buyerEventPath, buyerToolForPath, type BuyerEventType } from "../../supabase/functions/_shared/buyerEvents";

const flagKey = (type: BuyerEventType | BuyerMeasureType, tool: string) => `d365_buyer_event:${type}:${tool}`;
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
export function recordBuyerEvent(type: BuyerEventType | BuyerMeasureType, tool: string, internal = false, step = ""): boolean {
  if (typeof window === "undefined" || isPreviewTraffic()) return false;
  try {
    const key = `${flagKey(type, tool)}${step ? `:${step}` : ""}`;
    if (sessionStorage.getItem(key)) return false;
    sessionStorage.setItem(key, "1");
    void fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/track-buyer-event`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY },
      body: JSON.stringify({ event_type: type, tool, session_id: getVisitorSessionId(), internal: internal ? internalMarker() ?? false : false, ...(step ? { step } : {}) }),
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

// ── Händelser utan egen resultatvy (F.6): jämförelse, kortlista, nedladdning, formulär och bokningsklick ──
// Adressen byts in en kort stund med pushState, så att Snitcher ser den, och återställs sedan utan sidbyte.
// Den egna besöksmätningen får sidvisningen direkt, eftersom routern inte ser adressbytet.

/** Märker en inbytt aktivitetsadress i webbläsarhistoriken. Tacksidorna (thanksPages.ts) läser samma märke. */
export const ACTIVITY_STATE_MARK = "d365ActivityMarker";
const HOLD_MS = 3000;

function trackActivityView(path: string): void {
  let utm: string | null = null;
  try { utm = sessionStorage.getItem("visitor_utm_source"); } catch { /* saknas */ }
  void fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/track-visitor`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY },
    body: JSON.stringify({ page_path: path, referrer: null, utm_source: utm, session_id: getVisitorSessionId(), is_bounce: false, internal: internalMarker() ?? false }),
    keepalive: true,
  }).catch(() => undefined);
}

/**
 * Registrerar händelsen (en gång per session och verktyg) och visar dess fasta adress en kort stund.
 * Svarar true första gången. Adressen innehåller aldrig svar, resultat eller kontaktuppgifter.
 */
export function signalBuyerActivity(type: BuyerEventType, tool: string): boolean {
  if (typeof window === "undefined") return false;
  const path = buyerEventPath(type, tool);
  if (!path || !recordBuyerEvent(type, tool, isInternalBrowser())) return false;
  try {
    const original = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    window.history.pushState({ ...(window.history.state || {}), [ACTIVITY_STATE_MARK]: path }, "", path);
    trackActivityView(path);
    window.setTimeout(() => {
      try {
        // Har besökaren gått vidare, eller har en tackadress tagit över, lämnas historiken orörd.
        if (window.location.pathname !== path || window.history.state?.[ACTIVITY_STATE_MARK] !== path) return;
        const { [ACTIVITY_STATE_MARK]: _mark, ...state } = window.history.state;
        window.history.replaceState(state, "", original);
      } catch { /* adressen ligger kvar, sidan fungerar ändå */ }
    }, HOLD_MS);
  } catch { /* händelsen är registrerad även om adressen inte kunde bytas */ }
  return true;
}

/** Samma som signalBuyerActivity, för verktyget som sidan hör till. Sidor utanför listan ger ingen händelse. */
export function signalBuyerActivityForPath(type: BuyerEventType, pagePath: string): boolean {
  const tool = buyerToolForPath(pagePath);
  return tool ? signalBuyerActivity(type, tool) : false;
}
