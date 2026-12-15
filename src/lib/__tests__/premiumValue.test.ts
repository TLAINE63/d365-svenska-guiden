import { describe, it, expect } from "vitest";
import { effectiveMonthly, premiumBreakEvenDealValue, premiumDealExample } from "../premiumValue";

describe("Premium värdeargument", () => {
  it("effektiv månadskostnad vid årsbetalning: 667 / 875 / 1 000 kr", () => {
    expect([effectiveMonthly(1), effectiveMonthly(2), effectiveMonthly(3)]).toEqual([667, 875, 1000]);
  });
  it("en affär på 320 000 kr täcker årsavgiften för ett produktområde", () => {
    expect(premiumBreakEvenDealValue(1)).toBe(320000);
  });
  it("brytpunkten är 320 000, 420 000 och 480 000 kr för ett, två och tre produktområden", () => {
    expect([1, 2, 3].map((n) => premiumBreakEvenDealValue(n as 1 | 2 | 3))).toEqual([320000, 420000, 480000]);
  });
  it("en förmedlad affär på 500 000 kr: 25 000 kr med Grundprofil, 12 500 kr med Premium, netto 4 500 kr efter årsavgiften", () => {
    expect(premiumDealExample(500000)).toEqual({ dealValue: 500000, basicFee: 25000, premiumFee: 12500, saving: 12500, annualFee: 8000, net: 4500 });
  });
  it("avgiften stannar vid taket 100 000 kr per affär för båda nivåerna", () => {
    const big = premiumDealExample(6000000);
    expect([big.basicFee, big.premiumFee, big.saving]).toEqual([100000, 100000, 0]);
  });
});
