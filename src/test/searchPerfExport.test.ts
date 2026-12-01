import { describe, it, expect } from "vitest";

const load = () => import("../../supabase/functions/_shared/searchPerfExport.ts");
const row = (source: string, day: string, query: string, page: string, impressions: number, clicks: number, position: number | null, group_tag = "ERP") =>
  ({ source, day, query, page, impressions, clicks, position, group_tag });

describe("CRM-export: sökprestanda", () => {
  it("summerar visningar och klick per månad, källa och sökfråga", async () => {
    const { monthlySearchPerf } = await load();
    const out = monthlySearchPerf([
      row("gsc", "2026-11-02", "business central pris", "https://d365.se/a/", 10, 1, 4),
      row("gsc", "2026-11-09", "business central pris", "https://d365.se/b/", 30, 2, 8),
      row("bing", "2026-11-06", "business central pris", "https://d365.se/a/", 5, 0, null),
      row("gsc", "2026-10-30", "business central pris", "https://d365.se/a/", 7, 0, 3),
    ], ["2026-11"]);
    expect(out).toEqual([
      { month: "2026-11", source: "bing", query: "business central pris", group: "ERP", impressions: 5, clicks: 0, avg_position: "", top_page: "https://d365.se/a/" },
      { month: "2026-11", source: "google", query: "business central pris", group: "ERP", impressions: 40, clicks: 3, avg_position: "7.0", top_page: "https://d365.se/b/" },
    ]);
  });

  it("sorterar flest visningar först och sätter Övrigt när grupp saknas", async () => {
    const { monthlySearchPerf } = await load();
    const out = monthlySearchPerf([
      { ...row("gsc", "2026-11-02", "liten", "https://d365.se/", 1, 0, 20), group_tag: null },
      row("gsc", "2026-11-02", "stor", "https://d365.se/", 50, 0, 2),
    ], ["2026-11"]);
    expect(out.map((r) => r.query)).toEqual(["stor", "liten"]);
    expect(out[1].group).toBe("Övrigt");
  });
});
