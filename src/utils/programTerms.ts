import { MONTH_PRICE, YEAR_PRICE, ISV_FEES } from "@/lib/budget2027";
import type { AgreementPdfSection } from "./generatePartnerAgreementPdf";
import { PARTNER_PROFILE_TERMS, PARTNER_FEE_NOTE } from "./partnerProfileTerms";
import { AGREEMENT_DURATION_TERMS, MONTHLY_BILLING_TERMS, PREMIUM_MEETING_TERMS, FINDERS_FEE_VARIANTS, FINDERS_FEE_MEETINGS, FINDERS_FEE_AFFAR, FINDERS_FEE_CAP_TEXT, COMMERCIAL_PRINCIPLES } from '@/lib/partnerOrder';

export const KVALIFICERAT_MOTE = "Ett kvalificerat möte är ett genomfört möte mellan partnern och en potentiell kund, där d365.se före introduktionen har:\n• identifierat ett konkret affärs-, system- eller förändringsbehov\n• bedömt att behovet är relevant för partnerns erbjudande\n• haft kontakt med en beslutsfattare eller projektansvarig hos kunden\n• dokumenterat kundens nuläge, behov och tidsram, samt en uppskattad omfattning\n• fått kundens önskemål om att träffa partnern\n• fått partnerns accept av de kommersiella villkoren.\n\nEtt kvalificerat möte innebär ingen garanti för att kunden genomför ett projekt eller väljer partnern.";
export const KOPARENS_FRIA_VAL = "Köparen väljer själv vilka partners som introduceras och godkänner varje introduktion. Köparen kan alltid kontakta vilken partner som helst i katalogen direkt, utan att någon avgift tas ut. Affärsförmedling gäller endast när d365.se har genomfört behovsanalysen och introduktionen.";
export const UPPFOLJNING = "d365.se följer upp med köparen efter mötet. Partnern lämnar på begäran underlag som styrker rapporterat konsult- och projektvärde.";
export const REGISTRERING = "När partnern accepterar en förfrågan registreras introduktionen hos d365.se med datum, kund och kontaktperson. Registreringen ligger till grund för provisionen.";
export const TIDSGRANSER = [
  "Reklamation av kvalificering: 5 arbetsdagar efter mötet.",
  "Vunnen affär rapporteras inom 14 dagar efter avtal med kund.",
  "Fakturerat konsult- och projektvärde rapporteras kvartalsvis under de första 12 månaderna.",
  "Tidsfönster: kundavtal ska tecknas inom 6 månader från mötet. För expertförmedling: inom 6 månader från intervjun.",
  "Befintlig kundrelation: partnern visar aktiv dialog inom 5 arbetsdagar.",
];

export type TermsArea = "partner" | "isv" | "commission" | "commission_premium" | "commission_grund";
const kr = (value: number) => `${value.toLocaleString("sv-SE")} kr`;
export const TERMS_DATE = "2026-12-07";
export const TERMS_AREAS: { id: TermsArea; title: string; description: string }[] = [
  { id: "partner", title: "Partner", description: "Grundprofil och Premium, redaktionell granskning inför verifiering, priser och abonnemangsvillkor." },
  { id: "isv", title: "ISV", description: "ISV Presence, extra produkter och villkor för presentation och verifiering." },
  { id: "commission", title: "Affärsförmedlingsavtal", description: "Samma villkor för alla produktområden: kostnadsfria möten och 2,5 % vid affär med Premium eller 5 % vid affär med Grundprofil, för nya projekt, partnerbyte och expertförmedling." },
  { id: "commission_premium", title: "Förmedlingsavtal Premiumpartner", description: "Endast villkoren för Premium: kostnadsfria kvalificerade möten och 2,5\u00a0% vid affär under 12 månader från kundavtalet." },
  { id: "commission_grund", title: "Förmedlingsavtal Grundprofil", description: "Endast villkoren för Grundprofil: kostnadsfria kvalificerade möten och 5\u00a0% vid affär under 12 månader från kundavtalet." },
];

const isPremiumCommission = (area: TermsArea) => area === "commission_premium";
const COMMISSION_EXCLUDED = "Licenser, molnförbrukning, hårdvara, resor och vidarefakturerade tredjepartskostnader ingår inte. Alla belopp är exklusive moms.";

function levelCommissionRows(area: TermsArea): [string, string][] {
  const v = FINDERS_FEE_VARIANTS[0];
  const premium = isPremiumCommission(area);
  return [
    ["Gäller för", premium ? "Partners med aktivt Premiumabonnemang" : "Partners med Grundprofil"],
    ["Produktområden", v.scope],
    ["Kvalificerat möte", "Kostnadsfritt"],
    ["Avgift vid affär", `${premium ? "2,5" : "5"} % av fakturerat konsult- och projektvärde under de första 12 månaderna från kundavtalet. ${FINDERS_FEE_CAP_TEXT}`],
    ["Tidsfönster", "Kundavtal tecknat inom 6 månader från mötet (expertförmedling: från intervjun)"],
    ["Rapportering", "Vunnen affär inom 14 dagar, fakturerat värde kvartalsvis"],
  ];
}

