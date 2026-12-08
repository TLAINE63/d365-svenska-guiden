import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { internalMarker, isInternalBrowser, markInternalBrowser } from "../internalTraffic";

const MARKER = `v1.1900000000.${"a".repeat(64)}`;

describe("intern trafik (köpresan Del C)", () => {
  beforeEach(() => {
    document.cookie = "d365_internal=; Max-Age=0; Path=/";
    window.sessionStorage.clear();
    window.localStorage.clear();
  });
  afterEach(() => vi.unstubAllGlobals());

  it("en vanlig besökare räknas inte som intern", () => {
    expect(isInternalBrowser()).toBe(false);
  });

  it("ett eget värde i kakan eller en inloggningsnyckel i fliken ger ingen intern markering", () => {
    document.cookie = "d365_internal=1; Path=/";
    window.localStorage.setItem("d365_internal_marker", "1");
    window.sessionStorage.setItem("editor_token", "x");
    expect(isInternalBrowser()).toBe(false);
    expect(internalMarker()).toBeNull();
  });

  it("utan personalinloggning begärs ingen markering", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    await markInternalBrowser(null);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(isInternalBrowser()).toBe(false);
  });

  it("webbläsaren räknas som intern efter inloggning, även när sessionen är slut", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ marker: MARKER }) });
    vi.stubGlobal("fetch", fetchMock);
    await markInternalBrowser("personal-token");
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe("Bearer personal-token");
    window.sessionStorage.clear(); // utloggad
    expect(isInternalBrowser()).toBe(true);
    expect(internalMarker()).toBe(MARKER);
  });

  it("ett nekat svar från servern ger ingen markering", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, json: async () => ({ error: "Inte behörig." }) }));
    await markInternalBrowser("utgangen-token");
    expect(isInternalBrowser()).toBe(false);
  });
});
