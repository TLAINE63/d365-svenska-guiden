import { describe, expect, it } from "vitest";
import { reviewNotes } from "../../../supabase/functions/manage-events/reviewInput";

describe("event review notes", () => {
  it("accepts at most 1000 characters and rejects longer notes", () => {
    expect(reviewNotes("a".repeat(1000))).toEqual({ valid: true, notes: "a".repeat(1000) });
    expect(reviewNotes("a".repeat(1001))).toEqual({ valid: false });
  });
  it("rejects objects and other non-text notes", () => {
    for (const value of [{ text: "note" }, ["note"], 4, true]) {
      expect(reviewNotes(value)).toEqual({ valid: false });
    }
  });
  it("removes control characters while preserving Swedish plain text", () => {
    expect(reviewNotes("  Ändra datum.\u0000\nTack!  ")).toEqual({ valid: true, notes: "Ändra datum.\nTack!" });
  });
  it("keeps optional notes optional", () => {
    for (const value of [undefined, null, "   "]) {
      expect(reviewNotes(value)).toEqual({ valid: true, notes: null });
    }
  });
});