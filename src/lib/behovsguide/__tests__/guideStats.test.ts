import { describe, expect, it } from "vitest";
import { guideStats } from "../../../../supabase/functions/_shared/guideStats";
import { measureEventOk } from "../../../../supabase/functions/_shared/buyerEvents";

const now = new Date("2026-12-10T12:00:00Z");
const ev = (session_id: string, event_type: string, step = "", created_at = "2026-12-09T10:00:00Z") => ({ session_id, event_type, step, created_at });
const fu = (session_id: string, event_name: string, metadata: Record<string, unknown>, occurred_at = "2026-12-09T10:05:00Z") => ({ session_id, event_name, metadata, occurred_at });

describe("Behovsguidens mätning", () => {
  it("räknar avhopp på den sista skärm besökaren såg, bara när resultatet aldrig visades", () => {
    const s = guideStats([
      ev("a", "tool_started"), ev("a", "tool_step", "skarm1", "2026-12-09T10:00:00Z"), ev("a", "tool_step", "skarm2A", "2026-12-09T10:01:00Z"),
      ev("b", "tool_started"), ev("b", "tool_step", "skarm1"), ev("b", "tool_step", "skarm2A", "2026-12-09T10:01:00Z"), ev("b", "tool_completed"), ev("b", "tool_deepened"),
      ev("gammal", "tool_step", "skarm1", "2026-10-01T10:00:00Z"),
    ], [], 30, now);
    expect(s).toMatchObject({ started: 2, completed: 1, deepened: 1 });
    expect(s.steps).toEqual([{ step: "skarm1", viewed: 2, dropped: 0 }, { step: "skarm2A", viewed: 2, dropped: 1 }]);
  });
  it("fördelar huvudspår och styrka på senaste resultat per besök, och räknar vem som gick vidare", () => {
    const s = guideStats([], [
      fu("a", "behovsguide_result", { track: "bc", strength: "preliminar" }, "2026-12-09T10:00:00Z"),
      fu("a", "behovsguide_result", { track: "bc", strength: "stark" }, "2026-12-09T10:10:00Z"),
      fu("a", "behovsguide_next_step", { kind: "mejl" }), fu("a", "behovsguide_next_step", { kind: "mejl" }),
      fu("b", "behovsguide_result", { track: "not_now", strength: "preliminar" }),
      fu("b", "behovsguide_next_step", { kind: "namn@exempel.se" }),
    ], 30, now);
    expect(s.tracks).toEqual([{ track: "bc", results: 1, next: { mejl: 1 } }, { track: "not_now", results: 1, next: {} }]);
    expect(s.strengths).toEqual(expect.arrayContaining([{ strength: "stark", results: 1 }, { strength: "preliminar", results: 1 }]));
  });
  it("tar bara emot kända skärmnamn för Behovsguiden", () => {
    expect(measureEventOk("tool_step", "kom-igang", "skarm2A")).toBe(true);
    expect(measureEventOk("tool_step", "kom-igang", "svar123")).toBe(false);
    expect(measureEventOk("tool_step", "kostnad", "skarm1")).toBe(false);
    expect(measureEventOk("tool_deepened", "kom-igang", "")).toBe(true);
  });
});
