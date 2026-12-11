import { describe, expect, it, vi } from "vitest";
import { fetchSitemapUrls, SITEMAP_URL } from "../../../supabase/functions/refresh-sitemaps/sitemap";

describe("published sitemap refresh", () => {
  it("reads sitemap.xml and sends only deduplicated published page URLs", async () => {
    const pages = "https://d365.se/sitemap-pages.xml";
    const partners = "https://d365.se/sitemap-partners.xml";
    const xml: Record<string, string> = {
      ["https://d365.se/sitemap.xml"]: `<sitemapindex><loc>${pages}</loc><loc>${partners}</loc></sitemapindex>`,
      [pages]: "<urlset><loc>https://d365.se/tillagg/</loc><loc>https://d365.se/businesscentral/</loc></urlset>",
      [partners]: "<urlset><loc>https://d365.se/tillagg/</loc><loc>https://d365.se/partner/test/</loc></urlset>",
    };
    const fetcher = vi.fn(async (url: RequestInfo | URL) => new Response(xml[String(url)], { status: xml[String(url)] ? 200 : 404 }));
    expect(SITEMAP_URL).toBe("https://d365.se/sitemap.xml");
    expect(await fetchSitemapUrls(fetcher as typeof fetch)).toEqual([
      "https://d365.se/tillagg/", "https://d365.se/businesscentral/", "https://d365.se/partner/test/",
    ]);
    expect(fetcher.mock.calls.map(([url]) => url)).toEqual([SITEMAP_URL, pages, partners]);
  });

  it("stops instead of announcing an empty or incomplete sitemap", async () => {
    await expect(fetchSitemapUrls(async () => new Response("missing", { status: 404 }))).rejects.toThrow("404");
    await expect(fetchSitemapUrls(async () => new Response("<sitemapindex/>"))).rejects.toThrow("no URLs");
    let calls = 0;
    await expect(fetchSitemapUrls(async () => ++calls === 1
      ? new Response("<sitemapindex><loc>https://d365.se/sitemap-pages.xml</loc></sitemapindex>")
      : new Response("missing", { status: 404 }))).rejects.toThrow("Child sitemap returned 404");
  });
});