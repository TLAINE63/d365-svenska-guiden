import { describe, expect, it } from "vitest";
import { getAvailableTabs } from "@/components/partner/PartnerProductTabs";
import { productContact, productKeysFromLabel } from "@/lib/partnerContacts";
import { productPageSeo } from "@/lib/partnerProductSeo";
import type { DatabasePartner } from "@/hooks/usePartners";

const base = {
  slug: "fellowmind", name: "Fellowmind", applications: ["Business Central", "Finance", "Supply Chain Management"],
  product_filters: {
    bc: { industries: ["Retail & E-handel"], contactName: "Anna Berg", contactEmail: "anna@example.se" },
    fsc: { industries: ["Tillverkningsindustri"], contactName: "Bo Ek", contactEmail: "bo@example.se" },
  },
};

describe("borttaget produktområde", () => {
  it("ger varken flik, kontaktväg eller branschtext för produkten", () => {
    const removed = { ...base, applications: ["Business Central"], product_filters: { bc: base.product_filters.bc } };
    expect(getAvailableTabs(base as unknown as DatabasePartner)).toEqual(["bc", "fsc"]);
    expect(getAvailableTabs(removed as unknown as DatabasePartner)).toEqual(["bc"]);
    expect(productContact(base, productKeysFromLabel("Finance & Supply Chain Management (F&O)"))?.name).toBe("Bo Ek");
    expect(productContact(removed, productKeysFromLabel("Finance & Supply Chain Management (F&O)"))).toBeNull();
    expect(productPageSeo(base, "finance-supply-chain")?.description).toContain("Tillverkningsindustri");
    expect(productPageSeo(removed, "finance-supply-chain")).toBeNull();
  });

  it("lånar inte kontakt eller branscher från ett annat produktområde", () => {
    expect(productContact(base, productKeysFromLabel("Business Central"))?.name).toBe("Anna Berg");
    expect(productPageSeo(base, "business-central")?.description).not.toContain("Tillverkningsindustri");
  });
});
