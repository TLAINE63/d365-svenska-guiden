import { describe, expect, it } from "vitest";
import { MF_OG_SIZE, mfCoverRect, miljonfragaInspectorUrl, miljonfragaLinkedInFilename, miljonfragaLinkedInText, miljonfragaOgFilename, miljonfragaPublishText } from "@/lib/miljonfragaLinkedIn";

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
});
