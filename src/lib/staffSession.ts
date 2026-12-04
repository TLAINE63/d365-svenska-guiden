/** Local expiry is only a request guard; the server still verifies signature and role. */
export function getActiveStaffToken(storage: Pick<Storage, "getItem" | "removeItem">, now = Date.now()): string | null {
  for (const prefix of ["admin", "editor"]) {
    try {
      const token = storage.getItem(`${prefix}_token`);
      if (!token) continue;
      const encoded = token.split(".")[1];
      const payload = encoded ? JSON.parse(atob(encoded.replace(/-/g, "+").replace(/_/g, "/"))) : null;
      const storedExpiry = storage.getItem(`${prefix}_token_expiry`);
      const expiry = storedExpiry === null ? Infinity : Number(storedExpiry);
      if (typeof payload?.exp === "number" && Number.isFinite(payload.exp) && payload.exp * 1000 > now && expiry > now) {
        return token;
      }
      storage.removeItem(`${prefix}_token`);
      storage.removeItem(`${prefix}_token_expiry`);
    } catch {
      // Block malformed tokens or unavailable storage without breaking the public page.
    }
  }
  return null;
}