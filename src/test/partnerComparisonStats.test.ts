import { describe, expect, it } from "vitest";
import { countPartnerComparisonSessions } from "../../supabase/functions/partner-public-stats/comparisons";

describe("partner comparison statistics", () => {
  const since = "2026-09-03T00:00:00.000Z";
  const visit = (page_path: string, session_id: string | null, visited_at = "2026-12-01T00:00:00.000Z", id?: string) => ({ page_path, session_id, visited_at, id });

  it("counts each session once in the last 90 days, including the cutoff", () => {
    expect(countPartnerComparisonSessions([
      visit("/jamfor-partners", "one"),
      visit("/jamfor-partners/?a=columbus", "one"),
      visit("/jamfor-partners/", "two", since),
      visit("/jamfor-partners/", "old", "2026-09-02T23:59:59.999Z"),
    ], since)).toBe(2);
  });

  it("excludes other pages and unrelated similarly named paths", () => {
    expect(countPartnerComparisonSessions([
      visit("/partner/columbus/", "one"),
      visit("/jamfor-partners-extra/", "two"),
      visit("/jamfor-partners/", "three"),
    ], since)).toBe(1);
  });

  it("retains existing visit-id fallback when a session is unavailable", () => {
    expect(countPartnerComparisonSessions([
      visit("/jamfor-partners/", null, undefined, "visit-one"),
      visit("/jamfor-partners/", null, undefined, "visit-one"),
      visit("/jamfor-partners/", null, undefined, "visit-two"),
    ], since)).toBe(2);
  });
});