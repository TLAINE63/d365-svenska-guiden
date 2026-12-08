import { afterEach, describe, expect, it } from "vitest";
import { isIsolatedPreviewPath, isPreviewTraffic, previewBoundaryCrossed, resetPreviewLoadState } from "@/lib/previewTraffic";

const go = (path: string) => window.history.replaceState({}, "", path);
/** Motsvarar en ny sidladdning på adressen. */
const load = (path: string) => { go(path); resetPreviewLoadState(); isPreviewTraffic(); };

describe("förhandsvisningens mätspärr", () => {
  afterEach(() => { window.sessionStorage.clear(); load("/"); });

  it("gäller bara förhandsvisningens adress, inte den publicerade sidan", () => {
    expect(isIsolatedPreviewPath("/forhandsvisning/aktuellt/")).toBe(true);
    expect(isIsolatedPreviewPath("/forhandsvisning/aktuellt")).toBe(true);
    expect(isIsolatedPreviewPath("/aktuellt/")).toBe(false);
    expect(isIsolatedPreviewPath("/partnernytt/")).toBe(false);
  });

  it("vanliga besök mäts som förut", () => {
    load("/aktuellt/");
    expect(isPreviewTraffic()).toBe(false);
    expect(previewBoundaryCrossed()).toBe(false);
  });

  it("förhandsvisningen mäts inte", () => {
    load("/forhandsvisning/aktuellt/?typ=kundcase");
    expect(isPreviewTraffic()).toBe(true);
    expect(previewBoundaryCrossed()).toBe(false);
  });

  it("klick vidare från förhandsvisningen begär omladdning och är tyst tills den skett", () => {
    load("/forhandsvisning/aktuellt/");
    go("/partnernytt/");
    expect(previewBoundaryCrossed()).toBe(true);
    expect(isPreviewTraffic()).toBe(true);
  });

  it("efter omladdningen mäts den vanliga sidan igen, även om fliken tidigare visat förhandsvisningen", () => {
    load("/forhandsvisning/aktuellt/");
    window.sessionStorage.setItem("d365_preview_test", "1"); // markering från den äldre spärren
    load("/partnernytt/");
    expect(isPreviewTraffic()).toBe(false);
    expect(previewBoundaryCrossed()).toBe(false);
    expect(window.sessionStorage.getItem("d365_preview_test")).toBeNull();
  });

  it("en vanlig sida som går till förhandsvisningen blir omätt direkt och begär omladdning", () => {
    load("/aktuellt/");
    go("/forhandsvisning/aktuellt/");
    expect(isPreviewTraffic()).toBe(true);
    expect(previewBoundaryCrossed()).toBe(true);
  });
});
