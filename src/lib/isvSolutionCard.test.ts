import { describe, expect, it } from "vitest";
import type { IsvSolution } from "@/data/bcIsvSolutions";
import { isvCardMedia, isvCardLogo, isvCardTier, isvProductContexts, registeredProductPartners, registeredProductPartnersLabel } from "./isvSolutionCard";

const base = { id: "x", name: "X", vendor: "Leverantör", logoUrl: "https://example.com/logo.png", type: "ISV", category: "Ekonomi", industries: [], geo: [], useCases: [], partnersSE: [] } as unknown as IsvSolution;

describe("ISV-produktkortets regler", () => {
  it("låter bara produktens egen ISV Presence styra kortets utformning", () => {
    expect(isvCardTier({ hasPresence: true })).toBe("presence");
    expect(isvCardTier({ hasPresence: false })).toBe("basic");
    expect(isvCardTier({})).toBe("basic");
  });

  it("håller verifiering och betalning isär: logotyp kräver båda", () => {
    expect(isvCardLogo({ ...base, hasPresence: true, informationStatus: "verified" }, undefined, [])).toBe("https://example.com/logo.png");
    expect(isvCardLogo({ ...base, hasPresence: true, informationStatus: "compiled" }, undefined, [])).toBeUndefined();
    expect(isvCardLogo({ ...base, hasPresence: false, informationStatus: "verified" }, undefined, [])).toBeUndefined();
  });

  it("räknar bara relationer som finns i registret och kallar dem registrerade produktpartners", () => {
    expect(registeredProductPartners({})).toBe(0);
    expect(registeredProductPartners({ partnerSlugs: ["a", "b", "a"] })).toBe(2);
    expect(registeredProductPartnersLabel(1)).toBe("1 registrerad produktpartner");
    expect(registeredProductPartnersLabel(3)).toBe("3 registrerade produktpartners");
  });

  it("visar bara partnersammanhang för publicerade partner som är registrerade på produkten", () => {
    const partners = [
      { slug: "a", name: "A", is_featured: true },
      { slug: "b", name: "B", is_featured: false },
      { slug: "c", name: "C", is_featured: true },
    ];
    const ctx = isvProductContexts({ ...base, partnerSlugs: ["a", "b"], industryFocus: [] }, partners);
    expect(ctx.partners).toEqual([{ slug: "a", name: "A" }]);
    expect(ctx.industries).toEqual([]);
  });

  it("visar produktbild och videodemo bara med produktens egen ISV Presence och bara https-adresser", () => {
    const media = { productGallery: [{ url: "http://example.com/a.png", caption: "" }, { url: "https://example.com/b.png", caption: "Översikt" }], demoVideoUrl: "https://youtu.be/abcdefghijk" };
    expect(isvCardMedia({ ...media, hasPresence: true })).toEqual({ image: { url: "https://example.com/b.png", caption: "Översikt" }, imageCount: 1, hasVideo: true });
    expect(isvCardMedia({ ...media, hasPresence: false })).toEqual({ imageCount: 0, hasVideo: false });
    expect(isvCardMedia({ hasPresence: true, demoVideoUrl: "javascript:alert(1)" })).toEqual({ image: undefined, imageCount: 0, hasVideo: false });
  });
});
