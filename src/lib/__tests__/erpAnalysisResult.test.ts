import { describe, expect, it } from "vitest";
import { dimensionLevel, focusColumns, nextSteps, partnerTypes } from "@/lib/erpAnalysisResult";

describe("ERP-analysens resultat", () => {
  it("visar Business Central före F&SCM när båda ska utvärderas och inget system när det är för tidigt", () => {
    expect(focusColumns("Båda bör utvärderas")).toEqual(["bc", "fscm"]);
    expect(focusColumns("För tidigt att avgöra")).toEqual([]);
    expect(focusColumns("Business Central med tillägg")).toEqual(["bc"]);
    expect(focusColumns("Finance & Supply Chain Management")).toEqual(["fscm"]);
  });

  it("länkar partnersteget till rätt lista och lägger till tilläggssteget bara när tillägg behövs", () => {
    const bc = nextSteps("Business Central", false);
    expect(bc.at(-1)?.to).toBe("/business-central-partners-sverige/");
    expect(bc.some((s) => s.to === "/tillagg/")).toBe(false);
    const fscm = nextSteps("Finance & Supply Chain Management", true);
    expect(fscm.at(-1)?.to).toBe("/finance-supply-chain-partners-sverige/");
    expect(fscm.some((s) => s.to === "/tillagg/")).toBe(true);
    expect(nextSteps("För tidigt att avgöra", false)[0].title).toBe("Komplettera underlaget");
  });

  it("föreslår partnertyp efter komplexitet, system, affärsmodell och bransch", () => {
    const simple = partnerTypes({ product: "bc", complexityLevel: 1, riskLevel: "Låg", businessModel: "Distribution", industry: "Grossist" }).map((p) => p.label);
    expect(simple).toEqual(["Business Central-specialist", "Kompetens inom Distribution", "Branscherfarenhet: Grossist"]);
    const large = partnerTypes({ product: "fscm", complexityLevel: 4, riskLevel: "Hög", businessModel: "Produktion", industry: "" }).map((p) => p.label);
    expect(large).toEqual(["Erfarenhet av komplexa införanden", "Partner för Finance & Supply Chain Management", "Tillverkningsspecialist"]);
  });

  it("föreslår ingen systemspecialist när analysen inte pekar ut ett system", () => {
    const open = partnerTypes({ product: null, complexityLevel: 1, riskLevel: "Låg", businessModel: "", industry: "" }).map((p) => p.label);
    expect(open).toEqual(["Erfarenhet av båda affärssystemen"]);
  });

  it("anger nivå i ord och håller stapeln inom 0–100", () => {
    expect(dimensionLevel(10, 100).level).toBe("Låg");
    expect(dimensionLevel(25, 50).level).toBe("Medel");
    expect(dimensionLevel(80, 100).level).toBe("Hög");
    expect(dimensionLevel(140, 100).percent).toBe(100);
  });
});
