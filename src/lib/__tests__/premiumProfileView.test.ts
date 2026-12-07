import { describe, expect, it } from "vitest";
import { productionBrandTheme, PILOT_PROFILES } from "@/data/premiumProfileRollout";
import { brandName, hasAiContent, knownIndustry, deliveryPhases, distinctPoints, supportedText, genitive, profileContacts, editorialQuestions, industryShowcase, moduleOrder, pickVariant, primaryNextStep, revenueSpan, splitCasesAndReferences } from "@/lib/premiumProfileView";

const baseQ = { productLabel: "Business Central", productAreas: 1, caseCount: 0, referenceCount: 0, industrySolutionName: null, partnerText: "", international: false, hasAiProfile: false };

describe("Premiumprofil 2027, presentationslager", () => {
  it("skiljer kundcase med länk från namngivna referenser och hittar inte på kopplingar", () => {
    const r = splitCasesAndReferences(["Swecon", "Stena Recycling", "Ponsse", "IsaDora"], ["https://www.fellowmind.com/sv-se/cases/swecon/", "https://www.fellowmind.com/sv-se/cases/stena-recycling/"]);
    expect(r.cases).toEqual([{ customer: "Swecon", url: "https://www.fellowmind.com/sv-se/cases/swecon/" }, { customer: "Stena Recycling", url: "https://www.fellowmind.com/sv-se/cases/stena-recycling/" }]);
    expect(r.references).toEqual(["Ponsse", "IsaDora"]);
    expect(r.overviewUrl).toBeNull();
  });
  it("behandlar en allmän kundsida som översiktslänk, inte som ett kundcase", () => {
    const r = splitCasesAndReferences(["Assemblin", "Caverion"], ["https://www.4ps.se/kunder/"]);
    expect(r.cases).toEqual([]);
    expect(r.references).toEqual(["Assemblin", "Caverion"]);
    expect(r.overviewUrl).toBe("https://www.4ps.se/kunder/");
  });
  it("ger tomt resultat utan registrerade kunder, så att avsnittet kan döljas", () => {
    expect(splitCasesAndReferences([], null)).toEqual({ cases: [], references: [], overviewUrl: null });
  });
  it("lyfter egen branschlösning först, produktbredd för breda partner och leveransmodell för enproduktspartner", () => {
    expect(moduleOrder({ productAreas: 1, hasIndustrySolution: true })[0]).toBe("branschlosning");
    expect(moduleOrder({ productAreas: 3, hasIndustrySolution: false })[0]).toBe("produktbredd");
    expect(moduleOrder({ productAreas: 1, hasIndustrySolution: false }).slice(0, 2)).toEqual(["erbjudande", "leverans"]);
    expect(new Set(moduleOrder({ productAreas: 1, hasIndustrySolution: false })).size).toBe(6);
  });
  it("väljer frågor efter underlaget och visar högst fem", () => {
    expect(editorialQuestions(baseQ)[0]).toContain("Inga kundcase är registrerade");
    expect(editorialQuestions({ ...baseQ, referenceCount: 2 })[0]).toContain("namngivna referenskunderna");
    expect(editorialQuestions({ ...baseQ, caseCount: 1, partnerText: "Leverans med fast pris och fast scope" }).join(" ")).toContain("fast pris och fast omfattning");
    expect(editorialQuestions({ ...baseQ, caseCount: 1 }).join(" ")).not.toContain("fast pris");
    expect(editorialQuestions({ ...baseQ, industrySolutionName: "4PS Construct", productAreas: 3, international: true, hasAiProfile: true })).toHaveLength(5);
  });
  it("anpassar primärt nästa steg: spara, sedan kontakt, och jämför när flera partner är sparade", () => {
    expect(primaryNextStep({ saved: false, savedCount: 0 })).toBe("spara");
    expect(primaryNextStep({ saved: true, savedCount: 1 })).toBe("kontakt");
    expect(primaryNextStep({ saved: true, savedCount: 2 })).toBe("jamfor");
  });
});

describe("Typisk kundomsättning", () => {
  it("slår ihop sammanhängande intervall till ett spann", () => {
    expect(revenueSpan(["100-499 MSEK", "500-999 MSEK", "1.000-4.999 MSEK"])).toBe("100\u00A0Mkr–5\u00A0Mdkr");
    expect(revenueSpan(["500-999 MSEK", "1.000-4.999 MSEK", ">5.000 MSEK"])).toBe("Från 500\u00A0Mkr");
  });
  it("lämnar intervall med luckor och enstaka intervall orörda", () => {
    expect(revenueSpan(["25-99 MSEK", "500-999 MSEK"])).toBeNull();
    expect(revenueSpan(["100-499 MSEK"])).toBeNull();
  });
});

describe("Fokusbranscher per produktområde", () => {
  it("visar högst tre branscher och kopplar branschlösning bara på exakt branschnamn", () => {
    const r = industryShowcase(["Bygg, Entreprenad & Installation"], [{ industry: "Bygg, Entreprenad & Installation", text: "Kort text." }], [{ name: "4PS", url: "https://x", industry: "Bygg, Entreprenad & Installation" }, { name: "Annan", industry: "Grossist & Distribution" }]);
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ slug: "bygg-entreprenad", summary: "Kort text.", pitch: null, apps: [{ name: "4PS", url: "https://x" }] });
    expect(industryShowcase(["A", "B", "C", "D"], [], [])).toHaveLength(3);
  });
  it("döljs utan branscher och hittar inte på beskrivning eller länk", () => {
    expect(industryShowcase([], [], [])).toEqual([]);
    expect(industryShowcase(["Okänd bransch"], [{ industry: "Tillverkningsindustri", text: "Hör inte hit." }], [])[0]).toMatchObject({ slug: null, summary: null, pitch: null, apps: [] });
  });
});

