import { describe, expect, it } from "vitest";
import { parseCc, splitCc } from "../../supabase/functions/partner-invitations/ccRecipients";

describe("Kopiemottagare i avtalsutskick", () => {
  it("släpper bara igenom sajtens och partnerns egna domäner", () => {
    const list = parseCc(["Thomas@dynamicfactory.se, anna@partner.se", "utomstaende@example.com"])!;
    expect(splitCc(list, ["d365.se", "dynamicfactory.se", "partner.se"])).toEqual({
      allowed: ["thomas@dynamicfactory.se", "anna@partner.se"],
      skipped: ["utomstaende@example.com"],
    });
  });
  it("avvisar felaktiga adresser, fel typ och fler än fem kopior", () => {
    expect(parseCc("inte-en-adress")).toBeNull();
    expect(parseCc([{ a: 1 }])).toBeNull();
    expect(parseCc(Array.from({ length: 6 }, (_, i) => `a${i}@d365.se`))).toBeNull();
    expect(parseCc(undefined)).toEqual([]);
  });
});
