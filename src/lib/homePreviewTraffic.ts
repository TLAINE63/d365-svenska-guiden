/** A preview test stays isolated in its tab, including onward clicks to existing tools. */
const KEY = "d365_home_preview_test";
export function isHomePreviewTraffic(): boolean {
  if (typeof window === "undefined") return false;
  const preview = /^\/forhandsvisning\/startsida\/?$/.test(window.location.pathname);
  try {
    if (preview) window.sessionStorage.setItem(KEY, "1");
    return preview || window.sessionStorage.getItem(KEY) === "1";
  } catch { return preview; }
}

/** Stop the existing deferred Google bootstrap only in this preview test tab. */
export function isolateHomePreviewScripts(): void {
  if (!isHomePreviewTraffic()) return;
  const state = window as unknown as Record<string, unknown>;
  for (const id of ["G-BBC4N0F9W9", "G-1NG1Y3VZM3", "AW-17947547907"]) state[`ga-disable-${id}`] = true;
  state.gtag = () => undefined;
  const append = document.head.appendChild.bind(document.head);
  document.head.appendChild = <T extends Node>(node: T): T => {
    if (node instanceof HTMLScriptElement && /googletagmanager\.com\/(gtag\/js|gtm\.js)/.test(node.src)) return node;
    return append(node);
  };
}