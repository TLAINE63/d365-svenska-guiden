import { describe, it, expect } from "vitest";
import { MENUS } from "@/components/Navbar";
import { SYSTEMKOLLEN_PUBLISHED } from "@/lib/systemkollen";

// Instruktion 1.3 (Thomas 2026-12-03): regler för huvudmenyn.
const linksOf = (label: string) => {
  const m = MENUS.find((x) => x.label === label)!;
  return [...m.groups, ...(m.footer ? [m.footer] : [])].flatMap((g) => g.items.map((i) => i.path ?? i.href!));
};

describe("Huvudmenyn", () => {
  it("behåller de sex menyområdena", () => {
    expect(MENUS.map((m) => m.label)).toEqual(["Affärssystem / ERP", "CRM", "Branscher", "Tilläggslösningar", "Guider & verktyg", "Partners & kompetens"]);
  });

  it("Guider & verktyg har fyra kolumner med Upphandlingsguiden först och Fördjupa dig som egen rad", () => {
    const m = MENUS.find((x) => x.label === "Guider & verktyg")!;
    expect(m.groups.map((g) => g.heading)).toEqual(["Kom igång", "Förstå behovet", "Planera investeringen", "Inför beslut"]);
    expect(m.groups[0].items[0].path).toBe("/upphandlingsguiden/");
    expect(m.footer?.heading).toBe("Fördjupa dig");
    expect(m.footer?.items.map((i) => i.path)).toContain("/aioversikt");
  });

  it("ingen adress förekommer två gånger i menyerna som instruktionen ändrar", () => {
    for (const label of ["Affärssystem / ERP", "Guider & verktyg", "Partners & kompetens"]) {
      const links = linksOf(label);
      expect(new Set(links).size, label).toBe(links.length);
    }
  });

  it("länkar inte till Systemkollen förrän sidan är publicerad", () => {
    const all = MENUS.flatMap((m) => linksOf(m.label));
    expect(all.includes("/systemkollen/")).toBe(SYSTEMKOLLEN_PUBLISHED);
  });

  it("behovsanalyser och offertgranskning finns där köparen letar", () => {
    expect(linksOf("Affärssystem / ERP")).toEqual(expect.arrayContaining(["/ERPbehovsanalys/", "/upphandlingsguiden/"]));
    expect(linksOf("CRM")).toEqual(expect.arrayContaining(["/CRMbehovsanalys/", "/kundservice-behovsanalys/"]));
    expect(linksOf("Partners & kompetens")).toEqual(expect.arrayContaining(["/second-opinion/?typ=fore-avtal", "/second-opinion/?typ=befintlig"]));
  });
});
