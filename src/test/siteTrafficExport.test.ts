import { describe, it, expect } from "vitest";

const load = () => import("../../supabase/functions/_shared/siteTraffic.ts");
const row = (page_path: string, visited_at: string, ip: string) => ({ page_path, visited_at, ip_anonymized: ip, session_id: null });

describe("CRM-export: trafik och toppsidor", () => {
  it("ger sex avslutade månader plus innevarande", async () => {
    const { exportMonths } = await load();
    expect(exportMonths(new Date("2026-12-01T09:00:00Z"))).toEqual(["2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11", "2026-12"]);
  });

  it("slår ihop samma sida med och utan avslutande snedstreck", async () => {
    const { monthlyTopPages } = await load();
    const top = monthlyTopPages([
      row("/businesscentral", "2026-11-02T10:00:00Z", "1.1.1.0"),
      row("/businesscentral/", "2026-11-03T10:00:00Z", "1.1.1.0"),
      row("/businesscentral/?utm=x", "2026-11-03T11:00:00Z", "2.2.2.0"),
    ], ["2026-11"]);
    expect(top).toEqual([{ month: "2026-11", path: "/businesscentral/", pageviews: 3, unique_visitors: 3 }]);
  });

  it("tar aldrig med redaktion, admin, login eller auth bland toppsidorna", async () => {
    const { topPagePath } = await load();
    for (const p of ["/redaktion", "/redaktion/export", "/admin/", "/login", "/auth/callback", "https://x.lovable.app/kom-igang/"]) expect(topPagePath(p)).toBeNull();
    expect(topPagePath("/kom-igang")).toBe("/kom-igang/");
    expect(topPagePath("/")).toBe("/");
  });

  it("visar högst 30 sidor per månad och räknar unika per dag", async () => {
    const { monthlyTopPages, monthlyTraffic } = await load();
    const rows = Array.from({ length: 40 }, (_, i) => row(`/sida-${i}/`, "2026-11-05T10:00:00Z", "1.1.1.0"));
    expect(monthlyTopPages(rows, ["2026-11"])).toHaveLength(30);
    expect(monthlyTraffic([...rows, row("/a/", "2026-11-06T10:00:00Z", "1.1.1.0")], ["2026-10", "2026-11"])).toEqual([
      { month: "2026-10", unique_visitors: 0, pageviews: 0 },
      { month: "2026-11", unique_visitors: 2, pageviews: 41 },
    ]);
  });
});
