import { ORGANIZATION } from "@/data/organization";
import { ADDON_PRODUCT_NOTE, AGREEMENT_DURATION_TERMS, COMMERCIAL_PRINCIPLES, MONTHLY_BILLING_TERMS, ORDER_AREAS, ORDER_PRICES, ORDER_VERSION } from "@/lib/partnerOrder";
import type { AgreementPdfSection } from "./generatePartnerAgreementPdf";
import { PARTNER_PROFILE_TERMS } from "./partnerProfileTerms";
import { termsPriceRows, termsSections } from "./programTerms";

export type ProposalArea = keyof typeof ORDER_AREAS;
/** "choice" = partnern väljer själv års- eller månadsbetalning i sitt svar. */
export type ProposalPeriod = "year" | "month" | "choice";
export interface AgreementProposal {
  partnerName: string;
  contactName?: string;
  level: "premium" | "basic";
  areas: ProposalArea[];
  period: ProposalPeriod;
  mediation: boolean;
  startDate: string;
  validUntil: string;
}

const kr = (n: number) => `${n.toLocaleString("sv-SE")} kr`;
const isDate = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
const PREMIUM_TERM_TITLES = ["Vad Premium ger", "Granskade uppgifter och märket Verifierad partner", "Visa vad ni kan med kundcase, experter och video", "Följ upp profilen med statistik och personlig kontakt", "INSIDE-produktion: separat tillval"];
const SHARED_TITLES = ["Generella kommersiella principer", "Avtalstid och prisjustering"];
const areaNames = (p: AgreementProposal) => p.areas.map((a) => ORDER_AREAS[a]).join(", ");
const areaCount = (n: number) => `${n} produktområde${n > 1 ? "n" : ""}`;

export function proposalError(p: AgreementProposal): string | null {
  if (!p.partnerName.trim()) return "Ange partnerns namn.";
  if (p.level === "premium" && (p.areas.length < 1 || p.areas.length > 3 || new Set(p.areas).size !== p.areas.length || p.areas.some((a) => !(a in ORDER_AREAS)))) return "Välj ett till tre produktområden.";
  if (p.level === "basic" && !p.mediation) return "Grundprofil är kostnadsfri. Välj Affärsförmedling för att det ska finnas något att godkänna.";
  if (!isDate(p.startDate) || !isDate(p.validUntil)) return "Ange startdatum och sista svarsdag som ÅÅÅÅ-MM-DD.";
  return null;
}

/** Prisrad för valt antal områden, från samma prislista som Partnerprogram. */
export function proposalPremiumPrice(p: AgreementProposal): string {
  const n = p.areas.length;
  const year = `${kr(ORDER_PRICES.year[n])} per år (motsvarar ${kr(Math.round(ORDER_PRICES.year[n] / 12))}/mån), faktureras årsvis i förskott`;
  const month = `${kr(ORDER_PRICES.month[n])} per månad, faktureras månadsvis i efterskott`;
  if (p.period === "year") return year;
  if (p.period === "month") return month;
  return `${year}, eller ${month} (ni väljer i ert svar)`;
}

export function proposalTitle(p: AgreementProposal): string {
  const level = p.level === "premium" ? "Premium" : "Grundprofil";
  return `Avtalsförslag: ${level}${p.mediation ? " och Affärsförmedling" : ""}`;
}

export function proposalIntro(p: AgreementProposal): string {
  const what = p.level === "premium" ? `Premium för ${areaCount(p.areas.length)}` : "Grundprofil";
  return `Avtalsförslag från d365.se till ${p.partnerName.trim()}${p.contactName?.trim() ? `, ${p.contactName.trim()}` : ""}. Förslaget avser ${what}${p.mediation ? " samt Affärsförmedling" : ""} med start ${p.startDate} och gäller till och med ${p.validUntil}. Villkorsversion ${ORDER_VERSION}.`;
}

