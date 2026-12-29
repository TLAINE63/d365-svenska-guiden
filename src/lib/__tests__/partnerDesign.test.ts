import { afterEach, describe, expect, it, vi } from "vitest";
import { checkPartnerDesign, designFromTheme, themeFromDesign } from "@/lib/partnerDesign";
import { PARTNER_BRAND_THEMES } from "@/data/partnerBrandThemePrototype";
import { DESIGN_IMAGES } from "@/data/partnerDesignImages";

const ok = designFromTheme("Cegeka", PARTNER_BRAND_THEMES.cegeka);

describe("Premiumdesign från Redaktionen", () => {
  it("alla befintliga designer går att öppna och spara oförändrade", () => {
    for (const [slug, theme] of Object.entries(PARTNER_BRAND_THEMES)) {
      if (theme.compact) expect([slug, checkPartnerDesign(designFromTheme(slug, theme)).errors]).toEqual([slug, []]);
    }
    for (const image of DESIGN_IMAGES) expect(checkPartnerDesign({ ...ok, image }).errors).toEqual([]);
  });
  it("stoppar svårläst bakgrund, främmande bilder och mer än tre punkter", () => {
    expect(checkPartnerDesign({ ...ok, tone: "dark", background: "#ffee88" }).errors.join()).toContain("svårläst");
    expect(checkPartnerDesign({ ...ok, image: { ...ok.image, url: "https://exempel.se/bild.jpg" } }).errors).toHaveLength(1);
    expect(checkPartnerDesign({ ...ok, differentiators: ["a", "b", "c", "d"] }).errors).toHaveLength(1);
  });
  it("behåller partnerns godkända frågor när designen görs om", () => {
    const base = PARTNER_BRAND_THEMES.columbus;
    expect(themeFromDesign({ ...ok, headline: "Ny" }, base).compact).toMatchObject({ headline: "Ny", questions: base.compact!.questions });
  });
});

describe("aktiverad design", () => {
  afterEach(() => { vi.resetModules(); vi.doUnmock("@/data/partnerProfileDesigns.json"); });
  it("går före den tidigare designen och ger även en partner utan design en ny inledning", async () => {
    vi.resetModules();
    vi.doMock("@/data/partnerProfileDesigns.json", () => ({ default: [
      { partner_slug: "cegeka", theme: { ...ok, headline: "Ny rubrik" } },
      { partner_slug: "ny-partner", theme: { ...ok, name: "Ny partner" } },
      { partner_slug: "trasig", theme: { headline: "x" } },
    ] }));
    const { productionBrandTheme } = await import("@/data/premiumProfileRollout");
    expect(productionBrandTheme("cegeka")?.compact?.headline).toBe("Ny rubrik");
    expect(productionBrandTheme("ny-partner")?.compact?.name).toBe("Ny partner");
    expect(productionBrandTheme("trasig")).toBeUndefined();
    expect(productionBrandTheme("columbus")?.compact?.headline).toBe(PARTNER_BRAND_THEMES.columbus.compact!.headline);
  });
});
