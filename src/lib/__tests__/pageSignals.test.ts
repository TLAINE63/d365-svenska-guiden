import { describe, expect, it } from "vitest";
import { DEFAULT_STAGE_RULES, sortStageRules, stageForPath } from "../../../supabase/functions/_shared/pageStage";
import { newsMeta, recencyWeight, scoreVisits, type SignalContext } from "../../../supabase/functions/_shared/pageSignals";
import { parseSignalSettings } from "../../../supabase/functions/_shared/signalSettings";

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

// Etapp 1 Del G: verifieringsfallen i instruktionen, med de regler som gäller på sajten.
describe("signalpoäng, aktualitet och indikerat stadium (Del G)", () => {
  const g = sortStageRules(DEFAULT_STAGE_RULES);
  const gctx: SignalContext = { ...ctx, tagRules: [{ pattern: "/businesscentral/*", tags: ["bc"], active: true }, { pattern: "/businesscentral/", tags: ["bc"], active: true }] };
  const run = (visits: { path: string; ts?: string | null }[]) => scoreVisits(g, visits, gctx);

  it("bara orientering under två dagar ger stadium 1 med medelhög säkerhet och 3 poäng", () => {
    const r = run([{ path: "/aktuellt/x/", ts: "2026-11-20T09:00:00Z" }, { path: "/aktuellt/y/", ts: "2026-11-21T09:00:00Z" }, { path: "/aktuellt/z/", ts: "2026-11-21T09:05:00Z" }]);
    expect(r.indicated).toMatchObject({ indicated_stage: "1", stage_confidence: "medel", has_contact_signal: false, signal_score: 3 });
  });

  it("genomförd guide och partnerjämförelse ger stadium 6 med hög säkerhet och 22 poäng", () => {
    const r = run([
      { path: "/businesscentral/", ts: "2026-12-05T09:00:00Z" }, { path: "/kom-igang/resultat/", ts: "2026-12-05T09:10:00Z" },
      { path: "/partner/columbus/", ts: "2026-12-08T14:00:00Z" }, { path: "/jamfor-partners/resultat/", ts: "2026-12-08T14:10:00Z" },
    ]);
    expect(r.indicated).toMatchObject({ indicated_stage: "6", stage_confidence: "hög", signal_score: 2 + 10 + 4 + 6 });
    expect(r.observed.completed_activities.map((a) => a.tool)).toEqual(["kom-igang", "jamfor-partners"]);
    expect(r.product_interest_direct[0]?.tag).toBe("bc");
    expect(r.assessed_stage).toBe("6");
    expect(r.completion_tracking_since).toBe("2026-12-04");
  });

  it("två partnerprofiler samma dag ger inte hög eller medelhög säkerhet", () => {
    const r = run([{ path: "/partner/columbus/", ts: "2026-11-28T14:00:00Z" }, { path: "/partner/fellowmind/", ts: "2026-11-28T14:05:00Z" }]);
    expect(r.indicated.stage_confidence).toBe("låg");
  });

  it("sökvägar utan tidpunkt räknas oviktat men aldrig i den viktade poängen", () => {
    const r = run([{ path: "/kostnad/" }, { path: "/partner/columbus/" }]);
    expect(r.highest_buyer_stage).toBe("6");
    expect(r.signal_score).toBe(2 + 4);
    expect(r.signal_score_weighted).toBe(0);
    expect(r.last_signal_at).toBeNull();
  });

  it("bokningsklick ger 8 poäng och räknas som kontaktsignal, förfrågan ger 20", () => {
    const booking = run([{ path: "/bokning/klick/", ts: "2026-12-05T10:00:00Z" }]);
    expect(booking.indicated).toMatchObject({ signal_score: 8, has_contact_signal: true });
    expect(run([{ path: "/forfragan/skickad/", ts: "2026-12-05T10:00:00Z" }]).signal_score).toBe(20);
  });

  it("många sidvisningar i ett lägre stadium flyttar inte upp bolaget, och en dag i ett högre räcker inte", () => {
    const r = run([
      { path: "/aktuellt/a/", ts: "2026-12-05T09:00:00Z" }, { path: "/aktuellt/b/", ts: "2026-12-06T09:00:00Z" },
      { path: "/aktuellt/c/", ts: "2026-12-07T09:00:00Z" }, { path: "/partner/columbus/", ts: "2026-12-07T09:10:00Z" },
    ]);
    expect(r.indicated).toMatchObject({ indicated_stage: "1", stage_confidence: "medel" });
    expect(r.highest_buyer_stage).toBe("6");
  });

  it("resultatadresser före aktiveringsdatumet, eller utan tidpunkt, är vanliga sidvisningar", () => {
    const old = run([{ path: "/kostnad/resultat/", ts: "2026-11-20T09:00:00Z" }]);
    expect(old.observed.completed_activities).toEqual([]);
    expect(old.signal_score).toBeLessThan(8);
    expect(run([{ path: "/kostnad/resultat/" }]).observed.completed_activities).toEqual([]);
    expect(run([{ path: "/kostnad/resultat/", ts: "2026-12-05T09:00:00Z" }]).signal_score).toBe(8);
    // Nya adresser kan bara ha nåtts efter en aktivitet och räknas därför oavsett datum.
    expect(run([{ path: "/jamfor-partners/resultat/", ts: "2026-11-20T09:00:00Z" }]).signal_score).toBe(6);
  });

  it("samma aktivitet räknas högst en gång per dag, och påbörjat verktyg ger 4 utan att höja säkerheten", () => {
    const r = run([{ path: "/kravspecifikation/paborjad/", ts: "2026-12-05T09:00:00Z" }, { path: "/kravspecifikation/paborjad/", ts: "2026-12-05T11:00:00Z" }]);
    expect(r.signal_score).toBe(4);
    expect(r.observed.started_activities).toHaveLength(1);
    expect(r.indicated.stage_confidence).not.toBe("hög");
  });

  it("aktualitetsviktningen följer åldern: 100, 75, 50, 25, 10 och 0 procent", () => {
    const at = (days: number) => new Date(Date.parse("2026-12-03T12:00:00Z") - days * 86_400_000).toISOString();
    const w = (days: number) => scoreVisits(g, [{ path: "/aktuellt/x/", ts: at(days) }], gctx).signal_score_weighted;
    expect([3, 10, 20, 45, 80, 120].map(w)).toEqual([1, 0.75, 0.5, 0.25, 0.1, 0]);
    expect(recencyWeight(null)).toBe(0);
  });

  it("samma produkttagg en annan dag ger 3 extra, en gång per tagg", () => {
    const r = run([{ path: "/businesscentral/", ts: "2026-12-01T09:00:00Z" }, { path: "/businesscentral/", ts: "2026-12-02T09:00:00Z" }, { path: "/businesscentral/", ts: "2026-12-03T09:00:00Z" }]);
    expect(r.signal_score).toBe(2 + 2 + 2 + 3);
  });

  it("poäng och vikter från admin ersätter startvärdena, och ogiltiga värden ignoreras", () => {
    const s = parseSignalSettings({ points: { stage1: 5, bookingClick: -3, okand: 9 }, recency: [{ max_days: 10, weight: 0.5 }], completion_since: "igår" });
    expect(s.points.stage1).toBe(5);
    expect(s.points.bookingClick).toBe(8);
    expect(s.recency).toEqual([{ max_days: 10, weight: 0.5 }]);
    expect(s.completionSince).toBe("2026-12-04");
    expect(scoreVisits(g, [{ path: "/aktuellt/x/", ts: "2026-12-03T09:00:00Z" }], { ...gctx, ...s }).signal_score).toBe(5);
  });
});
