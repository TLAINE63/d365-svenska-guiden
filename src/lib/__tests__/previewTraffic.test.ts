import { afterEach, describe, expect, it } from "vitest";
import { isIsolatedPreviewPath, isPreviewTraffic } from "@/lib/previewTraffic";

const go = (path: string) => window.history.replaceState({}, "", path);

describe("förhandsvisningens mätspärr", () => {
  afterEach(() => { window.sessionStorage.clear(); go("/"); });

  it("gäller bara förhandsvisningens adress, inte den publicerade sidan", () => {
    expect(isIsolatedPreviewPath("/forhandsvisning/aktuellt/")).toBe(true);
    expect(isIsolatedPreviewPath("/forhandsvisning/aktuellt")).toBe(true);
    expect(isIsolatedPreviewPath("/aktuellt/")).toBe(false);
    expect(isIsolatedPreviewPath("/partnernytt/")).toBe(false);
  });

  it("vanliga besök mäts som förut", () => {
    go("/aktuellt/");
    expect(isPreviewTraffic()).toBe(false);
  });

  it("fliken förblir omätt även efter klick vidare från förhandsvisningen", () => {
    go("/forhandsvisning/aktuellt/?typ=kundcase");
    expect(isPreviewTraffic()).toBe(true);
    go("/partnernytt/");
    expect(isPreviewTraffic()).toBe(true);
  });
});
