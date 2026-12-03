// Intern trafik (köpresan Del C): en webbläsare som har loggat in som admin eller redaktör märks med en
// förstapartskaka i 365 dagar. Sidvisningar därifrån sparas som vanligt men räknas inte i köparstatistiken.
const COOKIE = "d365_internal";

export function markInternalBrowser(): void {
  if (typeof document === "undefined") return;
  try {
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${COOKIE}=1; Max-Age=${365 * 24 * 3600}; Path=/; SameSite=Lax${secure}`;
  } catch { /* kakor kan vara blockerade */ }
}

export function isInternalBrowser(): boolean {
  if (typeof document === "undefined") return false;
  try {
    if (document.cookie.split(";").some((c) => c.trim() === `${COOKIE}=1`)) return true;
    // Inloggad i den här fliken men kakan kunde inte sättas.
    return !!(window.sessionStorage.getItem("admin_token") || window.sessionStorage.getItem("editor_token"));
  } catch { return false; }
}
