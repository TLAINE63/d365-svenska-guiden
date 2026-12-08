/**
 * Branschsidor 2027 (endast förhandsvisning): bild, accentfärg och redaktionell ingress per bransch.
 * Sidans fakta (processer, utmaningar, applikationer, frågor, partners) hämtas från befintliga källor;
 * här ligger bara presentationen. Färger anges som HSL-kanaler och används via CSS-variabler.
 * Ingresserna räknar bara upp områden som redan finns bland branschens registrerade affärsprocesser.
 */
import type { IndustryImageOrigin } from "@/data/industryImages";

export interface IndustryTheme {
  /** Mörk bakgrund för inledningen, i branschens ton. */
  background: string;
  /** Accentfärg på ljus yta (linjer, överrubriker). */
  accent: string;
  /** Accentfärg på den mörka inledningen. */
  accentOnDark: string;
  /** Färgens namn i klartext, för redovisning. */
  tone: string;
  image: { url: string; file: string; alt: string; position?: string; origin: IndustryImageOrigin };
  /** Rubrik när den ska avvika från branschens registrerade namn. */
  title?: string;
  lead: string;
}

const library = import.meta.glob("../assets/industry-library/*.jpg.asset.json", { eager: true, import: "default" }) as Record<string, { url: string }>;

type Row = [slug: string, tone: string, background: string, accent: string, accentOnDark: string, image: number, position: string, alt: string, lead: string, title?: string];

const lead = (areas: string) => `Förstå branschens krav på ${areas} samt vad de betyder för er verksamhet.`;

