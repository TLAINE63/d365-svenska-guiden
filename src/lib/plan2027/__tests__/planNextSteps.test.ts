import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { PLAN_NEXT_STEP_PATHS, planNextSteps } from "../planNextSteps";
import { PREVIEW_SCENARIOS } from "../previewScenarios";

const plan = (id: string) => PREVIEW_SCENARIOS.find((s) => s.id === id)!.plan;
const steps = (scenario: string, initiativeId: string) => {
  const p = plan(scenario);
  return planNextSteps(p.initiatives.find((i) => i.id === initiativeId)!, p.items, p.artifacts);
};

describe("nästa steg i Min D365-plan", () => {
  it("pekar bara på sidor som finns på sajten", () => {
    const app = readFileSync("src/App.tsx", "utf-8");
    for (const path of PLAN_NEXT_STEP_PATHS) expect(app, path).toContain(`path="${path.replace(/\/$/, "")}"`);
  });

  it("visar inga steg för ett initiativ utan angiven typ", () => {
    expect(planNextSteps({ id: "x", title: "Något", activities: [], createdAt: "", updatedAt: "" }, [], [])).toEqual([]);
  });

  it("visar högst tre steg och föreslår inte det som redan finns i initiativet", () => {
    const crm = steps("nytt-crm", "init-crm");
    expect(crm.length).toBeLessThanOrEqual(3);
    // Kalkyl finns och två partners ligger i kortlistan: då erbjuds krav och jämförelse, inte kalkyl eller ny partnersökning.
    expect(crm.map((s) => s.to)).toEqual(["/kravspecifikation-sales/", "/jamfor-partners/"]);
  });

  it("håller initiativ isär: ett initiativs innehåll styr inte ett annats steg", () => {
    expect(steps("flera-initiativ", "init-ai").map((s) => s.to)).toEqual(["/ai/exempel/", "/ai/"]);
    expect(steps("flera-initiativ", "init-budget").map((s) => s.to)).toEqual(["/valjdynamics365partner/", "/kunskapscenter/dynamics-365-tillagg/"]);
  });
});
