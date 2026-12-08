// Intern trafik (köpresan Del C): en webbläsare som har loggat in som admin eller redaktör får en signerad
// markering från servern, sparad i en förstapartskaka i 365 dagar. Sidvisningar därifrån sparas som vanligt
// men räknas inte i köparstatistiken. Servern godtar bara den signerade markeringen, aldrig ett eget "1" eller true.
const COOKIE = "d365_internal";
// Egen nyckel i localStorage: "d365_internal" = 1 där är den äldre, manuella avstängningen av formulärsignaler.
const STORE = "d365_internal_marker";
const MARKER = /^v1\.\d{10}\.[0-9a-f]{64}$/;

function store(marker: string): void {
  try {
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${COOKIE}=${marker}; Max-Age=${365 * 24 * 3600}; Path=/; SameSite=Lax${secure}`;
  } catch { /* kakor kan vara blockerade */ }
  try { window.localStorage.setItem(STORE, marker); } catch { /* lagring kan vara blockerad */ }
}

/** Den signerade markeringen, eller null för en vanlig besökare. */
export function internalMarker(): string | null {
  if (typeof document === "undefined") return null;
  try {
    const cookie = document.cookie.split(";").map((c) => c.trim()).find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1) ?? "";
    if (MARKER.test(cookie)) return cookie;
  } catch { /* kakor kan vara blockerade */ }
  try {
    const saved = window.localStorage.getItem(STORE) ?? "";
    if (MARKER.test(saved)) return saved;
  } catch { /* lagring kan vara blockerad */ }
  return null;
}

let pending: Promise<void> | null = null;

/** Hämtar markeringen med den inloggades session. Utan giltig personalinloggning lämnar servern ingen markering. */
export function markInternalBrowser(staffToken?: string | null): Promise<void> {
  if (typeof document === "undefined" || !staffToken || internalMarker()) return Promise.resolve();
  pending ??= fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/internal-marker`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY, Authorization: `Bearer ${staffToken}` },
    body: "{}",
  })
    .then((res) => (res.ok ? res.json() : null))
    .then((data) => { if (data && typeof data.marker === "string" && MARKER.test(data.marker)) store(data.marker); })
    .catch(() => undefined)
    .finally(() => { pending = null; });
  return pending;
}

export function isInternalBrowser(): boolean {
  return internalMarker() !== null;
}
