/**
 * Mapping between IndustryPage slugs (/branscher/[slug]) and Branschguide
 * article slugs (/artiklar/[slug]). Used for cross-linking between the two
 * to strengthen internal linking and reduce orphan-page risk.
 */
import { INDUSTRY_TO_ARTICLE_SLUG } from "../../supabase/functions/_shared/industryArticleSlugs";
export { INDUSTRY_TO_ARTICLE_SLUG };

export const ARTICLE_TO_INDUSTRY_SLUG: Record<string, string> = Object.fromEntries(
  Object.entries(INDUSTRY_TO_ARTICLE_SLUG).map(([ind, art]) => [art, ind]),
);
