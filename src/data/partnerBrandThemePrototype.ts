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
import crmKonsulternaHero from "@/assets/brand-preview/crm-konsulterna-inledning.webp.asset.json";
import dizparcHero from "@/assets/brand-preview/dizparc-inledning.webp.asset.json";
import implemaHero from "@/assets/brand-preview/implema-inledning.webp.asset.json";
import inbizHero from "@/assets/brand-preview/inbiz-inledning.webp.asset.json";
import modiaHero from "@/assets/brand-preview/modia-inledning.webp.asset.json";
import nabSolutionsHero from "@/assets/brand-preview/nab-solutions-inledning.webp.asset.json";
import nexerHero from "@/assets/brand-preview/nexer-inledning.webp.asset.json";
import norraCommercePartnerHero from "@/assets/brand-preview/norra-commerce-partner-inledning.webp.asset.json";
import pointTakenHero from "@/assets/brand-preview/point-taken-inledning.webp.asset.json";
import siroccoGroupHero from "@/assets/brand-preview/sirocco-group-inledning.webp.asset.json";
import texusHero from "@/assets/brand-preview/texus-inledning.webp.asset.json";
import unitedHoursHero from "@/assets/brand-preview/united-hours-inledning.webp.asset.json";
import updateAffarssystemHero from "@/assets/brand-preview/update-affarssystem-inledning.webp.asset.json";
import carideaItHero from "@/assets/brand-preview/caridea-it-inledning.webp.asset.json";
import cepheoHero from "@/assets/brand-preview/cepheo-inledning.webp.asset.json";
import cegekaHero from "@/assets/brand-preview/cegeka-inledning.webp.asset.json";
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
      intro: "4PS Construct samlar kalkyl, projektstyrning, inköp, resursplanering och service för företag inom bygg, entreprenad och installation.",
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
      questions: ["Hur arbetar ni med förändringsledning och användarnas införande av CRM?", "Hur identifierar och prioriterar ni användningsområden för AI och automation som skapar konkret verksamhetsnytta?"],
    } },
  adbriq: { variant: "bild", tone: "dark", background: "#132032", primary: "#f07d18", secondary: "#9aafb4", image: IMG.mode, people: IMG.samarbete, expression: "Mode, design, handel och textil.",
    compact: {
      headline: "Affärssystem för mode, sport, textil och handel.",
      intro: "Hjälper mode-, sport- och textilföretag att införa och vidareutveckla Business Central, med stöd för lager och handelsflöden.",
      differentiators: ["Business Central-specialist", "TRIMIT Fashion för kollektioner och varianter", "Verksamhet från Borås"],
      image: { url: adbriqHero.url, alt: "Två personer går igenom skisser och materialprover i en designstudio", position: "45% 35%" },
      questions: ["Hur samverkar Business Central, TRIMIT och bisting i den föreslagna lösningen?", "Hur hanterar lösningen våra kollektioner, artikelvarianter, säsongsflöden och försäljningskanaler?"],
    } },
  columbus: { variant: "varumarke", tone: "dark", background: "#0e3a5e", primary: "#f58220", secondary: "#389f9e", image: IMG.bygg, people: IMG.specialister, expression: "Internationell verksamhetsutveckling och industriell transformation.",
    compact: {
      headline: "Digital verksamhetsutveckling för komplexa och internationella företag.",
      intro: "Arbetar med större företag som använder Microsoft Dynamics 365 för att driva och utveckla sina affärsprocesser.",
      differentiators: ["Tillverkning, retail och livsmedel", "Business Central, F&SCM och CRM", "Kontor i Stockholm, Göteborg, Malmö och Jönköping"],
      image: { url: columbusHero.url, alt: "Tre personer ser ut över en automatiserad produktionshall", position: "35% 40%" },
      questions: ["Hur samordnas det svenska leveransteamet med den internationella organisationen?", "Hur anpassas projektmetodiken och branschlösningarna efter vår verksamhets komplexitet?"],
    } },
  vivicta: { variant: "varumarke", tone: "dark", background: "#00472e", primary: "#41f0aa", secondary: "#b3f9dd", image: IMG.bygg, people: IMG.specialister, expression: "Teknik, affärskritiska verksamheter och långsiktig utveckling.",
    compact: {
      headline: "Affärskritiska verksamhetslösningar genom hela livscykeln.",
      intro: "Helhetsåtagande inom Microsoft Dynamics 365, från rådgivning och lösningsdesign till implementering, vidareutveckling och förvaltning.",
      differentiators: ["Brett Dynamics 365-erbjudande", "Industri, transport och offentlig sektor", "Åtta kontorsorter i Sverige"],
      image: { url: vivictaHero.url, alt: "Två personer går igenom produktionsdata på en surfplatta i en fabrik", position: "40% 35%" },
      questions: ["Hur ser ansvarsfördelningen ut mellan oss som kund och Vivicta efter driftsättning?", "Hur säkerställs kontinuitet, specialistkompetens och vidareutveckling under lösningens livscykel?"],
    } },
  bisqo: { variant: "varumarke", tone: "light", background: "#fffdfa", primary: "#008eaa", secondary: "#f9c55f", image: IMG.mode, people: IMG.samarbete, expression: "Tillgänglighet, affärsnärhet och enkelhet för växande företag.",
    compact: {
      headline: "Standardnära affärssystem för växande företag.",
      intro: "Hjälper medelstora grossist-, distributions- och tillverkningsföretag med Business Central, genom standardiserade system och paketlösningar.",
      differentiators: ["Specialiserade på Business Central", "Paketerade implementationer", "Grossist, distribution och tillverkning"],
      image: { url: vaxandeForetag.url, alt: "Tre kollegor går igenom order och affärssiffror vid ett ståbord", position: "70% 40%" },
      questions: ["Vad ingår i FastTrack respektive Elevate, och vilket erbjudande motsvarar bäst era behov?", "Hur hanteras behov utanför standardlösningen, och hur påverkar det projektets omfattning, kostnad och tidsplan?"],
    } },
  // Resterande 13 Premiumprofiler: förberedda förslag inför Thomas granskning (2026-12-07). Inte aktiverade.
  "crm-konsulterna": { variant: "bild", tone: "dark", background: "#371c06", primary: "#ff7300", secondary: "#437a62", image: IMG.samarbete, people: IMG.specialister, expression: "Förberedd inför granskning.",
    compact: {
      name: "CRMK",
      headline: "CRM-specialister för kunddialog, service och medlemsrelationer.",
      intro: "Arbetar enbart med kundnära Dynamics 365-lösningar, med erfarenhet från finans och försäkring, medlemsorganisationer, life science och ideell sektor.",
      differentiators: ["Renodlad CRM-partner utan affärssystemleverans", "Sales, Customer Insights och Customer Service", "Kontor i Stockholm och Kalmar"],
      image: { url: crmKonsulternaHero.url, alt: "Två rådgivare går igenom en kundöversikt på en skärm i ett ljust kontor", position: "60% 35%" },
      questions: ["Vilka av CRMK:s kunder liknar er organisation, och kan ni få tala med en av dem?", "Hur kopplas CRM-lösningen till ert affärssystem när en annan leverantör ansvarar för det?"],
    } },
  "dizparc": { variant: "bild", tone: "dark", background: "#281b44", primary: "#e0c7f2", secondary: "#ffc7f2", image: IMG.samarbete, people: IMG.specialister, expression: "Förberedd inför granskning.",
    compact: {
      name: "Dizparc",
      headline: "Business Central, data och AI i samma team.",
      intro: "Inför och vidareutvecklar Business Central för tillverkande företag, grossister och konsultbolag, med standard först och anpassning där den ger tydlig nytta.",
      differentiators: ["Business Central och dataanalys i samma team", "Standard först", "Kontor i Göteborg, Karlstad och Umeå"],
      image: { url: dizparcHero.url, alt: "Två kollegor diskuterar affärsdiagram vid en stor skärm", position: "55% 35%" },
      questions: ["Vilka anpassningar brukar Dizparc avråda från, och vad föreslås i stället?", "Hur ser teamet ut som följer er efter driftstart, och vem är er namngivna kontakt?"],
    } },
  "implema": { variant: "bild", tone: "dark", background: "#001469", primary: "#e61a78", secondary: "#d1eaff", image: IMG.samarbete, people: IMG.specialister, expression: "Förberedd inför granskning.",
    compact: {
      name: "Implema",
      headline: "Standardnära F&SCM-införanden för tillverkning, life science och transport.",
      intro: "Tar helhetsansvar från strategi och införande till drift, med den egna metodiken Implema Way.",
      differentiators: ["Metodiken Implema Way", "Dynamics 365 F&SCM och Project Operations", "Åtta kontorsorter i Sverige"],
      image: { url: implemaHero.url, alt: "Två personer i vita rockar går genom en ren produktionsanläggning för medicinteknik", position: "60% 40%" },
      questions: ["Vad innebär Implema Way i praktiken för er tidsplan, era resurser och graden av anpassning?", "Vilka referenskunder inom er bransch kan ni få tala med, eftersom inga kunder är namngivna i profilen?"],
    } },
  "inbiz": { variant: "bild", tone: "dark", background: "#1674a7", primary: "#00b3d8", secondary: "#db8888", image: IMG.samarbete, people: IMG.specialister, expression: "Förberedd inför granskning.",
    compact: {
      name: "InBiz",
      headline: "Business Central för tillverkning, grossist och livsmedel.",
      intro: "Litet team i Uppsala som sedan 2005 arbetar med införande, vidareutveckling och förvaltning av Business Central.",
      differentiators: ["Renodlad Business Central-partner", "Införande och förvaltning i samma team", "Verksamhet från Uppsala"],
      image: { url: inbizHero.url, alt: "Produktionsledare och operatör vid en förpackningslinje i en livsmedelsanläggning", position: "65% 40%" },
      questions: ["Hur säkras kontinuiteten i ett mindre team vid sjukdom, semester eller hög belastning?", "Vilka livsmedels- eller tillverkningsföretag har InBiz infört Business Central hos, och kan ni få tala med ett av dem?"],
    } },
  "modia": { variant: "bild", tone: "dark", background: "#1c1c1c", primary: "#ff4a20", secondary: "#fdfec1", image: IMG.samarbete, people: IMG.specialister, expression: "Förberedd inför granskning.",
    compact: {
      name: "Modia",
      headline: "Samma konsulter från förstudie till förvaltning.",
      intro: "Business Central-specialist i Göteborg för små och medelstora företag inom distribution, handel och konsulttjänster.",
      differentiators: ["Renodlad Business Central-partner", "Grossist, handel och e-handel", "Verksamhet från Göteborg"],
      image: { url: modiaHero.url, alt: "Två kollegor vid en packstation i ett mindre grossist- och e-handelslager", position: "55% 40%" },
      questions: ["Vilka konsulter skulle följa er genom hela resan, och hur många kunder ansvarar de för samtidigt?", "Vilka referenskunder kan ni få tala med, eftersom kundexempel lämnas på förfrågan?"],
    } },
  "nab-solutions": { variant: "bild", tone: "dark", background: "#0b3b2e", primary: "#00d99e", secondary: "#c5fa46", image: IMG.samarbete, people: IMG.specialister, expression: "Förberedd inför granskning.",
    compact: {
      name: "NAB Solutions",
      headline: "Business Central i kärnan, med CRM och service runt omkring.",
      intro: "Partner med lång erfarenhet av Microsofts affärssystem, särskilt för grossister, konsultbolag och uthyrningsverksamhet.",
      differentiators: ["Business Central med CRM och service", "Erfarenhet av uthyrningsverksamhet", "Fem kontorsorter i Sverige"],
      image: { url: nabSolutionsHero.url, alt: "En medarbetare lämnar ut en maskin till en kund på en uthyrningsdepå", position: "60% 45%" },
      questions: ["Vilken lösning använder NAB Solutions för uthyrning, och vad ingår i standard?", "Hur samarbetar teamen för Business Central och CRM när ett projekt omfattar båda?"],
    } },
  "nexer": { variant: "bild", tone: "dark", background: "#190878", primary: "#9d6bee", secondary: "#ff5028", image: IMG.samarbete, people: IMG.specialister, expression: "Förberedd inför granskning.",
    compact: {
      name: "Nexer",
      headline: "Affärssystem och CRM som skalar med verksamheten.",
      intro: "Bred Dynamics 365-partner för tillverkande företag, grossister och handelsbolag, med leveranser i Sverige och internationellt.",
      differentiators: ["Business Central, CRM och Project Operations", "Svensk och internationell leverans", "Sex kontorsorter i Sverige"],
      image: { url: nexerHero.url, alt: "Ett team samlat kring en industriprototyp i en ljus arbetsmiljö", position: "60% 40%" },
      questions: ["Vilket kontor och vilket team skulle ansvara för ert projekt?", "Vilka referenskunder inom er bransch kan ni få tala med, eftersom kundexempel lämnas på förfrågan?"],
    } },
  "norra-commerce-partner": { variant: "bild", tone: "dark", background: "#1a2649", primary: "#d1a617", secondary: "#2d6be4", image: IMG.samarbete, people: IMG.specialister, expression: "Förberedd inför granskning.",
    compact: {
      name: "Norra Commerce Partner",
      headline: "Business Central för retail, mode och e-handel.",
      intro: "Fokus på handelns processer, med integrationer mellan Business Central, e-handel, kassa och lager.",
      differentiators: ["Retail, mode och grossist", "Integrationer mot e-handel, kassa och lager", "Kontor i Stockholm och Göteborg"],
      image: { url: norraCommercePartnerHero.url, alt: "Butikschef och kollega vid kassan i en modebutik", position: "70% 35%" },
      questions: ["Vilka integrationer mot e-handel, kassa och lager finns färdiga, och vilka byggs för varje kund?", "Vad löser branschlösningen för mode i standard, och vad kräver anpassning hos er?"],
    } },
  "point-taken": { variant: "bild", tone: "dark", background: "#1b1b1f", primary: "#ff8501", secondary: "#d9144b", image: IMG.samarbete, people: IMG.specialister, expression: "Förberedd inför granskning.",
    compact: {
      name: "Point Taken",
      headline: "CRM för konsult- och tjänsteföretag.",
      intro: "Mindre Stockholmsteam som arbetar enbart med kundnära Dynamics 365-lösningar, med tyngdpunkt på Sales och Customer Service.",
      differentiators: ["Renodlad CRM-partner", "Fokus på konsult- och tjänsteföretag", "Verksamhet från Stockholm"],
      image: { url: pointTakenHero.url, alt: "Tre konsulter i samtal i ett mötesrum med glasväggar", position: "55% 45%" },
      questions: ["Hur säkras kontinuiteten i ett mindre team under införande och förvaltning?", "Vilka konsultföretag har Point Taken infört CRM hos, och kan ni få tala med ett av dem?"],
    } },
  "sirocco-group": { variant: "bild", tone: "dark", background: "#143852", primary: "#cfc3a8", secondary: "#007cba", image: IMG.samarbete, people: IMG.specialister, expression: "Förberedd inför granskning.",
    compact: {
      name: "Sirocco",
      headline: "CRM för säljorganisationer i livsmedel och tillverkning.",
      intro: "Arbetar med kundnära Dynamics 365-lösningar och Project Operations för större organisationer, från Stockholm med leveranser internationellt.",
      differentiators: ["Sales, Customer Service och Project Operations", "Livsmedel och tillverkningsindustri", "Större och internationella organisationer"],
      image: { url: siroccoGroupHero.url, alt: "En säljchef visar produktprover för en inköpare vid ett bord", position: "60% 40%" },
      questions: ["Vilka svenska kunder inom livsmedel eller tillverkning kan ni få tala med?", "Hur stort är det svenska teamet, och vilka delar levereras från andra länder?"],
    } },
  "texus": { variant: "bild", tone: "dark", background: "#284532", primary: "#7cc68d", secondary: "#2098d1", image: IMG.samarbete, people: IMG.specialister, expression: "Förberedd inför granskning.",
    compact: {
      name: "Texus",
      headline: "Affärssystemkonsulter för tillverkande industri.",
      intro: "Konsultbolag i Malmö inom Kinra-koncernen som arbetar med Microsoft Dynamics 365 och Infor M3, med tillverkande industri som gemensam nämnare.",
      differentiators: ["Dynamics 365 F&SCM och Infor M3", "Tillverkande industri", "Följer industrikoncerner i fler än tio länder"],
      image: { url: texusHero.url, alt: "Två personer i varselvästar vid utlastningen i en fabrik", position: "65% 40%" },
      questions: ["Hur fördelas Texus kompetens mellan Dynamics 365 F&SCM och andra affärssystem?", "Vilka tillverkande företag har Texus infört Dynamics 365 hos?"],
    } },
  "united-hours": { variant: "bild", tone: "dark", background: "#2b5672", primary: "#4eb7f5", secondary: "#e03939", image: IMG.samarbete, people: IMG.specialister, expression: "Förberedd inför granskning.",
    compact: {
      name: "United Hours",
      headline: "Affärssystem och digital handel på Microsofts plattform.",
      intro: "Levererar och förvaltar lösningar inom Dynamics 365 F&SCM, Commerce, data och analys, med butik och e-handel som uttalat expertområde.",
      differentiators: ["Dynamics 365 F&SCM och Commerce", "Butik, e-handel och transaktionslösningar", "Kontor i Stockholm och Kungälv"],
      image: { url: unitedHoursHero.url, alt: "Butiksmedarbetare packar en nätbeställning för upphämtning", position: "70% 45%" },
      questions: ["Vilka handelsföretag har United Hours infört Dynamics 365 Commerce hos?", "Hur ser teamet ut som skulle ansvara för integrationerna mot butik och e-handel?"],
    } },
  "update-affarssystem": { variant: "bild", tone: "dark", background: "#0c3c60", primary: "#7fccf7", secondary: "#ff4040", image: IMG.samarbete, people: IMG.specialister, expression: "Förberedd inför granskning.",
    compact: {
      name: "Update",
      headline: "Lokal Business Central-partner i Västsverige.",
      intro: "Över 30 års erfarenhet av Dynamics NAV och Business Central för små och medelstora företag, kombinerat med servrar, nätverk och IT-support.",
      differentiators: ["Migrering från NAV till Business Central", "Affärssystem och IT-drift från samma leverantör", "Verksamhet från Göteborg"],
      image: { url: updateAffarssystemHero.url, alt: "En konsult hjälper en medarbetare vid hennes skrivbord på ett mindre handelsföretag", position: "50% 40%" },
      questions: ["Vad ingår i en migrering från NAV, och hur hanteras era befintliga anpassningar?", "Hur skiljs ansvaret för affärssystemet från ansvaret för IT-driften i avtalet?"],
    } },
  "caridea-it": { variant: "bild", tone: "dark", background: "#12302e", primary: "#70c6be", secondary: "#c67078", image: IMG.bygg, people: IMG.specialister, expression: "Personlig Business Central-partner.",
    compact: {
      name: "Caridea IT",
      headline: "Business Central för bygg, installation och konsultbolag.",
      intro: "Business Central-partner för svenska företag inom bygg, entreprenad och installation samt konsulttjänster.",
      differentiators: ["Renodlad Business Central-partner", "Bygg, entreprenad och installation", "Konsulttjänster"],
      image: { url: carideaItHero.url, alt: "En projektledare och en konsult går igenom ett projekt vid en bärbar dator, med ett bygge utanför fönstret", position: "75% 40%" },
    } },
  // Färger avlästa på cegeka.com 2026-12-24, inte partnerbekräftade. Egen illustration, aldrig ett kundprojekt.
  "cegeka": { variant: "manniskor", tone: "dark", background: "#001E25", primary: "#00C7F9", secondary: "#0095BB", image: IMG.samarbete, people: IMG.specialister, expression: "Verksamhetsprocesser, data och AI i ett sammanhang.",
    compact: {
      name: "Cegeka",
      headline: "CRM- och affärssystem (ERP), data och AI i ett sammanhang.",
      intro: "Dynamics 365-partner med lösningar för kundprocesser och verksamhetsstyrning. Registrerade produktområden omfattar F&SCM, Sales och Customer Service, med leverans i Sverige och internationellt.",
      differentiators: ["Dynamics 365 F&SCM och CRM", "Life Science / Medtech", "Data, AI och Copilot-agenter"],
      image: { url: cegekaHero.url, alt: "Två konsulter går igenom verksamhetsprocesser vid en bärbar dator i ett ljust kontor", position: "65% 40%" },
    } },
  "cepheo": { variant: "bild", tone: "dark", background: "#005764", primary: "#cee8ea", secondary: "#669aa2", image: IMG.samarbete, people: IMG.specialister, expression: "Nordisk helhetsleverantör.",
    compact: {
      name: "Cepheo",
      headline: "CRM- och affärssystem (ERP) för nordisk industri och handel.",
      intro: "Nordisk Dynamics 365-partner med kontor i Stockholm, Göteborg och Malmö, för medelstora och större företag inom tillverkning, retail och processindustri.",
      differentiators: ["Business Central, F&SCM, Sales och Customer Service", "Tillverkning, retail och processindustri", "Kontor i Stockholm, Göteborg och Malmö"],
      image: { url: cepheoHero.url, alt: "En produktionsplanerare och en logistikansvarig vid en förpackningslinje i en livsmedelsfabrik", position: "75% 40%" },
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

/** Resterande Premiumprofiler som förbereds. Visas bara i förhandsvisningen tills Thomas granskat och godkänt varje profil. */
export const BRAND_PREVIEW_NEXT: { slug: string; name: string }[] = [
  { slug: "cegeka", name: "Cegeka" },
  { slug: "crm-konsulterna", name: "CRMK" },
  { slug: "dizparc", name: "Dizparc" },
  { slug: "implema", name: "Implema" },
  { slug: "inbiz", name: "InBiz" },
  { slug: "modia", name: "Modia" },
  { slug: "nab-solutions", name: "NAB Solutions" },
  { slug: "nexer", name: "Nexer" },
  { slug: "norra-commerce-partner", name: "Norra Commerce Partner" },
  { slug: "point-taken", name: "Point Taken" },
  { slug: "sirocco-group", name: "Sirocco Group" },
  { slug: "texus", name: "Texus" },
  { slug: "united-hours", name: "United Hours" },
  { slug: "update-affarssystem", name: "Update Affärssystem" },
];
