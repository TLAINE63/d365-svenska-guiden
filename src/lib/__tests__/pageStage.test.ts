import { describe, expect, it } from "vitest";
import { ASSIGNABLE_STAGES, classifyPaths, DEFAULT_STAGE_RULES, diffStageRules, previewStageChange, sortStageRules, stageForPath, stageGroup } from "../../../supabase/functions/_shared/pageStage";
import { getStageForPath } from "../pageStage";

const rules = sortStageRules(DEFAULT_STAGE_RULES);

describe("stadiemärkning av sidor", () => {
  it.each([
    ["/", "neutral"],
    ["/aktuellt/microsoft-lyfter-migrering-fran-dynamics-nav-gp-och-sl-till-business-central/", "3"],
    ["/aktuellt/", "1"],
    ["/aktuellt/nagot-annat/", "1"],
    ["/kunskapscenter/copilot/vad-ar-copilot-i-dynamics-365/", "1"],
    ["/kunskapscenter/", "neutral"],
    ["/vad-ar-dynamics-365/", "2"],
    ["/nav-till-business-central/", "3"],
    ["/kom-igang/", "4"],
    ["/businesscentral/", "4"],
    ["/branscher/tillverkning/", "4"],
    ["/jamfor/business-central-vs-visma-net/", "5"],
    ["/priser/", "5"],
    ["/businesscentral/matchningstest/", "5"],
    ["/isv/produkt/continia-banking/", "5"],
    ["/valjdynamics365partner/", "6"],
    ["/partner/4ps-sweden/", "6"],
    ["/business-central-partners-sverige/", "6"],
    ["/second-opinion/", "7"],
    ["/befintlig-kund/", "2"],
    ["/guider/byta-dynamics-partner/", "6"],
    ["/redaktion/", "intern"],
    ["/admin/stadier/", "intern"],
    ["/partner-update/x/", "partneradmin"],
    ["/isv-profil/abc/", "partneradmin"],
    ["/partnerprogram/affarsformedling/", "partner"],
    ["/finns-inte/", "omarkt"],
  ])("%s får stadium %s", (path, stage) => {
    expect(stageForPath(rules, path)).toBe(stage);
  });

  it("bortser från skiftläge, frågesträng och saknat snedstreck", () => {
    expect(stageForPath(rules, "/ERPbehovsanalys")).toBe("4");
    expect(stageForPath(rules, "/erpbehovsanalys/?kalla=x")).toBe("4");
    expect(stageForPath(rules, "/Second-Opinion?typ=kravspec#fore-avtal")).toBe("7");
  });

  it("första regeln i prioritetsordning gäller och inaktiva regler hoppas över", () => {
    const custom = sortStageRules([
      { pattern: "/a/*", stage: "4", priority: 20 },
      { pattern: "/a/b/", stage: "6", priority: 10 },
      { pattern: "/a/c/", stage: "7", priority: 5, active: false },
    ]);
    expect(stageForPath(custom, "/a/b/")).toBe("6");
    expect(stageForPath(custom, "/a/c/")).toBe("4");
  });

  it("högsta köparstadium räknar bara 1–7", () => {
    const a = classifyPaths(rules, ["/aktuellt/nyhet/", "/kostnad/", "/partner/4ps-sweden/", "/partnerprogram/"]);
    expect(a.pages.map((p) => p.stage)).toEqual(["1", "5", "6", "partner"]);
    expect(a.highest_buyer_stage).toBe("6");
    expect(a.has_existing_customer_pages).toBe(false);
    expect(a.existing_customer_signal).toBe(false);
  });

  it("befintlig kund är ett sammanhang, inte ett stadium (Del B)", () => {
    const b = classifyPaths(rules, ["/befintlig-kund/", "/guider/dynamics-365-support-forvaltning/", "/guider/budget-prognos-planering-dynamics-365/", "/second-opinion/", "/partnerprogram/"]);
    expect(b.pages.map((p) => p.stage)).toEqual(["2", "4", "5", "7", "partner"]);
    expect(b.pages.map((p) => p.existing_customer_context)).toEqual([true, true, true, true, false]);
    expect(b.highest_buyer_stage).toBe("7");
    expect(b.existing_customer_signal).toBe(true);
    expect(b.has_existing_customer_pages).toBe(true); // äldre namn finns kvar
    expect(ASSIGNABLE_STAGES).not.toContain("efter");
  });

  it("äldre regler med stadiet efter ger fortfarande signalen", () => {
    const old = sortStageRules([{ pattern: "/befintlig-kund/", stage: "efter", priority: 1 }]);
    expect(classifyPaths(old, ["/befintlig-kund/"]).existing_customer_signal).toBe(true);
  });

  it("intern trafik och partneradministration räknas inte som köparstadium (Del C)", () => {
    const c = classifyPaths(rules, ["/redaktion/", "/partner-update/x/", "/partner/columbus/"]);
    expect(c.pages.map((p) => p.stage)).toEqual(["intern", "partneradmin", "6"]);
    expect(c.highest_buyer_stage).toBe("6");
    expect(stageForPath(rules, "/kontakt/")).toBe("neutral");
    expect(["intern", "partneradmin", "partner"].map(stageGroup)).toEqual(["utesluten", "utesluten", "utesluten"]);
    expect(["neutral", "omarkt", "5"].map(stageGroup)).toEqual(["separat", "separat", "kopare"]);
  });

  it("förhandsgranskningens andelar räknas bara på stadium 1–7", () => {
    const p = previewStageChange(rules, rules, [{ path: "/kostnad/", views: 30 }, { path: "/kontakt/", views: 50 }, { path: "/redaktion/", views: 20 }, { path: "/partner/columbus/", views: 10 }]);
    expect(p.buyer_views).toEqual({ active: 40, draft: 40 });
    expect(p.total_views).toBe(110);
  });

  it("den sparade regelkopian ger samma svar som startreglerna", () => {
    expect(getStageForPath("/kostnad/")).toBe("5");
    expect(getStageForPath("/partnerprogram/")).toBe("partner");
  });

  it("svarar med stadiets nya namn (stage_label) utan att ändra koden", () => {
    const r = classifyPaths(sortStageRules(DEFAULT_STAGE_RULES), ["/nav-till-business-central/", "/partner/columbus/"]);
    expect(r.pages[0]).toMatchObject({ stage: "3", stage_label: "Förändringsbehov" });
    expect(r.pages[1]).toMatchObject({ stage: "6", stage_label: "Partnerutvärdering" });
  });
});

