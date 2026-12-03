import { extractYouTubeId } from "./youtube";

/**
 * Delar artikel-HTML vid stycken som bara innehåller en YouTube-länk, så att
 * klippet kan visas som spelare just där redaktören placerat det i Word.
 * En kort etikett i fetstil före länken ("Se hela samtalet på YouTube:") räknas
 * fortfarande som ett eget stycke. Länkar mitt i löpande text lämnas orörda.
 * Ren strängfunktion (SSR-säker).
 */
export type ArticlePart = { type: "html"; html: string } | { type: "video"; id: string; label?: string };

const YT = String.raw`https?:\/\/(?:www\.|m\.)?(?:youtu\.be|youtube\.com)\/[^\s"'<>]+`;
const LABEL = String.raw`(?:<(?:strong|b)[^>]*>[^<]*<\/(?:strong|b)>\s*)?`;
const STANDALONE = new RegExp(
  String.raw`<p[^>]*>\s*${LABEL}(?:<a[^>]*href=["'](${YT})["'][^>]*>((?:(?!<\/a>)[\s\S])*)<\/a>|(${YT}))\s*<\/p>`,
  "gi"
);

const decode = (s: string) => s.replace(/&amp;/g, "&").replace(/&nbsp;/g, "\u00A0");
/** Kanaler och spellistor är inga enskilda videor och ska förbli länkar. */
const NOT_A_VIDEO = /\/(?:@|channel\/|c\/|user\/|playlist)/i;

export function splitArticleVideos(html: string): ArticlePart[] {
  const parts: ArticlePart[] = [];
  let last = 0;
  for (const m of html.matchAll(STANDALONE)) {
    const url = decode(m[1] || m[3] || "");
    if (NOT_A_VIDEO.test(url)) continue;
    const id = extractYouTubeId(url);
    if (!id) continue;
    if (m.index! > last) parts.push({ type: "html", html: html.slice(last, m.index) });
    // Länktexten blir videons titel, utom när den bara är själva adressen.
    const text = decode((m[2] || "").replace(/<[^>]+>/g, "")).trim();
    parts.push(text && !/^https?:\/\//i.test(text) ? { type: "video", id, label: text } : { type: "video", id });
    last = m.index! + m[0].length;
  }
  if (last < html.length) parts.push({ type: "html", html: html.slice(last) });
  return parts;
}
