// Intern markering: ett signerat bevis på att webbläsaren har varit inloggad som admin eller redaktör.
// Mätfunktionerna litar bara på detta bevis (eller admins IP-lista), aldrig på ett värde som webbläsaren själv hittar på.

const DAYS = 365;

async function hmacHex(text: string): Promise<string> {
  const secret = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  if (!secret) throw new Error("missing secret");
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(`internal-marker:${secret}`), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(text));
  return Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Ny markering som gäller i 365 dagar. Innehåller ingen uppgift om vem som loggade in. */
export async function issueInternalMarker(now = Date.now()): Promise<string> {
  const exp = Math.floor(now / 1000) + DAYS * 86400;
  return `v1.${exp}.${await hmacHex(`v1.${exp}`)}`;
}

/** True bara för en äkta, ej utgången markering. Allt annat (true, "1", påhittad text) ger false. */
export async function internalMarkerOk(value: unknown, now = Date.now()): Promise<boolean> {
  if (typeof value !== "string" || value.length > 120) return false;
  const m = /^v1\.(\d{10})\.([0-9a-f]{64})$/.exec(value);
  if (!m || Number(m[1]) * 1000 < now) return false;
  try {
    const expected = await hmacHex(`v1.${m[1]}`);
    let diff = 0;
    for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ m[2].charCodeAt(i);
    return diff === 0;
  } catch {
    return false;
  }
}
