import { describe, expect, it } from "vitest";
import { balanceLastLine, coverRect, fitHeadline, keepBrandsTogether, linkedinFilename, wrapLines } from "@/lib/linkedinImage";

// Varje tecken är 10 bred vid storlek 10, så bredden är lätt att räkna.
const measureAt = (size: number) => (t: string) => t.length * size;

describe("LinkedIn-mallens regler", () => {
  it("håller ihop varumärkes- och produktnamn på en rad", () => {
    expect(keepBrandsTogether("Nytt i Dynamics 365 Sales och Business Central")).toBe("Nytt i Dynamics\u00A0365\u00A0Sales och Business\u00A0Central");
    expect(wrapLines("Kostnad för Dynamics 365", measureAt(10), 150)).toEqual(["Kostnad för", "Dynamics\u00A0365"]);
  });
  it("bryter aldrig en rad bredare än ytan när orden ryms", () => {
    const lines = wrapLines("AI agenter förändrar spelplanen inför 2027", measureAt(10), 200);
    expect(lines.every((l) => l.length * 10 <= 200)).toBe(true);
    expect(lines.join(" ")).toBe("AI agenter förändrar spelplanen inför 2027");
  });
  it("lämnar inte ett ensamt ord på sista raden när ett ord kan flyttas ned", () => {
    expect(balanceLastLine(["Vad kostar en agent", "egentligen"], measureAt(10), 200)).toEqual(["Vad kostar en", "agent egentligen"]);
    expect(balanceLastLine(["En rad"], measureAt(10), 200)).toEqual(["En rad"]);
  });
  it("väljer största rubrikstorlek som ryms på högst fyra rader", () => {
    expect(fitHeadline("Kort rubrik", measureAt, 2000).size).toBe(84);
    const long = fitHeadline("Dynamics 365 inför 2027: AI-agenter förändrar spelplanen för affärssystem och CRM", measureAt, 2000);
    expect(long.fits).toBe(true); expect(long.size).toBeLessThan(84); expect(long.lines.length).toBeLessThanOrEqual(4);
  });
  it("säger ifrån när rubriken inte ryms ens i minsta storlek", () => {
    expect(fitHeadline("ord ".repeat(80), measureAt, 500).fits).toBe(false);
  });
  it("beskär utan att förvränga och flyttar utsnittet längs rätt axel", () => {
    const right = coverRect(1600, 900, 1080, 972, 100);
    expect(right.sh).toBeCloseTo(900); expect(right.sw / right.sh).toBeCloseTo(1080 / 972); expect(right.sx + right.sw).toBeCloseTo(1600); expect(right.sy).toBeCloseTo(0);
    const portrait = coverRect(1080, 1350, 1080, 1350, 30);
    expect(portrait).toEqual({ sx: 0, sy: 0, sw: 1080, sh: 1350 });
  });
  it("ger ett filnamn utan svenska tecken eller mellanslag", () => {
    expect(linkedinFilename("Vad kostar en AI-agent, på riktigt?")).toBe("d365-linkedin-vad-kostar-en-ai-agent-pa-riktigt.png");
    expect(linkedinFilename("  ")).toBe("d365-linkedin-bild.png");
  });
});
