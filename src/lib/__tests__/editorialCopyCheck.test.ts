import { describe, expect, it } from "vitest";
import { guardHeroCopy, partnerFacts, unsupportedClaims } from "@/lib/editorialCopyCheck";

const partner = {
  applications: ["Business Central", "Finance", "Sales"],
  geography: ["Sverige", "Norden"],
  office_cities: ["Stockholm", "Göteborg"],
  product_filters: {
    bc: { industries: ["Tillverkningsindustri", "Grossist & Distribution"], companySize: ["50-99", "100-249"], geography: ["Sverige", "Norden"] },
    fsc: { industries: ["Tillverkningsindustri"], companySize: ["250-999"] },
  },
};
const copy = {
  headline: "Affärssystem för tillverkning och distribution.",
  intro: "Arbetar med medelstora företag i Norden.",
  differentiators: ["Business Central, F&SCM och CRM", "Två kontor i Sverige", "Erfaren förvaltning"],
  questions: ["Hur hanteras utrullning i Norden?", "Vilka konsulter bemannar projektet?"],
};
const registered = { products: ["Business Central", "F&SCM"], geography: ["Sverige", "Norden"] };

describe("skydd mot inaktuella redaktionella texter", () => {
  it("visar texterna oförändrade när partnerns uppgifter stöder dem", () => {
    const g = guardHeroCopy(copy, partner, registered);
    expect(g).toMatchObject({ headline: copy.headline, intro: copy.intro, differentiators: copy.differentiators, questions: copy.questions });
    expect(g.hidden).toEqual([]);
  });

  it("döljer rubriken och visar en reservformulering när en bransch tas bort", () => {
    const changed = { ...partner, product_filters: { bc: { ...partner.product_filters.bc, industries: ["Tillverkningsindustri"] }, fsc: partner.product_filters.fsc } };
    const g = guardHeroCopy(copy, changed, registered);
    expect(g.headline).toBe("Partner för Business Central och F&SCM.");
    expect(g.intro).toBe(copy.intro);
    expect(g.hidden.map((h) => h.text)).toEqual([copy.headline]);
  });

  it("tar bort punkter om en produkt, ett kontor eller en geografi som inte längre gäller", () => {
    const changed = { ...partner, applications: ["Business Central", "Finance"], office_cities: ["Stockholm"], geography: ["Sverige"], product_filters: { bc: { ...partner.product_filters.bc, geography: ["Sverige"] }, fsc: partner.product_filters.fsc } };
    const g = guardHeroCopy(copy, changed, { products: ["Business Central", "F&SCM"], geography: ["Sverige"] });
    expect(g.differentiators).toEqual(["Erfaren förvaltning"]);
    expect(g.questions).toEqual(["Vilka konsulter bemannar projektet?"]);
    expect(g.intro).toBe("Levererar i Sverige, enligt partnerns registrerade uppgifter.");
  });

  it("döljer påståenden om kundstorlek som partnern inte längre har valt", () => {
    const changed = { ...partner, product_filters: { bc: { ...partner.product_filters.bc, companySize: ["1-49"] }, fsc: { industries: ["Tillverkningsindustri"], companySize: [] } } };
    expect(unsupportedClaims(copy.intro, partnerFacts(changed))).toEqual(['"medelstora företag" saknas i registret']);
  });

  it("hittar aldrig på en reservtext utan registrerade uppgifter", () => {
    const g = guardHeroCopy({ headline: "Specialister på retail.", intro: "Levererar globalt." }, { applications: [], product_filters: {} }, { products: [], geography: [] });
    expect(g.headline).toBeNull();
    expect(g.intro).toBeNull();
  });
});
