import { describe, expect, it } from "vitest";
import { CE_APPS } from "@/data/bcIsvSolutions";
import { ISV_CATALOG_SCOPES, isvCatalogPath, isvCatalogScope, isvCatalogTarget } from "@/lib/isvCatalogPaths";
import { LEGACY_REDIRECTS, buildRedirectHtml } from "@/lib/legacy-redirects";

describe("tilläggskatalogens adresser", () => {
  it("varje system har en egen ren adress", () => {
    expect(isvCatalogPath()).toBe("/tillagg/");
    expect(isvCatalogPath(["Business Central"])).toBe("/tillagg/business-central/");
    expect(isvCatalogPath(["Finance & Supply Chain Management"])).toBe("/tillagg/finance-supply-chain/");
    expect(isvCatalogPath([...CE_APPS])).toBe("/tillagg/crm/");
  });
  it("CRM-vyn omfattar exakt katalogens CRM-appar", () => {
    expect(isvCatalogScope("crm")?.products).toEqual([...CE_APPS]);
    expect(ISV_CATALOG_SCOPES.map((s) => s.slug)).toEqual(["business-central", "finance-supply-chain", "crm"]);
  });
  it("gamla länkar med ?produkt= flyttas till systemets adress och behåller övriga val", () => {
    expect(isvCatalogTarget("?produkt=Business%20Central")).toBe("/tillagg/business-central/");
    expect(isvCatalogTarget("?produkt=Finance%20%26%20Supply%20Chain%20Management&kategori=WMS")).toBe("/tillagg/finance-supply-chain/?kategori=WMS");
    expect(isvCatalogTarget("?produkt=Sales%2CCustomer%20Insights%20(Marketing)%2CCustomer%20Service%2CField%20Service%2CContact%20Center")).toBe("/tillagg/crm/");
  });
  it("en enskild produkt utan egen adress och länkar utan produkt lämnas orörda", () => {
    expect(isvCatalogTarget("?produkt=Sales")).toBeNull();
    expect(isvCatalogTarget("?losning=continia-document-capture")).toBeNull();
    expect(isvCatalogPath(["Sales"])).toBe("/tillagg/?produkt=Sales");
  });
  it("den gamla katalogadressen leder till /tillagg/ och behåller frågedelen vid direktbesök", () => {
    const r = LEGACY_REDIRECTS.find((x) => x.from === "/kunskapscenter/dynamics-365-tillagg");
    expect(r?.to).toBe("/tillagg/");
    const html = buildRedirectHtml(r!);
    expect(html).toContain('<link rel="canonical" href="https://d365.se/tillagg/" />');
    expect(html).toContain('window.location.replace("/tillagg/" + window.location.search + window.location.hash)');
  });
});
