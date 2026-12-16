import { describe, expect, it } from "vitest";
import { proposalAcceptance, proposalDefaultPeriodEnd, proposalError, proposalNoticeDeadline, proposalPremiumPrice, proposalPriceRows, proposalSections, proposalTitle, type AgreementProposal } from "@/utils/agreementProposal";

const base: AgreementProposal = { partnerName: "Exempel AB", level: "premium", areas: ["bc"], period: "year", mediation: true, startDate: "2027-01-01", validUntil: "2027-01-31", periodEnd: "2027-12-31" };
const flat = (p: AgreementProposal) => JSON.stringify([proposalSections(p), proposalPriceRows(p)]).replace(/\s/g, " ");

describe("avtalsförslag", () => {
  it("prissätter Premium efter antal valda produktområden", () => {
    expect(proposalPremiumPrice(base).replace(/\s/g, " ")).toContain("8 000 kr per år");
    expect(proposalPremiumPrice({ ...base, areas: ["bc", "crm"] }).replace(/\s/g, " ")).toContain("10 500 kr per år");
    expect(proposalPremiumPrice({ ...base, areas: ["bc", "crm", "fscm"], period: "month" }).replace(/\s/g, " ")).toContain("1 500 kr per månad");
  });
  it("ger Premium 2,5 % och Grundprofil 5 % i affärsförmedlingen, båda med taket 100 000 kr", () => {
    const premium = flat(base); const grund = flat({ ...base, level: "basic", areas: [] });
    expect(premium).toContain("2,5 % av fakturerat"); expect(premium).not.toMatch(/(?<!2,)5 % av fakturerat/);
    expect(grund).toContain("5 % av fakturerat"); expect(grund).not.toContain("2,5 % av fakturerat");
    expect(premium).toContain("100 000 kr per förmedlad affär"); expect(grund).toContain("100 000 kr per förmedlad affär");
    expect(premium).toContain("12 månader från tecknat kundavtal"); expect(grund).toContain("12 månader från tecknat kundavtal");
  });
  it("tar bara med affärsförmedlingens villkor när den är vald", () => {
    expect(flat({ ...base, mediation: false })).not.toContain("Affärsförmedling: ");
    expect(proposalTitle({ ...base, mediation: false })).toBe("Avtalsförslag: Premium");
    expect(proposalTitle(base)).toBe("Avtalsförslag: Premium och Affärsförmedling");
  });
  it("visar inga Premiumvillkor eller Premiumpris för Grundprofil", () => {
    const grund = flat({ ...base, level: "basic", areas: [] });
    expect(grund).not.toContain("Vad Premium ger"); expect(grund).not.toContain("8 000");
  });
  it("godkänns med OK via mejl, eller OK år/OK månad när partnern väljer betalning", () => {
    expect(proposalAcceptance(base)).toContain("svara ”OK” på det mejl");
    expect(proposalAcceptance({ ...base, period: "choice" })).toContain("”OK år” eller ”OK månad”");
  });
  it("kräver partnernamn, ett till tre områden för Premium och något att godkänna", () => {
    expect(proposalError({ ...base, partnerName: " " })).toBeTruthy();
    expect(proposalError({ ...base, areas: [] })).toBeTruthy();
    expect(proposalError({ ...base, level: "basic", areas: [], mediation: false })).toBeTruthy();
    expect(proposalError(base)).toBeNull();
  });
  it("årsbetalning anger avtalsperioden och uppsägning senast en månad innan den löper ut", () => {
    const p = { ...base, startDate: "2026-12-07", periodEnd: "2027-12-31" };
    const text = flat(p);
    expect(text).toContain("från 2026-12-07 till och med 2027-12-31");
    expect(text).toContain("senast 2027-11-30");
    expect(proposalNoticeDeadline("2027-12-06")).toBe("2027-11-06");
    expect(proposalNoticeDeadline("2027-03-31")).toBe("2027-02-28");
    expect(proposalDefaultPeriodEnd("2026-12-07")).toBe("2027-12-06");
    expect(proposalError({ ...p, periodEnd: "" })).toBeTruthy();
    expect(proposalError({ ...p, periodEnd: "2026-12-01" })).toBeTruthy();
  });
  it("månadsbetalning har en månads uppsägning som gäller till utgången av månaden efter", () => {
    const text = flat({ ...base, period: "month", periodEnd: undefined });
    expect(text).toContain("en månads uppsägningstid");
    expect(text).toContain("en uppsägning i december gäller till och med den sista januari");
    expect(text).not.toContain("Årsbetalning: avtalsperioden");
    expect(proposalError({ ...base, period: "month", periodEnd: undefined })).toBeNull();
  });
});
