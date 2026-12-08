import { describe, expect, it } from "vitest";
import { industryPartnerCta } from "../industryPartnerCta";

describe("industryPartnerCta", () => {
  it("visar antalet verifierade partners när sådana finns", () => {
    expect(industryPartnerCta({ verified: 4, basic: 5, loading: false })).toEqual({ kind: "partners", label: "Hitta 4 partners inom branschen" });
    expect(industryPartnerCta({ verified: 1, basic: 0, loading: false }).label).toBe("Hitta en partner inom branschen");
  });
  it("räknar grundprofiler utan ordet övriga när verifierade saknas", () => {
    expect(industryPartnerCta({ verified: 0, basic: 19, loading: false })).toEqual({ kind: "partners", label: "Utforska 19 partners inom branschen" });
  });
  it("leder till rådgivning när branschen saknar registrerade partners", () => {
    expect(industryPartnerCta({ verified: 0, basic: 0, loading: false })).toEqual({ kind: "help", label: "Få hjälp att hitta rätt partner" });
  });
  it("lovar varken antal eller tom lista innan uppgifterna är hämtade", () => {
    expect(industryPartnerCta({ verified: 0, basic: 0, loading: true })).toEqual({ kind: "partners", label: "Utforska partners inom branschen" });
    expect(industryPartnerCta({ verified: 0, basic: 7, loading: true }).label).toBe("Utforska partners inom branschen");
  });
});
