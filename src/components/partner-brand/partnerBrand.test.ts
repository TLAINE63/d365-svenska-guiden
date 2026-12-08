import { describe, expect, it } from "vitest";
import { PB_FALLBACK_COLORS, mixHex, partnerBrandAccent, partnerBrandNewsletterHtml, partnerBrandVars, resolvePartnerBrand, type PartnerBrand } from "./index";
import { partnerBrandFromD365 } from "@/lib/partnerBrandModel";
import { PARTNER_BRAND_THEMES } from "@/data/partnerBrandThemePrototype";

const nab = { id: "p1", slug: "nab-solutions", name: "NAB Solutions AB", logo_url: "https://example.com/storage/v1/object/public/logos/nab.png", logo_dark_bg: false, applications: ["Business Central", "Sales"], is_featured: true, information_status: "verified", information_verified_at: "2026-11-20T10:00:00Z", key_differentiators: ["Egen punkt"], key_differentiators_source: "partner", positioning_statement: "Partnerns egen rubrik" };
const brandOf = (over: Partial<PartnerBrand> = {}): PartnerBrand => ({ ...partnerBrandFromD365(nab, PARTNER_BRAND_THEMES["nab-solutions"]), ...over });

describe("Partner Design System", () => {
  it("färgvariablerna är desamma som originalinledningens", () => {
    expect(partnerBrandVars({ tone: "dark", background: "#0b3b2e", primary: "#00d99e", secondary: "#c5fa46" })).toEqual({
      "--bh-bg": "#0b3b2e", "--bh-fg": "#ffffff", "--bh-a": "#00d99e", "--bh-b": "#c5fa46",
      "--bh-soft": "color-mix(in srgb, #ffffff 80%, #0b3b2e)", "--bh-line": "color-mix(in srgb, #ffffff 26%, #0b3b2e)",
    });
    expect(partnerBrandVars({ tone: "light", background: "#fffdfa", primary: "#008eaa", secondary: "#f9c55f" })["--bh-fg" as never]).toBe("#1f2a33");
    expect(partnerBrandAccent()).toBe("linear-gradient(90deg, var(--bh-a) 0 70%, var(--bh-b) 70% 100%)");
  });

  it("verifiering, Premium och varumärkesdata är separata egenskaper", () => {
    const basicVerified = partnerBrandFromD365({ ...nab, is_featured: false });
    expect(basicVerified.status).toEqual({ verified: true, verifiedAt: "2026-11-20", premium: false });
    expect(basicVerified.colors).toBeNull();
    const premiumUnverified = partnerBrandFromD365({ ...nab, information_status: "compiled", information_verified_at: null }, PARTNER_BRAND_THEMES["nab-solutions"]);
    expect(premiumUnverified.status).toEqual({ verified: false, verifiedAt: null, premium: true });
    expect(premiumUnverified.colors?.background).toBe("#0b3b2e");
  });

  it("utan varumärkesdata används reservdesignen och partnerns egna punkter med partnern som källa", () => {
    const r = resolvePartnerBrand(partnerBrandFromD365(nab));
    expect(r.isFallback).toBe(true);
    expect(r.colors).toEqual(PB_FALLBACK_COLORS);
    expect(r.image).toBeNull();
    expect(r.headline).toBe("Partnerns egen rubrik");
    expect(r.differentiators).toEqual(["Egen punkt"]);
    expect(r.differentiatorsLabel).toBe("Det här särskiljer oss, enligt partnern");
    expect(r.name).toBe("NAB Solutions");
  });

  it("redaktionell text märks som obekräftad och ogiltiga färger ger reservdesignen", () => {
    const r = resolvePartnerBrand(brandOf());
    expect(r.isFallback).toBe(false);
    expect(r.differentiatorsLabel).toMatch(/inte bekräftade av partnern/);
    expect(r.image?.kind).toBe("illustration");
    expect(resolvePartnerBrand(brandOf({ colors: { tone: "dark", background: "javascript:1", primary: "#fff", secondary: "#000" } })).isFallback).toBe(true);
  });

  it("produktområdets och språkets text går före partnerns, och högst tre punkter visas", () => {
    const b = brandOf({ productCopy: { "business-central": { headline: "BC-rubrik", differentiators: ["a", "b", "c", "d"] } }, locales: { en: { displayName: "NAB", copy: { headline: "English headline", differentiators: [] } } } });
    expect(resolvePartnerBrand(b, { product: "business-central" })).toMatchObject({ headline: "BC-rubrik", differentiators: ["a", "b", "c"] });
    expect(resolvePartnerBrand(b, { product: "sales" }).headline).toBe(b.copy.headline);
    expect(resolvePartnerBrand(b, { locale: "en" })).toMatchObject({ headline: "English headline", name: "NAB" });
    expect(resolvePartnerBrand(b, { locale: "fi" }).headline).toBe(b.copy.headline);
  });

  it("andra sajter får hela bildadresser", () => {
    const b = partnerBrandFromD365(nab, PARTNER_BRAND_THEMES["nab-solutions"], { origin: "https://d365.se/" });
    expect(b.image?.url.startsWith("https://d365.se/")).toBe(true);
    expect(b.logo.url).toBe(nab.logo_url);
  });

  it("månadsbrevets block räknar ut färgerna, håller ihop produktnamn och tar bara e-postsäkra bilder och länkar", () => {
    expect(mixHex("#ffffff", "#000000", 80)).toBe("#cccccc");
    const r = resolvePartnerBrand(brandOf());
    const html = partnerBrandNewsletterHtml(r, { profileUrl: "https://d365.se/partner/nab-solutions/", emailImageUrl: "https://d365.se/bild.webp" });
    expect(html).toContain('bgcolor="#0b3b2e"');
    expect(html).toContain(`color:${mixHex("#ffffff", "#0b3b2e", 80)}`);
    expect(html).toContain("Business&nbsp;Central");
    expect(html).not.toContain("color-mix");
    expect(html).not.toContain("bild.webp");
    expect(html).toContain('href="https://d365.se/partner/nab-solutions/"');
    expect(partnerBrandNewsletterHtml(r, { profileUrl: "https://d365.se/x/", emailImageUrl: "https://d365.se/bild.jpg" })).toContain('src="https://d365.se/bild.jpg"');
    expect(partnerBrandNewsletterHtml({ ...r, name: "<b>X</b>" }, { profileUrl: "javascript:alert(1)" })).not.toMatch(/javascript:|<b>X/);
  });
});
