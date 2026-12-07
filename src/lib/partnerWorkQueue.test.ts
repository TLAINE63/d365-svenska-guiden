import { describe, expect, it } from "vitest";
import { buildWorkQueue } from "./partnerWorkQueue";
import { partnerFingerprint } from "./partnerFingerprint.mjs";

const base = { slug: "alfa", name: "Alfa", applications: ["Business Central"], industries: ["Tillverkningsindustri"], geography: ["Sverige"], product_filters: { bc: { companySize: ["1-49", "50-99"], contactEmail: "a@alfa.se" } } };
const admin = [{ id: "1", name: "Alfa", slug: "alfa", information_status: "verified", information_verified_at: "2026-11-01", partner_updated_at: "2026-10-01" }];
const queue = (over: Partial<Parameters<typeof buildWorkQueue>[0]> = {}) => buildWorkQueue({ live: [base], admin, published: { alfa: partnerFingerprint(base) }, copy: {}, blockedContact: [], ...over });
const kinds = (rows: ReturnType<typeof buildWorkQueue>) => rows.flatMap((r) => r.issues.map((i) => i.kind));

describe("Redaktionens arbetskö", () => {
  it("är tom när inget avviker", () => {
    expect(queue()).toEqual([]);
  });

  it("visar vilka uppgifter som ändrats sedan senaste publicering", () => {
    const rows = queue({ live: [{ ...base, geography: ["Sverige", "Norden"] }] });
    expect(rows[0].issues).toHaveLength(1);
    expect(rows[0].issues[0]).toMatchObject({ kind: "ej-publicerat", detail: "Geografi" });
  });

  it("räknar inte en ändrad kontaktadress eller ett tomt fält som en ändring", () => {
    const live = [{ ...base, secondary_industries: [], product_filters: { bc: { companySize: ["1-49", "50-99"], contactEmail: "ny@alfa.se" } } }];
    expect(queue({ live })).toEqual([]);
  });

  it("tar med en ny profil och en avpublicerad profil", () => {
    const rows = queue({ live: [base, { slug: "beta", name: "Beta" }], published: { alfa: partnerFingerprint(base), gamma: {} } });
    expect(rows.map((r) => r.slug).sort()).toEqual(["beta", "gamma"]);
  });

  it("hoppar över publiceringsjämförelsen när avtrycket saknas", () => {
    expect(queue({ published: null })).toEqual([]);
  });

  it("flaggar partner som uppdaterat efter verifieringen", () => {
    const rows = queue({ admin: [{ ...admin[0], partner_updated_at: "2026-12-01" }] });
    expect(kinds(rows)).toEqual(["andrad-efter-verifiering"]);
  });

  it("flaggar redaktionell text utan stöd i partnerns uppgifter", () => {
    const rows = queue({ copy: { alfa: { headline: "Business Central för tillverkning", intro: "Levererar i hela Norden." } } });
    expect(kinds(rows)).toEqual(["dold-text"]);
    expect(rows[0].issues[0].detail).toContain("Norden");
  });

  it("flaggar saknad kontaktväg och intervall med lucka", () => {
    const live = [{ ...base, product_filters: { bc: { companySize: ["1-49", "250-999"] } } }];
    const rows = queue({ live, published: { alfa: partnerFingerprint(live[0]) }, blockedContact: ["alfa"] });
    expect(kinds(rows).sort()).toEqual(["intervallfel", "saknar-kontaktvag"]);
  });
});
