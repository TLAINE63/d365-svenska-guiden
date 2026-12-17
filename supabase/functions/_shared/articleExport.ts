// artiklar.csv till CRM-paketet: publicerade artiklar och nyheter de senaste 12 månaderna.
// Ren logik utan databas, så reglerna kan testas. Datum och författare hämtas bara där sajten visar dem;
// sidor utan eget publiceringsdatum (fördjupningar, guider) tas inte med i stället för att få påhittade datum.

export const ARTICLE_COLUMNS = ["published_at", "site", "title", "url", "author", "type", "summary"];
export const ARTICLE_SITE = "d365.se";
const ORIGIN = "https://d365.se";

/** Samma författare som artikelsidan visar för Word-artiklar från redaktionen. */
export const EDITOR_ARTICLE_AUTHOR_NAME = "Thomas Laine";
/** Aktuellt-sidorna anger redaktionen som avsändare, ingen person. */
export const AKTUELLT_AUTHOR_NAME = "d365.se-redaktionen";

export interface CodedArticle { slug: string; title: string; summary: string; publishedAt: string; author: string }
export interface DbArticle {
  slug: string | null; title: string | null; description: string | null; body_html: string | null;
  content_type: string | null; is_published: boolean | null; published_at: string | null;
}
export interface ArticleRow { published_at: string; site: string; title: string; url: string; author: string; type: string; summary: string }

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

export function plainText(html: string): string {
  return html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e: string) => {
      if (e[0] === "#") {
        const code = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
        return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : " ";
      }
      return ENTITIES[e.toLowerCase()] ?? m;
    })
    .replace(/\s+/g, " ")
    .trim();
}

/** Högst 300 tecken utan HTML. Längre text kapas vid sista hela meningen, annars vid sista hela ordet. */
export function clipSummary(raw: string, max = 300): string {
  const text = plainText(raw);
  if (text.length <= max) return text;
  const head = text.slice(0, max);
  let end = -1;
  for (const m of head.matchAll(/[.!?…]["”')\]]?(?=\s)/g)) end = m.index! + m[0].length;
  if (end > 0) return head.slice(0, end);
  const word = head.lastIndexOf(" ");
  return (word > 0 ? head.slice(0, word) : head).trim();
}

/** Datum ÅÅÅÅ-MM-DD i svensk tid. Rena datum lämnas orörda. */
export function swedishDate(value: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const t = new Date(value);
  if (Number.isNaN(t.getTime())) return "";
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Stockholm", year: "numeric", month: "2-digit", day: "2-digit" }).format(t);
}

const SLUG = /^[a-z0-9][a-z0-9-]*$/;

/** `all` tar med hela historiken (CRM-paketet); annars de senaste 12 månaderna. */
export function buildArticleRows(coded: CodedArticle[], db: DbArticle[], now = new Date(), all = false): ArticleRow[] {
  const today = swedishDate(now.toISOString());
  const from = new Date(now);
  from.setUTCFullYear(from.getUTCFullYear() - 1);
  const fromDay = swedishDate(from.toISOString());
  const inWindow = (day: string) => day !== "" && (all || day >= fromDay) && day <= today;

  const rows: ArticleRow[] = [];
  const seen = new Set<string>();
  const add = (day: string, path: string, title: string, author: string, type: string, summary: string) => {
    const url = `${ORIGIN}${path}`;
    if (!inWindow(day) || !title.trim() || seen.has(url)) return;
    seen.add(url);
    rows.push({ published_at: day, site: ARTICLE_SITE, title: title.trim(), url, author, type, summary: clipSummary(summary) });
  };

  // Kodade artiklar först: de vinner när en uppladdad artikel har samma adress.
  for (const a of coded) {
    if (SLUG.test(a.slug)) add(swedishDate(a.publishedAt), `/artiklar/${a.slug}/`, a.title, a.author.trim(), "artikel", a.summary);
  }
  for (const r of db) {
    if (r.is_published !== true || !r.published_at || !r.slug || !SLUG.test(r.slug) || !r.title) continue;
    if (new Date(r.published_at).getTime() > now.getTime()) continue;
    const day = swedishDate(r.published_at);
    if (r.content_type === "aktuellt") {
      add(day, `/aktuellt/${r.slug}/`, r.title, AKTUELLT_AUTHOR_NAME, "nyhet", r.description || "");
    } else if (r.content_type === "artikel" && r.body_html && r.body_html.trim()) {
      // Bara artiklar med egen text på sajten. Rader som enbart länkar vidare har ingen egen sida.
      add(day, `/artiklar/${r.slug}/`, r.title, EDITOR_ARTICLE_AUTHOR_NAME, "artikel", r.description?.trim() || r.body_html);
    }
  }
  return rows.sort((a, b) => (a.published_at < b.published_at ? 1 : a.published_at > b.published_at ? -1 : a.url.localeCompare(b.url)));
}
