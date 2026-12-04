import { describe, expect, it } from "vitest";
import { monthlyStages } from "../../../supabase/functions/_shared/stageExport";

describe("stadier.csv: sidvisningar per månad och köparstadium", () => {
  const rows = [
    { month: "2026-11", stage: "4", views: 39 }, { month: "2026-11", stage: "5", views: "15" }, { month: "2026-11", stage: "6", views: 46 },
    { month: "2026-11", stage: "intern", views: 500 }, { month: "2025-01", stage: "4", views: 9 },
  ];
  const out = monthlyStages(rows, ["2026-10", "2026-11"]);
  it("gives one row per month and stage 1–7, also without visits", () => {
    expect(out).toHaveLength(14);
    expect(out.filter((r) => r.month === "2026-10").every((r) => r.pageviews === 0 && r.share_pct === "0.0")).toBe(true);
  });
  it("counts shares only among stages 1–7 within the month", () => {
    const nov = Object.fromEntries(out.filter((r) => r.month === "2026-11").map((r) => [r.stage, r]));
    expect([nov["4"].pageviews, nov["4"].share_pct, nov["4"].stage_name]).toEqual([39, "39.0", "Behovsstrukturering"]);
    expect(nov["5"].share_pct).toBe("15.0");
    expect(nov["6"].share_pct).toBe("46.0");
    expect(nov["1"].pageviews).toBe(0);
  });
});
