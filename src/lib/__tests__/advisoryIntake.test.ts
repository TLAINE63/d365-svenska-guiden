import { describe, expect, it } from "vitest";
import { agreementVersion, resolveIntake } from "@/lib/advisoryIntake";

const answers = { size: "1000_4999", scope: "system", timeline: "0_3", role: "decision" };
const now = new Date("2026-12-17T16:00:00Z");
const TEXT = "Avtalstext som Thomas har skrivit.";

describe("större rådgivningsuppdrag: sekretess", () => {
  it("kräver godkännande när en avtalstext finns", () => {
    const r = resolveIntake({ ...answers, confidentiality: "requested" }, TEXT, now);
    expect(r).toMatchObject({ ok: false, status: 400 });
  });

  it("sparar godkännandet med tidpunkt, version och den godkända texten", () => {
    const r = resolveIntake({ ...answers, confidentiality: "accepted", version: agreementVersion(TEXT) }, TEXT, now);
    expect(r).toEqual({ ok: true, intake: { ...answers, confidentiality: { status: "accepted", at: "2026-12-17T16:00:00.000Z", version: agreementVersion(TEXT), text: TEXT } } });
  });

  it("avvisar ett godkännande av en äldre version av texten", () => {
    const r = resolveIntake({ ...answers, confidentiality: "accepted", version: agreementVersion("Gammal text") }, TEXT, now);
    expect(r).toMatchObject({ ok: false, status: 409 });
  });

  it("låter ingen godkänna ett avtal som saknar text, bara önska ett", () => {
    expect(resolveIntake({ ...answers, confidentiality: "accepted", version: "x" }, "  ", now)).toMatchObject({ ok: false, status: 409 });
    const r = resolveIntake({ ...answers, confidentiality: "requested" }, null, now);
    expect(r).toMatchObject({ ok: true, intake: { confidentiality: { status: "requested", version: null, text: null } } });
  });

  it("kräver svar på alla fyra frågorna", () => {
    expect(resolveIntake({ ...answers, role: "", confidentiality: "none" }, null, now)).toMatchObject({ ok: false, status: 400 });
    expect(resolveIntake({ ...answers, size: "enormt", confidentiality: "none" }, null, now)).toMatchObject({ ok: false, status: 400 });
  });
});
