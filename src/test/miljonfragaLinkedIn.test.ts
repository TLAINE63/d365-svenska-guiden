import { describe, expect, it } from "vitest";
import { MF_LI, MF_OG_SIZE, mfCoverRect, mfLinkedInLayout, miljonfragaInspectorUrl, miljonfragaLinkedInAltText, miljonfragaLinkedInFilename, miljonfragaLinkedInText, miljonfragaOgFilename, miljonfragaPublishText } from "@/lib/miljonfragaLinkedIn";

const question = {
  number: 1,
  slug: "samma-affarssystem-dubbelt-pris",
  question: "Samma Dynamics 365. Dubbelt pris. Vad undersöker ni först?",
  answer_a: "Vad som ingår",
  answer_b: "Branscherfarenhet",
  answer_c: "Kundanpassning",
  answer_d: "Totalkostnad",
  category: "partnerval",
  published_at: "2026-12-16T00:00:00Z",
  voting_open: true,
  image_url: null,
  image_focus_x: 50,
  image_focus_y: 30,
};

describe("Miljonfrågans LinkedIn-material", () => {
  it("byter aldrig frågans fyra svar eller permanenta adress", () => {
    const text = miljonfragaLinkedInText(question);
    expect(text).toContain("A. Vad som ingår\nB. Branscherfarenhet\nC. Kundanpassning\nD. Totalkostnad");
    expect(text).toContain("https://d365.se/miljonfragan/samma-affarssystem-dubbelt-pris/");
    expect(text).toContain("Dynamics\u00A0365");
  });

  it("ger inget färdigt textförslag förrän frågan och alla svar finns", () => {
    expect(miljonfragaLinkedInText({ ...question, answer_d: "" })).toBe("");
    expect(miljonfragaLinkedInText({ ...question, question: "" })).toBe("");
  });

  it("namnger bild och text med frågans nummer och adress", () => {
    expect(miljonfragaLinkedInFilename(question)).toBe("d365-miljonfragan-001-samma-affarssystem-dubbelt-pris.png");
    expect(miljonfragaLinkedInFilename(question, "txt")).toBe("d365-miljonfragan-001-samma-affarssystem-dubbelt-pris.txt");
  });

  it("beskär grundbilden utan att förvränga den och respekterar fokus", () => {
    const crop = mfCoverRect(1600, 900, 1080, 1350, 100, 0);
    expect(crop.sw / crop.sh).toBeCloseTo(1080 / 1350);
    expect(crop.sx + crop.sw).toBe(1600);
    expect(crop.sy).toBe(0);
  });

  it("har alltid frågans adress i publiceringstexten, en gång", () => {
    const url = "https://d365.se/miljonfragan/samma-affarssystem-dubbelt-pris/";
    expect(miljonfragaPublishText("Vad skulle du välja?", question)).toBe(`Vad skulle du välja?\n\n${url}`);
    const own = miljonfragaLinkedInText(question);
    expect(miljonfragaPublishText(own, question)).toBe(own);
    expect(miljonfragaPublishText("", question)).toBe(url);
  });

  it("pekar Post Inspector på frågans permanenta adress och namnger länkbilden i 1200 × 627", () => {
    expect(miljonfragaInspectorUrl(question)).toBe("https://www.linkedin.com/post-inspector/inspect/https%3A%2F%2Fd365.se%2Fmiljonfragan%2Fsamma-affarssystem-dubbelt-pris%2F");
    expect(miljonfragaOgFilename(question)).toBe("d365-miljonfragan-001-samma-affarssystem-dubbelt-pris-lank.jpg");
    expect(MF_OG_SIZE).toEqual({ width: 1200, height: 627 });
  });

  // Teckenbredd som en vanlig text i Inter, så att reglerna kan provas utan att rita.
  const measureAt = (size: number) => (text: string) => text.length * size * 0.55;

  it("visar frågan och alla fyra svaren i den stående bilden, i största storleken när texten är kort", () => {
    const layout = mfLinkedInLayout(question, measureAt);
    expect(layout.fits).toBe(true);
    expect(layout.questionLines).toEqual(["Samma Dynamics\u00A0365.", "Dubbelt pris.", "Vad undersöker ni först?"]);
    expect(layout.questionSize).toBe(MF_LI.questionSizes[0]);
    expect(layout.answers.map((answer) => `${answer.choice}: ${answer.lines.join(" ")}`)).toEqual([
      "A: Vad som ingår", "B: Branscherfarenhet", "C: Kundanpassning", "D: Totalkostnad",
    ]);
    expect(layout.answerSize).toBe(MF_LI.answerSizes[0]);
  });

  it("krymper texten så att långa svar ryms, och håller rutorna inom bilden utan att överlappa", () => {
    const long = {
      ...question,
      question: "Ni har valt Business Central men leverantören föreslår en större lösning. Vad väger tyngst när ni ska bestämma er?",
      answer_a: "Att lösningen klarar verksamhetens behov även om fem år framåt",
      answer_b: "Att totalkostnaden över hela avtalstiden går att räkna hem",
      answer_c: "Att partnern har gjort samma sak i vår bransch tidigare",
      answer_d: "Att vi kan byta partner utan att börja om från början",
    };
    const layout = mfLinkedInLayout(long, measureAt);
    expect(layout.fits).toBe(true);
    expect(layout.answerSize).toBeLessThan(MF_LI.answerSizes[0]);
    expect(layout.questionSize).toBeLessThan(MF_LI.questionSizes[0]);
    expect(layout.questionLines.length).toBeLessThanOrEqual(4);
    expect(layout.answers.every((answer) => answer.lines.length <= MF_LI.answerMaxLines)).toBe(true);
    expect(layout.answers.map((answer) => answer.lines.join(" "))).toEqual([long.answer_a, long.answer_b, long.answer_c, long.answer_d]);
    const [first, second] = layout.rows;
    expect(layout.questionBox.y + layout.questionBox.height).toBeLessThan(first.y);
    expect(first.y + first.height).toBeLessThan(second.y);
    expect(second.y + second.height).toBe(MF_LI.answersBottom);
    expect(layout.eyebrowY).toBeGreaterThan(400);
  });

  it("säger ifrån när ett svar inte ryms ens i minsta textstorleken", () => {
    expect(mfLinkedInLayout({ ...question, answer_b: "ord ".repeat(60) }, measureAt).fits).toBe(false);
  });

  it("skriver alt-texten med frågan och de fyra svaren, och först när allt är ifyllt", () => {
    expect(miljonfragaLinkedInAltText({ ...question, image_url: "https://d365.se/bild.jpg" })).toBe(
      "Miljonfrågan #001 från d365.se. Thomas Laine i en tv-studio. Frågan lyder: Samma Dynamics 365. Dubbelt pris. Vad undersöker ni först? Fyra svarsalternativ. A: Vad som ingår. B: Branscherfarenhet. C: Kundanpassning. D: Totalkostnad. Rösta på d365.se.",
    );
    expect(miljonfragaLinkedInAltText(question)).not.toContain("Thomas Laine");
    expect(miljonfragaLinkedInAltText({ ...question, answer_c: " " })).toBe("");
  });
});