export function proposalSections(p: AgreementProposal): AgreementPdfSection[] {
  const principles = { title: "Generella kommersiella principer", body: COMMERCIAL_PRINCIPLES.map((x) => `• ${x}`).join("\n") };
  const sections: AgreementPdfSection[] = [
    { title: "Parter", body: `${ORGANIZATION.legalName}, org.nr ${ORGANIZATION.organizationNumber}, som driver d365.se.\n${p.partnerName.trim()} (partnern).` },
  ];
  if (p.level === "premium") {
    sections.push(
      { title: "Avtalets omfattning", body: `Premium för ${areaCount(p.areas.length)}: ${areaNames(p)}. Avtalet börjar gälla ${p.startDate}.\n\nCRM-applikationerna räknas som ett produktområde. Upp till tre branscher per produktområde ingår.\n\n${ADDON_PRODUCT_NOTE}` },
      { title: "Pris och betalning", body: `${proposalPremiumPrice(p)}. Alla priser exklusive moms.${p.period !== "year" ? `\n\n${MONTHLY_BILLING_TERMS}` : ""}` },
      ...PARTNER_PROFILE_TERMS.filter((s) => PREMIUM_TERM_TITLES.includes(s.title)),
    );
  } else {
    sections.push(
      PARTNER_PROFILE_TERMS.find((s) => s.title === "Grundprofil")!,
      { title: "Uppgradering", body: "Partnern kan när som helst uppgradera till Premium enligt gällande prislista." },
    );
  }
  sections.push(principles, { title: "Avtalstid och prisjustering", body: AGREEMENT_DURATION_TERMS });
  if (p.mediation) {
    const mediation = termsSections(p.level === "premium" ? "commission_premium" : "commission_grund").filter((s) => !SHARED_TITLES.includes(s.title));
    sections.push(...mediation.map((s) => ({ title: `Affärsförmedling: ${s.title}`, body: s.body })));
  }
  return sections;
}

export function proposalPriceRows(p: AgreementProposal): [string, string][] {
  const rows: [string, string][] = p.level === "premium"
    ? [[`Premium, ${areaCount(p.areas.length)}`, proposalPremiumPrice(p)], ["Produktområden", areaNames(p)]]
    : [["Grundprofil", "0 kr"]];
  rows.push(["Startdatum", p.startDate]);
  if (p.mediation) rows.push(...termsPriceRows(p.level === "premium" ? "commission_premium" : "commission_grund").map(([l, v]): [string, string] => [`Affärsförmedling: ${l}`, v]));
  return rows;
}

export function proposalReplyWord(p: AgreementProposal): string {
  return p.level === "premium" && p.period === "choice" ? "”OK år” eller ”OK månad”" : "”OK”";
}

export function proposalAcceptance(p: AgreementProposal): string {
  return `Ni godkänner avtalet genom att svara ${proposalReplyWord(p)} på det mejl där förslaget skickades, senast ${p.validUntil}. Ingen underskrift behövs. Svaret gäller som bindande accept från en behörig företrädare för ${p.partnerName.trim()} och d365.se bekräftar avtalet med ett svar. Vid frågor, kontakta oss:`;
}

export function proposalBenefitBody(p: AgreementProposal): string {
  return `Premium för ${areaNames(p)}: ${proposalPremiumPrice(p)}.${p.mediation ? " Halverad provision vid affärsförmedling: 2,5 % i stället för 5 %." : ""}`;
}

export function proposalEmail(p: AgreementProposal): { subject: string; body: string } {
  const what = p.level === "premium" ? `Premium för ${areaNames(p)}` : "Grundprofil";
  return {
    subject: `${proposalTitle(p)} för ${p.partnerName.trim()}`,
    body: `Hej${p.contactName?.trim() ? ` ${p.contactName.trim().split(" ")[0]}` : ""},\n\nBifogat finns vårt avtalsförslag: ${what}${p.mediation ? " samt Affärsförmedling" : ""}, med start ${p.startDate}.\n\nSvara ${proposalReplyWord(p)} på det här mejlet senast ${p.validUntil} så gäller avtalet. Ingen underskrift behövs.\n\nHör gärna av dig om du har frågor.\n\nVänliga hälsningar\nThomas Laine\nd365.se`,
  };
}

export function proposalFileName(p: AgreementProposal): string {
  const slug = p.partnerName.trim().toLowerCase().replace(/[åä]/g, "a").replace(/ö/g, "o").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "partner";
  return `d365se-avtalsforslag-${slug}-${new Date().toISOString().slice(0, 10)}.pdf`;
}

export async function generateAgreementProposalPdf(p: AgreementProposal): Promise<Blob> {
  const error = proposalError(p);
  if (error) throw new Error(error);
  const { generatePartnerAgreementPdf } = await import("./generatePartnerAgreementPdf");
  return generatePartnerAgreementPdf({
    heading: proposalTitle(p), intro: proposalIntro(p), partnerName: p.partnerName.trim(),
    sections: proposalSections(p), priceRows: proposalPriceRows(p),
    priceNote: "Alla belopp anges exklusive moms.",
    acceptance: proposalAcceptance(p),
    benefits: p.level === "premium" ? "partner" : "none", benefitBody: p.level === "premium" ? proposalBenefitBody(p) : undefined, priceTable: false,
  });
}
