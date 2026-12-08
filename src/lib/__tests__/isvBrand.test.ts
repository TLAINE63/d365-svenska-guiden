import { describe, expect, it } from "vitest";
import { hexToHslTriplet, isvBrandTheme } from "@/lib/isvBrand";
import { ISV_BRAND_LIVE } from "@/data/isvBrandThemes";

describe("ISV Brand Theme", () => {
  it("visas inte för besökare förrän temat är godkänt", () => {
    expect(isvBrandTheme("truvio", true, false, [])).toBeNull();
    expect(isvBrandTheme("truvio", true, false, ["xmreality"])).toBeNull();
    expect(ISV_BRAND_LIVE).toEqual(["truvio", "xmreality", "4ps"]);
  });
  it("kräver ISV Presence även när temat är godkänt eller förhandsvisas", () => {
    expect(isvBrandTheme("truvio", false, true)).toBeNull();
    expect(isvBrandTheme("truvio", false, false, ["truvio"])).toBeNull();
  });
  it("ger temat i förhandsvisningen och för godkända leverantörer", () => {
    expect(isvBrandTheme("truvio", true, true)?.colors.background).toBe("#400685");
    expect(isvBrandTheme("xmreality", true, false, ["xmreality"])?.colors.background).toBe("#00172d");
  });
  it("leverantör utan tema behåller standarddesignen", () => {
    expect(isvBrandTheme("okand-leverantor", true, true)).toBeNull();
  });
  it("räknar om hexfärger till sajtens färgformat", () => {
    expect(hexToHslTriplet("#ffffff")).toBe("0 0% 100%");
    expect(hexToHslTriplet("#00172d")).toBe("209 100% 9%");
  });
});
