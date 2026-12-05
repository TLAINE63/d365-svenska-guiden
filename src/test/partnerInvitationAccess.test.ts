import { describe, expect, it } from "vitest";
import { partnerInvitationAccess } from "../../supabase/functions/_shared/partnerInvitation";

const now = new Date("2026-11-30T09:00:00Z");
const future = "2099-12-31T23:59:59Z";
const past = "2026-01-01T00:00:00Z";

describe("partnerInvitationAccess", () => {
  it("allows pending and approved links that have not expired", () => {
    expect(partnerInvitationAccess({ partner_id: "p", status: "pending", expires_at: future }, {}, now)).toBe("ok");
    expect(partnerInvitationAccess({ partner_id: "p", status: "approved", expires_at: future }, {}, now)).toBe("ok");
  });
  it("rejects withdrawn links even when the date is still valid", () => {
    for (const status of ["rejected", "completed", "revoked"]) {
      expect(partnerInvitationAccess({ partner_id: "p", status, expires_at: future }, {}, now)).toBe("withdrawn");
      expect(partnerInvitationAccess({ partner_id: "p", status, expires_at: future }, { pendingOnlyExpiry: true }, now)).toBe("withdrawn");
    }
  });
  it("rejects expired links, and missing expiry dates", () => {
    expect(partnerInvitationAccess({ partner_id: "p", status: "approved", expires_at: past }, {}, now)).toBe("expired");
    expect(partnerInvitationAccess({ partner_id: "p", status: "pending", expires_at: past }, { pendingOnlyExpiry: true }, now)).toBe("expired");
    expect(partnerInvitationAccess({ partner_id: "p", status: "pending", expires_at: null }, {}, now)).toBe("expired");
  });
  it("denies a link marked expired even when only pending links are date-checked", () => {
    expect(partnerInvitationAccess({ partner_id: "p", status: "expired", expires_at: future }, { pendingOnlyExpiry: true }, now)).toBe("expired");
    expect(partnerInvitationAccess({ partner_id: "p", status: "expired", expires_at: future }, {}, now)).toBe("expired");
    expect(partnerInvitationAccess({ partner_id: "p", status: "approved", expires_at: past }, { pendingOnlyExpiry: true }, now)).toBe("ok");
  });
  it("rejects unknown links and links without a partner", () => {
    expect(partnerInvitationAccess(null, {}, now)).toBe("missing");
    expect(partnerInvitationAccess({ partner_id: null, status: "approved", expires_at: future }, {}, now)).toBe("missing");
    expect(partnerInvitationAccess({ partner_id: null, status: "pending", expires_at: future }, { requirePartner: false }, now)).toBe("ok");
  });
});
