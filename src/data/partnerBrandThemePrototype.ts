import kunddialog from "@/assets/brand-preview/kunddialog.jpg.asset.json";
import bygg from "@/assets/brand-preview/bygg.jpg.asset.json";
import mode from "@/assets/brand-preview/mode.jpg.asset.json";
import samarbete from "@/assets/brand-preview/samarbete.jpg.asset.json";
import specialister from "@/assets/brand-preview/specialister.jpg.asset.json";
import vaxandeForetag from "@/assets/brand-preview/vaxande-foretag.jpg.asset.json";
import fellowmindHero from "@/assets/brand-preview/fellowmind-inledning.webp.asset.json";
import fourPsHero from "@/assets/brand-preview/4ps-sweden-inledning.webp.asset.json";
import adbriqHero from "@/assets/brand-preview/adbriq-inledning.webp.asset.json";
import columbusHero from "@/assets/brand-preview/columbus-inledning.webp.asset.json";
import vivictaHero from "@/assets/brand-preview/vivicta-inledning.webp.asset.json";
import b3Hero from "@/assets/brand-preview/b3-elevate-inledning.webp.asset.json";
import b3Logo from "@/assets/brand-preview/b3-elevate-logotyp-fri.png.asset.json";

/**
 * Partner Brand Theme, prototyp (2026-12-07). Tillfällig konfiguration för förhandsvisningen
 * /forhandsvisning/premiumprofil/. Färgerna är avlästa från partnernas publika webbplatser och
 * inte bekräftade av partnerna. Bilderna är genererade exempel, inte partnerns eget material.
 * Används inte av publicerade profiler och lagras inte i databasen.
 */
export type HeroVariant = "varumarke" | "bild" | "manniskor";

export const HERO_VARIANTS: { value: HeroVariant; label: string; description: string }[] = [
  { value: "varumarke", label: "Varumärke", description: "Partnerns färger bär inledningen." },
  { value: "bild", label: "Branschbild", description: "En bild från kundens bransch eller verksamhet." },
  { value: "manniskor", label: "Människor", description: "Människorna och kompetensen bakom erbjudandet." },
];

export interface PartnerBrandTheme {
  /** Förvald variant för partnern. */
  variant: HeroVariant;
  /** Ljust eller mörkt uttryck; styr textfärgen. */
  tone: "dark" | "light";
  background: string;
  /** Primär varumärkesfärg: markeringar och former. */
  primary: string;
  secondary: string;
  /** Bild för varianten Branschbild. */
  image: { url: string; alt: string; position?: string };
  /** Bild för varianten Människor. */
  people: { url: string; alt: string; position?: string };
  /** Uttrycket varianten ska förmedla, enligt underlaget. */
  expression: string;
  /** Designjustering version 2: kompakt inledning. Texterna är redaktionella förslag som partnern ska bekräfta. */
  compact?: {
    /** Varumärkesnamn i rubriker när det registrerade namnet är längre än det partnern kallas. */
    name?: string;
    headline: string; intro: string; differentiators: string[];
    /** Unik illustrationsbild per partner, framtagen av d365.se. Visar inte partnerns medarbetare eller kundprojekt. */
    image: { url: string; alt: string; position?: string };
    /** Friare version av partnerns registrerade logotyp (utan egen platta), för visning direkt på bakgrundsfärgen. */
    logo?: string;
    /** d365.se:s egna frågor om just den här partnern inför ett beslut. Redaktionella förslag, visas före de allmänna frågorna. */
    questions?: string[];
  };
}

const IMG = {
  bygg: { url: bygg.url, alt: "Flervåningshus under uppförande med byggkran i kvällsljus", position: "70% 50%" },
  mode: { url: mode.url, alt: "Klädställning och vikta plagg i en ljus studio", position: "75% 50%" },
  samarbete: { url: samarbete.url, alt: "Tre kollegor som arbetar tillsammans vid ett bord", position: "50% 35%" },
  specialister: { url: specialister.url, alt: "Två konsulter i samtal vid en glasvägg med anteckningar", position: "60% 35%" },
};

