// Redaktionella rubrik- och ingressförslag vid import till Partnernytt (instruktion 1.3, C.1, C.2 och C.4).
// Rena kontroller utan AI: rester från LinkedIn rensas bort och ett förslag får bara publiceras utan
// extra granskning om namn och siffror i rubrik och ingress faktiskt står i källan.

const EMOJI = /[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu;
const SOCIAL = /\b\d+\s*(likes?|comments?|reactions?|gilla-markeringar|kommentarer)\b/i;

/** Sant om rubriken har kvar LinkedIn-uppgifter, hashtags, emojis eller är avklippt. */
export function hasSocialResidue(title: string): boolean {
  const t = String(title ?? "");
  return SOCIAL.test(t) || /\|\s*LinkedIn\b/i.test(t) || /(^|\s)#[\p{L}\d_]+/u.test(t) || EMOJI.test(t) || /(\.\.\.|…)\s*$/.test(t.trim());
}

/** Rensar en importerad rubrik. Blir inget användbart kvar tas första hela meningen i texten; annars tom sträng. */
export function cleanImportedTitle(raw: string, text = ""): string {
  const strip = (s: string) => s.replace(EMOJI, "").replace(/(^|\s)#[\p{L}\d_]+/gu, " ").replace(/\s+/g, " ").trim();
  const parts = strip(String(raw ?? "")).split("|").map((p) => p.trim()).filter((p) => p && !SOCIAL.test(p) && !/^LinkedIn$/i.test(p) && !/ on LinkedIn:?$/i.test(p));
  const candidate = parts.sort((a, b) => b.length - a.length)[0] ?? "";
  const whole = (s: string) => s.length >= 15 && !/(\.\.\.|…)\s*$/.test(s);
  // "Name | 12 likes | LinkedIn" is an author page title: what is left is only the author's name, never a headline.
  const authorPage = /\|\s*LinkedIn\s*$/i.test(String(raw ?? "").trim());
  if (!authorPage && whole(candidate) && candidate.includes(" ")) return candidate.replace(/[.!]+$/, "").slice(0, 200);
  const sentence = strip(String(text ?? "")).match(/^(.{15,110}?)[.!?](\s|$)/)?.[1] ?? "";
  return whole(sentence) ? sentence : "";
}

const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "");

/** Namn (ord med versal mitt i en mening) och siffror i förslaget som inte står i källan eller bland tillåtna namn. */
export function unsupportedTerms(suggestion: string, source: string, allowed: string[] = []): string[] {
  const haystack = norm(`${source} ${allowed.join(" ")}`);
  const missing = new Set<string>();
  for (const sentence of String(suggestion ?? "").split(/(?<=[.!?:])\s+/)) {
    const words = sentence.split(/[\s,;()"”“/]+/).filter(Boolean);
    words.forEach((word, i) => {
      const w = word.replace(/^[^\p{L}\d]+|[^\p{L}\d]+$/gu, "").replace(/[’']s$/i, "");
      if (!w) return;
      const isNumber = /\d/.test(w);
      const isName = i > 0 && /^\p{Lu}/u.test(w) && w.length > 2;
      if (!isNumber && !isName) return;
      const variants = [w, w.replace(/s$/i, "")].map(norm).filter((v) => v.length > 1);
      if (!variants.some((v) => haystack.includes(v))) missing.add(w);
    });
  }
  return [...missing];
}

export interface SuggestionReview { needs_review: boolean; notes: string[] }

/** Avgör om ett förslag måste granskas extra innan det får publiceras. */
export function reviewSuggestion(input: { title: string; ingress: string; source: string; allowed?: string[]; aiSupported?: boolean | null; aiNote?: string | null }): SuggestionReview {
  const notes: string[] = [];
  if (input.aiSupported === null || input.aiSupported === undefined) notes.push("Inget automatiskt förslag kunde tas fram. Skriv rubrik och ingress själv.");
  else if (!input.aiSupported) notes.push(input.aiNote?.trim() || "Källan räcker inte för en säker rubrik.");
  if (input.title.trim().length < 15) notes.push("Rubriken är för kort eller saknas.");
  if (hasSocialResidue(input.title)) notes.push("Rubriken har kvar rester från LinkedIn.");
  if (String(input.source ?? "").trim().length < 200) notes.push("Källtexten är kort, så underlaget är tunt.");
  const missing = unsupportedTerms(`${input.title}. ${input.ingress}`, input.source, input.allowed);
  if (missing.length) notes.push(`Står inte i källan: ${missing.slice(0, 6).join(", ")}.`);
  return { needs_review: notes.length > 0, notes };
}
