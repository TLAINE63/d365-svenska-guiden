import { describe, it, expect } from "vitest";
import { focusAreas, journeyPath, journeyPathName, journeyStage, journeyStep, journeyStepCells, pageType, primaryInterest } from "@/lib/snitcherJourney";

describe("Köpresesteg i Snitcher-exporten", () => {
  it("läser sökvägen oavsett värdnamn, fråga och snedstreck", () => {
    expect(journeyPath("https://d365.se/Kom-igang/?source=x")).toBe("/kom-igang");
    expect(journeyPath("/partner/knowit/")).toBe("/partner/knowit");
    expect(journeyPath("https://d365.se/")).toBe("/");
  });

  it("ger längst nådda steg: planering före partner före kalkyl", () => {
    expect(journeyStage(["https://d365.se/artiklar/x/", "https://d365.se/kunskapscenter/"])).toBe("exploring");
    expect(journeyStage(["https://d365.se/crm/", "https://d365.se/businesscentral/roi-kalkylator/"])).toBe("cost");
    expect(journeyStage(["https://d365.se/kostnad/", "https://d365.se/partner/knowit/"])).toBe("partner");
    expect(journeyStage(["https://d365.se/partner/knowit/", "https://d365.se/underlag/"])).toBe("planning");
    expect(journeyStage(["https://d365.se/d365sales/matchningstest/resultat"])).toBe("planning");
  });

  it("räknar inte partnernytt, partnerprogram eller partnerstatistik som partnerutvärdering", () => {
    expect(journeyStage(["https://d365.se/partnernytt/"])).toBe("exploring");
    expect(journeyStage(["https://d365.se/partnerprogram/", "https://d365.se/"])).toBe("program");
    expect(journeyStage(["https://d365.se/partnerprogram/", "https://d365.se/valjdynamics365partner/"])).toBe("partner");
  });

  it("markerar den som öppnat sin egen profillänk som leverantör, även med köparsidor", () => {
    expect(journeyStage(["https://d365.se/partner-update/abc", "https://d365.se/kom-igang/"])).toBe("vendor_profile");
  });

  it("bortser från redaktion och admin", () => {
    expect(journeyStage(["https://d365.se/redaktion/", "https://d365.se/admin/exporter"])).toBe("exploring");
  });

  it("listar fokusområden efter antal unika sidor", () => {
    expect(focusAreas([
      "https://d365.se/businesscentral/", "https://d365.se/businesscentral", "https://d365.se/businesscentral/roi-kalkylator/",
      "https://d365.se/business-central-partners-sverige/", "https://d365.se/d365sales/", "https://d365.se/jamfor/dynamics-365-vs-salesforce/",
    ])).toEqual(["Business Central", "Sales"]);
    expect(focusAreas(["https://d365.se/kundservice-behovsanalys/", "https://d365.se/d365fieldservice/"])).toEqual(["Customer Service", "Field Service"]);
    expect(focusAreas(["https://d365.se/", "https://d365.se/artiklar/x/"])).toEqual([]);
  });
});

describe("Köpresesteg 1–5 i Snitcher-exporten", () => {
  const u = (p: string) => `https://d365.se${p}`;
  it("klassar sidor i de fem sidtyperna och lämnar övriga sidor utan typ", () => {
    expect(pageType("/artiklar/x")).toBe("artikel");
    expect(pageType("/businesscentral")).toBe("guide");
    expect(pageType("/kravspecifikation-sales")).toBe("guide");
    expect(pageType("/businesscentral/roi-kalkylator")).toBe("kalkyl");
    expect(pageType("/kom-igang/resultat")).toBe("kalkyl");
    expect(pageType("/partner/knowit")).toBe("partnerval");
    expect(pageType("/tillagg")).toBe("partnerval");
    expect(pageType("/tack/radgivning")).toBe("kontakt");
    expect(pageType("/bokning/klick")).toBe("kontakt");
    expect(pageType("/")).toBeNull();
    expect(pageType("/partnerprogram")).toBeNull();
    expect(pageType("/admin/exporter")).toBeNull();
  });
  it("steg 1: bara artiklar", () => {
    expect(journeyStep([u("/artiklar/x/"), u("/kunskapscenter/")])).toMatchObject({ stage: 1, label: "Orienterar" });
  });
  it("steg 2: minst en guide, eller en enda partnerprofil", () => {
    expect(journeyStep([u("/artiklar/x/"), u("/businesscentral/")])).toMatchObject({ stage: 2, label: "Utvärderar" });
    expect(journeyStep([u("/partner/knowit/")])).toMatchObject({ stage: 2, signals: ["en partnerprofil"] });
  });
  it("steg 3: kalkyl eller kostnadssida, och ett slutfört verktyg räcker ensamt", () => {
    expect(journeyStep([u("/kostnad/resultat/")])).toEqual({ stage: 3, label: "Räknar på kostnad", signals: ["kostnadskalkyl slutförd"] });
    expect(journeyStep([u("/businesscentral/"), u("/businesscentral/roi-kalkylator/")])).toMatchObject({ stage: 3, signals: ["ROI-kalkyl öppnad"] });
  });
  it("steg 4: partnerjämförelse, filtrering eller minst två partnerprofiler", () => {
    expect(journeyStep([u("/kostnad/resultat/"), u("/jamfor-partners/")])).toMatchObject({ stage: 4, label: "Jämför partners", signals: ["partnerjämförelse"] });
    expect(journeyStep([u("/partner/knowit/"), u("/partner/columbus/")])).toMatchObject({ stage: 4, signals: ["2 partnerprofiler"] });
    expect(journeyStep([u("/valjdynamics365partner/?apps=bc")])).toMatchObject({ stage: 4, signals: ["partnerfiltrering"] });
    expect(journeyStep([u("/valjdynamics365partner/")])).toMatchObject({ stage: 2 });
  });
  it("steg 5: en kontakthändelse vinner över allt annat", () => {
    expect(journeyStep([u("/partner/knowit/"), u("/partner/columbus/"), u("/bokning/klick/")])).toEqual({ stage: 5, label: "Har tagit kontakt", signals: ["mötesbokning"] });
  });
  it("lämnar steget tomt för företag utan klassade sidor", () => {
    expect(journeyStepCells([u("/"), u("/om-oss/")], "2026-12-01T10:00:00Z")).toEqual(["", "", "", "", "", ""]);
  });
  it("anger intresseområde först vid minst två sidor", () => {
    expect(primaryInterest([u("/businesscentral/"), u("/d365sales/")])).toBe("");
    expect(primaryInterest([u("/businesscentral/"), u("/businesscentral/roi-kalkylator/"), u("/d365sales/")])).toBe("Business Central");
    expect(primaryInterest([u("/partner/knowit/"), u("/partner/columbus/")])).toBe("Partnerval");
  });
  it("anger köpvägen med flest sidor och fyller de sex kolumnerna", () => {
    expect(journeyPathName([u("/artiklar/x/")])).toBe("");
    expect(journeyStepCells([u("/kostnad/"), u("/kostnad/resultat/"), u("/partner/knowit/")], "2026-12-01T10:00:00Z"))
      .toEqual(["3", "Räknar på kostnad", "", "Kostnad", "kostnadskalkyl öppnad, kostnadskalkyl slutförd", "2026-12-01T10:00:00Z"]);
  });
});
