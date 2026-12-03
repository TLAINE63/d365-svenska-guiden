import { beforeEach, describe, expect, it, vi } from "vitest";
import { ACTIVITY_REDIRECTS, activityRedirectTarget, buyerEventPath, consumeActivityPush, expectActivityPush, isActivityPath, recordBuyerEvent } from "../buyerEvents";
import { activityRedirectHtml, SIGNAL_PATHS } from "../signalPaths";

describe("köpresan Del F: pilot för Kom igång", () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.stubGlobal("fetch", vi.fn(() => Promise.resolve(new Response("{}"))));
  });

  it("ger fasta adresser utan parametrar för påbörjad och genomförd", () => {
    expect(buyerEventPath("tool_started", "kom-igang")).toBe("/kom-igang/paborjad/");
    expect(buyerEventPath("tool_completed", "kom-igang")).toBe("/kom-igang/resultat/");
    expect(buyerEventPath("tool_completed", "okant")).toBeNull();
  });

  it("skickar direkta anrop av båda adresserna till /kom-igang/", () => {
    expect(activityRedirectTarget("/kom-igang/resultat/")).toBe("/kom-igang/");
    expect(activityRedirectTarget("/kom-igang/paborjad")).toBe("/kom-igang/");
    expect(activityRedirectTarget("/kom-igang/resultat/?a=1")).toBe("/kom-igang/");
    expect(activityRedirectTarget("/kom-igang/")).toBeNull();
    expect(isActivityPath("/kostnad/resultat/")).toBe(false);
    const html = activityRedirectHtml("/kom-igang/");
    expect(html).toContain('content="0; url=/kom-igang/"');
    expect(html).toContain('content="noindex, follow"');
    expect(html).not.toContain("radar");
  });

  it("ger aktivitetsadresserna ingen egen förgenererad sida", () => {
    for (const r of ACTIVITY_REDIRECTS) expect(SIGNAL_PATHS).not.toContain(r.from);
  });

  it("registrerar en händelse högst en gång per session och verktyg", () => {
    expect(recordBuyerEvent("tool_started", "kom-igang")).toBe(true);
    expect(recordBuyerEvent("tool_started", "kom-igang")).toBe(false);
    expect(recordBuyerEvent("tool_completed", "kom-igang")).toBe(true);
    expect(recordBuyerEvent("tool_completed", "kom-igang")).toBe(false);
    expect(fetch).toHaveBeenCalledTimes(2);
    const body = JSON.parse((vi.mocked(fetch).mock.calls[0][1] as RequestInit).body as string);
    expect(Object.keys(body).sort()).toEqual(["event_type", "internal", "session_id", "tool"]);
  });

  it("räknar aktivitetsadressen bara efter ett eget adressbyte, och bara en gång", () => {
    expect(consumeActivityPush("/kom-igang/resultat/")).toBe(false);
    expectActivityPush("/kom-igang/resultat/");
    expect(consumeActivityPush("/kom-igang/resultat")).toBe(true);
    expect(consumeActivityPush("/kom-igang/resultat/")).toBe(false);
  });
});
