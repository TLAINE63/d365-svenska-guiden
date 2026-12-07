import { describe, expect, it } from "vitest";
import { EMPLOYEE_BANDS, REVENUE_BANDS, contiguousGroups, employeeRangeText, segmentRangeIssues, segmentRangeProblem, toggleContiguousRange } from "@/lib/segmentRange";
import { targetSegment } from "@/lib/premiumCard";
import { revenueSpan } from "@/lib/premiumProfileView";

const NB = "\u00A0";

describe("sammanhängande målgruppsintervall (tvingande regel)", () => {
  it("godkänner ett enskilt och flera sammanhängande intervall, för både anställda och omsättning", () => {
    expect(segmentRangeProblem(EMPLOYEE_BANDS, ["50-99"])).toBeNull();
    expect(segmentRangeProblem(EMPLOYEE_BANDS, ["250-999", "50-99", "100-249"])).toBeNull();
    expect(segmentRangeProblem(REVENUE_BANDS, ["25-99 MSEK", "100-499 MSEK"])).toBeNull();
    expect(segmentRangeProblem(EMPLOYEE_BANDS, [])).toBeNull();
    expect(segmentRangeProblem(EMPLOYEE_BANDS, undefined)).toBeNull();
  });

  it("avvisar luckor och okända värden", () => {
    expect(segmentRangeProblem(EMPLOYEE_BANDS, ["1-49", "250-999"])).toBe("lucka");
    expect(segmentRangeProblem(REVENUE_BANDS, ["25-99 MSEK", "500-999 MSEK"])).toBe("lucka");
    expect(segmentRangeProblem(EMPLOYEE_BANDS, ["50–249"])).toBe("okant-varde");
    expect(segmentRangeProblem(REVENUE_BANDS, ["50-99"])).toBe("okant-varde");
  });

  it("kontrollerar varje produktområde och dimension för sig", () => {
    const issues = segmentRangeIssues({
      bc: { companySize: ["50-99", "100-249"], revenue: ["25-99 MSEK", "500-999 MSEK"] },
      fsc: { companySize: ["1-49", "1.000-4.999"], revenue: ["500-999 MSEK"] },
      sales: {},
    });
    expect(issues.map((i) => `${i.product}.${i.dimension}:${i.problem}`)).toEqual(["bc.revenue:lucka", "fsc.companySize:lucka"]);
  });

  it("låter inte ett mellanliggande intervall tas bort i formuläret och fyller aldrig i luckor", () => {
    const picked = ["50-99", "100-249", "250-999"];
    expect(toggleContiguousRange(EMPLOYEE_BANDS, picked, "100-249")).toHaveProperty("error");
    expect(toggleContiguousRange(EMPLOYEE_BANDS, picked, "250-999")).toEqual({ next: ["50-99", "100-249"] });
    expect(toggleContiguousRange(EMPLOYEE_BANDS, ["50-99"], "250-999")).toHaveProperty("error");
    expect(toggleContiguousRange(REVENUE_BANDS, ["25-99 MSEK"], "500-999 MSEK")).toHaveProperty("error");
    expect(toggleContiguousRange(REVENUE_BANDS, ["25-99 MSEK"], "100-499 MSEK")).toEqual({ next: ["25-99 MSEK", "100-499 MSEK"] });
  });
});

describe("presentation av intervall", () => {
  it("slår bara ihop sammanhängande intervall och behåller exakta gränser", () => {
    expect(employeeRangeText(["50-99"])).toBe("50–99 anställda");
    expect(employeeRangeText(["250-999", "50-99", "100-249"])).toBe("50–999 anställda");
    expect(employeeRangeText(["250-999", "1.000-4.999", ">5.000"])).toBe("från 250 anställda");
    expect(employeeRangeText([">5.000"])).toBe(`över 5${NB}000 anställda`);
    expect(employeeRangeText(["1.000-4.999"])).toBe(`1${NB}000–4${NB}999 anställda`);
  });

  it("visar äldre data med lucka uppdelat och utökar aldrig målgruppen", () => {
    expect(contiguousGroups(EMPLOYEE_BANDS, ["1-49", "250-999"])).toEqual([[0], [3]]);
    expect(employeeRangeText(["1-49", "250-999"])).toBe("1–49 och 250–999 anställda");
    expect(targetSegment(["1-49", "250-999"])).toEqual({ label: "Mindre företag samt större företag", range: "1–49 och 250–999 anställda" });
    expect(targetSegment(["1-49", "250-999"])?.range).not.toContain("1–999");
    expect(revenueSpan(["25-99 MSEK", "500-999 MSEK"])).toBeNull();
  });

  it("döljer tomma och okända val", () => {
    expect(employeeRangeText([])).toBeNull();
    expect(employeeRangeText(null)).toBeNull();
    expect(employeeRangeText(["okänt"])).toBeNull();
    expect(targetSegment(["okänt"])).toBeNull();
    expect(revenueSpan([])).toBeNull();
    expect(revenueSpan(["100-499 MSEK", "okänt"])).toBeNull();
  });
});
