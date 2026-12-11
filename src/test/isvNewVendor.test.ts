import { describe, it, expect } from "vitest";
import { vendorSlugFromName, normalizeWebsite } from "../../supabase/functions/_shared/isvNewVendor";

describe("Ny ISV-leverantör", () => {
  it("ger ett kortnamn med bara gemener, siffror och bindestreck", () => {
    expect(vendorSlugFromName("Åkerströms Örebro AB")).toBe("akerstroms-orebro-ab");
    expect(vendorSlugFromName("  Café & Co. 365 ")).toBe("cafe-co-365");
    expect(vendorSlugFromName("!!!")).toBe("");
  });
  it("tar emot webbplats med eller utan https och avvisar annat", () => {
    expect(normalizeWebsite("")).toBeNull();
    expect(normalizeWebsite("leverantor.se")).toBe("https://leverantor.se/");
    expect(normalizeWebsite("https://leverantor.se/produkt")).toBe("https://leverantor.se/produkt");
    expect(normalizeWebsite("inte en adress")).toBe(false);
  });
});
