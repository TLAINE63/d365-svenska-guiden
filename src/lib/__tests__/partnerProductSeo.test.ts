import { describe, it, expect } from "vitest";
import { productPageSeo, isOwnProductPage, INDEXABLE_PRODUCT_PATHS } from "@/lib/partnerProductSeo";

const vivicta = (crm: Record<string, unknown>) => ({ slug: "vivicta", name: "Vivicta", product_filters: { crm, bc: { industries: ["Transport & Logistik"] } } });

describe("produktadressernas sökstatus", () => {
  it("har elva egna sökbara produktsidor", () => {
    expect(INDEXABLE_PRODUCT_PATHS).toHaveLength(11);
    expect(INDEXABLE_PRODUCT_PATHS).toContain("/partner/fellowmind/business-central/");
  });
  it("låter övriga produktadresser följa huvudprofilen", () => {
    expect(isOwnProductPage("bisqo", "business-central")).toBe(false);
    expect(productPageSeo({ slug: "columbus", name: "Columbus" }, "crm")).toBeNull();
    expect(productPageSeo({ slug: "fellowmind", name: "Fellowmind" }, undefined)).toBeNull();
  });
});

describe("produktsidans titel och beskrivning följer partnerns egna uppgifter", () => {
  it("bygger beskrivningen ur produktområdets registrerade branscher", () => {
    const seo = productPageSeo(vivicta({ industries: ["Offentlig sektor", "Tillverkningsindustri"], customerExamples: ["Kund A"] }), "crm");
    expect(seo?.title).toBe("Vivicta: Dynamics 365 CRM-partner");
    expect(seo?.description).toBe("Vivicta som Dynamics 365 CRM-partner med fokus på Offentlig sektor och Tillverkningsindustri. Se kunder, leveransmodell och kontaktväg.");
  });
  it("ändras när partnern byter fokusbransch", () => {
    const seo = productPageSeo(vivicta({ industries: ["Finans & Försäkring"] }), "crm");
    expect(seo?.description).toContain("med fokus på Finans & Försäkring.");
    expect(seo?.description).not.toContain("Offentlig sektor");
  });
  it("lånar inte branscher från ett annat produktområde och nämner inga kunder som saknas", () => {
    const seo = productPageSeo(vivicta({}), "crm");
    expect(seo?.description).toBe("Vivicta som Dynamics 365 CRM-partner. Se leveransmodell, målgrupp och kontaktväg.");
  });
  it("håller beskrivningen inom 155 tecken och skriver namnet utan bolagsform", () => {
    const seo = productPageSeo(vivicta({ industries: ["Livsmedel & Processindustri", "Bygg, Entreprenad & Installation", "Medlemsorganisationer"], customerExamples: ["A"] }), "crm");
    expect(seo!.description.length).toBeLessThanOrEqual(155);
    expect(productPageSeo({ slug: "columbus", name: "Columbus Sweden AB", product_filters: { fsc: {} } }, "finance-supply-chain")?.title).toBe("Columbus Sweden: Dynamics 365 F&SCM-partner");
    expect(seo!.description).toContain("Livsmedel & Processindustri");
  });
  it("ger ingen egen sökbar sida när partnern har tagit bort produktområdet", () => {
    expect(productPageSeo({ slug: "columbus", name: "Columbus Sweden AB", product_filters: { bc: {} } }, "finance-supply-chain")).toBeNull();
  });
});
