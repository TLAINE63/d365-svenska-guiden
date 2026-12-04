// Behovsguidens mätning (instruktion 2.3 Del 6.2): avhopp per skärm, fördelning av huvudspår och styrka, andel som
// gör fördjupningen och andel per huvudspår som går vidare. Bara totalsiffror; inga svar finns i underlaget.
import { GUIDE_STEPS } from "./buyerEvents.ts";

export interface GuideEventRow { session_id: string; event_type: string; step: string | null; created_at: string }
export interface GuideFunnelRow { session_id: string | null; event_name: string; occurred_at: string; metadata: Record<string, unknown> | null }
export const GUIDE_NEXT_KINDS = ["mejl", "partner", "bokning", "plan"] as const;

export interface GuidePeriodStats {
  days: number;
  started: number;
  completed: number;
  deepened: number;
  /** Per skärm: sessioner som såg skärmen, och sessioner som slutade där utan att nå resultatet. */
  steps: { step: string; viewed: number; dropped: number }[];
  tracks: { track: string; results: number; next: Record<string, number> }[];
  strengths: { strength: string; results: number }[];
}

const key = (v: unknown) => (typeof v === "string" && /^[a-z0-9_]{1,40}$/.test(v) ? v : "");

export function guideStats(events: GuideEventRow[], funnel: GuideFunnelRow[], days: number, now = new Date()): GuidePeriodStats {
  const since = now.getTime() - days * 86_400_000;
  const inPeriod = (ts: string) => { const t = Date.parse(ts); return Number.isFinite(t) && t >= since; };
  const sessions = new Map<string, { started: boolean; completed: boolean; deepened: boolean; steps: Set<string>; last: { step: string; t: number } | null }>();
  for (const e of events) {
    if (!inPeriod(e.created_at)) continue;
    const s = sessions.get(e.session_id) ?? { started: false, completed: false, deepened: false, steps: new Set<string>(), last: null };
    if (e.event_type === "tool_started") s.started = true;
    if (e.event_type === "tool_completed") s.completed = true;
    if (e.event_type === "tool_deepened") s.deepened = true;
    if (e.event_type === "tool_step" && e.step && (GUIDE_STEPS as readonly string[]).includes(e.step) && e.step !== "resultat") {
      s.steps.add(e.step);
      const t = Date.parse(e.created_at);
      if (!s.last || t >= s.last.t) s.last = { step: e.step, t };
    }
    sessions.set(e.session_id, s);
  }
  const all = [...sessions.values()];
  const steps = (GUIDE_STEPS as readonly string[]).filter((step) => step !== "resultat").map((step) => ({
    step,
    viewed: all.filter((s) => s.steps.has(step)).length,
    // Fördjupningens skärmar räknas som avhopp när fördjupningen inte blev klar; övriga när resultatet aldrig visades.
    dropped: all.filter((s) => s.last?.step === step && (/^skarm/.test(step) ? !s.completed : !s.deepened)).length,
  })).filter((s) => s.viewed > 0);

  // Senaste visade resultat per session avgör huvudspår och styrka.
  const result = new Map<string, { track: string; strength: string; t: number }>();
  const next = new Map<string, Set<string>>();
  for (const f of funnel) {
    if (!f.session_id || !inPeriod(f.occurred_at)) continue;
    const m = f.metadata ?? {};
    if (f.event_name === "behovsguide_result") {
      const track = key(m.track), strength = key(m.strength), t = Date.parse(f.occurred_at);
      if (track && strength && (!result.has(f.session_id) || t >= result.get(f.session_id)!.t)) result.set(f.session_id, { track, strength, t });
    } else if (f.event_name === "behovsguide_next_step") {
      const kind = key(m.kind);
      if ((GUIDE_NEXT_KINDS as readonly string[]).includes(kind)) next.set(f.session_id, (next.get(f.session_id) ?? new Set()).add(kind));
    }
  }
  const tracks = new Map<string, { results: number; next: Record<string, number> }>();
  const strengths = new Map<string, number>();
  for (const [sid, r] of result) {
    const t = tracks.get(r.track) ?? { results: 0, next: {} };
    t.results += 1;
    for (const kind of next.get(sid) ?? []) t.next[kind] = (t.next[kind] ?? 0) + 1;
    tracks.set(r.track, t);
    strengths.set(r.strength, (strengths.get(r.strength) ?? 0) + 1);
  }
  return {
    days,
    started: all.filter((s) => s.started).length,
    completed: all.filter((s) => s.completed).length,
    deepened: all.filter((s) => s.deepened).length,
    steps,
    tracks: [...tracks.entries()].map(([track, v]) => ({ track, ...v })).sort((a, b) => b.results - a.results || a.track.localeCompare(b.track)),
    strengths: [...strengths.entries()].map(([strength, results]) => ({ strength, results })).sort((a, b) => b.results - a.results),
  };
}
