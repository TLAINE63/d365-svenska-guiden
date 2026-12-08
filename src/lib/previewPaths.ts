/** Förhandsvisningar som hålls utanför indexering, mätning och formulärflöden (utan DOM: läses även av bygget). Tom sedan Branschsidor 2027 publicerades 2026-12-08. */
export const ISOLATED_PREVIEW_PATHS: string[] = [];

export function isIsolatedPreviewPath(pathname: string): boolean {
  const p = pathname.endsWith("/") ? pathname : `${pathname}/`;
  return ISOLATED_PREVIEW_PATHS.includes(p);
}
