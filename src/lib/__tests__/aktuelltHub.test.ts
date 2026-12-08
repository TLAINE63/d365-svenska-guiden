import { describe, expect, it } from "vitest";
import { articleInArea, availableHubAreas, hubTabPath, newsGroup, partnerNewsFor, resolveHubTab } from "@/lib/aktuelltHub";

const news = (news_type: string, product_areas: string[], source_org = "partner") =>
  ({ news_type, product_areas, product_area: product_areas[0], source_org }) as never;

describe("gemensam marknadsöversikt", () => {
  it("öppnar översikten utan val och analyserna för äldre filterlänkar", () => {
    expect(resolveHubTab(new URLSearchParams(""))).toBe("alla");
    expect(resolveHubTab(new URLSearchParams("typ=kundcase"))).toBe("kundcase");
    expect(resolveHubTab(new URLSearchParams("typ=okand"))).toBe("alla");
    expect(resolveHubTab(new URLSearchParams("produkt=business-central"))).toBe("analys");
  });

  it("behåller adressen /aktuellt/ och tar bara med produktområdet där det går att välja", () => {
    expect(hubTabPath("alla")).toBe("/aktuellt/");
    expect(hubTabPath("kundcase", "crm")).toBe("/aktuellt/?typ=kundcase&omrade=crm");
    expect(hubTabPath("inside", "crm")).toBe("/aktuellt/?typ=inside");
  });

  it("lägger varje partnernyhet i exakt en grupp", () => {
    expect(newsGroup(news("kundcase", []))).toBe("kundcase");
    expect(newsGroup(news("webinar", []))).toBe("event");
    expect(newsGroup(news("erbjudande", []))).toBe("partnernytt");
  });

  it("håller Microsoft-källor utanför Partnernytt och kundcase", () => {
    const items = [news("artikel", ["business-central"]), news("artikel", ["business-central"], "microsoft"), news("kundcase", ["finance-scm"])];
    expect(partnerNewsFor(items, "partnernytt")).toHaveLength(1);
    expect(partnerNewsFor(items, "kundcase", "finance-scm")).toHaveLength(1);
    expect(partnerNewsFor(items, "kundcase", "crm")).toHaveLength(0);
  });

  it("filtrerar analyser på produktområde och visar bara områden med innehåll", () => {
    expect(articleInArea({ product_keys: ["sales"] }, "crm")).toBe(true);
    expect(articleInArea({ product_keys: ["sales"] }, "ai")).toBe(false);
    expect(articleInArea({ product_keys: [] }, null)).toBe(true);
    const areas = availableHubAreas([{ product_keys: ["copilot"] }], [news("artikel", ["business-central"]), news("artikel", ["power-platform"], "microsoft")]);
    expect(areas.map((a) => a.key)).toEqual(["business-central", "ai"]);
  });
});
