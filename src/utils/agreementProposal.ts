import { ORGANIZATION } from "@/data/organization";
import { ADDON_PRODUCT_NOTE, AGREEMENT_DURATION_TERMS, COMMERCIAL_PRINCIPLES, ORDER_AREAS, ORDER_PRICES, ORDER_VERSION } from "@/lib/partnerOrder";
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
  /** Sista dag som årsavgiften täcker (ÅÅÅÅ-MM-DD). Krävs för Premium med årsbetalning eller när partnern väljer. */
  periodEnd?: string;
}

const kr = (n: number) => `${n.toLocaleString("sv-SE")} kr`;
const isDate = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
const PREMIUM_TERM_TITLES = ["Vad Premium ger", "Granskade uppgifter och märket Verifierad partner", "Visa vad ni kan med kundcase, experter och video", "Följ upp profilen med statistik och personlig kontakt", "INSIDE-produktion: separat tillval"];
const SHARED_TITLES = ["Generella kommersiella principer", "Avtalstid och prisjustering"];
const areaNames = (p: AgreementProposal) => p.areas.map((a) => ORDER_AREAS[a]).join(", ");
const areaCount = (n: number) => `${n} produktområde${n > 1 ? "n" : ""}`;

const iso = (d: Date) => d.toISOString().slice(0, 10);
const lastDay = (y: number, m: number) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
const hasYearTerm = (p: AgreementProposal) => p.level === "premium" && p.period !== "month";
const hasMonthTerm = (p: AgreementProposal) => p.level === "premium" && p.period !== "year";

/** Förvald avtalsperiod vid årsbetalning: tolv månader från start, till och med dagen före årsdagen. */
export function proposalDefaultPeriodEnd(startDate: string): string {
  if (!isDate(startDate)) return "";
  const d = new Date(`${startDate}T00:00:00Z`);
  d.setUTCFullYear(d.getUTCFullYear() + 1); d.setUTCDate(d.getUTCDate() - 1);
  return iso(d);
}

/** Sista dag för uppsägning: en månad innan avtalsperioden löper ut (månadsslut ger föregående månadsslut). */
export function proposalNoticeDeadline(periodEnd: string): string {
  const [y, m, d] = periodEnd.split("-").map(Number);
  const py = m === 1 ? y - 1 : y, pm = m === 1 ? 11 : m - 2;
  const day = d === lastDay(y, m - 1) ? lastDay(py, pm) : Math.min(d, lastDay(py, pm));
  return iso(new Date(Date.UTC(py, pm, day)));
}

const MONTHLY_NOTICE_RULE = "Månadsavtalet löper tills vidare med en månads uppsägningstid. Uppsägningen gäller till utgången av månaden efter den månad då den görs. Exempel: en uppsägning i december gäller till och med den sista januari. Uppsägning sker skriftligen via e-post.";

/** Avtalsperiod och uppsägning för Premium, efter vald betalning. */
export function proposalTermBody(p: AgreementProposal): string {
  const year = () => `Årsbetalning: avtalsperioden löper från ${p.startDate} till och med ${p.periodEnd}, och årsavgiften täcker hela perioden. Uppsägning ska ske skriftligen via e-post senast en månad innan perioden löper ut, det vill säga senast ${proposalNoticeDeadline(p.periodEnd || "")}. Sägs avtalet inte upp i tid förlängs det med tolv månader i taget, med samma uppsägningstid.`;
  const month = `Månadsbetalning: avtalet börjar gälla ${p.startDate}. ${MONTHLY_NOTICE_RULE}`;
  return [hasYearTerm(p) ? year() : "", hasMonthTerm(p) ? month : ""].filter(Boolean).join("\n\n");
}

/** Kort rad om avtalsperioden för sammanfattning, prisrader och mejl. */
export function proposalPeriodLine(p: AgreementProposal): string {
  const year = () => `${p.startDate} till och med ${p.periodEnd}, uppsägning senast ${proposalNoticeDeadline(p.periodEnd || "")}`;
  const month = "tills vidare, en månads uppsägningstid";
  if (p.period === "month") return month;
  if (p.period === "year") return year();
  return `årsbetalning ${year()}; månadsbetalning ${month}`;
}