function levelCommissionSections(area: TermsArea): AgreementPdfSection[] {
  const premium = isPremiumCommission(area);
  return [
    { title: "Avtalets omfattning", body: premium
      ? "Detta förmedlingsavtal gäller för partners med aktivt Premiumabonnemang hos d365.se. Om Premiumabonnemanget upphör gäller villkoren för Grundprofil för introduktioner som görs därefter."
      : "Detta förmedlingsavtal gäller för partners med Grundprofil hos d365.se. Partnern kan när som helst uppgradera till Premium; villkoren för Premium gäller då för introduktioner som görs efter uppgraderingen." },
    { title: "Generella kommersiella principer", body: COMMERCIAL_PRINCIPLES.map((p) => `• ${p}`).join("\n") },
    { title: "Avtalstid och prisjustering", body: AGREEMENT_DURATION_TERMS },
    { title: "Accept före introduktion", body: "Partnern får bedöma affärsmöjligheten och acceptera de kommersiella villkoren innan introduktionen genomförs." },
    { title: "Registrering", body: REGISTRERING },
    { title: "Kostnadsfria möten", body: "Kvalificerade möten är kostnadsfria för partnern, för nya projekt, partnerbyte och expertförmedling. Det gäller även när affären omfattar flera produktområden." },
    { title: "Avgift vid affär", body: `${premium ? "2,5" : "5"} % av fakturerat konsult- och projektvärde under de första 12 månaderna från tecknat kundavtal, för kundavtal som tecknas inom 6 månader från mötet (vid expertförmedling från intervjun). ${FINDERS_FEE_CAP_TEXT}\n\n${COMMISSION_EXCLUDED}` },
    { title: "Kvalificerat möte", body: KVALIFICERAT_MOTE },
    { title: "Köparens fria val", body: KOPARENS_FRIA_VAL },
    { title: "Uppföljning", body: UPPFOLJNING },
    { title: "Tidsgränser", body: TIDSGRANSER.join("\n\n") },
    { title: "Förmedling av expertkonsulter", body: "Dynamic Factory förmedlar en eller flera experter. Partnern tecknar kundavtalet, debiterar kunden och har leveransansvaret." },
  ];
}

export function termsPriceRows(area: TermsArea): [string, string][] {
  if (area === "commission_premium" || area === "commission_grund") return levelCommissionRows(area);
  if (area === "partner") return [1, 2, 3].map((n) => [
    `Premium, ${n} produktområde${n > 1 ? "n" : ""}`,
    `${kr(YEAR_PRICE[n])}/år (motsvarar ${kr(Math.round(YEAR_PRICE[n] / 12))}/mån) eller ${kr(MONTH_PRICE[n])}/mån`,
  ]);
  if (area === "isv") return [
    ["ISV Presence, inklusive tre produkter", `${kr(ISV_FEES.introFirstYear)} första året (ordinarie ${kr(ISV_FEES.base)}/år)`],
    ["Varje extra produkt utöver de tre som ingår", `${kr(ISV_FEES.extraApp)}/år`],
    ["Introduktionspriset gäller", "De första 20 ISV-leverantörerna, första avtalsåret"],
  ];
  return [
    ...FINDERS_FEE_VARIANTS.map((v): [string, string] => [`${v.name}: ${v.scope}`, "Mötesavgift 0 kr (Premium och Grundprofil)"]),
    ["Gäller", "Nya projekt, partnerbyte och expertförmedling (per expert, efter intervju)"],
    ["Avgift vid affär", `2,5 % (Premium) eller 5 % (Grundprofil) av fakturerat konsult- och projektvärde under de första 12 månaderna. ${FINDERS_FEE_CAP_TEXT}`],
    ["ISV: Affärsförmedling", "Pausad tills vidare"],
  ];
}

