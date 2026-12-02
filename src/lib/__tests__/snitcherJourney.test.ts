import { describe, it, expect } from "vitest";
import { focusAreas, journeyPath, journeyStage } from "@/lib/snitcherJourney";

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
