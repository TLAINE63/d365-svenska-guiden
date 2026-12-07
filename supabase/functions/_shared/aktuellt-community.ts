// LinkedIn-konton som d365.se följer och återger som korta redaktionella notiser under Aktuellt.
// Ett inlägg känns igen på sin adress (/posts/<konto>_...), aldrig på fritext, så inget gissas.

export interface FollowedLinkedInSource {
  /** Kontots namn i LinkedIn-adressen, delen före understrecket i /posts/<konto>_... */
  handle: string;
  /** Namnet som visas för besökare. */
  name: string;
}

export const FOLLOWED_LINKEDIN_SOURCES: readonly FollowedLinkedInSource[] = [
  { handle: "microsoft-dynamics-365-community", name: "Microsoft Dynamics 365 Community" },
];

function linkedInUrl(raw: string | null | undefined): URL | null {
  try {
    const url = new URL(String(raw ?? "").trim());
    const host = url.hostname.toLowerCase();
    return url.protocol === "https:" && (host === "linkedin.com" || host.endsWith(".linkedin.com")) ? url : null;
  } catch { return null; }
}

/** Tar bort delningsspårning (utm, rcm) från LinkedIn-länkar. Andra adresser lämnas orörda. */
export function cleanLinkedInSourceUrl(raw: string): string {
  const url = linkedInUrl(raw);
  if (!url) return raw.trim();
  url.search = "";
  url.hash = "";
  return url.toString();
}

/** Det följda kontot som har publicerat inlägget, annars null. */
export function followedLinkedInSource(sourceUrl: string | null | undefined): FollowedLinkedInSource | null {
  const url = linkedInUrl(sourceUrl);
  if (!url) return null;
  const post = url.pathname.toLowerCase().match(/^\/posts\/([^/]+)/)?.[1] ?? "";
  return FOLLOWED_LINKEDIN_SOURCES.find((s) => post.startsWith(`${s.handle}_`)) ?? null;
}

export const communitySourceName = (source: FollowedLinkedInSource) => `${source.name} på LinkedIn`;

export function isCommunityLinkedInPost(article: { source_url?: string | null }): boolean {
  return !!followedLinkedInSource(article.source_url);
}

/** Högst så många community-notiser visas i sektionen. */
export const COMMUNITY_SECTION_MAX = 3;

/** De senaste publicerade community-notiserna, nyast först. */
export function latestCommunityPosts<T extends { source_url?: string | null; published_at?: string | null }>(
  items: T[],
  limit: number = COMMUNITY_SECTION_MAX,
): T[] {
  return items
    .filter(isCommunityLinkedInPost)
    .sort((a, b) => String(b.published_at ?? "").localeCompare(String(a.published_at ?? "")))
    .slice(0, limit);
}
