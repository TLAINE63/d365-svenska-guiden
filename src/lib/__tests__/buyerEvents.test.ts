import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ACTIVITY_REDIRECTS, BUYER_ACTIVITIES, activityForPath, activityRedirectTarget, buyerEventPath, buyerToolForPath, consumeActivityPush, expectActivityPush, isActivityPath, recordBuyerEvent, signalBuyerActivity } from "../buyerEvents";
import { contactActivityFor } from "../contactLevels";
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
    expect(isActivityPath("/ai-readiness/resultat/")).toBe(false);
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

describe("köpresan F.6: övriga verktyg och formulär", () => {
  beforeEach(() => {
    sessionStorage.clear();
    window.history.replaceState({}, "", "/kostnad/");
    vi.stubGlobal("fetch", vi.fn(() => Promise.resolve(new Response("{}"))));
    vi.useFakeTimers();
  });
  afterEach(() => vi.useRealTimers());

  it("ger adresserna i instruktionen och skickar direkta anrop till respektive huvudsida", () => {
    const expected: [string, string][] = [
      ["/ERPbehovsanalys/resultat/", "/ERPbehovsanalys/"], ["/ERPbehovsanalys/paborjad/", "/ERPbehovsanalys/"],
      ["/kravspecifikation/nedladdad/", "/kravspecifikation/"], ["/beslutsmognad/paborjad/", "/beslutsmognad/"],
      ["/beslutsmognad/resultat/", "/beslutsmognad/"], ["/befintlig-kund/resultat/", "/befintlig-kund/"],
      ["/kostnad/resultat/", "/kostnad/"], ["/implementationskalkylator/resultat/", "/implementationskalkylator/"],
      ["/verksamhetsvardering/resultat/", "/verksamhetsvardering/"], ["/businesscentral/roi-kalkylator/resultat/", "/businesscentral/roi-kalkylator/"],
      ["/d365sales/matchningstest/resultat/", "/d365sales/matchningstest/"], ["/jamfor-partners/resultat/", "/jamfor-partners/"],
      ["/kortlista/klar/", "/kortlista/"], ["/konto/plan-sparad/", "/underlag/"], ["/kostnad/resultat-skickat/", "/kostnad/"],
      ["/forfragan/skickad/", "/forfragan/"], ["/second-opinion/skickad/", "/second-opinion/"], ["/kontakt/skickad/", "/kontakt/"],
      ["/bokning/klick/", "/"],
    ];
    for (const [from, to] of expected) expect(activityRedirectTarget(from), from).toBe(to);
  });

  it("har bara fasta adresser utan parametrar, och ingen adress delas av två händelser", () => {
    const paths = BUYER_ACTIVITIES.map((a) => a.path);
    expect(new Set(paths).size).toBe(paths.length);
    for (const p of paths) expect(p).toMatch(/^\/[A-Za-z0-9/-]+\/$/);
    expect(ACTIVITY_REDIRECTS.every((r) => r.from !== r.to)).toBe(true);
  });

  it("hittar verktyget från huvudsidan och från dess aktivitetsadresser, men aldrig från startsidan", () => {
    expect(buyerToolForPath("/kostnad/")).toBe("kostnad");
    expect(buyerToolForPath("/kostnad/resultat/")).toBe("kostnad");
    expect(buyerToolForPath("/erpbehovsanalys/resultat")).toBe("erp-behovsanalys");
    expect(buyerToolForPath("/")).toBeNull();
    expect(buyerToolForPath("/partner/columbus/")).toBeNull();
    expect(activityForPath("/BOKNING/klick/?x=1")?.event_type).toBe("booking_click");
  });

  it("skiljer partnerförfrågan, second opinion och kontakt med d365.se", () => {
    expect(contactActivityFor("partner", null)).toEqual({ type: "request_submitted", tool: "forfragan" });
    expect(contactActivityFor("advisory", "second_opinion")).toEqual({ type: "second_opinion_submitted", tool: "second-opinion" });
    expect(contactActivityFor("advisory", "cost_help")).toEqual({ type: "contact_submitted", tool: "kontakt" });
    expect(contactActivityFor("question", "question")).toEqual({ type: "contact_submitted", tool: "kontakt" });
  });

  it("visar aktivitetsadressen en stund, återställer sidans adress och registrerar bara en gång per session", () => {
    expect(signalBuyerActivity("booking_click", "bokning")).toBe(true);
    expect(window.location.pathname).toBe("/bokning/klick/");
    // En händelse och en sidvisning, utan något annat än fasta värden.
    const bodies = vi.mocked(fetch).mock.calls.map((c) => JSON.parse((c[1] as RequestInit).body as string));
    expect(bodies).toHaveLength(2);
    expect(bodies[0]).toMatchObject({ event_type: "booking_click", tool: "bokning" });
    expect(bodies[1]).toMatchObject({ page_path: "/bokning/klick/" });
    vi.advanceTimersByTime(3100);
    expect(window.location.pathname).toBe("/kostnad/");
    expect(signalBuyerActivity("booking_click", "bokning")).toBe(false);
    expect(window.location.pathname).toBe("/kostnad/");
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("ger ingen händelse för en kombination som saknar adress", () => {
    expect(signalBuyerActivity("kravspec_downloaded", "kostnad")).toBe(false);
    expect(fetch).not.toHaveBeenCalled();
  });
});
