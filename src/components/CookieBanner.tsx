import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

/**
 * Samtyckesruta: ett lager med två lika stora knappar (Godkänn / Nej tack) och
 * ett andra lager (Inställningar) per kategori.
 *
 * - Inget icke-nödvändigt laddas förrän besökaren aktivt godkänt.
 * - Google Consent Mode v2 (index.html) läser 'cookie-consent-v2' synkront.
 * - Valet gäller i 12 månader; index.html rensar ett äldre val före första läsning.
 * - Valen räknas anonymt via consent-log (bara antal, inga personuppgifter).
 * - 'cookie-consent-accepted' skrivs fortfarande för äldre lyssnare.
 */

export const CONSENT_VERSION = "samtycke-2026-12";
const CONSENT_KEY_V2 = "cookie-consent-v2";
const CONSENT_KEY_LEGACY = "cookie-consent-accepted";
const SHOWN_FLAG = "consent-shown-logged";
const MAX_AGE_MS = 365 * 24 * 60 * 60 * 1000;

type ConsentState = {
  necessary: true;
  statistics: boolean; // Google Analytics, Site Intelligence
  marketing: boolean; // Snitcher, Google Ads
  timestamp: string;
  version?: string;
};

type ConsentEvent = "shown" | "accepted" | "declined" | "custom_on" | "custom_off";

function loadConsent(): ConsentState | null {
  try {
    const raw = localStorage.getItem(CONSENT_KEY_V2);
    if (!raw) return null;
    const state = JSON.parse(raw) as ConsentState;
    const age = Date.now() - Date.parse(state?.timestamp);
    if (!(age < MAX_AGE_MS)) {
      localStorage.removeItem(CONSENT_KEY_V2);
      localStorage.removeItem(CONSENT_KEY_LEGACY);
      return null;
    }
    return state;
  } catch {
    return null;
  }
}

function saveConsent(statistics: boolean, marketing: boolean) {
  const state: ConsentState = { necessary: true, statistics, marketing, timestamp: new Date().toISOString(), version: CONSENT_VERSION };
  localStorage.setItem(CONSENT_KEY_V2, JSON.stringify(state));
  localStorage.setItem(CONSENT_KEY_LEGACY, statistics && marketing ? "true" : "false");
  window.dispatchEvent(new Event("cookie-consent-changed"));
}

/** Räknar valet på den publika sajten. Skickar bara sajt, händelse och textversion. */
function logConsent(event: ConsentEvent) {
  try {
    const host = window.location.hostname;
    if (host !== "d365.se" && host !== "www.d365.se") return;
    void supabase.functions
      .invoke("consent-log", { body: { site: "d365.se", event, consent_version: CONSENT_VERSION } })
      .catch(() => {});
  } catch {
    /* mätningen får aldrig störa valet */
  }
}

const linkClass = "underline underline-offset-2 hover:text-foreground transition-colors";

const CookieBanner = () => {
  const [isVisible, setIsVisible] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [statistics, setStatistics] = useState(false);
  const [marketing, setMarketing] = useState(false);

  useEffect(() => {
    const handleOpen = () => {
      const existing = loadConsent();
      setStatistics(!!existing?.statistics);
      setMarketing(!!existing?.marketing);
      setShowDetails(!!existing);
      setIsVisible(true);
    };
    window.addEventListener("open-cookie-settings", handleOpen);

    let timer: number | undefined;
    if (!loadConsent()) {
      timer = window.setTimeout(() => {
        setIsVisible(true);
        try {
          if (!sessionStorage.getItem(SHOWN_FLAG)) {
            sessionStorage.setItem(SHOWN_FLAG, "1");
            logConsent("shown");
          }
        } catch {
          /* ignore */
        }
      }, 4000);
    }
    return () => {
      window.removeEventListener("open-cookie-settings", handleOpen);
      if (timer) window.clearTimeout(timer);
    };
  }, []);

  const choose = (stats: boolean, mkt: boolean, event: ConsentEvent) => {
    saveConsent(stats, mkt);
    logConsent(event);
    setIsVisible(false);
    setShowDetails(false);
  };

  if (!isVisible) return null;

  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-50 sm:p-4 animate-in slide-in-from-bottom-5 duration-300"
      data-nosnippet
      role="dialog"
      aria-label="Cookieinställningar"
    >
      <div className="mx-auto max-w-3xl">
        <div className="bg-card border-t sm:border border-border sm:rounded-lg shadow-lg px-4 py-3 sm:p-5 max-h-[85vh] overflow-y-auto">
          <h2 className="text-sm sm:text-base font-semibold text-foreground mb-1">
            Får vi se vilket företag du besöker oss från?
          </h2>
          <p className="text-xs sm:text-sm leading-snug text-muted-foreground">
            Vi räknar besök utan cookies. Om du godkänner använder vi också Snitcher för att se vilket företag ett
            besök kommer från, inte vem du är. Det hjälper oss att förstå vilka branscher som läser och vad vi ska
            skriva om. Vi använder då även Google Analytics och Google Ads för att mäta besök och annonser. Du kan
            ändra dig när som helst under Cookieinställningar längst ner på sidan.
          </p>

          {showDetails && (
            <div className="mt-3 space-y-2.5 border-t border-border pt-3">
              <div className="flex items-start gap-3">
                <input type="checkbox" checked disabled className="mt-0.5 h-4 w-4 rounded border-border accent-primary" aria-label="Nödvändiga (alltid på)" />
                <div className="flex-1">
                  <p className="text-sm font-medium text-foreground">
                    Nödvändiga <span className="text-xs font-normal text-muted-foreground">(alltid på)</span>
                  </p>
                  <p className="text-xs text-muted-foreground">Krävs för att webbplatsen ska fungera och för att spara ditt val.</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <input
                  id="consent-statistics"
                  type="checkbox"
                  checked={statistics}
                  onChange={(e) => setStatistics(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-border accent-primary cursor-pointer"
                />
                <div className="flex-1">
                  <label htmlFor="consent-statistics" className="text-sm font-medium text-foreground cursor-pointer">Statistik</label>
                  <p className="text-xs text-muted-foreground">Google Analytics visar vilka sidor som används. Vi ser inte vem du är.</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <input
                  id="consent-marketing"
                  type="checkbox"
                  checked={marketing}
                  onChange={(e) => setMarketing(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-border accent-primary cursor-pointer"
                />
                <div className="flex-1">
                  <label htmlFor="consent-marketing" className="text-sm font-medium text-foreground cursor-pointer">Marknadsföring</label>
                  <p className="text-xs text-muted-foreground">
                    Snitcher visar vilket företag ett besök kommer från, utifrån företagets nätverk. Vi ser inte vem du
                    är. Google Ads mäter om en annons ledde till en kontakt.
                  </p>
                </div>
              </div>
              <Button variant="outline" size="sm" className="w-full sm:w-auto" onClick={() => choose(statistics, marketing, marketing ? "custom_on" : "custom_off")}>
                Spara mina val
              </Button>
            </div>
          )}

          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            <Button variant="secondary" size="sm" className="order-2 w-full border border-border sm:order-1" onClick={() => choose(false, false, "declined")}>Nej tack</Button>
            <Button autoFocus size="sm" className="order-1 w-full sm:order-2" onClick={() => choose(true, true, "accepted")}>Godkänn</Button>
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-xs leading-none text-muted-foreground">
            {!showDetails && (
              <button type="button" className={linkClass} onClick={() => setShowDetails(true)}>Inställningar</button>
            )}
            <Link to="/dataskydd/#cookies" className={linkClass}>Läs mer om cookies</Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CookieBanner;
