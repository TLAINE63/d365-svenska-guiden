import { describe, expect, it } from "vitest";
import { QUESTION_COPY, resolveQuestionArea } from "@/lib/contextualQuestion";

describe("ämnesanpassad frågeruta", () => {
  it("väljer partner när titeln handlar om partnerval, även om affärssystem nämns", () => {
    expect(resolveQuestionArea({ title: "Välja affärssystem och partner", tags: ["ERP"] })).toBe("partner");
  });
  it("väljer CRM för artiklar om sälj och kundservice", () => {
    expect(resolveQuestionArea({ title: "Så lyckas ni med Dynamics 365 Sales" })).toBe("crm");
    expect(resolveQuestionArea({ title: "Nyheter i höst", category: "CRM", tags: ["Kundservice"] })).toBe("crm");
  });
  it("väljer affärssystem för artiklar om ERP och Business Central", () => {
    expect(resolveQuestionArea({ title: "Byta affärssystem 2027" })).toBe("affarssystem");
    expect(resolveQuestionArea({ title: "Nyheter i höst", tags: ["Business Central", "ERP", "CRM"] })).toBe("affarssystem");
  });
  it("faller tillbaka på den allmänna frågan utan tydligt ämne", () => {
    expect(resolveQuestionArea({ title: "Copilot och agenter", category: "AI" })).toBe("general");
  });
  it("ger varje ämne en egen ämnesrad till mejlet", () => {
    expect(new Set(Object.values(QUESTION_COPY).map((c) => c.helpWith)).size).toBe(4);
  });
});
