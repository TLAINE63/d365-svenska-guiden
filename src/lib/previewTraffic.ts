import { isIsolatedPreviewPath } from "@/lib/previewPaths";
/**
 * Isolerade förhandsvisningar: en flik som öppnat en förhandsvisning mäts inte och
 * skickar inga formulär, inte heller vid klick vidare till befintliga sidor.
 */
const KEY = "d365_preview_test";
export { ISOLATED_PREVIEW_PATHS, isIsolatedPreviewPath } from "@/lib/previewPaths";

export function isPreviewTraffic(): boolean {
  if (typeof window === "undefined") return false;
  const preview = isIsolatedPreviewPath(window.location.pathname);
  try {
    if (preview) window.sessionStorage.setItem(KEY, "1");
    return preview || window.sessionStorage.getItem(KEY) === "1";
  } catch { return preview; }
}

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
