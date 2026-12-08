import { STANDARD_INDUSTRIES } from "../data/standardIndustries";

/** Förhandsvisningar som hålls utanför indexering, mätning och formulärflöden (utan DOM: läses även av bygget). */
export const ISOLATED_PREVIEW_PATHS: string[] = [
  "/forhandsvisning/bransch-livsmedel/",
  "/forhandsvisning/branscher/",
  ...STANDARD_INDUSTRIES.map((i) => `/forhandsvisning/bransch/${i.slug}/`),
];

export function isIsolatedPreviewPath(pathname: string): boolean {
  const p = pathname.endsWith("/") ? pathname : `${pathname}/`;
  return ISOLATED_PREVIEW_PATHS.includes(p);
}
