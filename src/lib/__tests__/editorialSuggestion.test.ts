import { describe, expect, it } from "vitest";
import { cleanImportedTitle, hasSocialResidue, reviewSuggestion, unsupportedTerms } from "../../../supabase/functions/_shared/editorialSuggestion";

const source = "Pharmaxim har bytt från Navision till Business Central tillsammans med Bisqo. Projektet tog fyra månader och omfattade ekonomi, lager och inköp. Enligt Bisqo gick driftsättningen utan avbrott, och Pharmaxim planerar nu att bygga vidare med Power BI.";

describe("rubrikförslag vid import", () => {
  it.each([
    "Bisqo | 28 likes · 2 comments | LinkedIn",
    "#bisqo #businesscentral #samarbete | Bisqo",
    "🥁Goodfellows Business blir Modia!",
    "Vilken fin överraskning från Swecon Anläggningsmaskiner AB! Efter en...",
  ])("känner igen rester i %s", (title) => {
    expect(hasSocialResidue(title)).toBe(true);
  });

  it("godkänner en ren rubrik", () => {
    expect(hasSocialResidue("Pharmaxim bytte från Navision till Business Central med Bisqo")).toBe(false);
  });

  it("rensar bort LinkedIn-uppgifter och tar första meningen när inget blir kvar", () => {
    expect(cleanImportedTitle("Bisqo | 28 likes · 2 comments | LinkedIn", source)).toBe("Pharmaxim har bytt från Navision till Business Central tillsammans med Bisqo");
    expect(cleanImportedTitle("🥁Goodfellows Business blir Modia!")).toBe("Goodfellows Business blir Modia");
    expect(cleanImportedTitle("Bisqo | LinkedIn", "Kort.")).toBe("");
    expect(cleanImportedTitle("CRMK (CRM-Konsulterna) | 11 likes | LinkedIn", "🎁 Årets julklapp är ett startnummer. På jobbet springer många redan ett hinderlopp.")).toBe("Årets julklapp är ett startnummer");
  });

  it("hittar namn och siffror som inte står i källan", () => {
    expect(unsupportedTerms("Pharmaxim bytte till Business Central med Bisqo", source)).toEqual([]);
    expect(unsupportedTerms("Pharmaxim sparade 30 procent med Bisqo och Volvo", source)).toEqual(["30", "Volvo"]);
  });

  it("släpper igenom ett förslag med stöd i källan", () => {
    const r = reviewSuggestion({ title: "Pharmaxim bytte från Navision till Business Central med Bisqo", ingress: "Enligt Bisqo gick driftsättningen utan avbrott.", source, aiSupported: true });
    expect(r).toEqual({ needs_review: false, notes: [] });
  });

  it("kräver granskning när rubriken har uppgifter utan stöd, underlaget är tunt eller förslag saknas", () => {
    expect(reviewSuggestion({ title: "Pharmaxim halverade ledtiderna med Bisqo och Continia", ingress: "", source, aiSupported: true }).needs_review).toBe(true);
    expect(reviewSuggestion({ title: "Bisqo bjuder in till frukostseminarium", ingress: "", source: "Välkommen!", allowed: ["Bisqo"], aiSupported: true }).needs_review).toBe(true);
    expect(reviewSuggestion({ title: "Pharmaxim bytte från Navision till Business Central med Bisqo", ingress: "", source, aiSupported: null }).needs_review).toBe(true);
    expect(reviewSuggestion({ title: "Pharmaxim bytte från Navision till Business Central med Bisqo", ingress: "", source, aiSupported: false, aiNote: "Kundnamnet framgår inte." }).notes).toContain("Kundnamnet framgår inte.");
  });
});
