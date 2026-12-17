import { describe, expect, it } from "vitest";
import { hexToHslTriplet, isvBrandTheme, isvCampaignTheme } from "@/lib/isvBrand";
import { PB_FALLBACK_COLORS } from "@/components/partner-brand/brandVars";
import { INDUSTRY_IMAGES_LARGE } from "@/data/industryImages";
import { ISV_BRAND_LIVE } from "@/data/isvBrandThemes";

describe("ISV Brand Theme", () => {
  it("visas inte för besökare förrän temat är godkänt", () => {
    expect(isvBrandTheme("truvio", true, false, [])).toBeNull();
    expect(isvBrandTheme("truvio", true, false, ["xmreality"])).toBeNull();
    expect(ISV_BRAND_LIVE).toEqual(["truvio", "xmreality", "4ps", "aritma", "smartapps", "continia", "bitlog", "golden-edi"]);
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
  it("kampanjexemplet använder godkänt leverantörstema", () => {
    expect(isvCampaignTheme({ vendorSlug: "truvio" }, false, ["truvio"]).colors.background).toBe("#400685");
  });
  it("kampanjexemplet visar aldrig ett ej godkänt tema utanför förhandsvisningen", () => {
    expect(isvCampaignTheme({ vendorSlug: "truvio" }, false, []).colors).toEqual(PB_FALLBACK_COLORS);
  });
  it("leverantör utan tema får mörkblått med en befintlig illustrationsbild", () => {
    const t = isvCampaignTheme({ vendorSlug: "aimplan", category: "Budgeting & Forecasting" }, false, []);
    expect(t.colors).toEqual(PB_FALLBACK_COLORS);
    expect(Object.values(INDUSTRY_IMAGES_LARGE)).toContain(t.image.url);
  });
  it("produktens egen bransch väljer bilden före behovsområdet", () => {
    expect(isvCampaignTheme({ vendorSlug: "x", category: "Finance", industries: ["bygg-entreprenad"] }, false, []).image.url).toBe(INDUSTRY_IMAGES_LARGE["bygg-entreprenad"]);
  });
});
