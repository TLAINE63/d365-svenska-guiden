import { describe, it, expect } from "vitest";

describe("öppen partnerstatistik: sidlistan", () => {
  it("döljer enskilda partners siffror men behåller gemensamma partnersidor", async () => {
    const { publicPagePath } = await import("../../supabase/functions/_shared/publicPagePath.ts");
    expect(publicPagePath("/partner/adbriq/")).toBeNull();
    expect(publicPagePath("/partner/columbus/?utm_source=test")).toBeNull();
    expect(publicPagePath("/PARTNER/fellowmind/")).toBeNull();
    expect(publicPagePath("/basic/modia/")).toBeNull();
    expect(publicPagePath("/partner/columbus/business-central/")).toBeNull();
    expect(publicPagePath("/alla-d365-partners/")).toBe("/alla-d365-partners/");
    expect(publicPagePath("/partnerprogram/")).toBe("/partnerprogram/");
  });
  it("visar aldrig personliga länkar eller interna sidor", async () => {
    const { publicPagePath } = await import("../../supabase/functions/_shared/publicPagePath.ts");
    expect(publicPagePath("/isv-profil/3f9a1c0b7d2e4f6a8b1c3d5e7f9a0b2c4d6e8f1a")).toBeNull();
    expect(publicPagePath("/partner-update/abc")).toBeNull();
    expect(publicPagePath("/redaktion/nyhetsbrev")).toBeNull();
    expect(publicPagePath("/admin")).toBeNull();
    expect(publicPagePath("/nagot/3f9a1c0b7d2e4f6a8b1c3d5e")).toBeNull();
    expect(publicPagePath("/nagot/0b9c1f2e-7a4d-4c3b-9e21-5d6f7a8b9c0d")).toBeNull();
  });
  it("behåller publika sidor och tar bort frågesträngar", async () => {
    const { publicPagePath } = await import("../../supabase/functions/_shared/publicPagePath.ts");
    expect(publicPagePath("/businesscentral/")).toBe("/businesscentral/");
    expect(publicPagePath("/valjdynamics365partner/?token=hemlig")).toBe("/valjdynamics365partner/");
    expect(publicPagePath("/guider/budget-prognos-planering-dynamics-365/")).toBe("/guider/budget-prognos-planering-dynamics-365/");
  });
});
