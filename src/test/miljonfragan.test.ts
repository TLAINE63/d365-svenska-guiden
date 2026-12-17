import { describe, expect, it } from "vitest";
import { MF_CATEGORIES, mfInline, mfInternalPath, mfMoveQuestion, mfNetworkKey, mfNumberLabel, mfSlugify, voteShares } from "@/lib/miljonfragan";

describe("Miljonfrågan", () => {
  it("flyttar en fråga upp eller ned utan att ändra nummer, länkar eller publiceringsdatum", () => {
    const questions = [1, 2, 3].map((number) => ({ id: String(number), number, slug: `fraga-${number}`, published_at: "2026-12-17" }));
    const moved = mfMoveQuestion(questions, "3", 0);
    expect(moved.map((q) => q.number)).toEqual([3, 1, 2]);
    expect(moved[0]).toBe(questions[2]);
    expect(mfMoveQuestion(moved, "3", 2)).toEqual(questions);
    expect(questions.map((q) => q.number)).toEqual([1, 2, 3]);
  });

  it("låter en fråga flyttas direkt till en valfri plats", () => {
    const questions = [1, 2, 3, 4].map((number) => ({ id: String(number) }));
    expect(mfMoveQuestion(questions, "1", 2).map((q) => q.id)).toEqual(["2", "3", "1", "4"]);
    expect(mfMoveQuestion(questions, "1", -1)).toEqual(questions);
    expect(mfMoveQuestion(questions, "saknas", 1)).toEqual(questions);
  });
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

  it("gör en inklistrad d365.se-adress till en sökväg utan spårningstillägg", () => {
    expect(mfInternalPath("https://d365.se/kostnad/?utm_source=chatgpt.com")).toBe("/kostnad/");
    expect(mfInternalPath("www.d365.se/jamfor-partners/")).toBe("/jamfor-partners/");
    expect(mfInternalPath("/kostnad/?flik=bc&utm_medium=x#agentkostnad")).toBe("/kostnad/?flik=bc#agentkostnad");
  });

  it("godtar bara sidor på d365.se som länkmål", () => {
    expect(mfInternalPath("https://example.com/kostnad/")).toBeNull();
    expect(mfInternalPath("//example.com")).toBeNull();
    expect(mfInternalPath("kostnad")).toBeNull();
  });

  it("visar fetstil utan synliga asterisker", () => {
    expect(mfInline("Före **Mitt råd** efter")).toEqual([
      { text: "Före ", bold: false }, { text: "Mitt råd", bold: true }, { text: " efter", bold: false },
    ]);
    expect(mfInline("Ensam ** markering").map((p) => p.text).join("")).not.toContain("*");
  });

  it("numrerar frågorna som #001", () => {
    expect(mfNumberLabel(1)).toBe("#001");
    expect(mfNumberLabel(42)).toBe("#042");
  });
});
