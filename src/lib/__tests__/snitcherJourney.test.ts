import { describe, it, expect } from "vitest";
import { focusAreas, journeyPath, journeyPathName, journeyStage, journeyStepCells, observedStageCell, pageType, primaryInterest, JOURNEY_STEP_COLUMNS } from "@/lib/snitcherJourney";
import { companySignal, visitPath } from "../../../supabase/functions/_shared/snitcherSignals";
import { DEFAULT_STAGE_RULES, sortStageRules } from "../../../supabase/functions/_shared/pageStage";
import type { SignalContext } from "../../../supabase/functions/_shared/pageSignals";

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

describe("Köpresestadium 1–7 i Snitcher-exporten", () => {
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
  // Samma sju stadier och samma bedömning som classify-pages (Etapp 1 Del A och G.4).
  const rules = sortStageRules(DEFAULT_STAGE_RULES);
  const ctx: SignalContext = { posts: new Map(), partnerIdBySlug: new Map(), partnerSlugById: new Map(), now: new Date("2026-12-10T12:00:00Z") };
  const sig = (visits: { path: string; ts?: string | null }[]) => companySignal(rules, visits, ctx);

  it("genomförd behovsguide ger stadium 4 Behovsstrukturering med hög säkerhet och 10 poäng", () => {
    const r = sig([{ path: "/kom-igang/", ts: "2026-12-05T09:00:00Z" }, { path: "/kom-igang/resultat/", ts: "2026-12-05T09:00:00Z" }]);
    expect(r).toMatchObject({ indicated_stage: "4", indicated_stage_label: "Behovsstrukturering", stage_confidence: "hög" });
    expect(r.signals).toEqual(["Behovsguiden genomförd"]);
    expect(sig([{ path: "/kom-igang/resultat/", ts: "2026-12-05T09:00:00Z" }]).signal_score).toBe(10);
  });
  it("två partnerprofiler samma dag ger låg säkerhet, och underlaget står bland signalerna", () => {
    const r = sig([{ path: "/partner/knowit/", ts: "2026-12-05T09:00:00Z" }, { path: "/partner/columbus/", ts: "2026-12-05T09:00:00Z" }]);
    expect(r).toMatchObject({ indicated_stage: "6", indicated_stage_label: "Partnerutvärdering", stage_confidence: "låg" });
    expect(r.signals).toEqual(["Sidvisningar i stadiet under en dag"]);
  });
  it("många artiklar flyttar inte upp företaget: stadium med stöd under två dagar vinner över en enda dag i ett högre", () => {
    const r = sig([
      { path: "/aktuellt/a/", ts: "2026-12-05T09:00:00Z" }, { path: "/aktuellt/b/", ts: "2026-12-06T09:00:00Z" }, { path: "/partner/knowit/", ts: "2026-12-06T09:00:00Z" },
    ]);
    expect(r).toMatchObject({ indicated_stage: "1", indicated_stage_label: "Omvärldsorientering", stage_confidence: "medel", highest_buyer_stage: "6" });
    expect(r.signals[0]).toBe("Sidvisningar i stadiet under 2 dagar");
  });
  it("partnerjämförelse och bokningsklick: stadium 6 med hög säkerhet, kontaktsignalen redovisas", () => {
    const r = sig([{ path: "/jamfor-partners/resultat/", ts: "2026-12-05T09:00:00Z" }, { path: "/bokning/klick/", ts: "2026-12-05T09:00:00Z" }]);
    expect(r).toMatchObject({ indicated_stage: "6", stage_confidence: "hög", has_contact_signal: true });
    expect(r.signals).toEqual(expect.arrayContaining(["Partnerjämförelse genomförd", "Klick på bokningslänk"]));
  });
  it("företag utan köparsidor får inget stadium", () => {
    expect(sig([{ path: "/", ts: "2026-12-05T09:00:00Z" }, { path: "/om-oss/", ts: "2026-12-05T09:00:00Z" }])).toMatchObject({ indicated_stage: null, indicated_stage_label: "", stage_confidence: null });
  });
  it("läser sökvägen ur Snitchers adresser", () => {
    expect(visitPath("https://d365.se/kom-igang/resultat/?x=1")).toBe("/kom-igang/resultat/");
    expect(visitPath("inte en adress")).toBe("");
  });
  it("lämnar stadiet tomt när bedömningen saknas, i stället för att gissa", () => {
    expect(journeyStepCells([u("/"), u("/om-oss/")], null)).toEqual(["", "", "", "", "", "", ""]);
    expect(JOURNEY_STEP_COLUMNS).toHaveLength(7);
  });
  it("observerat steg visar högsta besökta stadium med sajtens namn, och märker leverantörer för sig", () => {
    const signal = sig([{ path: "/partner/knowit/", ts: "2026-12-05T09:00:00Z" }]);
    expect(observedStageCell([u("/partner/knowit/")], signal)).toBe("6 Partnerutvärdering");
    expect(observedStageCell([u("/partner-update/abc"), u("/partner/knowit/")], signal)).toBe("Leverantör (egen profil)");
    expect(observedStageCell([u("/partnerprogram/")], null)).toBe("Intresse för partnerprogram");
  });
  it("anger intresseområde först vid minst två sidor", () => {
    expect(primaryInterest([u("/businesscentral/"), u("/d365sales/")])).toBe("");
    expect(primaryInterest([u("/businesscentral/"), u("/businesscentral/roi-kalkylator/"), u("/d365sales/")])).toBe("Business Central");
    expect(primaryInterest([u("/partner/knowit/"), u("/partner/columbus/")])).toBe("Partnerval");
  });
  it("anger köpvägen med flest sidor och fyller kolumnerna med sajtens stadium", () => {
    expect(journeyPathName([u("/artiklar/x/")])).toBe("");
    const visits = ["/kostnad/", "/kostnad/resultat/", "/partner/knowit/"].map((path) => ({ path, ts: "2026-12-05T10:00:00Z" }));
    expect(journeyStepCells(visits.map((v) => u(v.path)), sig(visits)))
      .toEqual(["5", "Lösningsutvärdering", "", "Kostnad", "Kostnadskalkyl genomförd", "2026-12-05T10:00:00.000Z", "hög"]);
  });

});
