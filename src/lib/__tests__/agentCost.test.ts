import { describe, it, expect } from "vitest";
import { agentCost, creditsPerTask, usdToSek, cleanVolume } from "@/lib/agentCost";
import { AGENT_CREDITS, AGENT_PRODUCTS, COMPLEXITIES, USD_PER_CREDIT } from "@/data/agentCredits";

const agent = (key: string) => AGENT_CREDITS.find((a) => a.key === key)!;

describe("agentCost", () => {
  it("uses Microsoft's list price of 0.01 USD per Copilot Credit", () => {
    expect(USD_PER_CREDIT).toBe(0.01);
  });
  it("Payables Agent: 70–75 credits for a simple invoice, 150–300 for a complex one", () => {
    expect(creditsPerTask(agent("bc-payables"), "light")).toEqual([70, 75]);
    expect(creditsPerTask(agent("bc-payables"), "heavy")).toEqual([150, 300]);
  });
  it("a complex Payables invoice costs 1.50–3.00 USD", () => {
    const r = agentCost([{ key: "bc-payables", perMonth: 1, complexity: "heavy" }]);
    expect([r.minUsdMonth, r.maxUsdMonth]).toEqual([1.5, 3]);
  });
  it("500 medium invoices and 200 simple order requests a month", () => {
    const r = agentCost([
      { key: "bc-payables", perMonth: 500, complexity: "medium" },
      { key: "bc-sales-order", perMonth: 200, complexity: "light" },
    ]);
    expect([r.minCredits, r.maxCredits]).toEqual([500 * 75 + 200 * 30, 500 * 150 + 200 * 50]);
    expect([r.minUsdMonth, r.maxUsdMonth]).toEqual([435, 850]);
    expect([r.minUsdYear, r.maxUsdYear]).toEqual([5220, 10200]);
  });
  it("Invoice Capture adds one credit per page for document reading", () => {
    expect(creditsPerTask(agent("fin-invoice-capture"), "light")).toEqual([16, 26]);
    expect(creditsPerTask(agent("fin-invoice-capture"), "heavy")).toEqual([125, 145]);
  });
  it("no volume means no cost", () => {
    const r = agentCost([{ key: "bc-payables", perMonth: 0, complexity: "heavy" }]);
    expect(r.lines).toHaveLength(0);
    expect(r.maxUsdYear).toBe(0);
  });
  it("negative and invalid volumes count as zero", () => {
    expect(cleanVolume(-5)).toBe(0);
    expect(cleanVolume("abc")).toBe(0);
    expect(cleanVolume(12.9)).toBe(12);
  });
  it("kronor are shown only for a rate the visitor entered", () => {
    expect(usdToSek(100, null)).toBeNull();
    expect(usdToSek(100, 0)).toBeNull();
    expect(usdToSek(100, 10.5)).toBe(1050);
  });
  it("every range is ordered and every agent belongs to a listed product", () => {
    const products = AGENT_PRODUCTS.map((p) => p.key);
    for (const a of AGENT_CREDITS) {
      expect(products, a.key).toContain(a.product);
      for (const c of COMPLEXITIES) expect(a.ranges[c][0], a.key).toBeLessThanOrEqual(a.ranges[c][1]);
      expect(a.ranges.light[1], a.key).toBeLessThanOrEqual(a.ranges.heavy[1]);
    }
    expect(new Set(AGENT_CREDITS.map((a) => a.key)).size).toBe(AGENT_CREDITS.length);
  });
});
