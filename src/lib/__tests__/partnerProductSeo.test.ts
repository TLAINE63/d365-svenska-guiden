import { describe, it, expect } from "vitest";
import { productPageSeo, INDEXABLE_PRODUCT_PATHS } from "@/lib/partnerProductSeo";

describe("produktadressernas sökstatus", () => {
  it("har elva egna sökbara produktsidor", () => {
    expect(INDEXABLE_PRODUCT_PATHS).toHaveLength(11);
    expect(INDEXABLE_PRODUCT_PATHS).toContain("/partner/fellowmind/business-central/");
  });
  it("ger egen titel och beskrivning för en godkänd sida", () => {
    expect(productPageSeo("vivicta", "crm")?.title).toBe("Vivicta: Dynamics 365 CRM-partner");
  });
  it("låter övriga produktadresser följa huvudprofilen", () => {
    expect(productPageSeo("bisqo", "business-central")).toBeNull();
    expect(productPageSeo("columbus", "crm")).toBeNull();
    expect(productPageSeo("fellowmind", undefined)).toBeNull();
  });
});
