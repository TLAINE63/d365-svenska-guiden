import { describe, expect, it } from "vitest";
import {
  availablePremiumProducts,
  deliversInternationally,
  differentiator,
  initialPremiumProduct,
  targetSegment,
  supportingStrengths,
  premiumCustomerStory,
} from "@/lib/premiumCard";

describe("Premiumkortets produktvisa uppgifter", () => {
  it("keeps two own strengths without repeating the opening", () => {
    expect(supportingStrengths("Första.\nAndra.\nAndra.\nTredje.\nFjärde.")).toEqual(["Andra.", "Tredje."]);
    expect(supportingStrengths(null)).toEqual([]);
  });

  it("only shows a sourced customer story registered for the selected product", () => {
    const url = "https://www.fellowmind.com/sv-se/cases/viacon/";
    expect(premiumCustomerStory("fellowmind", "bc", ["ViaCon"], [url])?.customer).toBe("ViaCon");
    expect(premiumCustomerStory("fellowmind", "fsc", ["ViaCon"], [url])).toBeNull();
    expect(premiumCustomerStory("fellowmind", "bc", ["ViaCon"], [])).toBeNull();
    expect(premiumCustomerStory("fellowmind", "bc", [], [url])).toBeNull();
    expect(premiumCustomerStory("other", "bc", ["ViaCon"], [url])).toBeNull();
  });
  it("beskriver målgruppen som mindre, medelstora, större eller enterprise", () => {
    expect(targetSegment(["1-49"])?.label).toBe("Mindre företag");
    expect(targetSegment(["50-99", "100-249", "250-999"])).toEqual({
      label: "Medelstora till större företag",
      range: "50–999 anställda",
    });
    expect(targetSegment(["250-999", "1.000-4.999", ">5.000"])).toEqual({
      label: "Större företag till enterprise",
      range: "från 250 anställda",
    });
    expect(targetSegment([])).toBeNull();
  });

  it("visar bara produkter partnern har registrerat och startar på sidans produkt", () => {
    const filters = { bc: {}, fsc: {}, sales: {}, crm: {} };
    expect(availablePremiumProducts(filters)).toEqual(["bc", "fsc", "sales"]);
    expect(initialPremiumProduct(["bc", "fsc", "sales"], "fsc")).toBe("fsc");
    expect(initialPremiumProduct(["bc", "fsc", "sales"], "crm")).toBe("sales");
    expect(initialPremiumProduct(["bc", "fsc"], null)).toBe("bc");
    expect(initialPremiumProduct([], "bc")).toBeNull();
  });

  it("markerar internationella projekt bara när partnern angett leverans utanför Norden", () => {
    expect(deliversInternationally(["Sverige", "Norden"])).toBe(false);
    expect(deliversInternationally(["Sverige", "Europa"])).toBe(true);
  });

  it("tar särskiljande mening från produktens egna punkter före den allmänna texten", () => {
    expect(differentiator("Första punkten.\nAndra punkten.", "Allmän text")).toBe("Första punkten.");
    expect(differentiator("", "Allmän text")).toBe("Allmän text");
    expect(differentiator(null, null)).toBeNull();
  });
});
