import { describe, expect, it } from "vitest";
import { defaultAnnualEnd, periodError, presenceProductCount } from "../commercialAgreements";

describe("interna avtalsuppgifter", () => {
  it("föreslår en tolvmånadersperiod", () => expect(defaultAnnualEnd("2027-01-01")).toBe("2027-12-31"));
  it("tillåter extra bjudna månader i en längre årsperiod", () => expect(periodError("2026-12-01", "2027-12-31")).toBeNull());
  it("nekar slutdatum före start", () => expect(periodError("2027-01-01", "2026-12-31")).not.toBeNull());
  it("nekar ogiltiga datum", () => expect(periodError("2027-02-30", null)).not.toBeNull());
  it("räknar tre inkluderade tilläggsprodukter och valda extra", () => { expect(presenceProductCount(0)).toBe(3); expect(presenceProductCount(4)).toBe(7); });
  it("nekar negativa eller halva produkter", () => { expect(() => presenceProductCount(-1)).toThrow(); expect(() => presenceProductCount(1.5)).toThrow(); });
});