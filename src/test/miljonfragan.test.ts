import { describe, expect, it } from "vitest";
import { MF_CATEGORIES, mfNetworkKey, mfSlugify, voteShares } from "@/lib/miljonfragan";

describe("Miljonfrågan", () => {
  it("visar röstfördelningen i hela procent som summerar till 100", () => {
    const { total, shares } = voteShares({ A: 1, B: 1, C: 1, D: 0 });
    expect(total).toBe(3);
    expect(shares.map((s) => s.percent)).toEqual([34, 33, 33, 0]);
    expect(shares.reduce((sum, s) => sum + s.percent, 0)).toBe(100);
  });

  it("räknar andelar per alternativ", () => {
    expect(voteShares({ A: 10, B: 30, C: 40, D: 20 }).shares.map((s) => s.percent)).toEqual([10, 30, 40, 20]);
  });

  it("visar inga andelar utan röster", () => {
    const { total, shares } = voteShares({});
    expect(total).toBe(0);
    expect(shares.map((s) => s.percent)).toEqual([0, 0, 0, 0]);
  });

  it("har de tio redaktionella kategorierna", () => {
    expect(MF_CATEGORIES).toHaveLength(10);
  });

  it("bygger adresser utan svenska tecken", () => {
    expect(mfSlugify("Två partners – samma affärssystem. Vad gör ni först?")).toBe("tva-partners-samma-affarssystem-vad-gor-ni-forst");
  });

  it("sparar bara nätverksdelen av en adress, aldrig hela adressen", () => {
    expect(mfNetworkKey("194.71.12.201")).toBe("194.71.12.0/24");
    expect(mfNetworkKey("2a02:1234:5678:9abc:1:2:3:4")).toBe("2a02:1234:5678:9a/56");
    expect(mfNetworkKey("2a02:1234::1")).toBe("2a02:1234:0000:00/56");
    expect(mfNetworkKey("unknown")).toBeNull();
    expect(mfNetworkKey("")).toBeNull();
  });
});
