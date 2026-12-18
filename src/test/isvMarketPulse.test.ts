import { describe, expect, it } from "vitest";
import { ISV_MARKET_SNAPSHOT, parseIsvMarketData } from "@/components/isv/IsvMarketPulse";
import { offerInterestShares } from "@/lib/isvOffer";

describe("ISV program market statistics", () => {
  const pulse = { companies: 278, period_start: "2026-09-19", period_end: "2026-12-18", page_views: 7274, unique_visitors: 1312, profile_views: 508, search_impressions: 103650 };
  it("keeps zero results authoritative instead of reviving snapshot views", () => {
    expect(parseIsvMarketData({ ...pulse, companies: 0 }, { products: [] }).products).toEqual([]);
    expect(parseIsvMarketData({ ...pulse, companies: 0 }, { products: [] }).pulse.companies).toBe(0);
  });
  it("rejects invalid and negative product totals", () => {
    expect(() => parseIsvMarketData(pulse, { products: [{ label: "ISV", count: -1 }] })).toThrow();
    expect(() => parseIsvMarketData(pulse, { products: [{ label: "ISV", count: "600" }] })).toThrow();
    expect(() => parseIsvMarketData(null, { products: [] })).toThrow();
  });
  it("uses all product areas as the denominator, not total site traffic", () => {
    const shares = offerInterestShares(ISV_MARKET_SNAPSHOT.products);
    expect(shares.find((r) => r.label === "Tilläggslösningar (ISV)")?.share).toBe(38);
    expect(shares.find((r) => r.label === "Övriga Dynamics 365-appar")?.share).toBe(2);
  });
});