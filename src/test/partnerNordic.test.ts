import { describe, expect, it } from "vitest";
import { mergeEnglishI18n, sanitizeEnglishTexts, sanitizeNordicOffices, sanitizePublishChoice } from "@/lib/partnerNordic";

describe("partnerns nordiska uppgifter i profileringslänken", () => {
  it("lämnar frågan om d365guide.com obesvarad tills partnern själv valt ja eller nej", () => {
    expect(sanitizePublishChoice(undefined)).toBeNull();
    expect(sanitizePublishChoice("true")).toBeNull();
    expect(sanitizePublishChoice(true)).toBe(true);
    expect(sanitizePublishChoice(false)).toBe(false);
  });

  it("sparar kontor per land och bara för Norge, Danmark och Finland", () => {
    expect(sanitizeNordicOffices({ no: "Oslo, Bergen , oslo", dk: ["Köpenhamn", ""], se: "Stockholm", fi: 7 })).toEqual({
      no: ["Oslo", "Bergen"],
      dk: ["Köpenhamn"],
      fi: [],
    });
  });

  it("märker en engelsk text som AI-förslag bara när fältet har text", () => {
    expect(sanitizeEnglishTexts({ description: " We implement Business Central. ", positioning_statement: " ", ai_generated: ["description", "positioning_statement", "other"] })).toEqual({
      description: "We implement Business Central.",
      ai_generated: ["description"],
    });
  });

  it("byter bara den engelska delen och tar bort den när partnern tömt fälten", () => {
    const stored = { sv: { description: "Svensk text" }, en: { description: "Old" } };
    expect(mergeEnglishI18n(stored, { description: "New" })).toEqual({ sv: { description: "Svensk text" }, en: { description: "New" } });
    expect(mergeEnglishI18n(stored, {})).toEqual({ sv: { description: "Svensk text" } });
  });
});
