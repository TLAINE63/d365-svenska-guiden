import { describe, expect, it } from "vitest";
import { isAllowedNewsletterTestRecipient } from "../../../supabase/functions/_shared/newsletterTestRecipient";

const owner = "thomas.laine@dynamicfactory.se";

describe("newsletter test recipients", () => {
  it("allows Thomas's exact CloudAhead address without a subscription", () => {
    expect(isAllowedNewsletterTestRecipient("thomas.laine@cloudahead.se", owner, false)).toBe(true);
    expect(isAllowedNewsletterTestRecipient(" THOMAS.LAINE@CLOUDAHEAD.SE ", owner, false)).toBe(true);
  });
  it("does not allow other CloudAhead addresses or lookalike addresses", () => {
    expect(isAllowedNewsletterTestRecipient("someone@cloudahead.se", owner, false)).toBe(false);
    expect(isAllowedNewsletterTestRecipient("thomas.laine@cloudahead.se.attacker.com", owner, false)).toBe(false);
  });
  it("preserves existing own-domain and subscriber permissions", () => {
    expect(isAllowedNewsletterTestRecipient(owner, owner, false)).toBe(true);
    expect(isAllowedNewsletterTestRecipient("info@d365.se", owner, false)).toBe(true);
    expect(isAllowedNewsletterTestRecipient("subscriber@example.com", owner, true)).toBe(true);
    expect(isAllowedNewsletterTestRecipient("stranger@example.com", owner, false)).toBe(false);
  });
});