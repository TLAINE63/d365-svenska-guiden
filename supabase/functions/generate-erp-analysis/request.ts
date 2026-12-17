// Gränser för vad den öppna behovsanalysen får skicka vidare till AI-tjänsten.
// Funktionen är avsiktligt öppen för besökare utan inloggning, så indata hålls
// till behovsanalysens egen form och storlek för att den inte ska kunna
// användas som en allmän AI-tjänst på sajtens bekostnad.

export const MAX_BODY_CHARS = 60_000;
export const MAX_SUMMARY_CHARS = 40_000;
export const MAX_RECOMMENDATION_CHARS = 8_000;
export const MAX_NAME_CHARS = 200;

export interface ErpAnalysisRequest {
  companyName: string;
  contactName: string;
  summary: Record<string, unknown>;
  recommendation: Record<string, unknown>;
}

export type ParseResult =
  | { ok: true; value: ErpAnalysisRequest }
  | { ok: false; status: 400 | 413; error: string };

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

const cleanName = (v: unknown): string =>
  typeof v === "string" ? v.replace(/[\r\n`]+/g, " ").trim().slice(0, MAX_NAME_CHARS) : "";

export function parseErpAnalysisRequest(raw: string): ParseResult {
  if (raw.length > MAX_BODY_CHARS) return { ok: false, status: 413, error: "Request too large" };

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return { ok: false, status: 400, error: "Invalid JSON" };
  }
  if (!isPlainObject(body)) return { ok: false, status: 400, error: "Invalid request" };

  const { summary, recommendation } = body;
  if (!isPlainObject(summary) || !isPlainObject(recommendation)) {
    return { ok: false, status: 400, error: "summary and recommendation required" };
  }
  const product = recommendation.product;
  if (typeof product !== "string" || !product.trim() || product.length > 200) {
    return { ok: false, status: 400, error: "recommendation.product required" };
  }
  if (!Array.isArray(recommendation.reasons) || recommendation.reasons.length > 20) {
    return { ok: false, status: 400, error: "recommendation.reasons required" };
  }
  if (JSON.stringify(summary).length > MAX_SUMMARY_CHARS) {
    return { ok: false, status: 413, error: "summary too large" };
  }
  if (JSON.stringify(recommendation).length > MAX_RECOMMENDATION_CHARS) {
    return { ok: false, status: 413, error: "recommendation too large" };
  }

  return {
    ok: true,
    value: {
      companyName: cleanName(body.companyName),
      contactName: cleanName(body.contactName),
      summary,
      recommendation,
    },
  };
}
