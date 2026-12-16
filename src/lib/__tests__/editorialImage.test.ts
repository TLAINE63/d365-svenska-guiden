import { describe, expect, it } from "vitest";
import { editorialCardImage, editorialLibraryUrl, matchEditorialKey, resolveEditorialImage } from "@/lib/editorialImage";
import { EDITORIAL_IMAGES } from "@/data/editorialImages";

describe("redaktionellt bildval", () => {
  it("behåller artikelns egen bild", () => {
    const r = resolveEditorialImage({ image: "https://exempel.se/bild.webp", products: ["business-central"], title: "Nytt i Business Central" });
    expect(r).toMatchObject({ src: "https://exempel.se/bild.webp", og: "https://exempel.se/bild.webp", source: "own", key: null });
  });

  it("ger en generell artikel om AI-agenter AI-bilden", () => {
    expect(matchEditorialKey({ title: "AI-agenter förändrar arbetet", topics: ["AI & Copilot"] })).toBe("editorial-ai");
  });

  it("låter Business Central gå före AI när agenterna gäller Business Central", () => {
    expect(matchEditorialKey({ title: "Nya agenter i affärssystemet", products: ["business-central"], topics: ["AI & Copilot"] })).toBe("editorial-bc");
    expect(matchEditorialKey({ title: "Expense Agent i Business\u00A0Central", topics: ["AI & Copilot"] })).toBe("editorial-bc");
  });

  it("ger en artikel om val av implementeringspartner partnerbilden", () => {
    expect(matchEditorialKey({ title: "Så väljer ni implementeringspartner", topics: ["Partnerval"] })).toBe("editorial-partner");
  });

  it("ger en artikel utan tydlig kategorisering standardbilden", () => {
    const r = resolveEditorialImage({ title: "Miljoner på Power BI. Budgeten fortfarande i Excel.", products: ["power-bi"], seed: "x" });
    expect(r).toMatchObject({ key: "editorial-default", source: "default", src: EDITORIAL_IMAGES["editorial-default"].images[0].src });
  });

  it("ersätter en saknad eller ogiltig bildadress", () => {
    for (const image of [null, "", "   ", "bild utan adress", "javascript:alert(1)"]) {
      const r = resolveEditorialImage({ image, title: "Dynamics 365 Contact Center: nyheter" });
      expect(r.key).toBe("editorial-service");
      expect(r.og).toMatch(/^https:\/\/d365\.se\/.+-og\.jpg$/);
    }
  });

  it("låter redaktörens val ur bildbiblioteket gå före den automatiska matchningen", () => {
    const viaField = resolveEditorialImage({ image: editorialLibraryUrl("editorial-guide"), products: ["business-central"], title: "Business Central" });
    expect(viaField).toMatchObject({ key: "editorial-guide", source: "manual" });
    expect(viaField.og).toBe(`https://d365.se${EDITORIAL_IMAGES["editorial-guide"].images[0].og}`);
    expect(resolveEditorialImage({ manualKey: "editorial-isv", title: "Business Central" }).key).toBe("editorial-isv");
  });

  it("ger samma artikel samma bild varje gång", () => {
    const input = { title: "Behöver vi verkligen köpa CRM-system i framtiden?", seed: "behover-vi-crm" };
    expect(resolveEditorialImage(input)).toEqual(resolveEditorialImage(input));
    expect(resolveEditorialImage(input).key).toBe("editorial-crm");
  });

  it("ger Field Service standardbilden tills en egen bild finns", () => {
    expect(matchEditorialKey({ title: "What’s new in Dynamics 365 Field Service", products: ["field-service"] })).toBe("editorial-default");
  });

  it("delar aldrig en bildadress som inte är HTTPS", () => {
    const r = resolveEditorialImage({ image: "http://exempel.se/bild.jpg", title: "Copilot i vardagen" });
    expect(r.src).toBe("http://exempel.se/bild.jpg");
    expect(r.og).toMatch(/^https:\/\/d365\.se\/.+editorial-ai-v2-og\.jpg$/);
  });

  it("låter porträtt och partnerlogotyp ersätta standardbilden i listkort, men aldrig en egen bild", () => {
    expect(editorialCardImage({ title: "Copilot" }, true).image).toBeNull();
    expect(editorialCardImage({ title: "Copilot" }, false).image).toMatch(/editorial-ai-v2\.webp$/);
    expect(editorialCardImage({ image: "https://exempel.se/a.jpg", title: "Copilot" }, true)).toMatchObject({ image: "https://exempel.se/a.jpg" });
    expect(editorialCardImage({ image: "trasig adress", title: "Copilot" }).image).toMatch(/editorial-ai-v2\.webp$/);
  });

  it("samlar flera ERP-produkter under affärssystem", () => {
    expect(matchEditorialKey({ title: "Jämförelse", products: ["Business Central", "Finance & SCM"] })).toBe("editorial-erp");
  });
});
