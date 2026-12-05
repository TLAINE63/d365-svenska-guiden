// Gemensam kontroll av partnerns profileringslänk (partner_invitations).
// En länk som dragits tillbaka (rejected/completed/revoked) eller gått ut ger aldrig åtkomst.

export type InvitationAccess = "ok" | "missing" | "withdrawn" | "expired";

export interface InvitationRow {
  partner_id?: string | null;
  status?: string | null;
  expires_at?: string | null;
}

const WITHDRAWN = new Set(["rejected", "completed", "revoked"]);

export function partnerInvitationAccess(
  inv: InvitationRow | null | undefined,
  opts: { pendingOnlyExpiry?: boolean; requirePartner?: boolean } = {},
  now: Date = new Date(),
): InvitationAccess {
  if (!inv) return "missing";
  if (opts.requirePartner !== false && !inv.partner_id) return "missing";
  const status = typeof inv.status === "string" ? inv.status : "";
  if (WITHDRAWN.has(status)) return "withdrawn";
  // A link already marked expired never regains access, whatever its date says.
  if (status === "expired") return "expired";
  if (opts.pendingOnlyExpiry && status !== "pending") return "ok";
  const expires = inv.expires_at ? new Date(inv.expires_at).getTime() : NaN;
  if (!Number.isFinite(expires) || expires < now.getTime()) return "expired";
  return "ok";
}