// Alla valda bilder kommer ur d365.se:s bildbibliotek och är skapade med bildgenerering (ursprung "ai").
const ROWS: Row[] = [
  ["jordbruk-skogsbruk", "Mossgrön", "95 28% 14%", "95 38% 26%", "92 40% 64%", 2, "45% 45%", "Lantbrukare med surfplatta bredvid en traktor vid ett sädesfält i kvällsljus", lead("produktionsplanering, säsongsvariationer, maskinunderhåll och certifiering")],
  ["livsmedel-processindustri", "Skogsgrön", "152 38% 14%", "152 45% 28%", "150 45% 62%", 1, "30% 40%", "Två medarbetare i skyddskläder kontrollerar förpackade måltider vid en produktionslinje", "Förstå branschens krav på spårbarhet, kvalitet, produktion, lager och lönsamhet, och vad de betyder för er verksamhet.", "Livsmedel & processindustri"],
  ["tillverkning", "Stålblå", "210 32% 17%", "210 42% 34%", "208 55% 72%", 2, "50% 45%", "Två montörer arbetar med ett aggregat vid en monteringslinje i en ljus fabrikshall", lead("produktionsplanering, kvalitet, spårbarhet, produktkonfiguration och eftermarknad")],
  ["life-science-medtech", "Blågrön", "186 42% 14%", "186 55% 25%", "184 50% 64%", 2, "35% 45%", "Två medarbetare i renrumskläder kontrollerar medicintekniska komponenter", lead("kvalitetssäkring, regelefterlevnad, spårbarhet och globala leverantörskedjor")],
  ["energi-utilities", "Bärnsten", "40 40% 13%", "38 70% 26%", "42 80% 64%", 1, "62% 50%", "Två tekniker i varselkläder vid ett ställverk med vindkraftverk i bakgrunden", lead("anläggningsunderhåll, mätvärden, fältservice och regulatorisk rapportering")],
  ["bygg-entreprenad", "Varm jordton", "24 32% 16%", "24 48% 32%", "28 60% 68%", 1, "35% 40%", "Två medarbetare i varselkläder och hjälm går igenom underlag på en surfplatta i en byggnad under uppförande", lead("kalkyl, projektstyrning, resursplanering och ekonomisk uppföljning")],
  ["grossist-distribution", "Skifferblå", "200 28% 16%", "200 40% 28%", "198 45% 70%", 91, "55% 45%", "Lagermedarbetare skannar kartonger vid pallställ i ett distributionslager", lead("inköp, lagerstyrning, prissättning och leverans")],
  ["retail-ehandel", "Dämpad plommon", "318 26% 17%", "318 32% 34%", "320 45% 76%", 6, "50% 45%", "Butiksmedarbetare lämnar över ett paket till en kund vid en utlämningsdisk", lead("försäljning i flera kanaler, lager, kampanjer och kundlojalitet")],
  ["mode-sport-textil", "Sand", "34 20% 17%", "34 32% 28%", "36 40% 70%", 3, "35% 40%", "Två medarbetare jämför tygprover vid ett arbetsbord i en ateljé", lead("kollektioner, storlekar och färger, säsonger och returer")],
  ["logistik-transport", "Marinblå", "222 44% 15%", "222 50% 36%", "216 70% 76%", 1, "72% 50%", "Medarbetare i varselkläder kontrollerar lastningen av en lastbil i gryningen", lead("transportplanering, lager, fakturering och fordonsunderhåll")],
  ["media-publishing", "Vinröd", "342 30% 17%", "342 40% 34%", "346 55% 76%", 1, "50% 45%", "Två redaktörer går igenom bildmaterial vid ett bord i en redaktionsmiljö", lead("prenumerationer, annonsförsäljning, rättigheter och royalties")],
  ["telekom-it-tjanster", "Midnattsblå", "230 34% 17%", "230 40% 38%", "226 60% 78%", 1, "30% 45%", "Medarbetare med headset vid skärmar i ett driftcenter", lead("avtal och prenumerationer, projekt, fakturering och serviceärenden")],
  ["finans-forsakring", "Petrolblå", "205 45% 15%", "205 55% 28%", "203 55% 72%", 1, "40% 40%", "Rådgivare i möte med två kunder vid ett bord med dokument", lead("regelefterlevnad, kundkännedom, skadehantering och rapportering")],
  ["fastighet-forvaltning", "Stengrå", "30 8% 18%", "30 12% 32%", "32 18% 74%", 1, "40% 40%", "Förvaltare och fastighetstekniker går med en surfplatta på en innergård mellan flerbostadshus", lead("hyresadministration, underhåll, uthyrning och ekonomistyrning")],
  ["konsulttjanster", "Grafitblå", "215 20% 17%", "215 24% 34%", "212 30% 74%", 2, "45% 40%", "Fyra kollegor diskuterar vid bärbara datorer runt ett bord", lead("resursplanering, projektstyrning, tidrapportering och fakturering")],
  ["uthyrning", "Oliv", "55 30% 13%", "55 45% 22%", "52 50% 62%", 1, "45% 45%", "Uthyrare med surfplatta lämnar ut en minigrävare till en kund på en maskinplan", lead("hyresobjekt, bokning, prissättning, fakturering och underhåll")],
  ["offentlig-sektor", "Grågrön", "165 20% 15%", "165 28% 26%", "162 28% 66%", 1, "40% 40%", "Handläggare tar emot en besökare vid en servicedisk", lead("ärendehantering, budget, upphandling och service till medborgare")],
  ["utbildning", "Dämpad korall", "10 28% 18%", "10 40% 36%", "12 60% 76%", 1, "50% 40%", "Lärare hjälper elever som arbetar vid bärbara datorer", lead("studentadministration, kurser, resursplanering och rapportering")],
  ["halsa-sjukvard", "Havsgrön", "172 40% 14%", "172 50% 24%", "170 45% 64%", 1, "45% 40%", "Sjuksköterska och läkare läser tillsammans på en surfplatta i en ljus korridor", lead("bemanning, tidbokning, medicinskt material och uppföljning av vårdavtal")],
  ["nonprofit-organisationer", "Salviagrön", "130 22% 15%", "130 30% 26%", "128 30% 66%", 1, "35% 45%", "Volontärer packar matvaror och kläder i kartonger", lead("insamling, bidragsredovisning, volontärer och effektmätning")],
  ["medlemsorganisationer", "Havsblå", "192 30% 16%", "192 42% 26%", "190 42% 68%", 2, "40% 40%", "Två medarbetare tar emot en besökare vid ett bord med informationsmaterial", lead("medlemskap, avgifter, evenemang och medlemsservice")],
];

export const INDUSTRY_THEME_PREVIEW: Record<string, IndustryTheme> = Object.fromEntries(
  ROWS.map(([slug, tone, background, accent, accentOnDark, image, position, alt, leadText, title]) => {
    const file = `${slug}--${image}.jpg`;
    return [slug, { tone, background, accent, accentOnDark, title, lead: leadText, image: { url: library[`../assets/industry-library/${file}.asset.json`]?.url ?? "", file, alt, position, origin: "ai" as const } }];
  }),
);
