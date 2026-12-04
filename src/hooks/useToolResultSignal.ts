import { useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import type { DEMAND_TOOL_OBJECTS } from "@/lib/demandEvents";
import { buyerEventPath, expectActivityPush, isExpectedActivityPush, recordBuyerEvent } from "@/lib/buyerEvents";
import { isInternalBrowser } from "@/lib/internalTraffic";
import { cleanAddressSearch } from "@/lib/cleanAddress";

interface Options {
  /** Verktygets ursprungliga sökväg, t.ex. "/kostnad". */
  base: string;
  /** Sant när resultatvyn visas. */
  hasResult: boolean;
  /** Objekt för anonym tool_completed. Utelämnas när databasen själv skapar händelsen. */
  object?: (typeof DEMAND_TOOL_OBJECTS)[number];
  /**
   * Köpresan Del F (pilot): verktygets namn i buyer_events. När det anges registreras påbörjad och genomförd
   * högst en gång per session, adressen byts bara vid den första händelsen och direkt öppnade
   * aktivitetsadresser går till verktygets huvudsida.
   */
  tool?: string;
  /** Sant när besökaren har svarat på första frågan. Används bara tillsammans med tool. */
  hasStarted?: boolean;
}

const norm = (p: string) => p.replace(/\/+$/, "");

/** Pure: resultatadressen för ett verktyg. */
export function resultPath(base: string): string {
  return `${norm(base)}/resultat/`;
}

/**
 * Signaladress för verktygsresultat (Demand Engine, steg 2, 1.1 och 3B.4):
 * - när resultatet räknas fram byter adressen till {base}/resultat/ (push) och tool_completed skickas en gång;
 * - öppnas /resultat/ utan svar går vi tillbaka till verktygets startvy (replace);
 * - ett resultat som redan visas vid sidladdning (omladdning, sparad progress) ger ingen ny händelse.
 */
export function useToolResultSignal({ base, hasResult, object, tool, hasStarted }: Options) {
  void object;
  const location = useLocation();
  const cleanSearch = cleanAddressSearch(location.search);
  const navigate = useNavigate();
  const onResultUrl = norm(location.pathname) === norm(resultPath(base));
  const startedUrl = tool ? buyerEventPath("tool_started", tool) : null;
  const onStartedUrl = !!startedUrl && norm(location.pathname) === norm(startedUrl);
  const prevStarted = useRef<boolean | null>(null);
  const prev = useRef<boolean | null>(null);
  const latest = useRef(hasResult);
  latest.current = hasResult;
  // Resultat som dyker upp utan att besökaren gjort något (återställd progress, hydrering) räknas inte.
  const interacted = useRef(false);
  useEffect(() => {
    const mark = () => { interacted.current = true; };
    window.addEventListener("pointerdown", mark, true);
    window.addEventListener("keydown", mark, true);
    return () => {
      window.removeEventListener("pointerdown", mark, true);
      window.removeEventListener("keydown", mark, true);
    };
  }, []);

  // Del F.2: en aktivitetsadress som öppnas direkt eller nås med bakåtknappen går till huvudsidan.
  useEffect(() => {
    if (!tool || !(onResultUrl || onStartedUrl)) return;
    if (!isExpectedActivityPush(location.pathname)) navigate(`${norm(base)}/${cleanSearch}`, { replace: true });
  }, [location.pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!tool || hasStarted === undefined) return;
    const was = prevStarted.current;
    prevStarted.current = hasStarted;
    if (was === null) return;
    if (!was && hasStarted && interacted.current && !latest.current) {
      // Första svaret: en händelse och ett adressbyte, bara första gången i sessionen.
      if (startedUrl && recordBuyerEvent("tool_started", tool, isInternalBrowser())) {
        expectActivityPush(startedUrl);
        navigate(`${startedUrl}${cleanSearch}`, { state: location.state });
      }
    } else if (was && !hasStarted && onStartedUrl) {
      navigate(`${norm(base)}/${cleanSearch}`, { replace: true });
    }
  }, [hasStarted]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const was = prev.current;
    prev.current = hasResult;
    if (was === null) {
      if (tool) return;
      // Första render: /resultat/ utan svar visar aldrig resultat. Kontrollen väntar ett varv så att
      // sparad progress hinner återställas innan vi skickar besökaren till startvyn.
      if (onResultUrl && !hasResult) {
        const t = window.setTimeout(() => {
          if (!latest.current) navigate(`${norm(base)}/${cleanSearch}`, { replace: true });
        }, 0);
        return () => window.clearTimeout(t);
      }
      return;
    }
    if (!was && hasResult && !interacted.current) return;
    if (!was && hasResult && tool) {
      if (recordBuyerEvent("tool_completed", tool, isInternalBrowser()) && !onResultUrl) {
        expectActivityPush(resultPath(base));
        navigate(`${resultPath(base)}${cleanSearch}`, { state: location.state });
      }
    } else if (!was && hasResult) {
      if (!onResultUrl) navigate(`${resultPath(base)}${cleanSearch}`, { state: location.state });
    } else if (was && !hasResult && onResultUrl) {
      // Besökaren börjar om: tillbaka till startadressen.
      navigate(`${norm(base)}/${cleanSearch}`, { replace: true });
    }
  }, [hasResult]); // eslint-disable-line react-hooks/exhaustive-deps
}
