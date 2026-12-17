import { describe, expect, it } from "vitest";
import { agreementToHtml, agreementVersion, canSetNdaState, ndaState, resolveIntake } from "@/lib/advisoryIntake";

const answers = { size: "1000_4999", scope: "system", timeline: "0_3", role: "decision" };
const now = new Date("2026-12-17T16:00:00Z");
const TEXT = "Avtalstext som Thomas har skrivit.";
const signer = { org_number: "5590456041", title: "CFO", authority: true };
const accept = { ...answers, ...signer, confidentiality: "accepted", version: agreementVersion(TEXT) };

describe("större rådgivningsuppdrag: sekretess", () => {
  it("låter ingen godkänna digitalt förrän Thomas har slagit på det, bara önska avtalet", () => {
    expect(resolveIntake(accept, TEXT, now, false)).toMatchObject({ ok: false, status: 409 });
    expect(resolveIntake({ ...answers, confidentiality: "requested" }, TEXT, now, false)).toMatchObject({ ok: true, intake: { confidentiality: { status: "requested", state: "requested", text: null } } });
  });

  it("sparar godkännandet med tidpunkt, version, text och undertecknarens uppgifter, i väntan på Moveahead", () => {
    const r = resolveIntake(accept, TEXT, now, true);
    expect(r).toEqual({ ok: true, intake: { ...answers, confidentiality: { status: "accepted", at: "2026-12-17T16:00:00.000Z", version: agreementVersion(TEXT), text: TEXT, org_number: "559045-6041", title: "CFO", authority: true, state: "pending", state_at: "2026-12-17T16:00:00.000Z" } } });
  });

  it("kräver organisationsnummer, befattning och behörighet för ett digitalt godkännande", () => {
    expect(resolveIntake({ ...accept, org_number: "12345" }, TEXT, now, true)).toMatchObject({ ok: false, status: 400 });
    expect(resolveIntake({ ...accept, title: " " }, TEXT, now, true)).toMatchObject({ ok: false, status: 400 });
    expect(resolveIntake({ ...accept, authority: false }, TEXT, now, true)).toMatchObject({ ok: false, status: 400 });
  });

  it("avvisar ett godkännande av en äldre version av texten", () => {
    expect(resolveIntake({ ...accept, version: agreementVersion("Gammal text") }, TEXT, now, true)).toMatchObject({ ok: false, status: 409 });
  });

  it("låter ingen godkänna ett avtal som saknar text", () => {
    expect(resolveIntake({ ...accept, version: "x" }, "  ", now, true)).toMatchObject({ ok: false, status: 409 });
  });

  it("håller sekretessavtalet frivilligt även när det kan godkännas digitalt", () => {
    expect(resolveIntake({ ...answers, confidentiality: "none" }, TEXT, now, true)).toMatchObject({ ok: true, intake: { confidentiality: { status: "none" } } });
  });

  it("kräver svar på alla fyra frågorna", () => {
    expect(resolveIntake({ ...answers, role: "", confidentiality: "none" }, null, now)).toMatchObject({ ok: false, status: 400 });
    expect(resolveIntake({ ...answers, size: "enormt", confidentiality: "none" }, null, now)).toMatchObject({ ok: false, status: 400 });
  });

  it("går bara Begärt, Inväntar godkännande, Giltigt, ett steg i taget", () => {
    const requested = { status: "requested" as const, at: "", version: null, text: null };
    const accepted = { status: "accepted" as const, at: "", version: "v", text: TEXT };
    expect(ndaState(requested)).toBe("requested");
    expect(ndaState(accepted)).toBe("pending");
    expect(canSetNdaState(requested, "pending")).toBe(true);
    expect(canSetNdaState(requested, "valid")).toBe(false);
    expect(canSetNdaState(accepted, "valid")).toBe(true);
    expect(canSetNdaState({ ...accepted, state: "valid" }, "pending")).toBe(false);
    expect(canSetNdaState({ status: "none", at: "", version: null, text: null }, "pending")).toBe(false);
  });

  it("visar avtalstexten som HTML utan att släppa igenom kod", () => {
    expect(agreementToHtml("# Avtal\n\n## 1. Syfte\n\nText **viktig** <script>\n\n- Ett\n- Två")).toBe("<h3>Avtal</h3><h4>1. Syfte</h4><p>Text <strong>viktig</strong> &lt;script&gt;</p><ul><li>Ett</li><li>Två</li></ul>");
  });
});
