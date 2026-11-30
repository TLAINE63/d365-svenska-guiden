// Partner profiles, personal links and internal pages never appear in the open
// top-page list: individual partner figures must remain private.
const PRIVATE_PATH_PREFIXES = [
  "/partner", "/basic",
  "/admin", "/redaktion", "/partner-update", "/partner-uppdatering", "/partner-events",
  "/partner-performance", "/isv-profil", "/forfragan/svar", "/partnersvar",
  "/avregistrera", "/nyhetsbrev/", "/auth", "/login",
];
export function publicPagePath(raw: string | null): string | null {
  const path = (raw || "").split(/[?#]/)[0];
  if (!path) return null;
  const lower = path.toLowerCase();
  if (PRIVATE_PATH_PREFIXES.some((p) => lower === p || lower.startsWith(p.endsWith("/") ? p : p + "/"))) return null;
  // Token-like segments (long hex, UUID, or long unbroken letter/digit strings) are personal links.
  const tokenLike = (seg: string) =>
    /^[0-9a-f]{20,}$/i.test(seg) ||
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(seg) ||
    (seg.length >= 32 && /\d/.test(seg) && /^[A-Za-z0-9_]+$/.test(seg));
  if (path.split("/").some(tokenLike)) return null;
  return path;
}
