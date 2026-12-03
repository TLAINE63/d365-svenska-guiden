import { describe, it, expect } from "vitest";
import { partnerNewsContentType, hasCompleteNewsMetadata } from "./partnerNewsContentType";

// Instruktion 1.3 B.0: fem innehållstyper, okänd typ eller saknad partner ger bara grundpoäng.
describe("Innehållstyp i Partnernytt", () => {
  it("mappar befintliga typer till de fem innehållstyperna", () => {
    expect(partnerNewsContentType("kundcase")).toBe("kundcase");
    expect(partnerNewsContentType("webinar")).toBe("event");
    expect(partnerNewsContentType("event")).toBe("event");
    expect(partnerNewsContentType("erbjudande")).toBe("erbjudande");
    expect(partnerNewsContentType("artikel")).toBe("nyhet");
    expect(partnerNewsContentType("produktnyhet")).toBe("nyhet");
  });
  it("okänd eller saknad typ blir okand", () => {
    expect(partnerNewsContentType("nagot-nytt")).toBe("okand");
    expect(partnerNewsContentType(null)).toBe("okand");
  });
  it("inlägg utan partner eller med okänd typ har inte fullständig metadata", () => {
    expect(hasCompleteNewsMetadata({ news_type: "kundcase", partner_id: "p1" })).toBe(true);
    expect(hasCompleteNewsMetadata({ news_type: "kundcase", partner_id: null })).toBe(false);
    expect(hasCompleteNewsMetadata({ news_type: "nagot-nytt", partner_id: "p1" })).toBe(false);
  });
});
