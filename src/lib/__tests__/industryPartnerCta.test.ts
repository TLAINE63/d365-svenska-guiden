import { describe, expect, it } from "vitest";
import { industryPartnerCta } from "../industryPartnerCta";

describe("industryPartnerCta", () => {
  it("räknar verifierade partnerprofiler och grundprofiler tillsammans och visar fördelningen", () => {
    expect(industryPartnerCta({ verified: 4, basic: 8, loading: false })).toEqual({ kind: "partners", label: "Utforska 12 partners inom branschen", detail: "4 verifierade partnerprofiler · 8 grundprofiler" });
  });
  it("visar bara den kategori som har träffar", () => {
    expect(industryPartnerCta({ verified: 3, basic: 0, loading: false })).toEqual({ kind: "partners", label: "Utforska 3 partners inom branschen", detail: "3 verifierade partnerprofiler" });
    expect(industryPartnerCta({ verified: 0, basic: 19, loading: false })).toEqual({ kind: "partners", label: "Utforska 19 partners inom branschen", detail: "19 grundprofiler" });
  });
  it("skriver ental rätt", () => {
    expect(industryPartnerCta({ verified: 1, basic: 0, loading: false })).toEqual({ kind: "partners", label: "Utforska en partner inom branschen", detail: "1 verifierad partnerprofil" });
    expect(industryPartnerCta({ verified: 1, basic: 1, loading: false }).detail).toBe("1 verifierad partnerprofil · 1 grundprofil");
  });
  it("leder till rådgivning när branschen saknar registrerade partners", () => {
    expect(industryPartnerCta({ verified: 0, basic: 0, loading: false })).toEqual({ kind: "help", label: "Få hjälp att hitta rätt partner" });
  });
  it("lovar varken antal eller tom lista innan uppgifterna är hämtade", () => {
    expect(industryPartnerCta({ verified: 0, basic: 0, loading: true })).toEqual({ kind: "partners", label: "Utforska partners inom branschen" });
    expect(industryPartnerCta({ verified: 4, basic: 7, loading: true })).toEqual({ kind: "partners", label: "Utforska partners inom branschen" });
  });
});
