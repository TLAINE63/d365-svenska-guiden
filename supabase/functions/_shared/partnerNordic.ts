// Nordic presence a partner states in its own profile link: the answer about d365guide.com,
// office cities per Nordic country outside Sweden and the partner's own English texts.
// Import-free so the form (src/lib/partnerNordic.ts), the save and the tests share one rule set.

export const NORDIC_OFFICE_COUNTRIES = ["no", "dk", "fi"] as const;
export type NordicOfficeCountry = (typeof NORDIC_OFFICE_COUNTRIES)[number];
export const NORDIC_COUNTRY_LABEL: Record<NordicOfficeCountry, string> = { no: "Norge", dk: "Danmark", fi: "Finland" };

export const ENGLISH_TEXT_FIELDS = ["description", "positioning_statement"] as const;
export type EnglishTextField = (typeof ENGLISH_TEXT_FIELDS)[number];
export const ENGLISH_TEXT_MAX: Record<EnglishTextField, number> = { description: 3000, positioning_statement: 1000 };

export type NordicOffices = Record<NordicOfficeCountry, string[]>;
export type EnglishTexts = Partial<Record<EnglishTextField, string>> & { ai_generated?: EnglishTextField[] };

const MAX_CITIES = 20;
const MAX_CITY_LENGTH = 60;

/** Cities from a comma-separated field or a stored list: trimmed, unique, bounded. */
export function parseCities(input: unknown): string[] {
  const parts = Array.isArray(input) ? input : typeof input === "string" ? input.split(",") : [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of parts) {
    if (typeof part !== "string") continue;
    const city = part.replace(/\s+/g, " ").trim().slice(0, MAX_CITY_LENGTH);
    const key = city.toLowerCase();
    if (!city || seen.has(key)) continue;
    seen.add(key);
    out.push(city);
    if (out.length >= MAX_CITIES) break;
  }
  return out;
}

/** Only the known countries are kept, so a caller can never add other keys. */
export function sanitizeNordicOffices(value: unknown): NordicOffices {
  const src = value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
  return { no: parseCities(src.no), dk: parseCities(src.dk), fi: parseCities(src.fi) };
}

/** The partner's answer. Anything but an explicit yes or no stays unanswered. */
export function sanitizePublishChoice(value: unknown): boolean | null {
  return value === true ? true : value === false ? false : null;
}

/** The partner's English texts. A field is marked AI-generated only while it still has text. */
export function sanitizeEnglishTexts(value: unknown): EnglishTexts {
  const src = value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
  const out: EnglishTexts = {};
  for (const field of ENGLISH_TEXT_FIELDS) {
    const text = typeof src[field] === "string" ? (src[field] as string).trim().slice(0, ENGLISH_TEXT_MAX[field]) : "";
    if (text) out[field] = text;
  }
  const marked = Array.isArray(src.ai_generated) ? src.ai_generated : [];
  const ai = ENGLISH_TEXT_FIELDS.filter((f) => out[f] && marked.includes(f));
  if (ai.length) out.ai_generated = ai;
  return out;
}

/** Stored content_i18n with the English part replaced; other languages are left untouched. */
export function mergeEnglishI18n(existing: unknown, english: EnglishTexts): Record<string, unknown> {
  const base = existing && typeof existing === "object" && !Array.isArray(existing) ? { ...(existing as Record<string, unknown>) } : {};
  if (ENGLISH_TEXT_FIELDS.some((f) => english[f])) base.en = english;
  else delete base.en;
  return base;
}
