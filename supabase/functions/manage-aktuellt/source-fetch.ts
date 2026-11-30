import { safeFetch } from "../_shared/safe-fetch.ts";

const SOURCE_HOSTS = ["microsoft.com", "dynamics.com", "azure.com", "office.com", "cloud.microsoft", "linkedin.com", "github.com", "youtube.com"];

export function isAllowedSourceUrl(raw: string): boolean {
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:" || url.username || url.password || (url.port && url.port !== "443")) return false;
    const host = url.hostname.toLowerCase();
    return host === "lnkd.in" || SOURCE_HOSTS.some((domain) => host === domain || host.endsWith("." + domain));
  } catch { return false; }
}

/** Validate the publisher on every hop, in addition to safeFetch's public-network checks. */
export async function fetchAktuelltSource(raw: string, init: RequestInit = {}): Promise<Response> {
  let current = raw;
  for (let hop = 0; hop <= 5; hop++) {
    if (!isAllowedSourceUrl(current)) throw new Error("Källans adress stöds inte. Fyll i rubrik och ingress manuellt.");
    const response = await safeFetch(current, init, 0, false);
    const location = response.headers.get("location");
    if (response.status >= 300 && response.status < 400 && location) {
      await response.body?.cancel();
      current = new URL(location, current).toString();
      continue;
    }
    return response;
  }
  throw new Error("För många omdirigeringar");
}