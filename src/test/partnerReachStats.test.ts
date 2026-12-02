import { describe, expect, it } from "vitest";
import { countBuyerToolSessions, countD365Companies, sumGoogleImpressions } from "../../supabase/functions/partner-public-stats/reach";

const since = "2026-09-03T00:00:00.000Z";
const visit = (page_path: string, session_id: string, visited_at = "2026-12-01T00:00:00.000Z") => ({ page_path, session_id, visited_at });
const company = (domain: string, url: string, session_started_at = "2026-12-01T00:00:00.000Z") => ({ company_domain: domain, company_name: "Test", organisation_uuid: null, visited_urls: [{ url }], session_started_at });

describe("partner reach statistics", () => {
  it("counts a session across multiple buyer tools only once", () => {
    expect(countBuyerToolSessions([visit("/kom-igang/", "one"), visit("/jamfor-partners/?a=x", "one"), visit("/CRMbehovsanalys/resultat", "two"), visit("/businesscentral/roi-kalkylator", "three"), visit("/partner/test", "four"), visit("/kom-igang-extra", "five"), visit("/kom-igang", "old", "2026-09-02T00:00:00.000Z")], since)).toBe(3);
  });
  it("counts only companies with d365.se visits and deduplicates their domains", () => {
    expect(countD365Companies([company("example.se", "https://d365.se/"), company("WWW.EXAMPLE.SE", "https://www.d365.se/kom-igang/"), company("other.se", "https://businesscentral.se/"), company("fake.se", "https://d365.se.evil.test/"), company("relative.se", "/kom-igang/"), company("old.se", "https://d365.se/", "2026-09-02T00:00:00.000Z")], since)).toBe(1);
  });
  it("sums only Google impressions within the period, never Bing or clicks", () => {
    expect(sumGoogleImpressions([{ source: "gsc", day: "2026-09-03", impressions: 10 }, { source: "gsc", day: "2026-12-01", impressions: 20 }, { source: "bing", day: "2026-12-01", impressions: 100 }, { source: "gsc", day: "2026-09-02", impressions: 1000 }], "2026-09-03")).toBe(30);
  });
});