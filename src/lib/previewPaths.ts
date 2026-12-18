/** Förhandsvisningar som hålls utanför indexering, mätning och formulärflöden (utan DOM: läses även av bygget). */
export const ISOLATED_PREVIEW_PATHS: string[] = ["/forhandsvisning/min-d365-plan/", "/forhandsvisning/isv-design/", "/forhandsvisning/tidsresan/"];

export function isIsolatedPreviewPath(pathname: string): boolean {
  const p = pathname.endsWith("/") ? pathname : `${pathname}/`;
  return ISOLATED_PREVIEW_PATHS.includes(p);
}

/** Kommersiella kampanjsidor (personliga ISV Presence-erbjudanden): hålls utanför ordinarie besöksstatistik och köparsignaler, men formulär fungerar. Kampanjens egna steg räknas på erbjudandet. */
export const CAMPAIGN_PATH_PREFIXES: string[] = ["/isv-erbjudande/"];
export function isCampaignPath(pathname: string): boolean {
  const p = pathname.endsWith("/") ? pathname : `${pathname}/`;
  return CAMPAIGN_PATH_PREFIXES.some((prefix) => p.startsWith(prefix));
}
