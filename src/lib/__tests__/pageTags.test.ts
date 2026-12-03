import { describe, expect, it } from "vitest";
import { DEFAULT_STAGE_RULES, sortStageRules } from "../../../supabase/functions/_shared/pageStage";
import { areaTags, previewTagChange, tagsForPath, type PageTagRule } from "../../../supabase/functions/_shared/pageTags";
import { productInterest, type SignalContext } from "../../../supabase/functions/_shared/pageSignals";

const tagRules: PageTagRule[] = [
  { pattern: "/businesscentral*", tags: ["bc"] },
  { pattern: "/kunskapscenter/businesscentral/*", tags: ["bc"] },
  { pattern: "/kunskapscenter/agents/*", tags: ["agents", "copilot_ai"] },
  { pattern: "*copilot-studio*", tags: ["copilot_studio"] },
  { pattern: "*power-apps*", tags: ["power_platform", "power_apps"] },
  { pattern: "/isv/produkt/*", tags: ["isv"] },
  { pattern: "/isv-profil/*", tags: ["isv"] },
  { pattern: "/d365sales*", tags: ["sales"], active: false },
];
const rules = sortStageRules(DEFAULT_STAGE_RULES);
const ctx: SignalContext = {
  posts: new Map(),
  partnerIdBySlug: new Map([["columbus", "p-columbus"]]),
  partnerSlugById: new Map([["p-columbus", "columbus"]]),
  tagRules,
  partnerAreas: new Map([["p-columbus", ["Business Central", "Finance", "Supply Chain Management", "Sales", "Customer Insights (Marketing)"]]]),
  isvProducts: new Map([["foodcloud", ["Business Central"]]]),
};
const tags = (list: { tag: string }[]) => list.map((t) => t.tag);

describe("produkttaggar", () => {
  it("alla regler som matchar kombineras", () => {
    expect(tagsForPath(tagRules, "/kunskapscenter/agents/copilot-studio-och-power-apps/")).toEqual(["copilot_ai", "copilot_studio", "agents", "power_platform", "power_apps"]);
    expect(tagsForPath(tagRules, "/BusinessCentral/kostnad?x=1")).toEqual(["bc"]);
  });

  it("inaktiva regler och sidor utan träff ger inga taggar", () => {
    expect(tagsForPath(tagRules, "/d365sales/")).toEqual([]);
    expect(tagsForPath(tagRules, "/kontakt/")).toEqual([]);
  });

  it("partnerprofiler får inga taggar av reglerna", () => {
    expect(tagsForPath([{ pattern: "*", tags: ["bc"] }], "/partner/columbus/")).toEqual([]);
    expect(tagsForPath([{ pattern: "*", tags: ["bc"] }], "/basic/columbus-sweden-ab/")).toEqual([]);
  });

  it("produktområden översätts till taggar, okända hoppas över", () => {
    expect(areaTags(["Business Central", "Finance", "F&SCM", "Customer Insights (Marketing)", "Okänt"])).toEqual(["bc", "fscm", "marketing", "customer_insights"]);
  });

  it("instruktionens exempel: direkt bc, agents och copilot_ai, Columbus områden bara indirekt", () => {
    const r = productInterest(rules, [{ path: "/businesscentral/" }, { path: "/kunskapscenter/agents/agenter-i-praktiken-roi-och-implementation/" }, { path: "/partner/columbus/" }], ctx);
    expect(tags(r.direct).sort()).toEqual(["agents", "bc", "copilot_ai"]);
    expect(tags(r.indirect).sort()).toEqual(["bc", "customer_insights", "fscm", "marketing", "sales"]);
    expect(r.page_tags).toEqual([["bc"], ["copilot_ai", "agents"], []]);
  });

  it("partnerprofilens produktsida ger bara det området som indirekt intresse", () => {
    const r = productInterest(rules, [{ path: "/partner/columbus/sales/" }], ctx);
    expect(r.direct).toEqual([]);
    expect(r.indirect).toEqual([{ tag: "sales", views: 1 }]);
  });

  it("tilläggsprodukt: isv direkt, produktens område indirekt", () => {
    const r = productInterest(rules, [{ path: "/isv/produkt/foodcloud/" }], ctx);
    expect(r.direct).toEqual([{ tag: "isv", views: 1 }]);
    expect(r.indirect).toEqual([{ tag: "bc", views: 1 }]);
  });

  it("sorteras efter antal sidvisningar, samma sida räknas en gång per dag", () => {
    const r = productInterest(rules, [
      { path: "/businesscentral/", ts: "2026-12-01T09:00:00Z" },
      { path: "/businesscentral/", ts: "2026-12-01T15:00:00Z" },
      { path: "/businesscentral/", ts: "2026-12-02T09:00:00Z" },
      { path: "/businesscentral/kostnad/", ts: "2026-12-02T09:05:00Z" },
      { path: "/kunskapscenter/agents/x/", ts: "2026-12-02T09:10:00Z" },
    ], ctx);
    expect(r.direct).toEqual([{ tag: "bc", views: 3 }, { tag: "agents", views: 1 }, { tag: "copilot_ai", views: 1 }]);
  });

  it("partneradministration räknas inte som intresse", () => {
    const r = productInterest(rules, [{ path: "/isv-profil/abc123/" }], ctx);
    expect(r.direct).toEqual([]);
    expect(r.page_tags).toEqual([["isv"]]);
  });

  it("förhandsgranskningen jämför aktiv version och utkast per tagg", () => {
    const views = [{ path: "/businesscentral/", views: 10 }, { path: "/kunskapscenter/agents/x/", views: 4 }, { path: "/partner/columbus/", views: 7 }];
    expect(previewTagChange([], tagRules, views)).toEqual([
      { tag: "bc", active: 0, draft: 10 },
      { tag: "copilot_ai", active: 0, draft: 4 },
      { tag: "agents", active: 0, draft: 4 },
    ]);
  });
});
