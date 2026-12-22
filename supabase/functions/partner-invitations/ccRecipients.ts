// Copy recipients for agreement mail. A copy may only go to the site's own mail domains or to the
// partner's own domains, so a signed-in editor can never use the send to mail an outside address.
const ADDRESS = /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/;
export const MAX_CC = 5;

/** Normalises the request's cc value. Returns null when it is malformed or too long. */
export function parseCc(cc: unknown): string[] | null {
  if (cc === undefined || cc === null || cc === "") return [];
  const raw = Array.isArray(cc) ? cc : [cc];
  if (raw.some((v) => typeof v !== "string")) return null;
  const list = (raw as string[]).flatMap((v) => v.split(/[;,]/)).map((v) => v.trim().toLowerCase()).filter(Boolean);
  if (list.length > MAX_CC || list.some((v) => v.length > 254 || !ADDRESS.test(v))) return null;
  return [...new Set(list)];
}

/** Splits the copies into those allowed for this send and those left out. */
export function splitCc(list: string[], allowedDomains: Iterable<string>): { allowed: string[]; skipped: string[] } {
  const domains = new Set([...allowedDomains].filter(Boolean));
  const allowed: string[] = [], skipped: string[] = [];
  for (const addr of list) (domains.has(addr.split("@").pop() || "") ? allowed : skipped).push(addr);
  return { allowed, skipped };
}
