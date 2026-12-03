import { describe, expect, it } from "vitest";
import { DEFAULT_STAGE_RULES, sortStageRules, stageForPath } from "../../../supabase/functions/_shared/pageStage";
import { newsMeta, scoreVisits, type SignalContext } from "../../../supabase/functions/_shared/pageSignals";

// Reglerna så som de ser ut när utkastet för Partnernytt har aktiverats.
const rules = sortStageRules([
  { pattern: "/partnernytt/hantera/*", stage: "partneradmin", priority: 1, active: true },
  { pattern: "/partnernytt/", stage: "6", priority: 2, active: true },
  { pattern: "/partnernytt/*", stage: "6", priority: 3, active: true },
  ...DEFAULT_STAGE_RULES.filter((r) => r.pattern !== "/partnernytt/").map((r) => ({ ...r, priority: r.priority + 100 })),
]);

const post = (partner_id: string | null, news_type: string, product_areas: string[]) => newsMeta({ partner_id, news_type, product_areas });
const ctx: SignalContext = {
  posts: new Map([
    ["case-1", post("p-bisqo", "kundcase", ["business-central"])],
    ["case-2", post("p-bisqo", "kundcase", ["business-central", "crm-sales"])],
    ["case-3", post("p-implema", "kundcase", ["finance-scm"])],
    ["nyhet-1", post("p-bisqo", "artikel", ["business-central"])],
    ["okand-1", post("p-bisqo", "nagot-nytt", ["business-central"])],
    ["utan-partner", post(null, "kundcase", ["business-central"])],
  ]),
  partnerIdBySlug: new Map([["bisqo", "p-bisqo"], ["implema", "p-implema"]]),
  partnerSlugById: new Map([["p-bisqo", "bisqo"], ["p-implema", "implema"]]),
  now: new Date("2026-12-03T12:00:00Z"),
};
const c = (id: string) => `/partnernytt/artikel/${id}/`;
const score = (visits: { path: string; ts?: string }[]) => scoreVisits(rules, visits, ctx);

describe("signalpoäng för Partnernytt", () => {
  it("två kundcase från samma partner följt av partnerns profil ger 15", () => {
    const r = score([
      { path: c("case-1"), ts: "2026-12-01T09:00:00Z" },
      { path: c("case-2"), ts: "2026-12-01T09:05:00Z" },
      { path: "/partner/bisqo/", ts: "2026-12-03T10:00:00Z" },
    ]);
    expect(r.assessed.signal_score).toBe(2 + 2 + 3 + 4 + 4);
    expect(r.assessed.signal_score_30d).toBe(15);
    expect(r.observed.partner_interest).toEqual([{ partner_slug: "bisqo", kundcase: 2, profile_visits: 1 }]);
    expect(r.assessed.product_interest_indirect).toEqual([{ tag: "bc", views: 2 }, { tag: "sales", views: 1 }]);
    expect(r.assessed.product_interest_direct).toEqual([]);
    expect(r.observed.visit_days).toBe(2);
    expect(r.observed.last_signal_at).toBe("2026-12-03T10:00:00.000Z");
  });

  it("samma kundcase två gånger samma dag ger 2 och ingen bonus", () => {
    expect(score([{ path: c("case-1"), ts: "2026-12-01T09:00:00Z" }, { path: c("case-1"), ts: "2026-12-01T15:00:00Z" }]).assessed.signal_score).toBe(2);
  });

  it("samma inlägg ger poäng högst en gång även olika dagar", () => {
    expect(score([{ path: c("case-1"), ts: "2026-12-01T09:00:00Z" }, { path: c("case-1"), ts: "2026-12-02T09:00:00Z" }]).assessed.signal_score).toBe(2);
  });

  it("två kundcase från olika partners ger 4 utan bonus", () => {
    expect(score([{ path: c("case-1"), ts: "2026-12-01T09:00:00Z" }, { path: c("case-3"), ts: "2026-12-01T09:05:00Z" }]).assessed.signal_score).toBe(4);
  });

  it("profilbesök före kundcaset ger ingen profilbonus", () => {
    expect(score([{ path: "/partner/bisqo/", ts: "2026-12-01T09:00:00Z" }, { path: c("case-1"), ts: "2026-12-02T09:00:00Z" }]).assessed.signal_score).toBe(4 + 2);
  });

  it("profilbesök nio dagar efter kundcaset ger ingen profilbonus", () => {
    expect(score([{ path: c("case-1"), ts: "2026-11-20T09:00:00Z" }, { path: "/partner/bisqo/", ts: "2026-11-29T09:00:00Z" }]).assessed.signal_score).toBe(2 + 4);
  });

  it("utan tidpunkter ges bara grundpoäng", () => {
    const r = score([{ path: c("case-1") }, { path: c("case-2") }, { path: "/partner/bisqo/" }]);
    expect(r.assessed.signal_score).toBe(2 + 2 + 4);
    expect(r.assessed.signal_score_30d).toBe(0);
    expect(r.observed.last_signal_at).toBeNull();
  });

  it("två kundcase med mer än 30 dagar emellan ger ingen bonus", () => {
    expect(score([{ path: c("case-1"), ts: "2026-10-01T09:00:00Z" }, { path: c("case-2"), ts: "2026-11-15T09:00:00Z" }]).assessed.signal_score).toBe(4);
  });

  it("okänd typ, saknad partner och okänt inlägg ger bara grundpoäng", () => {
    expect(score([{ path: c("okand-1"), ts: "2026-12-01T09:00:00Z" }]).assessed.signal_score).toBe(1);
    expect(score([{ path: c("utan-partner"), ts: "2026-12-01T09:00:00Z" }]).assessed.signal_score).toBe(1);
    expect(score([{ path: c("finns-inte"), ts: "2026-12-01T09:00:00Z" }]).assessed.signal_score).toBe(1);
  });

  it("översikten och en allmän nyhet ger 1 var", () => {
    expect(score([{ path: "/partnernytt/", ts: "2026-12-01T09:00:00Z" }, { path: c("nyhet-1"), ts: "2026-12-01T09:01:00Z" }]).assessed.signal_score).toBe(2);
  });

  it("partneradministration under /partnernytt/ ger 0 och märks partneradmin", () => {
    const r = score([{ path: "/partnernytt/hantera/nytt/", ts: "2026-12-01T09:00:00Z" }]);
    expect(r.pages[0].stage).toBe("partneradmin");
    expect(r.assessed.signal_score).toBe(0);
    expect(r.highest_buyer_stage).toBeNull();
  });

  it("ger 0 för Partnernytt så länge sidorna är märkta som sidor för partners", () => {
    const before = sortStageRules(DEFAULT_STAGE_RULES);
    expect(stageForPath(before, "/partnernytt/")).toBe("partner");
    expect(scoreVisits(before, [{ path: "/partnernytt/", ts: "2026-12-01T09:00:00Z" }], ctx).assessed.signal_score).toBe(0);
  });

  it("samma sökväg räknas högst en gång per dag, och navigationssidor ger 0", () => {
    const r = score([
      { path: "/businesscentral/", ts: "2026-12-01T09:00:00Z" },
      { path: "/businesscentral/?x=1", ts: "2026-12-01T10:00:00Z" },
      { path: "/businesscentral/", ts: "2026-12-02T10:00:00Z" },
      { path: "/", ts: "2026-12-02T10:01:00Z" },
    ]);
    expect(r.assessed.signal_score).toBe(4);
    expect(r.pages.map((p) => p.points)).toEqual([2, 0, 2, 0]);
  });
});
