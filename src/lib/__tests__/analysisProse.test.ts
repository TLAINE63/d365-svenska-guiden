import { describe, expect, it } from "vitest";
import { parseAnalysisProse } from "../analysisProse";

describe("PDF-text från behovsanalysen", () => {
  it("gör underrubriker till egna block och håller ihop deras brödtext", () => {
    expect(parseAnalysisProse("## Ert nuläge\nNi arbetar i flera bolag.\nDet kräver gemensamma rutiner.\n\n## Nästa steg\nBeskriv kraven.")).toEqual([
      { kind: "heading", text: "Ert nuläge" },
      { kind: "paragraph", text: "Ni arbetar i flera bolag. Det kräver gemensamma rutiner." },
      { kind: "heading", text: "Nästa steg" },
      { kind: "paragraph", text: "Beskriv kraven." },
    ]);
  });

  it("tar bort inline-markdown utan att ta bort texten", () => {
    expect(parseAnalysisProse("En **tydlig** målbild och `gemensam` data.")).toEqual([
      { kind: "paragraph", text: "En tydlig målbild och gemensam data." },
    ]);
  });

  it("håller punktlistor åtskilda från efterföljande löptext", () => {
    expect(parseAnalysisProse("- Rensa data\n- Utse ansvariga\n\nBörja med det viktigaste området.")).toEqual([
      { kind: "bullet", text: "Rensa data" },
      { kind: "bullet", text: "Utse ansvariga" },
      { kind: "paragraph", text: "Börja med det viktigaste området." },
    ]);
  });
});