export const PARTNER_BRAND_THEMES: Record<string, PartnerBrandTheme> = {
  fellowmind: { variant: "manniskor", tone: "dark", background: "#063f31", primary: "#f05027", secondary: "#c514b4", image: IMG.mode, people: IMG.samarbete, expression: "Mänskligt, modernt och relationsorienterat.",
    compact: {
      headline: "Affärssystem, CRM och verksamhetsutveckling i ett sammanhang.",
      intro: "Europeisk Microsoft-partner som kombinerar branschkunskap med hela Microsoft-plattformen, i Sverige och internationellt.",
      differentiators: ["Business Central, F&SCM och CRM", "Sju kontorsorter i Sverige", "Över 50 medarbetare i Sverige"],
      image: { url: fellowmindHero.url, alt: "Tre kollegor i samtal vid ett bord i ett ljust kontor", position: "55% 40%" },
      questions: ["Vilket leveransteam skulle ansvara för ert projekt och vilken erfarenhet har teamet av liknande verksamheter?", "Hur samordnas kompetensen mellan olika Microsoftlösningar om ert projekt omfattar flera produktområden?"],
    } },
  "4ps-sweden": { variant: "bild", tone: "dark", background: "#2f3344", primary: "#00bee1", secondary: "#ed7520", image: IMG.bygg, people: IMG.samarbete, expression: "Bygg- och entreprenadnära. Besökaren ska känna igen sin bransch.",
    compact: {
      name: "4PS",
      headline: "Affärssystem för bygg, entreprenad och installation.",
      intro: "4PS Construct samlar kalkyl, projektstyrning, inköp, resursplanering och service för bygg-, installations- och serviceföretag.",
      differentiators: ["Branschlösningen 4PS Construct", "Byggd på Business Central", "Projekt, kalkyl och service i samma system"],
      image: { url: fourPsHero.url, alt: "Tre personer i varselkläder går igenom ritningar på en byggarbetsplats", position: "50% 35%" },
      questions: ["Hur stor del av era branschspecifika verksamhetsprocesser täcks av 4PS Construct utan kundunika anpassningar?", "Hur fördelas ansvaret mellan det svenska teamet och 4PS Group under införande och förvaltning?"],
    } },
  "b3-elevate": { variant: "manniskor", tone: "dark", background: "#14004d", primary: "#0ccccc", secondary: "#ff4f94", image: IMG.mode, people: IMG.specialister, expression: "Personlighet, specialistkompetens och moderna kundprocesser.",
    compact: {
      headline: "Specialister på CRM och AI‑drivna kundprocesser.",
      intro: "Utvecklar försäljning, kundservice och kundrelationer med Microsoft Dynamics 365. Särskild erfarenhet av medlemsorganisationer.",
      differentiators: ["Renodlad CRM-specialist", "Erfarenhet av medlemsorganisationer", "AI och automation i kundprocesser"],
      image: { url: b3Hero.url, alt: "Deltagare samtalar vid ett ståbord under en nätverksträff", position: "60% 30%" },
      logo: b3Logo.url,
      questions: ["Vilka medlemsorganisationer har B3 Elevate arbetat med, och kan ni få tala med någon av dem?", "Hur kopplas CRM-lösningen till ert affärssystem, som en annan part ansvarar för?"],
    } },
  adbriq: { variant: "bild", tone: "dark", background: "#132032", primary: "#f07d18", secondary: "#9aafb4", image: IMG.mode, people: IMG.samarbete, expression: "Mode, design, handel och textil.",
    compact: {
      headline: "Affärssystem för mode, sport, textil och handel.",
      intro: "Hjälper mode-, sport- och textilföretag att införa och vidareutveckla Business Central, med stöd för lager och handelsflöden.",
      differentiators: ["Business Central-specialist", "TRIMIT Fashion för kollektioner och varianter", "Verksamhet från Borås"],
      image: { url: adbriqHero.url, alt: "Två personer går igenom skisser och materialprover i en designstudio", position: "45% 35%" },
      questions: ["Vad löser TRIMIT Fashion i standard för kollektioner, varianter och säsonger, och vad kräver anpassning hos er?", "Vilka kopplingar mot e-handel, butik och lager har adbriq levererat till företag som liknar ert?"],
    } },
  columbus: { variant: "varumarke", tone: "dark", background: "#0e3a5e", primary: "#f58220", secondary: "#389f9e", image: IMG.bygg, people: IMG.specialister, expression: "Internationell verksamhetsutveckling och industriell transformation.",
    compact: {
      headline: "Digital verksamhetsutveckling för komplexa och internationella företag.",
      intro: "Arbetar med medelstora och stora företag som använder Microsoft Dynamics 365 för att driva och utveckla sina affärsprocesser.",
      differentiators: ["Tillverkning, retail och distribution", "Business Central och F&SCM", "Kontor i Stockholm, Göteborg, Malmö och Jönköping"],
      image: { url: columbusHero.url, alt: "Tre personer ser ut över en automatiserad produktionshall", position: "35% 40%" },
      questions: ["Vilka länder och bolag ingår i utrullningen, och hur bemannar Columbus varje land?", "Vilka färdiga branschprocesser skulle användas hos er, och vad ingår i dem?"],
    } },
  vivicta: { variant: "varumarke", tone: "dark", background: "#00472e", primary: "#41f0aa", secondary: "#b3f9dd", image: IMG.bygg, people: IMG.specialister, expression: "Teknik, affärskritiska verksamheter och långsiktig utveckling.",
    compact: {
      headline: "Affärskritiska verksamhetslösningar genom hela livscykeln.",
      intro: "Helhetsåtagande inom Microsoft Dynamics 365, från rådgivning och lösningsdesign till implementering, vidareutveckling och förvaltning.",
      differentiators: ["Brett Dynamics 365-erbjudande", "Industri, transport och energi", "Åtta kontorsorter i Sverige"],
      image: { url: vivictaHero.url, alt: "Två personer går igenom produktionsdata på en surfplatta i en fabrik", position: "40% 35%" },
      questions: ["Hur ser åtagandet ut efter driftstart: vilket team, vilka svarstider och hur ofta ses lösningen över?", "Vilka av Vivictas egna tilläggslösningar skulle ingå, och hur underhålls de över tid?"],
    } },
  bisqo: { variant: "varumarke", tone: "light", background: "#fffdfa", primary: "#008eaa", secondary: "#f9c55f", image: IMG.mode, people: IMG.samarbete, expression: "Tillgänglighet, affärsnärhet och enkelhet för växande företag.",
    compact: {
      headline: "Standardnära affärssystem för växande företag.",
      intro: "Hjälper medelstora grossist-, distributions- och tillverkningsföretag i Norden med Business Central, genom standardiserade system och paketlösningar.",
      differentiators: ["Business Central och Power Platform", "Paketerade implementationer", "Grossist, distribution och tillverkning"],
      image: { url: vaxandeForetag.url, alt: "Tre kollegor går igenom order och affärssiffror vid ett ståbord", position: "70% 40%" },
      questions: ["Vad ingår i FastTrack respektive Elevate, och vilket erbjudande motsvarar bäst era behov?", "Hur hanteras behov utanför standardlösningen, och hur påverkar det projektets omfattning, kostnad och tidsplan?"],
    } },
};

export const BRAND_PREVIEW_PARTNERS: { slug: string; name: string }[] = [
  { slug: "fellowmind", name: "Fellowmind" },
  { slug: "4ps-sweden", name: "4PS Sweden" },
  { slug: "b3-elevate", name: "B3 Elevate" },
  { slug: "adbriq", name: "adbriq" },
  { slug: "columbus", name: "Columbus" },
  { slug: "vivicta", name: "Vivicta" },
  { slug: "bisqo", name: "Bisqo" },
];
