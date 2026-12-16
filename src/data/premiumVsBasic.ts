/**
 * Grundprofil mot Premium, steg för steg i köparens beslutsprocess.
 * Import-fri: samma rader används på /partnerprogram/, i säljbrevet och i partnererbjudandets PDF.
 * Lovar aldrig placering, antal förfrågningar eller vunna affärer.
 */
export const BUYER_CHOICE = {
  eyebrow: "Den osynliga köpresan",
  headline: "Ni kan bli bortvalda innan ni ens vet att ni varit ett alternativ",
  lead: "Köparen söker, jämför och förankrar sina alternativ långt före den första leverantörskontakten.",
  basic: { title: "Kunden vet att ni finns", body: "Men får ett begränsat underlag för att förstå varför ni passar." },
  premium: { title: "Kunden förstår varför ni är relevanta", body: "Kompetens, branscherfarenhet, kundcase, experter och kontaktvägar." },
  summary: ["Grundprofil ger närvaro.", "Premium ger positionering.", "Marknadsinsikter ger kunskap.", "Affärsförmedling ger konkreta möjligheter."],
  claim: "Syns innan kunden syns.",
  disclaimer: "Premium garanterar varken fler förfrågningar, viss placering eller vunna affärer. Märket Verifierad partner publiceras först efter godkänd redaktionell granskning. Betalning påverkar aldrig relevansordning, rekommendationer eller verifieringsbeslut.",
};

export type PremiumVsBasicRow = { step: string; basic: string; premium: string; value: string };

export const PREMIUM_VS_BASIC: PremiumVsBasicRow[] = [
  { step: "Upptäcker marknaden via Google och AI-tjänster", basic: "Publika basuppgifter", premium: "Fördjupat innehåll som sökmotorer och AI-tjänster kan läsa", value: "Bättre förutsättningar att bli förstådd" },
  { step: "Söker och gallrar partners", basic: "Grundläggande information", premium: "Specialisering, branscher och kundtyper", value: "Tydligare relevans" },
  { step: "Jämför och förankrar internt", basic: "Begränsade belägg för erfarenhet", premium: "Kundcase, referenser och experter", value: "Starkare beslutsunderlag" },
  { step: "Vill etablera kontakt", basic: "Kontakt via d365.se", premium: "Direktlänk till er webbplats och namngivna kontaktpersoner", value: "Lägre tröskel till dialog" },
  { step: "Går vidare med ett projekt", basic: "5 % vid förmedlad affär", premium: "2,5 % vid förmedlad affär", value: "Lägre kundanskaffningskostnad" },
  { step: "Nya köpare börjar sin research", basic: "Ingen egen uppföljning", premium: "Profilstatistik, marknadsinsikter och kvartalsvis genomgång", value: "Bättre marknads- och säljprioriteringar" },
];

/** Extern studie om köpresan. Formuleringen beskriver vilken leverantör som slutligen väljs, inte att beslutet är fattat före första mötet. */
export const BUYER_STUDY = {
  value: "84 %",
  text: "av europeiska B2B-köpgrupper väljer slutligen den leverantör de föredrog redan före första leverantörskontakten.",
  source: "6sense, 2026 B2B Buyer Experience Report, European Edition",
  href: "https://6sense.com/science-of-b2b/2026-b2b-buyer-experience-report-european-edition",
  checked: "2026-12-15",
};

/** Fakturerat konsult- och projektvärde under 12 månader från tecknat kundavtal i räkneexemplet om Premium och Affärsförmedling. */
export const DEAL_EXAMPLE_VALUE = 500000;
