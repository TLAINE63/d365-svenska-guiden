import { describe, expect, it } from "vitest";
import assignments from "../industryImageAssignments.json";
import { industryImageFor } from "../industryImageLibrary";

describe("Branschbilder per partner", () => {
  it("ger varje Premiumpartner en egen bild för samma bransch", () => {
    for (const [industry, partners] of Object.entries(assignments as Record<string, string[]>)) {
      const images = partners.map((p) => industryImageFor(p, industry));
      expect(images.every(Boolean), industry).toBe(true);
      expect(new Set(images).size, industry).toBe(partners.length);
    }
  });
});