describe("Bildvariant per partner och bransch", () => {
  it("ger samma variant för samma partner och håller sig inom antalet bilder", () => {
    expect(pickVariant("fellowmind:tillverkning", 3)).toBe(pickVariant("fellowmind:tillverkning", 3));
    for (const s of ["fellowmind", "columbus", "vivicta", "bisqo"]) expect(pickVariant(`${s}:tillverkning`, 3)).toBeLessThan(3);
    expect(pickVariant("vad som helst", 1)).toBe(0);
    expect(pickVariant("vad som helst", 0)).toBe(0);
  });
});

import { customerEvidence } from "@/lib/premiumProfileView";

describe("customerEvidence", () => {
  it("lists full customer cases before named references and never gives a reference a link", () => {
    const out = customerEvidence({ cases: [{ customer: "Kund A", url: "https://p.se/kundcase/kund-a" }], references: ["Kund B"], overviewUrl: null });
    expect(out).toEqual([{ kind: "case", customer: "Kund A", url: "https://p.se/kundcase/kund-a" }, { kind: "reference", customer: "Kund B", url: null }]);
  });
});

describe("Partnernamn i rubriker", () => {
  it("använder varumärkesnamnet utan bolagsform och rätt genitiv", () => {
    expect(brandName("Bisqo AB")).toBe("Bisqo");
    expect(brandName("4PS Sweden")).toBe("4PS Sweden");
    expect(genitive("Bisqo")).toBe("Bisqos");
    expect(genitive("Columbus")).toBe("Columbus");
  });
});

describe("Kontaktpersoner och leveransfaser", () => {
  const c = (name: string, email = "", photo = "") => ({ name, email, phone: "", photo });
  it("visar samma person en gång med alla roller och fyller på saknade uppgifter", () => {
    const r = profileContacts(c("Anna Berg"), [{ label: "Business Central", contact: c("anna  berg", "anna@example.se", "foto.jpg") }, { label: "CRM", contact: c("Olle Ek") }, { label: "F&SCM", contact: null }]);
    expect(r.map((e) => [e.contact.name, e.roles])).toEqual([["Anna Berg", ["Huvudkontakt", "Business Central"]], ["Olle Ek", ["CRM"]]]);
    expect(r[0].contact.email).toBe("anna@example.se");
    expect(profileContacts(null, [])).toEqual([]);
  });
  it("visar bara de faser partnern har beskrivit, i tidsordning", () => {
    const r = deliveryPhases({ managedServices: "Vi erbjuder förvaltning. Med fast team.", deliveryModel: "Paketerat införande." });
    expect(r.map((p) => p.title)).toEqual(["Införandet", "Efter driftstart"]);
    expect(r[0].full).toBeNull();
    expect(r[1].full).toBe("Vi erbjuder förvaltning. Med fast team.");
    expect(deliveryPhases({})).toEqual([]);
  });
});

describe("Uppgifter utan stöd", () => {
  it("visar aldrig antaganden eller noteringar om vad som saknas som partnerns uppgifter", () => {
    expect(supportedText("Efter driftstart erbjuds förvaltning. Detaljer beskrivs inte närmare i underlaget, men bredden indikerar kapacitet. Insatserna är troligen optimeringar.")).toBe("Efter driftstart erbjuds förvaltning.");
    expect(supportedText("Insatserna är troligen optimeringar.")).toBeNull();
    expect(deliveryPhases({ deliveryModel: "Paketerat införande.", furtherDevelopment: "Typiska insatser innefattar troligen anpassningar." }).map((p) => p.title)).toEqual(["Införandet"]);
  });
  it("låter antalet kompetenspunkter följa innehållet och upprepar inte inledningen", () => {
    const points = ["Renodlad CRM-specialist", "Fast pris och fast omfattning", "Stöd från analys till support", "Egen metodik", "Seniora konsulter", "Kontor på flera orter"];
    expect(distinctPoints(points, ["Renodlad CRM-specialist"], 1)).toEqual(points.slice(1, 5));
    expect(distinctPoints(points, [], 3)).toHaveLength(6);
    expect(distinctPoints(["Specialister på Business Central, CRM på Power Platform och Power BI för en komplett affärslösning."], ["Business Central och Power Platform"], 2)).toHaveLength(1);
  });
});

describe("Kontrollerad aktivering av Premiumprofil 2027", () => {
  it("behåller föregående profilversion tills partnern är aktiverad", () => {
    expect(productionBrandTheme("fellowmind", [])).toBeUndefined();
    expect(productionBrandTheme("be-terna", ["be-terna"])).toBeUndefined();
    for (const slug of PILOT_PROFILES) expect(productionBrandTheme(slug, [...PILOT_PROFILES])?.compact?.headline).toBeTruthy();
  });
  it("visar partnerspecifika frågor först när Thomas godkänt dem", () => {
    expect(productionBrandTheme("bisqo", ["bisqo"], [])?.compact?.questions).toBeUndefined();
    expect(productionBrandTheme("bisqo", ["bisqo"], ["bisqo"])?.compact?.questions).toHaveLength(2);
  });
  it("döljer AI-avsnitt utan registrerat innehåll och branschkopplingar som inte är fastställda", () => {
    expect(hasAiContent({})).toBe(false);
    expect(hasAiContent({ use_cases: [], description: null, capabilities: ["copilot-studio"] })).toBe(true);
    expect(knownIndustry("Logistik & Transport")).toBeNull();
    expect(knownIndustry("Transport & Logistik")).toBe("Transport & Logistik");
  });
});
