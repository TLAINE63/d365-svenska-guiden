import { describe, expect, it } from "vitest";
import { catalogueSearch, matchesCatalogueSearch } from "@/lib/isv/catalogSearch";

describe("catalogue problem and product search", () => {
  it.each([
    ["För mycket manuell fakturahantering", "AP automation"],
    ["Vi lägger tid på fakturor manuellt", "AP automation"],
    ["Svårt att planera lagret", "Inventory planning"],
    ["Bättre uppföljning av projekt", "Projekt"],
    ["Dubbletter i kundregistret", "CRM datakvalitet"],
    ["Samla data från flera system", "Integration / iPaaS"],
    ["Snabbare svar till kunder", "Contact Center / CCaaS"],
    ["Mindre manuellt arbete med rapporter", "Rapportering / FP&A"],
    ["Enklare planering av servicebesök", "Field service"],
  ])("maps problem %s to %s", (query, category) => {
    expect(matchesCatalogueSearch(catalogueSearch(query), "Produkt", category)).toBe(true);
    expect(matchesCatalogueSearch(catalogueSearch(query), "Produkt", "HR")).toBe(false);
  });
  it("matches product and function words in different text fields", () => {
    const search = catalogueSearch("Continia faktura");
    expect(matchesCatalogueSearch(search, "Continia Document Capture automatiserar fakturahantering", "AP automation")).toBe(true);
    expect(matchesCatalogueSearch(search, "Annan produkt fakturahantering", "AP automation")).toBe(false);
  });
  it("keeps exact named-product search", () => {
    expect(matchesCatalogueSearch(catalogueSearch("Document Capture"), "Continia Document Capture", "AP automation")).toBe(true);
  });
  it("does not interpret embedded AI or app letters as buyer needs", () => {
    expect(catalogueSearch("mailchimp").categories.size).toBe(0);
    expect(catalogueSearch("snabba rapporter").categories.has("Field Service mobility")).toBe(false);
  });
  it("matches accents independently and ignores conversational filler", () => {
    expect(matchesCatalogueSearch(catalogueSearch("Jag behöver e signering"), "E-signering av avtal", "E-signatur & avtal")).toBe(true);
  });
  it("does not match unknown problems or all-stopword queries indiscriminately", () => {
    expect(matchesCatalogueSearch(catalogueSearch("ovantat okantproblem"), "Produkt", "AP automation")).toBe(false);
    expect(matchesCatalogueSearch(catalogueSearch("jag vill"), "Produkt", "AP automation")).toBe(false);
  });
});