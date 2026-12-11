/** The published index is the single source for submissions and IndexNow. */
export const SITEMAP_URL = "https://d365.se/sitemap.xml";

export async function fetchSitemapUrls(fetcher: typeof fetch = fetch): Promise<string[]> {
  const indexRes = await fetcher(SITEMAP_URL);
  if (!indexRes.ok) throw new Error(`Sitemap index returned ${indexRes.status}`);
  const indexXml = await indexRes.text();
  const children = [...indexXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
  const urls = new Set<string>();
  for (const child of children) {
    const response = await fetcher(child);
    if (!response.ok) throw new Error(`Child sitemap returned ${response.status}: ${child}`);
    const xml = await response.text();
    for (const match of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) urls.add(match[1].trim());
  }
  if (!urls.size) throw new Error("Published sitemap contains no URLs");
  return [...urls];
}