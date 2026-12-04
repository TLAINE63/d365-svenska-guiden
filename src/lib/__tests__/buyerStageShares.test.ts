import { describe, expect, it } from "vitest";
import { buyerStageShares, formatShare } from "../buyerStageShares";

describe("andel sidvisningar per stadium i partnerstatistiken", () => {
  it("räknar andelen bara på stadium 1–7, inte på sidor för partners, navigation eller omärkta sidor", () => {
    const shares = buyerStageShares([
      { stage: "4", count: 60 },
      { stage: "6", count: 40 },
      { stage: "partner", count: 500 },
      { stage: "neutral", count: 900 },
      { stage: "omarkt", count: 50 },
    ]);
    expect(shares.map((s) => s.stage)).toEqual(["1", "2", "3", "4", "5", "6", "7"]);
    expect(shares.find((s) => s.stage === "4")?.percent).toBe(60);
    expect(shares.find((s) => s.stage === "6")?.percent).toBe(40);
    expect(shares.find((s) => s.stage === "1")?.percent).toBe(0);
    expect(shares.find((s) => s.stage === "6")?.name).toBe("Partnerutvärdering");
  });

  it("visar ingenting när inga sidvisningar i stadium 1–7 finns", () => {
    expect(buyerStageShares([])).toEqual([]);
    expect(buyerStageShares([{ stage: "neutral", count: 10 }])).toEqual([]);
  });

  it("skriver små andelar som <1 % i stället för 0 %", () => {
    expect(formatShare(0.4)).toBe("<1\u00A0%");
    expect(formatShare(0)).toBe("0\u00A0%");
    expect(formatShare(39.4)).toBe("39\u00A0%");
  });
});