export function termsSections(area: TermsArea): AgreementPdfSection[] {
  if (area === "commission_premium" || area === "commission_grund") return levelCommissionSections(area);
  if (area === "partner") return [
    ...PARTNER_PROFILE_TERMS,
    { title: "Generella kommersiella principer", body: COMMERCIAL_PRINCIPLES.map((p) => `• ${p}`).join("\n") },
    { title: "Produktområden", body: "CRM-applikationerna räknas som ett produktområde. Upp till tre branscher per produktområde ingår i Premium." },
    { title: "Fakturering och avtalstid", body: `${AGREEMENT_DURATION_TERMS}\n\nPrislista 2027 uppdaterad 2026-11-24.\n\n${MONTHLY_BILLING_TERMS}\n\nÅrsabonnemang faktureras i förskott. Startdatum och individuella villkor anges i överenskommelsen.` },
  ];
  if (area === "isv") return [
    { title: "Generella kommersiella principer", body: COMMERCIAL_PRINCIPLES.map((p) => `• ${p}`).join("\n") },
    { title: "Avtalstid och prisjustering", body: AGREEMENT_DURATION_TERMS },
    { title: "ISV Presence", body: "Grundavgiften gäller per ISV-leverantör och inkluderar tre produkter. Varje ytterligare produkt debiteras enligt prisbilagan. Avgiften faktureras årsvis i förskott. Startdatum och övriga individuella villkor fastställs i överenskommelsen." },
    { title: "Presentation och verifiering", body: "Verifiering och ISV Presence är separata. Logotyp, webblänk och kontakt kräver både verifiering och aktiv ISV Presence.\n\nUtökad leverantörspresentation kan innehålla bilder, video, fördjupade funktioner och högst tre kundcase när material finns.\n\nAbonnemang påverkar aldrig relevans eller rekommendationer. Integrationsbelägg och partnerrelationer kräver dokumentation och redaktionell granskning." },
    { title: "Förmedling", body: "ISV Presence och förmedlingsersättning är separata. Introduktionens kommersiella villkor ska accepteras innan introduktionen genomförs. Se dokumentet Affärsförmedlingsavtal." },
  ];
  return [
    ...PARTNER_PROFILE_TERMS,
    { title: "Generella kommersiella principer", body: COMMERCIAL_PRINCIPLES.map((p) => `• ${p}`).join("\n") },
    { title: "Avtalstid och prisjustering", body: AGREEMENT_DURATION_TERMS },
    { title: "Accept före introduktion", body: "Partnern eller ISV-leverantören får bedöma affärsmöjligheten och acceptera de kommersiella villkoren innan introduktionen genomförs. Förmedlingen regleras i en separat skriftlig överenskommelse." },
    { title: "Registrering", body: REGISTRERING },
    { title: "Kostnadsfria möten", body: "Kvalificerade möten är kostnadsfria för partnern, för nya projekt, partnerbyte och expertförmedling, även när affären omfattar flera produktområden." },
    { title: "Provisionsnivå", body: PREMIUM_MEETING_TERMS },
    { title: "Avgift vid affär", body: `${FINDERS_FEE_AFFAR}

Licenser, molnförbrukning, hårdvara, resor och vidarefakturerade tredjepartskostnader ingår inte. Alla belopp är exklusive moms.` },
    { title: "Kvalificerat möte", body: KVALIFICERAT_MOTE },
    { title: "Köparens fria val", body: KOPARENS_FRIA_VAL },
    { title: "Uppföljning", body: UPPFOLJNING },
    { title: "Tidsgränser", body: TIDSGRANSER.join("\n\n") },
    { title: "Förmedling av expertkonsulter", body: "Dynamic Factory förmedlar en eller flera experter. Partnern tecknar kundavtalet, debiterar kunden och har leveransansvaret." },
    { title: "ISV", body: "ISV: Affärsförmedling: pausad tills vidare och erbjuds inte just nu." },
  ];
}

export async function downloadProgramTerms(area: TermsArea) {
  let mod: typeof import("./generatePartnerAgreementPdf");
  try {
    mod = await import("./generatePartnerAgreementPdf");
  } catch {
    // Sidan laddades före senaste publiceringen: ladda om en gång så nya filer hämtas.
    if (!sessionStorage.getItem("terms-reload")) {
      sessionStorage.setItem("terms-reload", "1");
      window.location.reload();
    }
    throw new Error("pdf-module");
  }
  sessionStorage.removeItem("terms-reload");
  const { generatePartnerAgreementPdf } = mod;
  const title = TERMS_AREAS.find((item) => item.id === area)?.title ?? area;
  const blob = await generatePartnerAgreementPdf({
    heading: `Avtalsvillkor: ${title}`,
    intro: `Sammanställning av publicerade kommersiella villkor, uppdaterad ${TERMS_DATE}. Dokumentet ersätter inte ett individuellt undertecknat avtal. Startdatum, eventuella rabatter och kompletterande villkor fastställs separat.`,
    sections: termsSections(area), benefits: area === "isv" ? "isv" : area === "partner" ? "partner" : "none", priceRows: termsPriceRows(area),
    priceNote: area === "isv" || area === "commission_premium" || area === "commission_grund" ? "Alla belopp anges exklusive moms. Individuella rabatter och överenskommelser framgår av respektive avtal." : PARTNER_FEE_NOTE,
    acceptance: "Bekräfta de individuella villkoren skriftligen innan samarbetet startar. Vid frågor, kontakta oss:",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `d365se-avtalsvillkor-${area}-${TERMS_DATE}.pdf`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}