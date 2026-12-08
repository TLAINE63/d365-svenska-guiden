import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { isInternalBrowser } from "@/lib/internalTraffic";
import { isHomePreviewTraffic } from "@/lib/homePreviewTraffic";
import { consumeActivityPush, isActivityPath } from "@/lib/buyerEvents";

const EXCLUDE_TRACKING_KEY = "d365_exclude_from_tracking";
const COOKIE_CONSENT_KEY = "cookie-consent-accepted";

// Check if current visitor should be excluded from tracking.
// Beslut 2026-09-01: ingen exkludering – alla besökare (även interna)
// räknas i statistik och rapporter. Funktionen behålls för bakåt-
// kompatibilitet men returnerar alltid false.
export function isExcludedFromTracking(): boolean {
  return false;
}

// Set exclusion status
export function setExcludeFromTracking(exclude: boolean): void {
  if (exclude) {
    localStorage.setItem(EXCLUDE_TRACKING_KEY, "true");
  } else {
    localStorage.removeItem(EXCLUDE_TRACKING_KEY);
  }
}

// Anonym statistik mäts utan samtycke (ingen cookie, anonymiserad IP).
// Nyckeln behålls för bakåtkompatibilitet med cookiebannern.
void COOKIE_CONSENT_KEY;

// Generate or retrieve session ID
function getSessionId(): string {
  const key = "visitor_session_id";
  let sessionId = sessionStorage.getItem(key);
  if (!sessionId) {
    sessionId = `${Date.now()}-${Math.random().toString(36).substring(2, 15)}`;
    sessionStorage.setItem(key, sessionId);
  }
  return sessionId;
}

// utm_source sparas för hela sessionen (t.ex. utm_source=chatgpt.com från ChatGPT Search).
function getUtmSource(): string | null {
  const key = "visitor_utm_source";
  try {
    const fromUrl = new URLSearchParams(window.location.search).get("utm_source");
    if (fromUrl) { sessionStorage.setItem(key, fromUrl.slice(0, 100)); return fromUrl.slice(0, 100); }
    return sessionStorage.getItem(key);
  } catch { return null; }
}

export function useVisitorTracking() {
  const location = useLocation();
  const pageLoadTime = useRef<number>(Date.now());
  const hasTrackedPage = useRef<string>("");
  const isFirstPage = useRef<boolean>(true);

  useEffect(() => {
    const currentPath = location.pathname;

    // Don't track: admin pages, excluded visitors, or already tracked this path
    if (
      currentPath.startsWith("/admin") ||
      isHomePreviewTraffic() ||
      hasTrackedPage.current === currentPath ||
      isExcludedFromTracking()
    ) {
      return;
    }

    // Köpresan Del F: aktivitetsadresser räknas bara när de nåtts via pushState efter en genomförd aktivitet,
    // aldrig när de öppnats direkt eller via bakåtknappen.
    if (isActivityPath(currentPath) && !consumeActivityPush(currentPath)) return;

    // Server-issued id + signed token for this page's visit row; only these
    // allow the time-on-page update, so no one can alter another visit.
    let visit: { id: string; token: string } | null = null;

    // Track the page visit (insert new row)
    const trackVisit = async () => {
      try {
        const res = await fetch(
          `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/track-visitor`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
            },
            body: JSON.stringify({
              page_path: currentPath,
              referrer: document.referrer || null,
              utm_source: getUtmSource(),
              session_id: getSessionId(),
              is_bounce: isFirstPage.current,
              // Intern trafik räknas i all statistik utom köparstatistiken (stadier och signaler).
              internal: isInternalBrowser(),
            }),
            // keepalive gör att pingen slutförs även om besökaren
            // navigerar bort direkt efter sidladdning.
            keepalive: true,
          }
        );
        const data = await res.json().catch(() => null);
        if (data && typeof data.visit_id === "string" && typeof data.visit_token === "string") {
          visit = { id: data.visit_id, token: data.visit_token };
        }
      } catch (error) {
        console.debug("Visitor tracking failed:", error);
      }
    };

    trackVisit();
    hasTrackedPage.current = currentPath;
    pageLoadTime.current = Date.now();
    isFirstPage.current = false;

    // Update time on page when leaving (no new insert, just update)
    const handleBeforeUnload = () => {
      if (!visit) return;
      const timeOnPage = Math.round((Date.now() - pageLoadTime.current) / 1000);
      navigator.sendBeacon(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/track-visitor`,
        JSON.stringify({
          action: "update",
          page_path: currentPath,
          visit_id: visit.id,
          visit_token: visit.token,
          time_on_page_seconds: timeOnPage,
        })
      );
    };

    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [location.pathname]);
}
