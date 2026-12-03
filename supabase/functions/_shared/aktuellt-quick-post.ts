export interface AktuelltQuickPostSource {
  title: string;
  description?: string | null;
  source_name?: string | null;
  source_url?: string | null;
}

/** LinkedIns og:title innehåller ibland författare, gilla-markeringar och kommentarer. */
export function isLinkedInSocialTitle(title: string): boolean {
  const value = title.trim();
  return /\|\s*LinkedIn$/i.test(value)
    || /\|\s*\d+\s+(?:likes?|comments?)\b/i.test(value)
    || /\|\s*Thomas Laine$/i.test(value);
}

/** Ta bort LinkedIns avslutande kommentarsmetadata men behåll inläggets text och vanliga hashtags. */
export function cleanLinkedInQuickText(text: string): string {
  return text.replace(/\r\n?/g, "\n")
    .replace(/\n\n#[^\n]*\|[^\n]*\bLinkedIn\s*$/i, "")
    .replace(/\n\n\|?\s*\d+\s+(?:comments?|kommentarer)[^\n]*\bLinkedIn\s*$/i, "")
    .trim();
}

/** Tomma rader skiljer stycken. Enkla radbyten i LinkedIn-texten hålls ihop i samma stycke. */
export function splitAktuelltParagraphs(text: string | null | undefined): string[] {
  return (text ?? "")
    .replace(/\r\n?/g, "\n")
    .split(/\n\s*\n/)
    .map((block) => block.split("\n").map((line) => line.trim()).filter(Boolean).join(" ").replace(/[ \t]+/g, " ").trim())
    .filter(Boolean);
}

/** Välj inläggets egen öppning som rubrik när LinkedIn bara gett social metadata. */
export function linkedInQuickTitle(title: string, text: string | null | undefined): string {
  const original = title.trim();
  if (!isLinkedInSocialTitle(original)) return original;
  const opening = splitAktuelltParagraphs(text)[0] ?? "";
  const sentences = opening.match(/[^.!?]+[.!?]+|[^.!?]+$/g)?.map((s) => s.trim()).filter(Boolean) ?? [];
  let result = sentences[0] ?? opening;
  if (result.length < 45 && sentences[1] && `${result} ${sentences[1]}`.length <= 110) {
    result = `${result} ${sentences[1]}`;
  }
  return result.trim().slice(0, 110) || original;
}

export function isOwnLinkedInQuickPost(article: AktuelltQuickPostSource): boolean {
  return article.source_name?.trim().toLowerCase() === "lnkd.in"
    || article.source_name?.trim().toLowerCase() === "thomas laine på linkedin"
    || /^Thomas Laine\s*\|/i.test(article.title);
}

export function aktuelltDisplayTitle(article: AktuelltQuickPostSource): string {
  return isOwnLinkedInQuickPost(article)
    ? linkedInQuickTitle(article.title, article.description)
    : article.title;
}

/** Egna inlägg får en kort ingress i stället för att hela texten upprepas i sidhuvudet. */
export function aktuelltLead(article: AktuelltQuickPostSource): string {
  if (!isOwnLinkedInQuickPost(article)) return article.description ?? "";
  const paragraphs = splitAktuelltParagraphs(article.description);
  const first = paragraphs[0] ?? article.description ?? "";
  const title = aktuelltDisplayTitle(article).replace(/\s+/g, " ").trim();
  if (first === title) return paragraphs[1] ?? "";
  if (first.startsWith(title)) return first.slice(title.length).trim();
  return first;
}

/** Undvik att kortets ingress upprepar samma öppning som den automatiska rubriken. */
export function aktuelltCardText(article: AktuelltQuickPostSource): string {
  const description = article.description ?? "";
  if (!isOwnLinkedInQuickPost(article)) return description;
  const paragraphs = splitAktuelltParagraphs(description);
  const title = aktuelltDisplayTitle(article).replace(/\s+/g, " ").trim();
  const remaining = paragraphs.flatMap((paragraph, index) => {
    if (index !== 0) return [paragraph];
    const normalized = paragraph.replace(/\s+/g, " ").trim();
    if (normalized === title || title.startsWith(normalized)) return [];
    if (normalized.startsWith(title)) return [paragraph.slice(title.length).trim()];
    return [paragraph];
  });
  return remaining.slice(0, 2).join(" ") || paragraphs[1] || description;
}

/** Spara en lagom ingress samtidigt som den fulla inläggstexten finns kvar i analysis.what_happened. */
export function quickPostDescription(text: string): string {
  const paragraphs = splitAktuelltParagraphs(text);
  const selected: string[] = [];
  let length = 0;
  for (const paragraph of paragraphs) {
    const nextLength = length + (length ? 1 : 0) + paragraph.length;
    if (selected.length > 0 && (nextLength > 320 || selected.length >= 2)) break;
    selected.push(paragraph.slice(0, 320));
    length = nextLength;
    if (length >= 160) break;
  }
  return selected.join("\n\n").trim() || text.trim().slice(0, 320);
}
