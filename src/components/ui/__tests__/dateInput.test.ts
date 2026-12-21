import { describe, expect, it } from "vitest";
import { formatDateDraft, isAcceptedDate } from "@/components/ui/input";

describe("datumfält i formatet ÅÅÅÅ-MM-DD", () => {
  it("sätter bindestrecken på plats när man skriver siffror", () => {
    expect(formatDateDraft("2026")).toBe("2026");
    expect(formatDateDraft("202612")).toBe("2026-12");
    expect(formatDateDraft("20261222")).toBe("2026-12-22");
    expect(formatDateDraft("2026-12-22")).toBe("2026-12-22");
    expect(formatDateDraft("12/22/2026")).toBe("1222-20-26");
  });

  it("godtar bara tomt fält eller verkliga datum som ÅÅÅÅ-MM-DD", () => {
    expect(isAcceptedDate("")).toBe(true);
    expect(isAcceptedDate("2026-12-22")).toBe(true);
    expect(isAcceptedDate("2026-12")).toBe(false);
    expect(isAcceptedDate("12/22/2026")).toBe(false);
    expect(isAcceptedDate("2026-02-30")).toBe(false);
    expect(isAcceptedDate("2026-13-01")).toBe(false);
  });

  it("följer fältets tidigaste och senaste datum", () => {
    expect(isAcceptedDate("2026-12-01", "2026-12-10")).toBe(false);
    expect(isAcceptedDate("2026-12-22", undefined, "2026-12-10")).toBe(false);
    expect(isAcceptedDate("2026-12-10", "2026-12-10", "2026-12-10")).toBe(true);
  });
});
