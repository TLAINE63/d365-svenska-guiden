import { describe, expect, it } from "vitest";
import { classifyPaths, DEFAULT_STAGE_RULES, sortStageRules, stageForPath } from "../../../supabase/functions/_shared/pageStage";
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
    ["/befintlig-kund/", "efter"],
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
    const b = classifyPaths(rules, ["/befintlig-kund/", "/partnerprogram/"]);
    expect(b.highest_buyer_stage).toBeNull();
    expect(b.has_existing_customer_pages).toBe(true);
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
