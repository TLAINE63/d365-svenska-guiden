import { describe, expect, it } from "vitest";
import { cleanAddressSearch } from "../cleanAddress";

describe("clean addresses", () => {
  it("removes internal homepage attribution on any page", () => {
    expect(cleanAddressSearch("?source=startsida")).toBe("");
  });
  it("preserves functional search and form parameters", () => {
    expect(cleanAddressSearch("?source=startsida&apps=sales&typ=fore-avtal")).toBe("?apps=sales&typ=fore-avtal");
    expect(cleanAddressSearch("?source=min-d365-plan&apps=sales")).toBe("?source=min-d365-plan&apps=sales");
    expect(cleanAddressSearch("?token=example")).toBe("?token=example");
  });
  it("removes the reload marker left after a new version and keeps the rest", () => {
    expect(cleanAddressSearch("?intern=1&produkt=aimplan&_r=1796977311918")).toBe("?intern=1&produkt=aimplan");
    expect(cleanAddressSearch("?_r=1")).toBe("");
  });
  it("preserves campaign attribution used by existing measurement", () => {
    expect(cleanAddressSearch("?utm_source=businesscentral.se&gclid=example")).toBe("?utm_source=businesscentral.se&gclid=example");
  });
});