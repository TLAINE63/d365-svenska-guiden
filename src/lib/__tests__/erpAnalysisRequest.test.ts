import { describe, expect, it } from "vitest";
import {
  MAX_BODY_CHARS,
  MAX_SUMMARY_CHARS,
  parseErpAnalysisRequest,
} from "../../../supabase/functions/generate-erp-analysis/request";

const valid = {
  companyName: "Exempel AB",
  contactName: "Anna",
  summary: { bransch: "Tillverkning" },
  recommendation: { product: "Business Central", reasons: ["Få bolag"] },
};

describe("parseErpAnalysisRequest", () => {
  it("accepts a normal needs analysis", () => {
    const r = parseErpAnalysisRequest(JSON.stringify(valid));
    expect(r.ok).toBe(true);
  });

  it("rejects requests without the needs analysis structure", () => {
    for (const body of [
      "not json",
      JSON.stringify("write me an essay"),
      JSON.stringify({ ...valid, summary: "free text prompt" }),
      JSON.stringify({ ...valid, recommendation: { reasons: [] } }),
      JSON.stringify({ ...valid, recommendation: { product: "BC" } }),
    ]) {
      expect(parseErpAnalysisRequest(body)).toMatchObject({ ok: false, status: 400 });
    }
  });

  it("rejects oversized content", () => {
    const bigSummary = parseErpAnalysisRequest(
      JSON.stringify({ ...valid, summary: { text: "a".repeat(MAX_SUMMARY_CHARS) } }),
    );
    expect(bigSummary).toMatchObject({ ok: false, status: 413 });
    expect(parseErpAnalysisRequest("a".repeat(MAX_BODY_CHARS + 1))).toMatchObject({ ok: false, status: 413 });
  });

  it("shortens names and strips line breaks", () => {
    const r = parseErpAnalysisRequest(JSON.stringify({ ...valid, companyName: `A\nB${"x".repeat(500)}` }));
    expect(r.ok && r.value.companyName.length).toBe(200);
    expect(r.ok && r.value.companyName.startsWith("A B")).toBe(true);
  });
});