describe("utkast och förhandsgranskning av stadieregler (Del H)", () => {
  const active = DEFAULT_STAGE_RULES.map((r, i) => ({ ...r, id: `r${i}`, comment: null }));
  const testRule = { id: "test", pattern: "/vad-ar-dynamics-365/", stage: "1", priority: 1, active: true, comment: null };

  it("ett oförändrat utkast har inga ändringar", () => {
    const d = diffStageRules(active, active.map((r) => ({ ...r })));
    expect(d.changes).toBe(0);
    expect(d.removed).toEqual([]);
  });

  it("räknar nya, ändrade och borttagna regler i utkastet", () => {
    const draft = [...active.slice(1).map((r, i) => (i === 0 ? { ...r, stage: "7" } : r)), testRule];
    const d = diffStageRules(active, draft);
    expect(d.status.test).toBe("ny");
    expect(d.status[active[1].id]).toBe("andrad");
    expect(d.status[active[2].id]).toBe("oforandrad");
    expect(d.removed.map((r) => r.id)).toEqual([active[0].id]);
    expect(d.changes).toBe(3);
  });

  it("ett fält som tillkommer på reglerna räknas som en ändring", () => {
    const withField = active.map((r) => ({ ...r, existing_customer_context: false }));
    const draft = withField.map((r, i) => (i === 0 ? { ...r, existing_customer_context: true } : { ...r, updated_at: "2026-12-03" }));
    const d = diffStageRules(withField, draft);
    expect(d.changes).toBe(1);
    expect(d.status[active[0].id]).toBe("andrad");
  });

  it("förhandsgranskningen visar aktiv version och utkast sida vid sida och vilka sökvägar som byter stadium", () => {
    const views = [
      { path: "/vad-ar-dynamics-365/", views: 40 },
      { path: "/vad-ar-dynamics-365", views: 2 },
      { path: "/kostnad/", views: 100 },
    ];
    const p = previewStageChange(active, [...active, testRule], views);
    expect(p.changes).toEqual([
      { path: "/vad-ar-dynamics-365/", views: 40, from: "2", to: "1" },
      { path: "/vad-ar-dynamics-365/", views: 2, from: "2", to: "1" },
    ]);
    expect(p.changed_views).toBe(42);
    expect(p.total_views).toBe(142);
    expect(p.distribution.find((d) => d.stage === "2")).toMatchObject({ active: 42, draft: 0 });
    expect(p.distribution.find((d) => d.stage === "1")).toMatchObject({ active: 0, draft: 42 });
    expect(p.distribution.find((d) => d.stage === "5")).toMatchObject({ active: 100, draft: 100 });
  });

  it("utkastet ändrar inte vad den aktiva versionen svarar", () => {
    previewStageChange(active, [...active, testRule], [{ path: "/vad-ar-dynamics-365/", views: 1 }]);
    expect(stageForPath(rules, "/vad-ar-dynamics-365/")).toBe("2");
  });

  it("visar högst 20 sökvägar, de med flest sidvisningar först", () => {
    const views = Array.from({ length: 30 }, (_, i) => ({ path: `/finns-inte-${i}/`, views: i + 1 }));
    const p = previewStageChange(active, [...active, { pattern: "/finns-inte-*", stage: "4", priority: 1, active: true }], views);
    expect(p.changes).toHaveLength(20);
    expect(p.changes[0]).toMatchObject({ path: "/finns-inte-29/", views: 30, from: "omarkt", to: "4" });
    expect(p.changed_paths).toBe(30);
  });
});
