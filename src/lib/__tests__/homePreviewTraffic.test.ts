import { beforeEach, describe, expect, it } from "vitest";
import { isHomePreviewTraffic } from "../homePreviewTraffic";

describe("isolated homepage preview traffic", () => {
  beforeEach(() => { sessionStorage.clear(); window.history.replaceState({}, "", "/"); });
  it("keeps ordinary homepage visitors included", () => {
    expect(isHomePreviewTraffic()).toBe(false);
  });
  it("excludes the homepage preview", () => {
    window.history.replaceState({}, "", "/forhandsvisning/startsida/");
    expect(isHomePreviewTraffic()).toBe(true);
  });
  it("keeps onward tool visits in the test tab excluded", () => {
    window.history.replaceState({}, "", "/forhandsvisning/startsida/");
    expect(isHomePreviewTraffic()).toBe(true);
    window.history.replaceState({}, "", "/kostnad/");
    expect(isHomePreviewTraffic()).toBe(true);
  });
  it("does not change unrelated preview behaviour", () => {
    window.history.replaceState({}, "", "/forhandsvisning/premiumprofil/");
    expect(isHomePreviewTraffic()).toBe(false);
  });
});