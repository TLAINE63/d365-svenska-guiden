import { describe, it, expect } from "vitest";
import { HERO_NODES, DIRECT_ENTRIES } from "@/components/home/DecisionModel";
import { COMPETENCE_CHOICES } from "@/components/kompetens/CompetenceChoiceDialog";

// Startsida 2.0 (Thomas 2026-12-07): fyra situationskort och sex direktingångar,
// var och en med fast id och befintlig destination. Inga spårningstillägg i adresserna.
const byId = (id: string) => HERO_NODES.find((n) => n.cardId === id);

describe("Situationskorten på startsidan", () => {
  it("har exakt fyra kort med de överenskomna kort-id:na", () => {
    expect(HERO_NODES.map((n) => n.cardId)).toEqual(["hero_new_crm_erp", "hero_evaluation", "hero_decision", "hero_existing_dynamics"]);
  });

  it("nytt system leder till Behovsguiden med ren adress", () => {
    expect(byId("hero_new_crm_erp")).toMatchObject({ title: "Vi överväger ett nytt system", to: "/kom-igang/", intentType: "BuyerProject" });
  });

  it("utvärdering leder till Upphandlingsguiden och beslut till second opinion inför avtal", () => {
    expect(byId("hero_evaluation")?.to).toBe("/upphandlingsguiden/");
    expect(byId("hero_decision")?.to).toBe("/second-opinion/?typ=fore-avtal");
  });

  it("befintliga kunder leder till /befintlig-kund/ och uppmanar inte till partnerbyte", () => {
    const n = byId("hero_existing_dynamics");
    expect(n?.to).toBe("/befintlig-kund/");
    expect(`${n?.title} ${n?.text} ${n?.cta}`.toLowerCase()).not.toMatch(/byt|ny partner/);
  });

  it("inget kort har spårningstillägg i adressen", () => {
    for (const n of HERO_NODES) expect(n.to).not.toMatch(/source=|utm_/);
  });
});

describe("Direktingångarna Vet ni redan vad ni söker?", () => {
  it("har sex ingångar till befintliga sidor i överenskommen ordning", () => {
    expect(DIRECT_ENTRIES.map((e) => [e.entryId, e.to])).toEqual([
      ["cost", "/kostnad/"],
      ["partners", "/valjdynamics365partner/"],
      ["expert", "/kompetens/"],
      ["isv", "/kunskapscenter/dynamics-365-tillagg/"],
      ["ai", "/ai/"],
      ["needs", "/upphandlingsguiden/"],
    ]);
  });

  it("ingen ingång leder till Behovsguiden, så ingen guide krävs först", () => {
    expect(DIRECT_ENTRIES.some((e) => e.to.startsWith("/kom-igang"))).toBe(false);
  });
});

describe("Valet Vad söker ni?", () => {
  const byType = (t: string) => COMPETENCE_CHOICES.find((c) => c.type === t);

  it("partnervägen använder partnerväljaren och klassas PartnerSearch, inte PartnerChange", () => {
    expect(byType("partner")).toMatchObject({ to: "/valjdynamics365partner/#hitta-partners", intentType: "PartnerSearch", startEvent: "partner_search_started" });
  });

  it("expertvägen använder kompetensöversikten och klassas ExpertRequirement", () => {
    expect(byType("expert")).toMatchObject({ to: "/kompetens/", intentType: "ExpertRequirement", startEvent: "expert_search_started" });
  });

  it("har exakt två huvudval", () => {
    expect(COMPETENCE_CHOICES.map((c) => c.type)).toEqual(["partner", "expert"]);
  });
});
