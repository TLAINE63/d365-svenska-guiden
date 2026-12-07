/**
 * d365.se:s gemensamma bildbibliotek för branscher: flera bilder per standardbransch, så att partner
 * med samma fokusbransch inte får samma bild. En ny bild läggs till som
 * src/assets/industry-library/<branschens slug>--<nummer>.jpg.asset.json och kommer med automatiskt.
 * Bilderna är illustrationer och visar inte partner eller kunder.
 */
const files = import.meta.glob("../assets/industry-library/*.asset.json", { eager: true, import: "default" }) as Record<string, { url: string }>;

export const INDUSTRY_IMAGE_LIBRARY: Record<string, string[]> = {};
for (const path of Object.keys(files).sort()) {
  const slug = path.match(/\/([a-z0-9-]+)--\d+\.[a-z]+\.asset\.json$/)?.[1];
  if (slug) (INDUSTRY_IMAGE_LIBRARY[slug] ||= []).push(files[path].url);
}

import assignments from "./industryImageAssignments.json";
import { pickVariant } from "@/lib/premiumProfileView";

/**
 * Partnerns egen bild för en bransch. Partner med ett tilldelat nummer (industryImageAssignments.json,
 * fylls på av scripts/generate-industry-image-assignments.mjs) delar aldrig bild så länge bilderna räcker.
 */
export function industryImageFor(partnerSlug: string, industrySlug: string): string | undefined {
  const variants = INDUSTRY_IMAGE_LIBRARY[industrySlug];
  if (!variants?.length) return undefined;
  const position = ((assignments as Record<string, string[]>)[industrySlug] || []).indexOf(partnerSlug);
  return variants[position >= 0 ? position % variants.length : pickVariant(`${partnerSlug}:${industrySlug}`, variants.length)];
}
