import { beforeEach, describe, expect, it } from "vitest";
import { isInternalBrowser, markInternalBrowser } from "../internalTraffic";

describe("intern trafik (köpresan Del C)", () => {
  beforeEach(() => {
    document.cookie = "d365_internal=; Max-Age=0; Path=/";
    window.sessionStorage.clear();
  });

  it("en vanlig besökare räknas inte som intern", () => {
    expect(isInternalBrowser()).toBe(false);
  });

  it("webbläsaren räknas som intern efter inloggning, även när sessionen är slut", () => {
    markInternalBrowser();
    window.sessionStorage.clear(); // utloggad
    expect(isInternalBrowser()).toBe(true);
    expect(document.cookie).toContain("d365_internal=1");
  });

  it("en inloggad flik räknas som intern även utan kaka", () => {
    window.sessionStorage.setItem("editor_token", "x");
    expect(isInternalBrowser()).toBe(true);
  });
});
