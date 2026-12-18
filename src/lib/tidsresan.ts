import data from "@/data/tidsresan.json";

/** Tidsresan: seriens delar. Status styr allt som är publikt (sida, samlingssida, meny, sajtkarta, llms.txt). */
export type TidsresanStatus = "draft" | "published";

export interface TidsresanPart {
  number: number;
  slug: string;
  /** ÅÅÅÅ-MM-DD */
  publishedAt: string;
  updatedAt: string | null;
  status: TidsresanStatus;
  title: string;
  description: string;
  heading: string;
  lead: string;
}

export const TIDSRESAN_SERIES = data.series;
export const TIDSRESAN_PARTS = data.parts as TidsresanPart[];

/** Publicerade delar, nyast först. Utkast finns aldrig med. */
export function publishedParts(parts: TidsresanPart[] = TIDSRESAN_PARTS): TidsresanPart[] {
  return parts.filter((p) => p.status === "published").sort((a, b) => b.number - a.number);
}

/** Samlingssidans läsordning börjar med del 1 och följer delnumren. */
export function partsInReadingOrder(parts: TidsresanPart[]): TidsresanPart[] {
  return [...parts].sort((a, b) => a.number - b.number);
}

/** Samlingssidan och menylänken finns först när minst en del är publicerad. */
export function isSeriesPublic(parts: TidsresanPart[] = TIDSRESAN_PARTS): boolean {
  return publishedParts(parts).length > 0;
}

/** Delen på en adress. Utkast lämnas bara ut när includeDrafts är sant (förhandsvisning). */
export function partBySlug(slug: string | undefined, includeDrafts = false, parts: TidsresanPart[] = TIDSRESAN_PARTS): TidsresanPart | null {
  const part = parts.find((p) => p.slug === slug);
  if (!part) return null;
  return part.status === "published" || includeDrafts ? part : null;
}

/** Övriga publicerade delar till "Fler delar i serien", i nummerordning. Utkast länkas aldrig. */
export function otherParts(slug: string, parts: TidsresanPart[] = TIDSRESAN_PARTS): TidsresanPart[] {
  return publishedParts(parts).filter((p) => p.slug !== slug).sort((a, b) => a.number - b.number);
}

export const tidsresanPath = (slug?: string) => (slug ? `/tidsresan/${slug}/` : "/tidsresan/");

/** Kortets enda mening: beskrivningens första. */
export function cardSentence(description: string): string {
  const m = description.match(/^.*?[.!?](?=\s|$)/);
  return m ? m[0] : description;
}

/** Intervjuns frågor delas så jämnt som möjligt på två spalter; den extra frågan hamnar till vänster. */
export const leftColumnCount = (questions: number) => Math.ceil(questions / 2);
