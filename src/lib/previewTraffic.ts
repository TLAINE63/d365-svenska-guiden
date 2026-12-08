import { isCampaignPath, isIsolatedPreviewPath } from "@/lib/previewPaths";
/** Sidor som inte ska in i ordinarie mätning: förhandsvisningar och kommersiella kampanjsidor. */
const unmeasured = (pathname: string) => isIsolatedPreviewPath(pathname) || isCampaignPath(pathname);
/**
 * Isolerade förhandsvisningar: mätning och formulär är avstängda medan fliken står på en
 * förhandsvisning. Spärren följer adressen, inte fliken: när besökaren går vidare till en
 * vanlig sida laddas sidan om (App.tsx) så att ordinarie mätning startar som vid ett vanligt besök.
 */
const LEGACY_KEY = "d365_preview_test";
export { ISOLATED_PREVIEW_PATHS, isIsolatedPreviewPath, isCampaignPath } from "@/lib/previewPaths";

/** Hur sidan laddades. Mätskripten startas eller stoppas vid sidladdning, så läget gäller tills nästa laddning. */
let loadedInPreview: boolean | null = null;
function loadState(): boolean {
  if (loadedInPreview === null) {
    loadedInPreview = unmeasured(window.location.pathname);
    // Äldre versioner markerade hela fliken som omätt; den markeringen ska inte leva kvar.
    try { window.sessionStorage.removeItem(LEGACY_KEY); } catch { /* lagring kan vara avstängd */ }
  }
  return loadedInPreview;
}

/** Sant på en förhandsvisning, och i ögonblicket mellan förhandsvisningen och omladdningen av nästa sida. */
export function isPreviewTraffic(): boolean {
  if (typeof window === "undefined") return false;
  const loaded = loadState();
  return loaded || unmeasured(window.location.pathname);
}

/** Sant när fliken gått mellan förhandsvisning och vanlig sida utan sidladdning: då ska sidan laddas om. */
export function previewBoundaryCrossed(): boolean {
  if (typeof window === "undefined") return false;
  return loadState() !== unmeasured(window.location.pathname);
}

/** Endast för tester: nollställer hur sidan anses ha laddats. */
export function resetPreviewLoadState(): void { loadedInPreview = null; }

/** Stoppar den uppskjutna Google-laddningen bara i förhandsvisningens flik. */
export function isolatePreviewScripts(): void {
  if (!isPreviewTraffic()) return;
  const state = window as unknown as Record<string, unknown>;
  for (const id of ["G-BBC4N0F9W9", "G-1NG1Y3VZM3", "AW-17947547907"]) state[`ga-disable-${id}`] = true;
  state.gtag = () => undefined;
  const append = document.head.appendChild.bind(document.head);
  document.head.appendChild = <T extends Node>(node: T): T => {
    if (node instanceof HTMLScriptElement && /googletagmanager\.com\/(gtag\/js|gtm\.js)/.test(node.src)) return node;
    return append(node);
  };
}
