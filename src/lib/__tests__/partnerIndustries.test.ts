import { describe, expect, it } from "vitest";
import { withProductIndustries } from "@/lib/partnerIndustries";

describe("withProductIndustries", () => {
  it("fyller ett tomt toppfält med partnerns egna branscher per produktområde, utan dubbletter", () => {
    const p = withProductIndustries({ industries: [], product_filters: { bc: { industries: ["Tillverkningsindustri"] }, fsc: { industries: ["Tillverkningsindustri", "Livsmedel & Processindustri"] } } });
    expect(p.industries).toEqual(["Tillverkningsindustri", "Livsmedel & Processindustri"]);
  });
  it("ändrar aldrig ett ifyllt toppfält", () => {
    const src = { industries: ["Konsulttjänster"], product_filters: { bc: { industries: ["Retail & E-handel"] } } };
    expect(withProductIndustries(src)).toBe(src);
  });
  it("lämnar listan tom när inga branscher är registrerade", () => {
    expect(withProductIndustries({ industries: null, product_filters: {} }).industries).toEqual([]);
  });
});
