import { describe, it, expect } from "vitest";
import { BLOG_ARTICLES } from "@/data/blogArticles";
import snapshot from "../../supabase/functions/_shared/codedArticles.json";

const load = () => import("../../supabase/functions/_shared/articleExport.ts");
const now = new Date("2026-12-03T00:30:00Z");
const db = (over: Record<string, unknown>) => ({
  slug: "nyhet-ett", title: "Nyhet ett", description: "Kort ingress.", body_html: null,
  content_type: "aktuellt", is_published: true, published_at: "2026-11-20T10:00:00Z", ...over,
});

describe("CRM-export: artiklar.csv", () => {
  it("har kolumnerna i överenskommen ordning", async () => {
    const { ARTICLE_COLUMNS } = await load();
    expect(ARTICLE_COLUMNS.join(",")).toBe("published_at,site,title,url,author,type,summary");
  });

  it("ögonblicksbilden av kodade artiklar stämmer med sajtens artiklar", () => {
    expect(snapshot).toEqual(BLOG_ARTICLES.map((a) => ({ slug: a.slug, title: a.title, summary: a.summary, publishedAt: a.publishedAt, author: a.author.name })));
  });

  it("tar bara med publicerade texter de senaste 12 månaderna, nyast först", async () => {
    const { buildArticleRows } = await load();
    const rows = buildArticleRows(
      [
        { slug: "ny", title: "Ny artikel", summary: "S.", publishedAt: "2026-11-01", author: "Thomas Laine" },
        { slug: "gammal", title: "Gammal", summary: "S.", publishedAt: "2025-11-30", author: "Thomas Laine" },
        { slug: "framtid", title: "Schemalagd", summary: "S.", publishedAt: "2026-12-24", author: "Thomas Laine" },
      ],
      [
        db({}),
        db({ slug: "utkast", is_published: false }),
        db({ slug: "schemalagd", published_at: "2026-12-10T10:00:00Z" }),
        db({ slug: "utan-datum", published_at: null }),
        db({ slug: "bara-lank", content_type: "artikel" }),
        db({ slug: "word", content_type: "artikel", body_html: "<p>Text</p>", published_at: "2026-10-26T14:00:00Z" }),
      ],
      now,
    );
    expect(rows.map((r) => [r.published_at, r.url, r.type, r.author])).toEqual([
      ["2026-11-20", "https://d365.se/aktuellt/nyhet-ett/", "nyhet", "d365.se-redaktionen"],
      ["2026-11-01", "https://d365.se/artiklar/ny/", "artikel", "Thomas Laine"],
      ["2026-10-26", "https://d365.se/artiklar/word/", "artikel", "Thomas Laine"],
    ]);
  });

  it("låter den kodade artikeln vinna när adressen är densamma", async () => {
    const { buildArticleRows } = await load();
    const rows = buildArticleRows(
      [{ slug: "samma", title: "Kodad", summary: "S.", publishedAt: "2026-11-01", author: "" }],
      [db({ slug: "samma", content_type: "artikel", body_html: "<p>x</p>", title: "Uppladdad" })],
      now,
    );
    expect(rows).toHaveLength(1);
    expect(rows[0].title).toBe("Kodad");
    expect(rows[0].author).toBe("");
  });

  it("anger datum i svensk tid", async () => {
    const { buildArticleRows } = await load();
    expect(buildArticleRows([], [db({ published_at: "2026-11-30T23:44:46Z" })], now)[0].published_at).toBe("2026-12-01");
  });

  it("kapar sammanfattningen vid hel mening, högst 300 tecken och utan HTML", async () => {
    const { clipSummary, buildArticleRows } = await load();
    const long = `Första meningen är kort. ${"Andra meningen är mycket lång ".repeat(12)}och tar aldrig slut.`;
    expect(clipSummary(long)).toBe("Första meningen är kort.");
    expect(clipSummary("<p>Rad ett.</p>\n<p>Rad &amp; två.</p>")).toBe("Rad ett. Rad & två.");
    expect(clipSummary("ord ".repeat(200)).length).toBeLessThanOrEqual(300);
    const row = buildArticleRows([], [db({ content_type: "artikel", description: null, body_html: `<h2>Rubrik.</h2><p>${"Lång text ".repeat(60)}</p>` })], now)[0];
    expect(row.summary).toBe("Rubrik.");
  });
});
