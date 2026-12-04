// Session tokens issued to signed-in editors carry the user's id (sub).
// A signature alone only proves the role held when the token was issued,
// so the role is looked up again on every request.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** True when the roles the user holds now still cover the role in the token. */
export function roleStillGranted(claimedRole: unknown, currentRoles: string[]): boolean {
  if (claimedRole === "admin") return currentRoles.includes("admin");
  if (claimedRole === "editor") return currentRoles.includes("editor") || currentRoles.includes("admin");
  return false;
}

/**
 * Tokens without a user id (the shared admin password login) have no role
 * record to check and pass. Tokens with one must still hold the role;
 * a failed lookup denies access.
 */
export async function sessionRoleIsCurrent(payload: { sub?: unknown; role?: unknown }, requireUser = false): Promise<boolean> {
  if (payload.sub === undefined || payload.sub === null) return !requireUser;
  if (typeof payload.sub !== "string" || !UUID.test(payload.sub)) return false;
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) return false;
  try {
    const res = await fetch(`${url}/rest/v1/user_roles?select=role&user_id=eq.${payload.sub}`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
    });
    if (!res.ok) {
      await res.body?.cancel();
      return false;
    }
    const rows = (await res.json()) as { role: string }[];
    return roleStillGranted(payload.role, rows.map((r) => r.role));
  } catch {
    return false;
  }
}
