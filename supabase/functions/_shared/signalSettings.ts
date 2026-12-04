// Inställningar för signalpoängen (Etapp 1 Del G): poäng per signal, aktualitetsviktning och aktiveringsdatum.
// Allt valideras här, så att ett felaktigt värde i tabellen aldrig kan ge negativa eller orimliga poäng.
import { COMPLETION_TRACKING_SINCE, RECENCY_BANDS, SIGNAL_POINT_KEYS, SIGNAL_POINTS, type RecencyBand, type SignalPoints } from "./pageSignals.ts";

export interface SignalSettings { points: SignalPoints; recency: RecencyBand[]; completionSince: string }

const int = (v: unknown, max: number) => (typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= max ? Math.round(v) : null);

/** Tolkar raden i signal_settings. Okända nycklar och ogiltiga värden ersätts med startvärdena. */
export function parseSignalSettings(row: { points?: unknown; recency?: unknown; completion_since?: unknown } | null | undefined): SignalSettings {
  const points = { ...SIGNAL_POINTS };
  const raw = (row?.points && typeof row.points === "object" ? row.points : {}) as Record<string, unknown>;
  for (const k of SIGNAL_POINT_KEYS) {
    const n = int(raw[k], 100);
    if (n !== null) points[k] = n;
  }
  const bands = Array.isArray(row?.recency)
    ? (row!.recency as unknown[]).flatMap((b) => {
        const r = b as { max_days?: unknown; weight?: unknown };
        const days = int(r?.max_days, 3650);
        const w = typeof r?.weight === "number" && r.weight >= 0 && r.weight <= 1 ? r.weight : null;
        return days !== null && w !== null ? [{ max_days: days, weight: w }] : [];
      }).sort((a, b) => a.max_days - b.max_days).slice(0, 12)
    : [];
  const since = typeof row?.completion_since === "string" && /^\d{4}-\d{2}-\d{2}$/.test(row.completion_since) ? row.completion_since : COMPLETION_TRACKING_SINCE;
  return { points, recency: bands.length ? bands : RECENCY_BANDS, completionSince: since };
}