export function proposalError(p: AgreementProposal): string | null {
  if (!p.partnerName.trim()) return "Ange partnerns namn.";
  if (p.level === "premium" && (p.areas.length < 1 || p.areas.length > 3 || new Set(p.areas).size !== p.areas.length || p.areas.some((a) => !(a in ORDER_AREAS)))) return "Välj ett till tre produktområden.";
  if (p.level === "basic" && !p.mediation) return "Grundprofil är kostnadsfri. Välj Affärsförmedling för att det ska finnas något att godkänna.";
  if (!isDate(p.startDate) || !isDate(p.validUntil)) return "Ange startdatum och sista svarsdag som ÅÅÅÅ-MM-DD.";
  if (hasYearTerm(p) && (!p.periodEnd || !isDate(p.periodEnd) || p.periodEnd <= p.startDate)) return "Ange till och med vilket datum årsavgiften gäller, efter startdatumet.";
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
  return `Avtalsförslag från d365.se till ${p.partnerName.trim()}${p.contactName?.trim() ? `, ${p.contactName.trim()}` : ""}. Förslaget avser ${what}${p.mediation ? " samt Affärsförmedling" : ""} med start ${p.startDate}${p.level === "premium" && p.period === "year" ? ` och avtalsperiod till och med ${p.periodEnd}` : ""}. Förslaget gäller till och med ${p.validUntil}. Villkorsversion ${ORDER_VERSION}.`;
}

export function proposalSections(p: AgreementProposal): AgreementPdfSection[] {
  const principles = { title: "Generella kommersiella principer", body: COMMERCIAL_PRINCIPLES.map((x) => `• ${x}`).join("\n") };
  const sections: AgreementPdfSection[] = [
    { title: "Parter", body: `${ORGANIZATION.legalName}, org.nr ${ORGANIZATION.organizationNumber}, som driver d365.se.\n${p.partnerName.trim()} (partnern).` },
  ];
  if (p.level === "premium") {
    sections.push(
      { title: "Avtalets omfattning", body: `Premium för ${areaCount(p.areas.length)}: ${areaNames(p)}. Avtalet börjar gälla ${p.startDate}.\n\nCRM-applikationerna räknas som ett produktområde. Upp till tre branscher per produktområde ingår.\n\n${ADDON_PRODUCT_NOTE}` },
      { title: "Pris och betalning", body: `${proposalPremiumPrice(p)}. Alla priser exklusive moms.` },
      { title: "Avtalsperiod och uppsägning", body: proposalTermBody(p) },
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
  if (p.level === "premium") rows.push(["Avtalsperiod", proposalPeriodLine(p)]);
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
    body: `Hej${p.contactName?.trim() ? ` ${p.contactName.trim().split(" ")[0]}` : ""},\n\nBifogat finns vårt avtalsförslag: ${what}${p.mediation ? " samt Affärsförmedling" : ""}, med start ${p.startDate}${p.level === "premium" ? `. Avtalsperiod: ${proposalPeriodLine(p)}` : ""}.\n\nSvara ${proposalReplyWord(p)} på det här mejlet senast ${p.validUntil} så gäller avtalet. Ingen underskrift behövs.\n\nHör gärna av dig om du har frågor.\n\nVänliga hälsningar\nThomas Laine\nd365.se`,
  };
}

export function proposalFileName(p: AgreementProposal): string {
  const slug = p.partnerName.trim().toLowerCase().replace(/[åä]/g, "a").replace(/ö/g, "o").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "partner";
  return `d365se-avtalsforslag-${slug}-${new Date().toISOString().slice(0, 10)}.pdf`;
}

/** Covers both the generator import and its nested PDF-library import without discarding form answers. */
export function proposalDownloadError(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error ?? "");
  const name = error instanceof Error ? error.name : "";
  if (/Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Loading (CSS )?chunk|Unable to preload CSS|ChunkLoadError/i.test(`${name} ${message}`)) {
    return "PDF-funktionen kunde inte laddas. Sidan kan ha uppdaterats eller anslutningen brutits. Notera dina val, ladda om sidan och försök igen.";
  }
  return "Kunde inte skapa avtalsförslaget. Dina val finns kvar. Försök igen. Om felet kvarstår, ladda om sidan.";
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
