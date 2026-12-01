import { describe, it, expect } from "vitest";

const load = () => import("../../supabase/functions/_shared/consent.ts");
const day = (d: string, n: Partial<Record<"shown" | "accepted" | "declined" | "custom" | "custom_marketing", number>>) =>
  ({ day: d, site: "d365.se", consent_version: "samtycke-2026-12", shown: 0, accepted: 0, declined: 0, custom: 0, custom_marketing: 0, ...n });

describe("samtycke.csv", () => {
  it("summerar per månad: egna val med marknadsföring räknas som godkända, övriga egna val som nej", async () => {
    const { consentMonthlyRows } = await load();
    expect(consentMonthlyRows([
      day("2026-12-01", { shown: 10, accepted: 3, declined: 2, custom: 2, custom_marketing: 1 }),
      day("2026-12-02", { shown: 5, accepted: 1, declined: 1 }),
    ])).toEqual([{ month: "2026-12", site: "d365.se", consent_version: "samtycke-2026-12", banner_shown: "15", marketing_accepted: "5", declined: "4", no_choice: "6" }]);
  });

  it("låter aldrig no_choice bli negativt", async () => {
    const { consentMonthlyRows } = await load();
    expect(consentMonthlyRows([day("2027-01-03", { shown: 1, accepted: 2, declined: 1 })])[0].no_choice).toBe("0");
  });

  it("avvisar okänt event, okänd sajt och saknad textversion", async () => {
    const { validConsentEvent } = await load();
    expect(validConsentEvent({ site: "d365.se", event: "hacka" })).toBeNull();
    expect(validConsentEvent({ site: "d365.se", event: "shown" })).toBeNull();
    expect(validConsentEvent({ site: "annan.se", event: "shown", consent_version: "samtycke-2026-12" })).toBeNull();
    expect(validConsentEvent({ site: "d365.se", event: "custom_on", consent_version: "samtycke-2026-12" })).toEqual({ site: "d365.se", event: "custom_on", consent_version: "samtycke-2026-12" });
  });
});
