import { describe, expect, it } from "vitest";
import { BLOG_ARTICLES } from "@/data/blogArticles";
import { STANDARD_INDUSTRIES } from "@/data/standardIndustries";
import { INDUSTRY_TO_ARTICLE_SLUG } from "@/data/branschguideIndustryMap";

describe("Branschguider", () => {
  it("har en publicerad artikelkoppling för varje standardbransch", () => {
    const missing = STANDARD_INDUSTRIES.filter((industry) => {
      const articleSlug = INDUSTRY_TO_ARTICLE_SLUG[industry.slug];
      return !articleSlug || !BLOG_ARTICLES.some(
        (article) => article.slug === articleSlug && article.category === "Branschguide",
      );
    });

    expect(missing.map((industry) => industry.slug)).toEqual([]);
  });
});
