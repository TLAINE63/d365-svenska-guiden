import { describe, expect, it } from "vitest";
import { groupSentences } from "../../../supabase/functions/generate-erp-analysis/readability";

describe("läsbarhet i AI-sammanfattningen", () => {
  it("delar upp fyra meningar i två stycken", () => {
    expect(groupSentences("Ett. Två. Tre. Fyra.")).toBe("Ett. Två.\n\nTre. Fyra.");
  });

  it("behåller medvetna styckebyten och sista meningen utan punkt", () => {
    expect(groupSentences("Ett. Två.\n\nTre\nFyra.")).toBe("Ett. Två.\n\nTre\n\nFyra.");
  });
});
