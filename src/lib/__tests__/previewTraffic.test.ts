import { afterEach, describe, expect, it, vi } from "vitest";

// Mekanismen testas med en påhittad adress, oberoende av vilka förhandsvisningar som är aktiva.
vi.mock("@/lib/previewPaths", () => {
  const ISOLATED_PREVIEW_PATHS = ["/forhandsvisning/exempel/"];
  return { ISOLATED_PREVIEW_PATHS, isIsolatedPreviewPath: (p: string) => ISOLATED_PREVIEW_PATHS.includes(p.endsWith("/") ? p : `${p}/`), isCampaignPath: (p: string) => p.startsWith("/isv-erbjudande/") };
});
import { isIsolatedPreviewPath, isPreviewTraffic, previewBoundaryCrossed, resetPreviewLoadState } from "@/lib/previewTraffic";

const go = (path: string) => window.history.replaceState({}, "", path);
/** Motsvarar en ny sidladdning på adressen. */
const load = (path: string) => { go(path); resetPreviewLoadState(); isPreviewTraffic(); };

describe("förhandsvisningens mätspärr", () => {
  afterEach(() => { window.sessionStorage.clear(); load("/"); });

  it("gäller bara förhandsvisningens adress, inte den publicerade sidan", () => {
    expect(isIsolatedPreviewPath("/forhandsvisning/exempel/")).toBe(true);
    expect(isIsolatedPreviewPath("/forhandsvisning/exempel")).toBe(true);
    expect(isIsolatedPreviewPath("/aktuellt/")).toBe(false);
    expect(isIsolatedPreviewPath("/partnernytt/")).toBe(false);
  });

  it("den införda sidan /aktuellt/ och den gamla förhandsvisningsadressen har ingen spärr", async () => {
    const real = await vi.importActual<typeof import("@/lib/previewPaths")>("@/lib/previewPaths");
    // Branschsidor 2027 är publicerade och de gamla adresserna leder till de publicerade sidorna, som mäts som vanligt. Tidsresans nya översikt är införd på /tidsresan/. Enda aktiva förhandsvisningarna är Min D365-plan (Etapp 4A) och ISV-design.
    expect(real.ISOLATED_PREVIEW_PATHS).toEqual(["/forhandsvisning/min-d365-plan/", "/forhandsvisning/isv-design/"]);
    expect(real.isIsolatedPreviewPath("/underlag/")).toBe(false);
    expect(real.isIsolatedPreviewPath("/forhandsvisning/branscher/")).toBe(false);
    expect(real.isIsolatedPreviewPath("/forhandsvisning/bransch/tillverkning")).toBe(false);
    expect(real.isIsolatedPreviewPath("/forhandsvisning/bransch-livsmedel/")).toBe(false);
    expect(real.isIsolatedPreviewPath("/branscher/livsmedel-processindustri/")).toBe(false);
    expect(real.isIsolatedPreviewPath("/branscher/")).toBe(false);
    expect(real.isIsolatedPreviewPath("/aktuellt/")).toBe(false);
    expect(real.isIsolatedPreviewPath("/forhandsvisning/aktuellt/")).toBe(false);
  });

  it("vanliga besök mäts som förut", () => {
    load("/aktuellt/");
    expect(isPreviewTraffic()).toBe(false);
    expect(previewBoundaryCrossed()).toBe(false);
  });

  it("förhandsvisningen mäts inte", () => {
    load("/forhandsvisning/exempel/?typ=kundcase");
    expect(isPreviewTraffic()).toBe(true);
    expect(previewBoundaryCrossed()).toBe(false);
  });

  it("klick vidare från förhandsvisningen begär omladdning och är tyst tills den skett", () => {
    load("/forhandsvisning/exempel/");
    go("/partnernytt/");
    expect(previewBoundaryCrossed()).toBe(true);
    expect(isPreviewTraffic()).toBe(true);
  });

  it("efter omladdningen mäts den vanliga sidan igen, även om fliken tidigare visat förhandsvisningen", () => {
    load("/forhandsvisning/exempel/");
    window.sessionStorage.setItem("d365_preview_test", "1"); // markering från den äldre spärren
    load("/partnernytt/");
    expect(isPreviewTraffic()).toBe(false);
    expect(previewBoundaryCrossed()).toBe(false);
    expect(window.sessionStorage.getItem("d365_preview_test")).toBeNull();
  });

  it("en vanlig sida som går till förhandsvisningen blir omätt direkt och begär omladdning", () => {
    load("/aktuellt/");
    go("/forhandsvisning/exempel/");
    expect(isPreviewTraffic()).toBe(true);
    expect(previewBoundaryCrossed()).toBe(true);
  });

  it("ett personligt ISV-erbjudande mäts inte som vanligt besök, och nästa vanliga sida laddas om och mäts", () => {
    load("/isv-erbjudande/abc/");
    expect(isPreviewTraffic()).toBe(true);
    go("/isvprogram/");
    expect(previewBoundaryCrossed()).toBe(true);
    load("/isvprogram/");
    expect(isPreviewTraffic()).toBe(false);
  });
});
