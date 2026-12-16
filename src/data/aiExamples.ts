// Exempelbibliotek: "Ett nytt sätt att arbeta med Dynamics 365".
// Exempel skapade med vx() är granskade mot Microsoft Learn (källa + datum).
// Exempel skapade med ex() är användningsfall och visas som overifierade.
// Modellen är fristående (inga React-beroenden) så att BC-exemplen senare kan
// återanvändas på businesscentral.se via getExamplesForApplication("bc").

const D = "Dynamics\u00A0365";

export type AiCategory = "hitta" | "forsta" | "analysera" | "skapa" | "agera" | "automatisera";
export type AiApplication = "bc" | "sales" | "service" | "finance" | "scm" | "fieldservice" | "projectops";
export type AiType = "copilot" | "copilot-chat" | "inbyggd" | "agent" | "mcp";
export type AiRole =
  | "cfo" | "ekonom" | "saljare" | "saljchef" | "kundservice" | "inkopare" | "projektledare" | "servicepersonal" | "supplychain";
export type EditorialStatus = "DRAFT" | "REVIEW" | "USE_CASE" | "VERIFIED" | "PUBLISHED" | "UPDATE_NEEDED" | "ARCHIVED";
/** Produktstatus enligt källan. Endast "preview" visas publikt. */
export type ProductStatus = "preview" | "ga" | "retired" | "unknown";
export type AutomationLevel = "fraga" | "assistans" | "handling" | "automatisering";

export interface AiExample {
  id: string;
  slug: string;
  title: string;
  summary: string;
  application: AiApplication;
  category: AiCategory;
  businessArea: string;
  role: AiRole[];
  aiType: AiType;
  userGoal: string;
  traditionalWorkflow: string[];
  aiWorkflow: string[];
  promptExamples: string[];
  whatHappens: string;
  humanResponsibility: string;
  efficiencyBenefit: string;
  automationLevel: AutomationLevel;
  relatedExamples?: string[];
  sourceUrl?: string;
  sourceName?: string;
  verified: boolean;
  lastVerified?: string;
  /** Intern redaktionell status. VERIFIED, PUBLISHED och UPDATE_NEEDED visas för besökare. */
  status: EditorialStatus;
  /** Internt: nästa granskning (default lastVerified + 90 dagar). */
  nextReviewDate?: string;
  /** Internt, visas aldrig publikt. */
  verifiedBy?: string;
  /** Produktstatus enligt källan; "unknown" om källan inte anger. */
  productStatus?: ProductStatus;
  updateReason?: string;
  archivedAt?: string;
  /** Ersättande sida om exemplet arkiverats. */
  replacementUrl?: string;
  /** Hur man kommer åt funktionen när det inte är en fråga (inbyggd funktion/agent). */
  howToStart?: string;
  imageUrl?: string;
  imageAlt?: string;
  imageCaption?: string;
  imageSource?: string;
  imageSourceUrl?: string;
  ctaType: "produkt" | "losning" | "partner";
  ctaUrl: string;
}

export const AI_CATEGORIES: { key: AiCategory; label: string; text: string }[] = [
  { key: "hitta", label: "Hitta", text: "Få fram rätt information utan att leta i menyer." },
  { key: "forsta", label: "Förstå", text: "Få förklarat vad ett fält, en post eller en process betyder." },
  { key: "analysera", label: "Analysera", text: "Se mönster och avvikelser i listor och data." },
  { key: "skapa", label: "Skapa", text: "Ta fram utkast till texter, svar och sammanfattningar." },
  { key: "agera", label: "Agera", text: "Gå från insikt till nästa steg snabbare." },
  { key: "automatisera", label: "Automatisera", text: "Låt återkommande moment hanteras av ett flöde eller en agent." },
];

export const AI_APPLICATIONS: { key: AiApplication; label: string; icon: string; productUrl: string }[] = [
  { key: "bc", label: "Business Central", icon: "/d365-icons/BusinessCentral-new.webp", productUrl: "/businesscentral/" },
  { key: "sales", label: `${D} Sales`, icon: "/d365-icons/Sales.svg", productUrl: "/d365sales/" },
  { key: "service", label: "Customer Service", icon: "/d365-icons/CustomerService.svg", productUrl: "/d365customerservice/" },
  { key: "finance", label: "Finance", icon: "/d365-icons/Finance.svg", productUrl: "/finance-supply-chain/" },
  { key: "scm", label: "Supply Chain Management", icon: "/d365-icons/Finance.svg", productUrl: "/finance-supply-chain/" },
  { key: "fieldservice", label: "Field Service", icon: "/d365-icons/FieldService.svg", productUrl: "/d365fieldservice/" },
  { key: "projectops", label: "Project Operations", icon: "/d365-icons/ProjectOperations.svg", productUrl: "/d365projectoperations/" },
];

export const AI_TYPES: Record<AiType, { label: string; text: string }> = {
  copilot: { label: "Copilot", text: "AI hjälper användaren i det man redan gör." },
  "copilot-chat": { label: "Copilot Chat", text: "Användaren arbetar med naturligt språk i en dialog." },
  inbyggd: { label: "Inbyggd AI", text: "AI är en del av en specifik funktion eller process." },
  agent: { label: "Agent", text: "En agent hanterar delar av ett arbetsflöde." },
  mcp: { label: "MCP / avancerat", text: "Agentiska lösningar eller integrationer." },
};

export const AI_ROLES: Record<AiRole, string> = {
  cfo: "CFO / Ekonomichef", ekonom: "Ekonom", saljare: "Säljare", saljchef: "Säljchef",
  kundservice: "Kundservice", inkopare: "Inköpare", projektledare: "Projektledare", servicepersonal: "Servicetekniker", supplychain: "Supply Chain",
};

export const AUTOMATION_STEPS: { key: AutomationLevel; label: string }[] = [
  { key: "fraga", label: "Fråga" },
  { key: "assistans", label: "Assistans" },
  { key: "handling", label: "Handling" },
  { key: "automatisering", label: "Automatisering" },
];

const VERIFIED_AT = "2026-10-15";
const ML = "https://learn.microsoft.com/sv-se/dynamics365";
const BC_CHAT = { sourceName: "Microsoft Learn: Chatta med Copilot i Business Central", sourceUrl: `${ML}/business-central/chat-with-copilot` };
const SALES_INFO = { sourceName: "Microsoft Learn: Hämta information med Copilot i Sales", sourceUrl: `${ML}/sales/copilot-get-information` };
const CS_COPILOT = { sourceName: "Microsoft Learn: Använd Copilot-funktioner i Customer Service", sourceUrl: `${ML}/customer-service/use/use-copilot-features` };

const TRAD_FIND = ["Meny", "Lista", "Filter", "Post", "Granska", "Åtgärd"];
const AI_FIND = ["Behov", "Fråga", "AI hjälper", "Du granskar", "Nästa steg"];

type Base = Omit<AiExample, "id" | "verified" | "status" | "traditionalWorkflow" | "aiWorkflow"> & { status?: EditorialStatus } &
  Partial<Pick<AiExample, "traditionalWorkflow" | "aiWorkflow">>;

const addDays = (d: string, n: number) => new Date(Date.parse(d) + n * 86400000).toISOString().slice(0, 10);

const ex = (e: Base): AiExample => ({
  traditionalWorkflow: TRAD_FIND,
  aiWorkflow: AI_FIND,
  ...e,
  id: e.slug,
  verified: false,
  status: e.status ?? "REVIEW",
});

/** Verifierat exempel: kräver källa från Microsoft och granskningsdatum. */
const vx = (e: Base & { sourceUrl: string; sourceName: string }): AiExample => ({
  ...ex(e),
  verified: true,
  status: "VERIFIED",
  lastVerified: e.lastVerified ?? VERIFIED_AT,
  nextReviewDate: e.nextReviewDate ?? addDays(e.lastVerified ?? VERIFIED_AT, 90),
  verifiedBy: e.verifiedBy ?? "Redaktionen d365.se",
  // Förhandsversion endast när den verifierade källtexten själv anger det.
  productStatus: e.productStatus ?? (/förhandsversion|preview/i.test(`${e.whatHappens} ${e.summary}`) ? "preview" : "unknown"),
});

/** Alla poster inklusive ej publiceringsklara (intern QA). */
export const ALL_AI_EXAMPLES: AiExample[] = [
  // BUSINESS CENTRAL (verifierade mot Microsoft Learn)
  vx({
    slug: "bc-hitta-faktura", title: "Hitta den senaste fakturan från en kund eller leverantör", application: "bc", category: "hitta",
    businessArea: "Ekonomi", role: ["ekonom"], aiType: "copilot-chat", ...BC_CHAT,
    summary: "Beskriv vilken faktura du letar efter i stället för att leta upp rätt lista och filtrera.",
    userGoal: "En leverantör ringer om sin senaste faktura. Jag vill snabbt se vilken det är och vad den gällde.",
    traditionalWorkflow: ["Öppna rätt sida", "Hitta rätt lista", "Filtrera på kund eller leverantör", "Sortera på datum", "Öppna posten"],
    aiWorkflow: ["Beskriv vad du söker", "Copilot hittar posten", "Öppna och granska"],
    promptExamples: ["Visa den senaste fakturan från Contoso.", "Vilken var den senaste inköpsfakturan från Fabrikam?"],
    whatHappens: "Copilot-chatten i Business Central kan söka efter poster utifrån en fråga på naturligt språk och visa träffar med länkar som öppnar posten.",
    humanResponsibility: "Du kontrollerar att det är rätt kund eller leverantör och rätt faktura innan du lämnar besked.",
    efficiencyBenefit: "Du behöver inte veta i vilken lista fakturan ligger eller vilka filter som ska sättas.",
    automationLevel: "fraga", relatedExamples: ["bc-hitta-dokumentnummer", "bc-forsta-process", "bc-analysera-lista"],
    ctaType: "produkt", ctaUrl: "/businesscentral/",
  }),
  vx({
    slug: "bc-hitta-dokumentnummer", title: "Hitta information via dokumentnummer eller referens", application: "bc", category: "hitta",
    businessArea: "Order och ekonomi", role: ["ekonom", "saljare", "inkopare"], aiType: "copilot-chat", ...BC_CHAT,
    summary: "Har du bara ett nummer eller en referens? Fråga efter den i stället för att gissa vilken dokumenttyp det är.",
    userGoal: "Jag har ett ordernummer i ett mejl men vet inte om det är en order, en följesedel eller en faktura.",
    traditionalWorkflow: ["Gissa dokumenttyp", "Öppna listan", "Sök på numret", "Prova nästa lista", "Öppna posten"],
    aiWorkflow: ["Skriv numret i frågan", "Copilot hittar posten", "Granska"],
    promptExamples: ["Visa order 101005.", "Hitta dokumentet med externt dokumentnummer INV-2231."],
    whatHappens: "Copilot-chatten söker bland posterna i Business Central och returnerar matchande poster som du kan öppna.",
    humanResponsibility: "Du bedömer om träffen är rätt dokument, särskilt om flera poster har liknande nummer.",
    efficiencyBenefit: "Du behöver inte gissa vilken dokumenttyp numret hör till och prova lista för lista.",
    automationLevel: "fraga", relatedExamples: ["bc-hitta-faktura", "bc-forsta-falt", "bc-sales-order-agent"],
    ctaType: "produkt", ctaUrl: "/businesscentral/",
  }),
  vx({
    slug: "bc-forsta-process", title: "Fråga hur en Business Central-process fungerar", application: "bc", category: "forsta",
    businessArea: "Allmänt", role: ["ekonom"], aiType: "copilot-chat", ...BC_CHAT,
    summary: "Få en förklaring av en process du sällan gör, till exempel hur man krediterar en bokförd faktura.",
    userGoal: "Jag ska göra en kreditnota och minns inte stegen.",
    traditionalWorkflow: ["Sök i dokumentationen", "Läs", "Leta upp rätt sida", "Prova", "Fråga en kollega"],
    aiWorkflow: ["Fråga hur man gör", "Copilot förklarar stegen", "Utför själv"],
    promptExamples: ["Hur krediterar jag en bokförd försäljningsfaktura?", "Hur fungerar periodavslut i Business Central?"],
    whatHappens: "Copilot-chatten kan svara på frågor om hur Business Central fungerar, med stöd i Microsofts dokumentation.",
    humanResponsibility: "Du utför och bokför själv och följer era egna rutiner, som kan skilja sig från standardbeskrivningen.",
    efficiencyBenefit: "Du kan fråga direkt i systemet i stället för att söka upp rätt avsnitt i dokumentationen.",
    automationLevel: "fraga", relatedExamples: ["bc-forsta-falt", "bc-hitta-faktura", "bc-bankavstamning"],
    ctaType: "produkt", ctaUrl: "/businesscentral/",
  }),
  vx({
    slug: "bc-forsta-falt", title: "Fråga vad ett fält betyder eller används till", application: "bc", category: "forsta",
    businessArea: "Allmänt", role: ["ekonom", "inkopare"], aiType: "copilot-chat", ...BC_CHAT,
    summary: "Få förklarat vad ett fält styr innan du ändrar det.",
    userGoal: "Jag förstår inte vad ett fält på artikelkortet påverkar och vill inte ändra fel.",
    traditionalWorkflow: ["Läs verktygstipset", "Sök i hjälpen", "Fråga en kollega", "Testa"],
    aiWorkflow: ["Fråga om fältet", "Copilot förklarar", "Du beslutar"],
    promptExamples: ["Vad används fältet Lagerbokföringsmall till?", "Vad betyder Kostnadsmetod på artikelkortet?"],
    whatHappens: "Copilot-chatten kan förklara fält och begrepp i Business Central utifrån dokumentationen.",
    humanResponsibility: "Ändringar av inställningar beslutar du, gärna tillsammans med den som ansvarar för systemet.",
    efficiencyBenefit: "Du får en förklaring av fältet där du står, i stället för att leta i hjälpen eller fråga en kollega.",
    automationLevel: "fraga", relatedExamples: ["bc-forsta-process", "bc-hitta-dokumentnummer", "bc-analysera-lista"],
    ctaType: "produkt", ctaUrl: "/businesscentral/",
  }),
  vx({
    slug: "bc-analysera-lista", title: "Skapa en analys av en lista med naturligt språk", application: "bc", category: "analysera",
    businessArea: "Ekonomi och försäljning", role: ["cfo", "ekonom"], aiType: "copilot",
    sourceName: "Microsoft Learn: Analysera listdata med Copilot", sourceUrl: `${ML}/business-central/analysis-assist`,
    summary: "Beskriv vilken analys du vill ha av en lista i stället för att exportera till Excel.",
    userGoal: "Jag vill se försäljning per kund och månad utan att bygga en pivottabell.",
    traditionalWorkflow: ["Öppna listan", "Exportera till Excel", "Bygg pivottabell", "Gruppera", "Tolka"],
    aiWorkflow: ["Öppna analysläget", "Beskriv analysen", "Copilot bygger vyn", "Granska och justera"],
    promptExamples: ["Visa försäljning per kund och månad.", "Gruppera på säljare och visa summa belopp."],
    whatHappens: "I analysläget på en lista kan Copilot skapa en analysflik med rader, kolumner och summeringar utifrån din beskrivning.",
    humanResponsibility: "Du kontrollerar urval, period och summeringar innan du drar slutsatser.",
    efficiencyBenefit: "Exporten och den manuella pivoteringen kan hoppas över för vanliga frågor.",
    automationLevel: "assistans", relatedExamples: ["bc-andra-analys", "bc-hitta-faktura", "bc-forsta-falt"],
    ctaType: "produkt", ctaUrl: "/businesscentral/",
  }),
  vx({
    slug: "bc-andra-analys", title: "Ändra en befintlig analys genom att beskriva ändringen", application: "bc", category: "analysera",
    businessArea: "Ekonomi och försäljning", role: ["cfo", "ekonom"], aiType: "copilot",
    sourceName: "Microsoft Learn: Analysera listdata med Copilot", sourceUrl: `${ML}/business-central/analysis-assist`,
    summary: "Justera en analysvy genom att säga vad du vill ändra, i stället för att dra om fält.",
    userGoal: "Analysen är nästan rätt, men jag vill ha kvartal i stället för månad och bara ett land.",
    traditionalWorkflow: ["Öppna analysfliken", "Hitta fältlistan", "Dra om kolumner", "Sätt filter", "Kontrollera"],
    aiWorkflow: ["Beskriv ändringen", "Copilot justerar", "Granska"],
    promptExamples: ["Visa per kvartal i stället för per månad.", "Ta bara med kunder i Sverige."],
    whatHappens: "Copilot kan ändra en analysflik som redan finns utifrån en beskrivning av vad som ska ändras.",
    humanResponsibility: "Du kontrollerar att analysen fortfarande visar det du menar efter ändringen.",
    efficiencyBenefit: "Du kan beskriva ändringen i stället för att leta upp rätt inställning och dra om fält.",
    automationLevel: "assistans", relatedExamples: ["bc-analysera-lista", "bc-bankavstamning", "bc-forsta-falt"],
    ctaType: "produkt", ctaUrl: "/businesscentral/",
  }),
  vx({
    slug: "bc-skapa-produkttext", title: "Skapa produkt- och marknadstext med Copilot", application: "bc", category: "skapa",
    businessArea: "Artiklar och e-handel", role: ["saljare"], aiType: "inbyggd",
    sourceName: "Microsoft Learn: Lägg till marknadsföringstext till artiklar", sourceUrl: `${ML}/business-central/item-marketing-text`,
    summary: "Få ett första utkast till produktbeskrivning utifrån artikelns egenskaper.",
    userGoal: "Vi har många artiklar utan säljande beskrivning i webbutiken.",
    traditionalWorkflow: ["Öppna artikeln", "Läs egenskaperna", "Skriv text", "Korrläs", "Spara"],
    aiWorkflow: ["Välj Utkast med Copilot", "Välj ton och längd", "Redigera", "Spara"],
    promptExamples: ["Skriv en saklig text som lyfter hållbarheten.", "Gör texten kortare och mindre säljig."],
    whatHappens: "På artikelkortet kan Copilot skriva ett utkast till marknadsföringstext utifrån artikelns attribut, med val av ton och längd.",
    humanResponsibility: "Du granskar och ansvarar för att texten är korrekt och inte lovar egenskaper produkten saknar.",
    efficiencyBenefit: "Det första utkastet behöver inte skrivas från tomt papper för varje artikel.",
    automationLevel: "assistans", relatedExamples: ["service-skapa-svar", "bc-sales-order-agent", "bc-forsta-falt"],
    ctaType: "produkt", ctaUrl: "/businesscentral/",
  }),
  vx({
    slug: "bc-bankavstamning", title: "Arbeta med AI vid bankavstämning", application: "bc", category: "agera",
    businessArea: "Ekonomi", role: ["ekonom"], aiType: "inbyggd",
    sourceName: "Microsoft Learn: Bankavstämning med Copilot", sourceUrl: `${ML}/business-central/bank-reconciliation-with-copilot`,
    summary: "Låt Copilot föreslå matchningar mellan bankrader och bokförda poster, som du sedan godkänner.",
    userGoal: "Bankavstämningen tar lång tid eftersom många rader inte matchas automatiskt.",
    traditionalWorkflow: ["Importera kontoutdrag", "Matcha automatiskt", "Leta upp resten", "Matcha manuellt", "Bokför"],
    aiWorkflow: ["Starta avstämning med Copilot", "Granska förslag", "Godkänn", "Bokför"],
    promptExamples: ["Stäm av bankkontot med Copilot.", "Föreslå konton för de rader som inte matchade."],
    whatHappens: "Copilot föreslår matchningar för bankrader och kan föreslå konton för rader utan motsvarande post. Förslagen visas för granskning innan något sparas.",
    humanResponsibility: "Du granskar varje förslag och beslutar vad som ska bokföras.",
    efficiencyBenefit: "Du granskar föreslagna matchningar i stället för att leta upp motposten till varje omatchad rad själv.",
    automationLevel: "handling", relatedExamples: ["bc-analysera-lista", "bc-forsta-process", "bc-sales-order-agent"],
    ctaType: "produkt", ctaUrl: "/businesscentral/",
  }),
  vx({
    slug: "bc-sales-order-agent", title: "Sales Order Agent: från förfrågan till orderutkast", application: "bc", category: "automatisera",
    businessArea: "Order", role: ["saljare"], aiType: "agent",
    sourceName: "Microsoft Learn: Sales Order Agent", sourceUrl: `${ML}/business-central/sales-order-agent`,
    summary: "En agent läser inkommande kundförfrågningar per e-post och tar fram offerter och order för granskning.",
    userGoal: "Vi får många förfrågningar per e-post som skrivs in manuellt.",
    traditionalWorkflow: ["Läs e-post", "Hitta kunden", "Skapa offert", "Skriv rader", "Kontrollera", "Svara"],
    aiWorkflow: ["Förfrågan kommer in", "Agenten skapar utkast", "Du granskar", "Godkänn och skicka"],
    howToStart: "Vi vill beställa 20 st av artikel 1896-S till nästa vecka.", promptExamples: [],
    whatHappens: "Agenten bevakar en brevlåda, identifierar kund och artiklar, kontrollerar tillgänglighet och skapar offert- eller orderutkast. Steg som kräver granskning stannar tills en användare godkänner.",
    humanResponsibility: "Du godkänner utkast och svar och bestämmer vilka behörigheter agenten har.",
    efficiencyBenefit: "Manuell inskrivning av förfrågningar minskar och granskning blir huvudmomentet.",
    automationLevel: "automatisering", relatedExamples: ["bc-hitta-dokumentnummer", "bc-skapa-produkttext", "bc-bankavstamning"],
    ctaType: "partner", ctaUrl: "/agents/",
  }),
  vx({
    slug: "bc-payables-agent", title: "Payables Agent: från leverantörsfaktura till utkast", application: "bc", category: "automatisera",
    businessArea: "Leverantörsfakturor", role: ["ekonom", "cfo"], aiType: "agent", lastVerified: "2026-12-16", productStatus: "ga",
    sourceName: "Microsoft Learn: Payables Agent", sourceUrl: `${ML}/business-central/payables-agent`,
    summary: "En agent läser leverantörsfakturor och kreditnotor som kommer per e-post och tar fram utkast för granskning.",
    userGoal: "Vi registrerar leverantörsfakturor manuellt och det blir en flaskhals vid månadsskiften.",
    traditionalWorkflow: ["Öppna e-post", "Läs fakturan", "Hitta leverantör", "Kontera rader", "Matcha inköpsorder", "Registrera"],
    aiWorkflow: ["Fakturan kommer in", "Agenten skapar utkast", "Du granskar", "Godkänn och bokför"],
    howToStart: "Leverantören skickar fakturan som PDF till den brevlåda agenten bevakar.", promptExamples: [],
    whatHappens: "Agenten bevakar en brevlåda, tolkar fakturor och kreditnotor och visar utkast till inköpsdokument för den som övervakar agenten. När utkastet slutförs skapas en obokförd inköpsfaktura eller kreditnota. Agenten bokför inte själv. Microsoft har validerat funktionen på engelska.",
    humanResponsibility: "Du granskar utkastet, följer ert attestflöde och bokför. Du bestämmer också vilka som får konfigurera agenten.",
    efficiencyBenefit: "Manuell tolkning och inskrivning av fakturor minskar och granskningen blir huvudmomentet.",
    automationLevel: "automatisering", relatedExamples: ["bc-sales-order-agent", "bc-bankavstamning", "bc-expense-agent"],
    ctaType: "partner", ctaUrl: "/kostnad/?agenter=bc#agentkostnad",
  }),
  vx({
    slug: "bc-expense-agent", title: "Expense Agent: från kvitto till utläggsrapport", application: "bc", category: "automatisera",
    businessArea: "Utlägg", role: ["ekonom"], aiType: "agent", lastVerified: "2026-12-16", productStatus: "preview",
    sourceName: "Microsoft Learn: Expense Agent", sourceUrl: `${ML}/business-central/expense-management/expense-agent`,
    summary: "En agent i förhandsversion läser kvitton och samlar utläggen i rapporter för granskning och godkännande.",
    userGoal: "Utlägg redovisas sent och kvitton skrivs av för hand.",
    traditionalWorkflow: ["Spara kvitto", "Fyll i blankett", "Kategorisera", "Bifoga kvitto", "Skicka in", "Attestera"],
    aiWorkflow: ["Skicka in kvittot", "Agenten skapar utlägg", "Du granskar", "Skicka för godkännande"],
    howToStart: "Medarbetaren lämnar in kvittot i agentens webbapp eller vidarebefordrar det till en delad brevlåda.", promptExamples: [],
    whatHappens: "Expense Agent (förhandsversion) tar emot kvitton, läser ut uppgifterna, kategoriserar och delar upp utläggen och grupperar dem i utläggsrapporter. Ekonomidata, spårbarhet och bokföringslogik ligger kvar i Business Central.",
    humanResponsibility: "Medarbetaren granskar resultatet och skickar in rapporten. Attestanten godkänner enligt era regler.",
    efficiencyBenefit: "Kvitton behöver inte skrivas av och rapporterna följer samma regler varje gång.",
    automationLevel: "automatisering", relatedExamples: ["bc-payables-agent", "bc-sales-order-agent", "bc-bankavstamning"],
    ctaType: "partner", ctaUrl: "/kostnad/?agenter=bc#agentkostnad",
  }),
  // DYNAMICS 365 SALES (verifierade)
  vx({
    slug: "sales-sammanfatta-lead", title: "Sammanfatta ett lead", application: "sales", category: "forsta",
    businessArea: "Försäljning", role: ["saljare"], aiType: "copilot", ...SALES_INFO,
    summary: "Få en kort bild av ett lead innan du tar första kontakten.",
    userGoal: "Jag har fått ett nytt lead och vill veta vad vi vet innan jag ringer.",
    traditionalWorkflow: ["Öppna leadet", "Läs fälten", "Läs tidslinjen", "Kolla företaget", "Sammanfatta själv"],
    aiWorkflow: ["Öppna leadet", "Be om en sammanfattning", "Granska"],
    promptExamples: ["Sammanfatta det här leadet.", "Vad vet vi om det här företaget?"],
    whatHappens: "Copilot i Sales kan sammanfatta ett lead utifrån uppgifterna och aktiviteterna som finns registrerade.",
    humanResponsibility: "Du bedömer om leadet är relevant och hur du tar kontakt.",
    efficiencyBenefit: "Du läser en sammanfattning i stället för att gå igenom fält och tidslinje innan första kontakten.",
    automationLevel: "assistans", relatedExamples: ["sales-sammanfatta-opportunity", "sales-forbered-kundkontakt", "sales-uppgifter-uppmarksamhet"],
    ctaType: "produkt", ctaUrl: "/d365sales/",
  }),
  vx({
    slug: "sales-sammanfatta-opportunity", title: "Sammanfatta en affärsmöjlighet", application: "sales", category: "forsta",
    businessArea: "Försäljning", role: ["saljare", "saljchef"], aiType: "copilot", ...SALES_INFO,
    summary: "Få status, nyckeluppgifter och senaste aktiviteter för en affär i en kort sammanfattning.",
    userGoal: "Jag tar över en affär från en kollega och vill förstå läget snabbt.",
    traditionalWorkflow: ["Öppna affären", "Läs anteckningar", "Läs e-post", "Kolla kontakter", "Sammanfatta"],
    aiWorkflow: ["Öppna affären", "Be om sammanfattning", "Granska", "Planera nästa steg"],
    promptExamples: ["Sammanfatta den här affärsmöjligheten.", "Vilka är de viktigaste kontakterna?"],
    whatHappens: "Copilot sammanfattar affärsmöjligheten utifrån posten och dess relaterade aktiviteter.",
    humanResponsibility: "Sammanfattningen är ett stöd. Viktiga detaljer verifierar du med kollega eller kund.",
    efficiencyBenefit: "Du kan börja med en sammanfattning av affären i stället för att läsa hela historiken.",
    automationLevel: "assistans", relatedExamples: ["sales-forandring-affar", "sales-sammanfatta-lead", "sales-forbered-kundkontakt"],
    ctaType: "produkt", ctaUrl: "/d365sales/",
  }),
  vx({
    slug: "sales-forandring-affar", title: "Se de senaste förändringarna i en affär", application: "sales", category: "forsta",
    businessArea: "Försäljning", role: ["saljchef", "saljare"], aiType: "copilot", sourceName: "Microsoft Learn: Fråga Copilot om senaste ändringar i säljposter", sourceUrl: `${ML}/sales/copilot-ask-questions`,
    summary: "Se vad som ändrats sedan du senast tittade, utan att läsa hela historiken.",
    userGoal: "Inför pipelinemötet vill jag veta vad som hänt på de största affärerna.",
    traditionalWorkflow: ["Öppna affären", "Läs tidslinjen", "Jämför fält", "Anteckna"],
    aiWorkflow: ["Fråga vad som är nytt", "Copilot listar ändringar", "Granska"],
    promptExamples: ["Vad är nytt på den här affären?", "Vad har ändrats den senaste veckan?"],
    whatHappens: "Copilot kan visa vad som uppdaterats på en post, till exempel ändrade fält och nya aktiviteter.",
    humanResponsibility: "Du bedömer om förändringarna påverkar prognos och prioritering.",
    efficiencyBenefit: "Du ser vad som ändrats utan att jämföra fält och tidslinje själv.",
    automationLevel: "fraga", relatedExamples: ["sales-sammanfatta-opportunity", "sales-uppgifter-uppmarksamhet", "sales-forbered-kundkontakt"],
    ctaType: "produkt", ctaUrl: "/d365sales/",
  }),
  vx({
    slug: "sales-forbered-kundkontakt", title: "Förbered information inför ett kundmöte", application: "sales", category: "agera",
    businessArea: "Försäljning", role: ["saljare"], aiType: "copilot",
    sourceName: "Microsoft Learn: Förbered säljmöten med Copilot i Sales", sourceUrl: `${ML}/sales/copilot-stay-ahead`,
    summary: "Få en samlad bild av kund, affär och senaste kontakter inför mötet.",
    userGoal: "Jag har ett kundmöte om en timme och vill vara påläst.",
    traditionalWorkflow: ["Öppna kunden", "Läs affärer", "Sök i e-post", "Läs anteckningar", "Skriv minneslista"],
    aiWorkflow: ["Öppna mötesförberedelsen", "Läs sammanfattningen", "Ställ följdfrågor"],
    promptExamples: ["Förbered mig inför mötet med Contoso.", "Vilka öppna frågor finns hos kunden?"],
    whatHappens: "Mötesförberedelsen samlar en kort sammanfattning av mötessammanhanget, relaterade affärer och senaste kommunikationen med kunden.",
    humanResponsibility: "Du väljer vad som tas upp och hur.",
    efficiencyBenefit: "Förberedelse som krävde flera vyer och inkorgen samlas på ett ställe.",
    automationLevel: "assistans", relatedExamples: ["sales-sammanfatta-opportunity", "sales-sammanfatta-lead", "sales-forandring-affar"],
    ctaType: "produkt", ctaUrl: "/d365sales/",
  }),
  vx({
    slug: "sales-uppgifter-uppmarksamhet", title: "Identifiera affärer som behöver uppmärksamhet", application: "sales", category: "agera",
    businessArea: "Försäljning", role: ["saljare", "saljchef"], aiType: "copilot",
    sourceName: "Microsoft Learn: Fråga Copilot om senaste ändringar i säljposter", sourceUrl: `${ML}/sales/copilot-ask-questions`,
    summary: "Få en överblick över vilka poster som uppdaterats och kan behöva följas upp.",
    userGoal: "Jag vill börja dagen med de affärer som behöver mig mest.",
    traditionalWorkflow: ["Öppna vyn", "Sortera", "Öppna affär för affär", "Bedöm", "Planera"],
    aiWorkflow: ["Fråga vad som är nytt", "Copilot lyfter fram poster", "Du prioriterar"],
    promptExamples: ["Vad har hänt med mina affärer sedan i går?", "Vilka av mina affärer har uppdaterats?"],
    whatHappens: "Copilot kan lyfta fram uppdateringar på affärer och konton du följer, så att du ser var något har hänt.",
    humanResponsibility: "Prioriteringen och uppföljningen är fortfarande ditt beslut.",
    efficiencyBenefit: "Du får en lista över uppdaterade poster i stället för att öppna affär för affär.",
    automationLevel: "assistans", relatedExamples: ["sales-forandring-affar", "sales-forbered-kundkontakt", "sales-sammanfatta-lead"],
    ctaType: "produkt", ctaUrl: "/d365sales/",
  }),
  // CUSTOMER SERVICE (verifierade)
  vx({
    slug: "service-sammanfatta-arende", title: "Sammanfatta ett kundärende", application: "service", category: "forsta",
    businessArea: "Kundservice", role: ["kundservice"], aiType: "copilot", ...CS_COPILOT,
    summary: "Få en kort sammanfattning av ett ärende innan du svarar eller tar över det.",
    userGoal: "Jag tar över ett ärende med lång historik.",
    traditionalWorkflow: ["Öppna ärendet", "Läs anteckningar", "Läs e-post", "Läs tidslinjen", "Sammanfatta"],
    aiWorkflow: ["Öppna ärendet", "Be om sammanfattning", "Granska"],
    promptExamples: ["Sammanfatta ärendet.", "Vad har kunden redan fått för svar?"],
    whatHappens: "Copilot kan sammanfatta ett ärende med de viktigaste uppgifterna, som kund, problem och vad som gjorts.",
    humanResponsibility: "Du läser det som är avgörande innan du lovar något till kunden.",
    efficiencyBenefit: "Du kan börja med en sammanfattning av ärendet i stället för att läsa all historik vid en överlämning.",
    automationLevel: "assistans", relatedExamples: ["service-sammanfatta-konversation", "service-nasta-steg", "service-skapa-svar"],
    ctaType: "produkt", ctaUrl: "/d365customerservice/",
  }),
  vx({
    slug: "service-sammanfatta-konversation", title: "Sammanfatta en konversation", application: "service", category: "forsta",
    businessArea: "Kundservice", role: ["kundservice"], aiType: "copilot", ...CS_COPILOT,
    summary: "Få en sammanfattning av en chatt eller ett samtal, till exempel när det förs över till dig.",
    userGoal: "En kollega skickar över en pågående chatt och jag vill inte be kunden upprepa sig.",
    traditionalWorkflow: ["Scrolla igenom chatten", "Läs allt", "Anteckna", "Fortsätt dialogen"],
    aiWorkflow: ["Ta emot konversationen", "Läs sammanfattningen", "Fortsätt dialogen"],
    promptExamples: ["Sammanfatta konversationen.", "Vad vill kunden ha hjälp med?"],
    whatHappens: "Copilot kan sammanfatta en konversation med kundens fråga, vad som hänt och vad som återstår.",
    humanResponsibility: "Du stämmer av med kunden om något i sammanfattningen är oklart.",
    efficiencyBenefit: "Du behöver inte läsa hela chatten för att förstå vad kunden redan har berättat.",
    automationLevel: "assistans", relatedExamples: ["service-sammanfatta-arende", "service-hitta-kunskap", "service-skapa-svar"],
    ctaType: "produkt", ctaUrl: "/d365customerservice/",
  }),
  vx({
    slug: "service-hitta-kunskap", title: "Hitta relevant kunskap", application: "service", category: "hitta",
    businessArea: "Kundservice", role: ["kundservice"], aiType: "copilot-chat", ...CS_COPILOT,
    summary: "Ställ en fråga och få svar baserat på er kunskapsbas, med hänvisning till källan.",
    userGoal: "Jag vill hitta hur ett liknande problem har lösts tidigare.",
    traditionalWorkflow: ["Öppna kunskapsbasen", "Gissa sökord", "Läs artiklar", "Hitta rätt avsnitt"],
    aiWorkflow: ["Ställ frågan", "Copilot svarar med källor", "Kontrollera i artikeln"],
    promptExamples: ["Hur återställer kunden sin router?", "Vad gäller vid retur efter 30 dagar?"],
    whatHappens: "Du kan ställa frågor till Copilot, som svarar utifrån kunskapskällor som organisationen har gett åtkomst till och visar vilka källor svaret bygger på.",
    humanResponsibility: "Du avgör om svaret passar kundens situation och kontrollerar källan vid osäkerhet.",
    efficiencyBenefit: "Du ställer frågan med egna ord i stället för att gissa rätt sökord i kunskapsbasen.",
    automationLevel: "fraga", relatedExamples: ["service-skapa-svar", "service-nasta-steg", "service-sammanfatta-konversation"],
    ctaType: "produkt", ctaUrl: "/d365customerservice/",
  }),
  vx({
    slug: "service-nasta-steg", title: "Föreslå nästa steg i ett ärende", application: "service", category: "agera",
    businessArea: "Kundservice", role: ["kundservice"], aiType: "copilot", ...CS_COPILOT,
    summary: "Fråga Copilot hur ärendet kan lösas och få förslag utifrån kunskapsbasen.",
    userGoal: "Jag vet inte direkt hur ärendet ska lösas och vill veta vad som brukar fungera.",
    traditionalWorkflow: ["Läs ärendet", "Sök lösning", "Fråga kollega", "Bestäm åtgärd"],
    aiWorkflow: ["Fråga om nästa steg", "Copilot föreslår", "Du väljer åtgärd"],
    promptExamples: ["Hur kan jag lösa det här ärendet?", "Vilka steg ska kunden prova först?"],
    whatHappens: "Copilot kan föreslå lösningssteg utifrån ärendet och tillgängliga kunskapskällor.",
    humanResponsibility: "Du väljer åtgärd och ansvarar för vad som lovas kunden.",
    efficiencyBenefit: "Du får förslag på lösningssteg att bedöma i stället för att söka fram dem själv.",
    automationLevel: "assistans", relatedExamples: ["service-hitta-kunskap", "service-skapa-svar", "service-sammanfatta-arende"],
    ctaType: "produkt", ctaUrl: "/d365customerservice/",
  }),
  vx({
    slug: "service-skapa-svar", title: "Ta fram ett utkast till svar", application: "service", category: "skapa",
    businessArea: "Kundservice", role: ["kundservice"], aiType: "copilot", ...CS_COPILOT,
    summary: "Få ett utkast till e-post eller chattsvar som du redigerar innan det skickas.",
    userGoal: "Jag vill skicka ett tydligt svar med rätt instruktioner.",
    traditionalWorkflow: ["Öppna e-post", "Leta upp instruktioner", "Skriv svar", "Korrläs", "Skicka"],
    aiWorkflow: ["Be om utkast", "Välj ton", "Redigera", "Skicka"],
    promptExamples: ["Skriv ett vänligt svar med instruktionerna från artikeln.", "Gör svaret kortare."],
    whatHappens: "Copilot kan skriva utkast till e-post och svar i konversationer utifrån ärendets sammanhang.",
    humanResponsibility: "Du kontrollerar ton, fakta och vad som utlovas, och det är du som skickar.",
    efficiencyBenefit: "Du får ett första utkast att granska i stället för att skriva svaret från början.",
    automationLevel: "assistans", relatedExamples: ["service-nasta-steg", "service-hitta-kunskap", "bc-skapa-produkttext"],
    ctaType: "produkt", ctaUrl: "/d365customerservice/",
  }),
  // ÖVRIGA EXEMPEL (bc/sales/service verifierade i omgång 2)
  vx({
    slug: "bc-hitta-kundinformation", title: "Hitta kundinformation", application: "bc", category: "hitta",
    businessArea: "Försäljning och ekonomi", role: ["ekonom", "saljare"], aiType: "copilot-chat", ...BC_CHAT,
    summary: "Få en samlad bild av en kund utan att öppna flera kort och listor.",
    userGoal: "Jag vill snabbt se hur det står till med en kund: öppna order, obetalda fakturor och senaste kontakt.",
    promptExamples: ["Visa öppna order och förfallna fakturor för kunden Nordbygg.", "När handlade Nordbygg senast?"],
    whatHappens: "Copilot i Business Central besvarar frågor om er företagsdata på naturligt språk och visar relevanta poster som du kan öppna.",
    humanResponsibility: "Du kontrollerar att rätt kund valts och att uppgifterna stämmer innan du agerar mot kunden.",
    efficiencyBenefit: "Färre steg mellan kundkort, orderlista och kundreskontra när du behöver en snabb lägesbild.",
    automationLevel: "fraga", relatedExamples: ["bc-hitta-faktura", "bc-hitta-order", "sales-hitta-kundinformation"],
    ctaType: "produkt", ctaUrl: "/businesscentral/",
  }),
  vx({
    slug: "bc-hitta-order", title: "Hitta orderinformation", application: "bc", category: "hitta",
    businessArea: "Order och lager", role: ["saljare", "inkopare"], aiType: "copilot-chat", ...BC_CHAT,
    summary: "Få status på en order när kunden ringer, utan att gå via flera listor.",
    userGoal: "Kunden frågar när deras order levereras. Jag vill svara direkt.",
    promptExamples: ["Vilken status har order 1045?", "Vilka order till Nordbygg är inte levererade än?"],
    whatHappens: "Copilot i Business Central besvarar frågor om er data, till exempel order, och visar träffar som du kan öppna.",
    humanResponsibility: "Du lämnar besked till kunden och kontrollerar leveransdatum vid osäkerhet.",
    efficiencyBenefit: "Du kan fråga efter ordern i stället för att leta upp den i listan medan kunden väntar.",
    automationLevel: "fraga", relatedExamples: ["bc-hitta-kundinformation", "fscm-hitta-lager"],
    ctaType: "produkt", ctaUrl: "/businesscentral/",
  }),
  ex({
    status: "REVIEW", // dublett av bc-sales-order-agent
    slug: "bc-agent-repetitiv", title: "Från repetitiv process till agent", application: "bc", category: "automatisera",
    businessArea: "Order", role: ["saljare", "inkopare"], aiType: "agent", sourceName: "Microsoft Learn: Sales Order Agent", sourceUrl: `${ML}/business-central/sales-order-agent`,
    summary: "Låt en agent ta fram förslag på order från inkommande förfrågningar som du godkänner.",
    userGoal: "Vi får många offertförfrågningar per e-post som manuellt skrivs in i systemet.",
    traditionalWorkflow: ["Läs e-post", "Skapa offert", "Skriv rader", "Kontrollera", "Skicka"],
    aiWorkflow: ["Förfrågan kommer", "Agent skapar utkast", "Du granskar", "Godkänn"],
    promptExamples: ["Skapa ett offertutkast från den här förfrågan."],
    whatHappens: "Sales Order Agent läser inkommande förfrågningar, matchar kund och artiklar och skapar utkast som väntar på granskning.",
    humanResponsibility: "Du godkänner varje utkast, och bestämmer vilka steg agenten får göra.",
    efficiencyBenefit: "Manuell inskrivning av rader minskar; granskning blir huvudmomentet.",
    automationLevel: "automatisering", relatedExamples: ["fscm-automatisera", "bc-skapa-produkttext"],
    ctaType: "partner", ctaUrl: "/agents/",
  }),
  // SALES
  vx({
    slug: "sales-hitta-kundinformation", title: "Hitta senaste kundaktiviteter", application: "sales", category: "hitta",
    businessArea: "Försäljning", role: ["saljare"], aiType: "copilot-chat", ...SALES_INFO,
    summary: "Få senaste aktiviteter, kontakter och affärer för en kund på ett ställe.",
    userGoal: "Jag vill veta vad som hänt med kunden sedan jag senast pratade med dem.",
    promptExamples: ["Vad har hänt med Nordbygg de senaste 30 dagarna?"],
    whatHappens: "Copilot i Sales kan sammanfatta konton, leads och affärsmöjligheter och visa senaste nyheter om kunden.",
    humanResponsibility: "Du bedömer vad som är relevant och kompletterar med det du vet.",
    efficiencyBenefit: "Du kan be om en sammanfattning av kontot i stället för att klicka mellan tidslinje, kontakter och affärer.",
    automationLevel: "fraga", relatedExamples: ["sales-forbered-kundkontakt", "sales-sammanfatta-opportunity"],
    ctaType: "produkt", ctaUrl: "/d365sales/",
  }),
  vx({
    slug: "sales-analysera-pipeline", title: "Analysera pipeline", application: "sales", category: "analysera",
    businessArea: "Försäljning", role: ["saljchef"], aiType: "copilot-chat", ...SALES_INFO,
    summary: "Ställ frågor om pipelinen i stället för att bygga egna rapporter.",
    userGoal: "Jag vill se vilka affärer som riskerar att glida över till nästa kvartal.",
    traditionalWorkflow: ["Öppna vy", "Filtrera", "Sortera", "Exportera", "Tolka"],
    aiWorkflow: ["Fråga", "Analys", "Du granskar", "Prioritera"],
    promptExamples: ["Vilka affärer med stängning i kvartalet saknar aktivitet senaste 14 dagarna?"],
    whatHappens: "Copilot i Sales kan ge information om din pipeline via färdiga frågor eller naturligt språk. Hur detaljerade urval som stöds beror på data och konfiguration.",
    humanResponsibility: "Prognos och prioritering är fortfarande säljchefens beslut.",
    efficiencyBenefit: "Enkla frågor om pipelinen kan ställas direkt i stället för att bygga en ny vy eller rapport.",
    automationLevel: "assistans", relatedExamples: ["sales-uppgifter-uppmarksamhet", "bc-analysera-lista"],
    ctaType: "produkt", ctaUrl: "/d365sales/",
  }),
  vx({
    slug: "service-hitta-kundinformation", title: "Hitta relevant kundinformation", application: "service", category: "hitta",
    businessArea: "Kundservice", role: ["kundservice"], aiType: "copilot-chat", ...CS_COPILOT,
    summary: "Få kundens avtal, produkter och tidigare ärenden direkt i samtalet.",
    userGoal: "Kunden ringer och jag vill se vad de har och vad som hänt tidigare.",
    promptExamples: ["Vilka tidigare ärenden har kunden haft om samma produkt?"],
    whatHappens: "Copilot i Customer Service kan svara på frågor om ärendets data och visa sammanfattningar av ärendet och tidigare konversationer.",
    humanResponsibility: "Du kontrollerar identitet och behörighet enligt era rutiner.",
    efficiencyBenefit: "Du kan fråga om ärendets data i stället för att leta i flera flikar medan kunden väntar.",
    automationLevel: "fraga", relatedExamples: ["service-hitta-kunskap", "sales-hitta-kundinformation"],
    ctaType: "produkt", ctaUrl: "/d365customerservice/",
  }),
  vx({
    slug: "service-forsta-arende", title: "Förstå vad som hänt i ett ärende", application: "service", category: "forsta",
    businessArea: "Kundservice", role: ["kundservice"], aiType: "copilot", ...CS_COPILOT,
    summary: "Få tidslinjen för ett ärende i klartext.",
    userGoal: "Kunden är missnöjd och jag vill förstå vad som gått fel.",
    promptExamples: ["Vad har hänt i ärendet i kronologisk ordning?"],
    whatHappens: "Copilot kan sammanfatta ärendet och tidigare konversationer, och du kan ställa frågor om ärendets data.",
    humanResponsibility: "Du bedömer orsak och lämplig åtgärd.",
    efficiencyBenefit: "Du får en sammanfattning som utgångspunkt i stället för att läsa tidslinjen från början.",
    automationLevel: "fraga", relatedExamples: ["service-sammanfatta-arende", "service-nasta-steg"],
    ctaType: "produkt", ctaUrl: "/d365customerservice/",
  }),
  // FINANCE / SCM
  ex({
    status: "REVIEW", // dublett av finance-fraga-data, saknar källa
    slug: "finance-hitta-ekonomisk-information", title: "Hitta ekonomisk information", application: "finance", category: "hitta",
    businessArea: "Ekonomi", role: ["cfo", "ekonom"], aiType: "copilot-chat",
    summary: "Få fram saldon och transaktioner genom att fråga.",
    userGoal: "Jag vill se vad som bokats på ett konto under perioden.",
    promptExamples: ["Visa transaktioner på konto 6540 i september."],
    whatHappens: "Exempel på användningsfall: relevanta transaktioner hämtas och presenteras.",
    humanResponsibility: "Du kontrollerar period, bolag och dimensioner.",
    efficiencyBenefit: "Färre steg i förfrågningar som tidigare krävde rätt vy och filter.",
    automationLevel: "fraga", relatedExamples: ["fscm-forsta-affarsdata", "scm-efterfragan"],
    ctaType: "produkt", ctaUrl: "/finance-supply-chain/",
  }),
  ex({
    slug: "fscm-forsta-affarsdata", title: "Förstå affärsdata", application: "finance", category: "forsta",
    businessArea: "Ekonomi", role: ["cfo", "ekonom"], aiType: "copilot",
    summary: "Få förklarat varför ett utfall avviker från förväntan.",
    userGoal: "Kostnaden för perioden är högre än budget och jag vill förstå varför.",
    promptExamples: ["Vilka poster förklarar avvikelsen mot budget?"],
    whatHappens: "Exempel på användningsfall: de största bidragande posterna lyfts fram.",
    humanResponsibility: "Du tolkar orsaken och beslutar om åtgärd.",
    efficiencyBenefit: "Mindre manuell nedbrytning av avvikelser.",
    automationLevel: "assistans", relatedExamples: ["finance-hitta-ekonomisk-information", "scm-efterfragan"],
    ctaType: "produkt", ctaUrl: "/finance-supply-chain/",
  }),
  ex({
    slug: "fscm-analysera-data", title: "Analysera data", application: "scm", category: "analysera",
    businessArea: "Supply chain", role: ["inkopare"], aiType: "copilot-chat",
    summary: "Hitta mönster i leveranser och leverantörsprestanda.",
    userGoal: "Jag vill veta vilka leverantörer som ofta levererar sent.",
    traditionalWorkflow: ["Öppna rapport", "Filtrera", "Exportera", "Beräkna", "Tolka"],
    aiWorkflow: ["Fråga", "Analys", "Du granskar", "Åtgärd"],
    promptExamples: ["Vilka leverantörer har flest sena leveranser i år?"],
    whatHappens: "Exempel på användningsfall: en sammanställning tas fram med underlag.",
    humanResponsibility: "Du bedömer orsaker och tar leverantörsdialogen.",
    efficiencyBenefit: "Analysen kräver inte egen rapport eller export.",
    automationLevel: "assistans", relatedExamples: ["fscm-hitta-lager", "bc-analysera-lista"],
    ctaType: "produkt", ctaUrl: "/finance-supply-chain/",
  }),
  vx({
    slug: "fscm-hitta-lager", title: "Hitta order- eller lagerinformation", application: "scm", category: "hitta",
    businessArea: "Lager och logistik", role: ["inkopare"], aiType: "copilot-chat", sourceName: "Microsoft Learn: AI-sammanfattningar med Copilot i Supply Chain Management", sourceUrl: `${ML}/supply-chain/get-started/copilot-summaries-overview`,
    summary: "Få lagersaldo och kommande inleveranser för en artikel.",
    userGoal: "Jag vill veta om vi kan leverera en större order nästa vecka.",
    promptExamples: ["Hur mycket av artikel A-200 finns i lager och vad är på väg in?"],
    whatHappens: "AI-sammanfattningar med Copilot visar en överblick av det viktigaste på sidan, till exempel antal artiklar i ett lager eller rader på en inköpsorder.",
    humanResponsibility: "Du lovar leveransdatum utifrån er planering.",
    efficiencyBenefit: "Du ser det viktigaste på sidan direkt i stället för att räkna rader och saldon själv.",
    automationLevel: "fraga", relatedExamples: ["bc-hitta-order", "scm-efterfragan"],
    ctaType: "produkt", ctaUrl: "/finance-supply-chain/",
  }),
  vx({
    slug: "fscm-automatisera", title: "Identifiera arbetsmoment som kan automatiseras", application: "scm", category: "automatisera",
    businessArea: "Supply chain", role: ["inkopare", "cfo"], aiType: "agent", sourceName: "Microsoft Learn: Översikt över Copilot i ekonomi- och driftappar (agent för leverantörskommunikation)", sourceUrl: `${ML}/fin-ops-core/fin-ops/copilot/copilot-for-finance-operations`,
    summary: "Se vilka återkommande moment som kan bli flöden eller agenter.",
    userGoal: "Vi lägger mycket tid på manuell uppföljning av inköpsorder.",
    traditionalWorkflow: ["Lista order", "Kontrollera", "Mejla leverantör", "Uppdatera", "Följ upp"],
    aiWorkflow: ["Agent bevakar", "Föreslår åtgärd", "Du godkänner", "Uppföljning"],
    promptExamples: ["Vilka inköpsorder saknar bekräftelse från leverantören?"],
    whatHappens: "Agenten för leverantörskommunikation (förhandsversion klar för produktion) följer upp med leverantörer och föreslår uppdateringar av inköpsorder enligt regler som ni själva bestämmer.",
    humanResponsibility: "Du bestämmer vilka steg agenten får ta och följer upp utfallet.",
    efficiencyBenefit: "Uppföljningen med leverantörer enligt era regler behöver inte startas manuellt för varje order.",
    automationLevel: "automatisering", relatedExamples: ["bc-sales-order-agent", "scm-efterfragan"],
    ctaType: "partner", ctaUrl: "/agents/",
  }),
  // SPRINT 3: FINANCE (verifierade)
  vx({
    slug: "finance-forsta-kund", title: "Förstå läget för en kund innan du agerar", application: "finance", category: "forsta",
    businessArea: "Kundreskontra", role: ["ekonom", "cfo"], aiType: "inbyggd",
    sourceName: "Microsoft Learn: Sammanfattning på kundsidan", sourceUrl: `${ML}/finance/accounts-receivable/customerpagesummary`,
    summary: "Få en sammanfattning högst upp på kundsidan i stället för att läsa flikar och transaktioner.",
    userGoal: "En kund hör av sig om sitt konto och jag vill snabbt förstå läget innan jag svarar.",
    traditionalWorkflow: ["Öppna kundsidan", "Gå igenom flikar", "Öppna transaktioner", "Samla information", "Bedöma"],
    aiWorkflow: ["Öppna kundsidan", "Läs AI-sammanfattningen", "Granska detaljer vid behov", "Agera"],
    howToStart: "Sammanfattningen visas när du öppnar kunden.", promptExamples: [],
    whatHappens: "Sammanfattning på kundsidan visar en AI-genererad text högst upp på kundsidan när den öppnas.",
    humanResponsibility: "Du kontrollerar siffrorna i de underliggande uppgifterna innan du lämnar besked eller fattar beslut.",
    efficiencyBenefit: "Du får en överblick över kunden direkt när sidan öppnas, i stället för att gå igenom flikarna först.",
    automationLevel: "assistans", relatedExamples: ["finance-indrivning", "finance-fraga-data", "finance-attestflode"],
    ctaType: "produkt", ctaUrl: "/finance-supply-chain/",
  }),
  vx({
    slug: "finance-indrivning", title: "Förbered kontakt om förfallna fordringar", application: "finance", category: "skapa",
    businessArea: "Kundreskontra", role: ["ekonom"], aiType: "inbyggd",
    sourceName: "Microsoft Learn: Sammanfattning för inkassosamordnare", sourceUrl: `${ML}/finance/accounts-receivable/collectionscoordinatorsummary`,
    summary: "Få en sammanfattning av kundens betalningsläge och ett utkast till påminnelsebrev.",
    userGoal: "Jag ska kontakta kunder med förfallna fakturor och vill vara påläst och få ett första utkast.",
    traditionalWorkflow: ["Öppna arbetsytan", "Gå igenom fakturor", "Sammanställ läget", "Skriv påminnelse", "Skicka"],
    aiWorkflow: ["Läs sammanfattningen", "Generera brevutkast", "Redigera", "Skicka"],
    howToStart: "Sammanfattning och påminnelsebrev skapas i arbetsytan Inkassosamordnare.", promptExamples: [],
    whatHappens: "I arbetsytan för inkassosamordnare visas en AI-genererad sammanfattning, och ett påminnelsebrev med AI-genererad text kan skapas.",
    humanResponsibility: "Du granskar brevets innehåll och ton och beslutar om kontakt och eventuella åtgärder.",
    efficiencyBenefit: "Du får en sammanfattning och ett brevutkast att granska i stället för att börja från tomt.",
    automationLevel: "assistans", relatedExamples: ["finance-forsta-kund", "finance-avstamning-agent", "finance-hem"],
    ctaType: "produkt", ctaUrl: "/finance-supply-chain/",
  }),
  vx({
    slug: "finance-attestflode", title: "Förstå var ett attestflöde står", application: "finance", category: "forsta",
    businessArea: "Attest och arbetsflöden", role: ["ekonom", "cfo"], aiType: "inbyggd",
    sourceName: "Microsoft Learn: Sammanfattning av arbetsflödeshistorik", sourceUrl: `${ML}/fin-ops-core/fin-ops/organization-administration/workflow-history-summary`,
    summary: "Få en sammanfattning av vad som hänt i ett arbetsflöde i stället för att läsa historiken rad för rad.",
    userGoal: "En leverantörsfaktura har fastnat i attest och jag vill förstå varför.",
    traditionalWorkflow: ["Öppna dokumentet", "Öppna arbetsflödeshistorik", "Läs rad för rad", "Tolka", "Följ upp"],
    aiWorkflow: ["Öppna historiken", "Läs sammanfattningen", "Följ upp med rätt person"],
    howToStart: "Sammanfattningen visas på sidan Arbetsflödeshistorik.", promptExamples: [],
    whatHappens: "På sidan för arbetsflödeshistorik visas en AI-genererad sammanfattning av historiken för dokumentet.",
    humanResponsibility: "Du avgör vad som ska göras och tar kontakt med den som behöver agera.",
    efficiencyBenefit: "Du läser en sammanfattning i stället för att tolka arbetsflödeshistoriken rad för rad.",
    automationLevel: "assistans", relatedExamples: ["finance-forsta-kund", "finance-hem", "finance-hjalp"],
    ctaType: "produkt", ctaUrl: "/finance-supply-chain/",
  }),
  vx({
    slug: "finance-hjalp", title: "Fråga hur en ekonomiprocess fungerar", application: "finance", category: "forsta",
    businessArea: "Allmänt", role: ["ekonom"], aiType: "copilot-chat",
    sourceName: "Microsoft Learn: Generativ hjälp och vägledning", sourceUrl: `${ML}/fin-ops-core/fin-ops/copilot/copilot-generative-help`,
    summary: "Ställ en fråga om hur något görs i appen i stället för att leta i dokumentationen.",
    userGoal: "Jag ska göra något jag sällan gör och vill veta hur det fungerar i vårt system.",
    traditionalWorkflow: ["Sök i dokumentationen", "Läs", "Hitta rätt sida", "Prova", "Fråga en kollega"],
    aiWorkflow: ["Ställ frågan i Copilot", "Läs svaret", "Utför själv"],
    promptExamples: ["Hur skapar jag en ny leverantör?", "Hur fungerar periodavslut här?"],
    whatHappens: "Copilot i sidopanelen svarar på frågor och behov som du skriver direkt i appen.",
    humanResponsibility: "Du följer era egna rutiner och kontrollerar att svaret passar er konfiguration.",
    efficiencyBenefit: "Du kan fråga direkt i appen i stället för att söka upp rätt avsnitt i dokumentationen.",
    automationLevel: "fraga", relatedExamples: ["finance-fraga-data", "finance-attestflode", "bc-forsta-process"],
    ctaType: "produkt", ctaUrl: "/finance-supply-chain/",
  }),
  vx({
    slug: "finance-fraga-data", title: "Fråga efter ekonomisk information med naturligt språk", application: "finance", category: "hitta",
    businessArea: "Ekonomi", role: ["cfo", "ekonom"], aiType: "copilot-chat",
    sourceName: "Microsoft Learn: Chatta med data i ekonomi- och driftappar", sourceUrl: `${ML}/fin-ops-core/dev-itpro/copilot/chat-with-fno-data`,
    summary: "Ställ en fråga om er data i stället för att leta upp rätt vy och filter.",
    userGoal: "Jag vill snabbt få fram uppgifter utan att veta exakt var de ligger.",
    traditionalWorkflow: ["Hitta rätt sida", "Filtrera", "Öppna poster", "Samla information", "Bedöma"],
    aiWorkflow: ["Beskriv vad du behöver", "Copilot hämtar svaret", "Granska", "Agera"],
    promptExamples: ["Vilka leverantörsfakturor förfaller den här veckan?", "Vilka är våra största kunder i år?"],
    whatHappens: "En agent besvarar frågor utifrån den strukturerade data i ekonomi- och driftapparna som du har behörighet till.",
    humanResponsibility: "Du kontrollerar urval och period innan du använder svaret som underlag.",
    efficiencyBenefit: "Du kan beskriva vad du söker i stället för att först hitta rätt vy och sätta filter.",
    automationLevel: "fraga", relatedExamples: ["finance-forsta-kund", "finance-hjalp", "finance-hem"],
    ctaType: "produkt", ctaUrl: "/finance-supply-chain/",
  }),
  vx({
    slug: "finance-hem", title: "Se vilka arbetsuppgifter som behöver uppmärksamhet", application: "finance", category: "agera",
    businessArea: "Ekonomi", role: ["ekonom", "cfo"], aiType: "copilot",
    sourceName: "Microsoft Learn: Immersive Home", sourceUrl: `${ML}/fin-ops-core/fin-ops/copilot/immersive-home`,
    summary: "En startsida som lyfter fram ditt viktigaste arbete och samlar agenternas uppgifter.",
    userGoal: "Jag vill börja dagen med det som är viktigast, utan att gå igenom flera arbetsytor.",
    traditionalWorkflow: ["Öppna arbetsytor", "Gå igenom listor", "Prioritera själv", "Agera"],
    aiWorkflow: ["Öppna startsidan", "Se prioriterat arbete", "Granska agentförslag", "Agera"],
    howToStart: "Arbetsuppgifter och agentaktiviteter visas samlat.", promptExamples: [],
    whatHappens: "Immersive Home (förhandsversion klar för produktion) är en startsida som anpassar sig efter ditt viktigaste arbete och länkar till verktyg för att följa och arbeta med AI-agenter.",
    humanResponsibility: "Du prioriterar och beslutar. Funktionen kräver version 10.0.44 eller senare och att den aktiveras.",
    efficiencyBenefit: "Ditt prioriterade arbete och agenternas uppgifter visas på ett ställe i stället för i flera arbetsytor.",
    automationLevel: "handling", relatedExamples: ["finance-avstamning-agent", "finance-fraga-data", "finance-indrivning"],
    ctaType: "produkt", ctaUrl: "/finance-supply-chain/",
  }),
  vx({
    slug: "finance-avstamning-agent", title: "Avstämning mellan reskontra och huvudbok med agent", application: "finance", category: "automatisera",
    businessArea: "Bokslut", role: ["ekonom", "cfo"], aiType: "agent",
    sourceName: "Microsoft Learn: Account Reconciliation Agent", sourceUrl: `${ML}/finance/general-ledger/acct-rec-agent`,
    summary: "Låt en agent hitta avvikelser mellan reskontra och huvudbok och föreslå åtgärder.",
    userGoal: "Avstämningen skjuts till periodens slut och tar mycket tid.",
    traditionalWorkflow: ["Kör rapporter", "Jämför reskontra och huvudbok", "Hitta avvikelser", "Utred", "Korrigera"],
    aiWorkflow: ["Agenten lyfter avvikelser", "Läs föreslagen åtgärd", "Du beslutar", "Logg sparas"],
    howToStart: "Avvikelser och föreslagna åtgärder visas i arbetsytan för kontoavstämning.", promptExamples: [],
    whatHappens: "Account Reconciliation Agent (förhandsversion klar för produktion) lyfter avvikelser i arbetsytan för kontoavstämning och föreslår åtgärder. Varje avvikelse loggas med historik över vad användare och agent gjort.",
    humanResponsibility: "Du beslutar om korrigeringar och ansvarar för bokslutet.",
    efficiencyBenefit: "Avstämning kan göras löpande i stället för att samlas till periodens slut.",
    automationLevel: "automatisering", relatedExamples: ["finance-hem", "bc-bankavstamning", "finance-mcp"],
    ctaType: "partner", ctaUrl: "/agents/",
  }),
  vx({
    slug: "finance-mcp", title: "Bygg egna agenter mot affärssystemet med MCP", application: "finance", category: "automatisera",
    businessArea: "IT och integration", role: ["cfo"], aiType: "mcp",
    sourceName: "Microsoft Learn: Model Context Protocol för ekonomi- och driftappar", sourceUrl: `${ML}/fin-ops-core/dev-itpro/copilot/copilot-mcp`,
    summary: "Ge egna agenter kontrollerad åtkomst till data och affärslogik i Finance och Supply Chain.",
    userGoal: "Vi vill att en egen agent ska kunna arbeta med data i affärssystemet, inte bara läsa en export.",
    traditionalWorkflow: ["Specificera integration", "Bygg API-anrop", "Testa", "Förvalta"],
    aiWorkflow: ["Definiera agentens uppgift", "Anslut via MCP", "Begränsa behörigheter", "Följ upp"],
    howToStart: "Agenten anropar affärslogik via MCP-servern.", promptExamples: [],
    whatHappens: "Dynamics 365 ERP MCP-servern ger agenter ett ramverk för att utföra dataoperationer och använda affärslogiken i ekonomi- och driftapparna.",
    humanResponsibility: "Ni bestämmer vad agenten får göra, med vilka behörigheter, och följer upp resultatet. Det här kräver utvecklarkompetens.",
    efficiencyBenefit: "Agenter kan arbeta med affärslogiken i stället för med egenbyggda integrationer.",
    automationLevel: "automatisering", relatedExamples: ["finance-avstamning-agent", "fscm-automatisera", "bc-sales-order-agent"],
    ctaType: "partner", ctaUrl: "/agents/",
  }),
  // SPRINT 3: SUPPLY CHAIN MANAGEMENT (verifierade)
  vx({
    slug: "scm-bekraftade-inkopsorder", title: "Hantera ändringar i bekräftade inköpsorder", application: "scm", category: "agera",
    businessArea: "Inköp", role: ["inkopare", "supplychain"], aiType: "inbyggd",
    sourceName: "Microsoft Learn: Ändringar i inköpsorder efter bekräftelse", sourceUrl: `${ML}/supply-chain/procurement/purchase-order-changes-after-confirmation`,
    summary: "Förstå och hantera leverantörens ändringar i redan bekräftade order.",
    userGoal: "Leverantörer ändrar datum och antal efter bekräftelse, och jag vill se vad som påverkar oss.",
    traditionalWorkflow: ["Lista order", "Jämför versioner", "Bedöm påverkan", "Kontakta berörda", "Uppdatera"],
    aiWorkflow: ["Öppna arbetsytan", "AI lyfter ändringarna", "Bedöm påverkan", "Agera"],
    howToStart: "Arbetsytan visar bekräftade inköpsorder med ändringar.", promptExamples: [],
    whatHappens: "I arbetsytan för bekräftade inköpsorder med ändringar hjälper inbyggda AI-funktioner användaren att förstå och reagera på ändringarna.",
    humanResponsibility: "Du bedömer konsekvenser för produktion och leverans och beslutar om åtgärd.",
    efficiencyBenefit: "Ändringarna lyfts fram i en arbetsyta i stället för att du jämför orderversioner själv.",
    automationLevel: "handling", relatedExamples: ["fscm-automatisera", "fscm-hitta-lager", "scm-efterfragan"],
    ctaType: "produkt", ctaUrl: "/finance-supply-chain/",
  }),
  vx({
    slug: "scm-efterfragan", title: "Analysera en efterfrågeplan", application: "scm", category: "analysera",
    businessArea: "Planering", role: ["supplychain", "inkopare"], aiType: "copilot",
    sourceName: "Microsoft Learn: Analysera efterfrågeplaner med Copilot", sourceUrl: `${ML}/supply-chain/demand-planning/demand-planning-copilot`,
    summary: "Ställ färdiga frågor om förändringar, trender, avvikelser och träffsäkerhet i planen.",
    userGoal: "Jag vill förstå vad som förändrats i prognosen innan planeringsmötet.",
    traditionalWorkflow: ["Öppna planen", "Jämför versioner", "Exportera", "Leta avvikelser", "Sammanfatta"],
    aiWorkflow: ["Välj en fördefinierad fråga", "Läs analysen", "Granska data", "Justera planen"],
    promptExamples: ["Vilka förändringar finns jämfört med förra planen?", "Var finns avvikelser i prognosen?"],
    whatHappens: "I Demand planning kan du välja bland fördefinierade frågor för att analysera förändringar, trender, avvikelser och träffsäkerhet i efterfrågeplaner.",
    humanResponsibility: "Du bedömer om avvikelserna är verkliga och beslutar om planen ska ändras.",
    efficiencyBenefit: "Du kan börja med färdiga analysfrågor i stället för att exportera och jämföra planversioner.",
    automationLevel: "assistans", relatedExamples: ["scm-lagerarbete", "fscm-hitta-lager", "scm-bekraftade-inkopsorder"],
    ctaType: "produkt", ctaUrl: "/finance-supply-chain/",
  }),
  vx({
    slug: "scm-lagerarbete", title: "Få överblick över arbetsbelastningen i lagret", application: "scm", category: "forsta",
    businessArea: "Lager och logistik", role: ["supplychain"], aiType: "inbyggd",
    sourceName: "Microsoft Learn: Översikt över Copilot i ekonomi- och driftappar (arbetsbelastningsinsikter)", sourceUrl: `${ML}/fin-ops-core/fin-ops/copilot/copilot-for-finance-operations`,
    summary: "Se tillgängligt arbete, plockrader, inleveranser och personal på ett ställe.",
    userGoal: "Som lagerchef vill jag se om vi hinner med dagens arbete och var det kan uppstå köer.",
    traditionalWorkflow: ["Öppna arbetslistor", "Räkna plockrader", "Kolla inleveranser", "Kolla bemanning", "Bedöma"],
    aiWorkflow: ["Öppna insikterna", "Läs sammanställningen", "Bedöm", "Fördela personal"],
    howToStart: "Arbetsbelastningsinsikter med Copilot.", promptExamples: [],
    whatHappens: "Funktionen ger insikter om tillgängligt arbete, plockrader och inleveransrader, information om tillgänglig personal samt Copilot-genererade insikter om väntande lagerarbete.",
    humanResponsibility: "Du fördelar personal och prioriterar arbetet.",
    efficiencyBenefit: "Arbetsläget sammanställs åt dig i stället för att du räknar ihop det från flera listor.",
    automationLevel: "assistans", relatedExamples: ["fscm-hitta-lager", "scm-efterfragan", "scm-bekraftade-inkopsorder"],
    ctaType: "produkt", ctaUrl: "/finance-supply-chain/",
  }),
  // SPRINT 3: FIELD SERVICE (verifierade)
  vx({
    slug: "fs-forbered-besok", title: "Förbered ett servicebesök", application: "fieldservice", category: "forsta",
    businessArea: "Fältservice", role: ["servicepersonal"], aiType: "copilot",
    sourceName: "Microsoft Learn: Sammanfatta arbetsorder med Copilot", sourceUrl: `${ML}/field-service/use-work-order-recap`,
    summary: "Få status, prioritet, relaterade aktiviteter och förslag på nästa steg för en arbetsorder.",
    userGoal: "Jag ska åka till en kund och vill veta vad som gäller innan jag kommer fram.",
    traditionalWorkflow: ["Öppna arbetsordern", "Läs uppgifter", "Läs anteckningar", "Kolla historik", "Planera"],
    aiWorkflow: ["Be om sammanfattning", "Läs igenom", "Granska detaljer", "Åk ut"],
    promptExamples: ["Sammanfatta arbetsordern.", "Vad är status och nästa steg?"],
    whatHappens: "Copilot skapar en sammanfattning av arbetsordern med status, prioritet, relaterade aktiviteter och rekommenderade nästa steg.",
    humanResponsibility: "Du kontrollerar säkerhetsinformation och detaljer på plats och bedömer vad som behöver göras.",
    efficiencyBenefit: "Du läser en sammanfattning i stället för att gå igenom arbetsorderns alla delar före besöket.",
    automationLevel: "assistans", relatedExamples: ["fs-servicehistorik", "fs-uppdatera-arbetsorder", "fs-fraga-data"],
    ctaType: "produkt", ctaUrl: "/d365fieldservice/",
  }),
  vx({
    slug: "fs-uppdatera-arbetsorder", title: "Uppdatera arbetsordern med tal eller text", application: "fieldservice", category: "agera",
    businessArea: "Fältservice", role: ["servicepersonal"], aiType: "copilot",
    sourceName: "Microsoft Learn: AI-driven uppdatering av arbetsorder", sourceUrl: `${ML}/field-service/work-order-update`,
    summary: "Beskriv vad du gjort i mobilen och få förslag på uppdateringar av arbetsordern.",
    userGoal: "Jag är klar hos kunden och vill rapportera utan att fylla i fält för fält i mobilen.",
    traditionalWorkflow: ["Öppna mobilappen", "Hitta arbetsordern", "Fyll i fält", "Uppdatera uppgifter", "Spara"],
    aiWorkflow: ["Beskriv med tal eller text", "Copilot föreslår uppdateringar", "Granska", "Spara"],
    promptExamples: ["Jag är klar, bytte filter och packning, tog en timme.", "Sätt bokningen som slutförd."],
    whatHappens: "I mobilappen kan du med tal eller text be Copilot föreslå och uppdatera fält som bokningsstatus, tider, uppgifter och rader (förhandsversion).",
    humanResponsibility: "Du granskar förslagen innan de sparas och ansvarar för att rapporten stämmer.",
    efficiencyBenefit: "Du beskriver vad du gjort och granskar förslagen i stället för att fylla i fält för fält i mobilen.",
    automationLevel: "handling", relatedExamples: ["fs-forbered-besok", "fs-inspektionsmall", "fs-servicehistorik"],
    ctaType: "produkt", ctaUrl: "/d365fieldservice/",
  }),
  vx({
    slug: "fs-fraga-data", title: "Fråga efter kund- och serviceinformation", application: "fieldservice", category: "hitta",
    businessArea: "Fältservice", role: ["servicepersonal", "kundservice"], aiType: "copilot-chat",
    sourceName: "Microsoft Learn: Använd Copilot i Field Service webbapp", sourceUrl: `${ML}/field-service/copilot-side-pane`,
    summary: "Ställ frågor på naturligt språk om data i systemet, med färdiga frågor som stöd.",
    userGoal: "Jag vill veta vilka arbetsordrar en kund har öppna utan att bygga en vy.",
    traditionalWorkflow: ["Hitta rätt vy", "Filtrera", "Öppna poster", "Samla information"],
    aiWorkflow: ["Ställ frågan", "Läs svaret", "Öppna posten vid behov"],
    promptExamples: ["Vilka öppna arbetsordrar har Contoso?", "Vilka bokningar har jag i dag?"],
    whatHappens: "Copilot i Field Service webbapp besvarar frågor på naturligt språk om data i systemet och har ett bibliotek med fördefinierade frågor.",
    humanResponsibility: "Du kontrollerar att svaret gäller rätt kund och tidsperiod.",
    efficiencyBenefit: "Du kan ställa frågan i stället för att bygga en vy för att hitta svaret.",
    automationLevel: "fraga", relatedExamples: ["fs-planera-vy", "fs-forbered-besok", "fs-servicehistorik"],
    ctaType: "produkt", ctaUrl: "/d365fieldservice/",
  }),
  vx({
    slug: "fs-servicehistorik", title: "Förstå servicehistoriken för en post", application: "fieldservice", category: "forsta",
    businessArea: "Fältservice", role: ["servicepersonal", "kundservice"], aiType: "inbyggd",
    sourceName: "Microsoft Learn: Höjdpunkter i tidslinjen", sourceUrl: `${ML}/field-service/use-timeline-highlights-powered-by-generative-ai`,
    summary: "Få en punktlista över viktiga händelser i tidslinjen i stället för att läsa allt.",
    userGoal: "Utrustningen har haft problem tidigare och jag vill förstå vad som gjorts.",
    traditionalWorkflow: ["Öppna posten", "Scrolla i tidslinjen", "Läs anteckningar", "Sammanfatta"],
    aiWorkflow: ["Öppna posten", "Läs höjdpunkterna", "Granska detaljer"],
    howToStart: "Höjdpunkter visas överst i tidslinjen.", promptExamples: [],
    whatHappens: "Höjdpunkter i tidslinjen lyfter fram viktiga händelser så att du snabbt förstår postens historik och status.",
    humanResponsibility: "Du läser de underliggande anteckningarna när detaljerna är avgörande.",
    efficiencyBenefit: "Du får de viktigaste händelserna som punktlista i stället för att läsa hela tidslinjen.",
    automationLevel: "assistans", relatedExamples: ["fs-forbered-besok", "fs-fraga-data", "service-sammanfatta-arende"],
    ctaType: "produkt", ctaUrl: "/d365fieldservice/",
  }),
  vx({
    slug: "fs-planera-vy", title: "Hitta rätt arbetsordrar inför planering", application: "fieldservice", category: "hitta",
    businessArea: "Planering", role: ["servicepersonal"], aiType: "inbyggd",
    sourceName: "Microsoft Learn: Hitta data i en vy", sourceUrl: `${ML}/field-service/find-data-with-ai`,
    summary: "Filtrera och sortera en vy genom att beskriva vad du söker.",
    userGoal: "Som planerare vill jag se akuta arbetsordrar i en region som inte är bokade än.",
    traditionalWorkflow: ["Öppna vyn", "Avancerat filter", "Lägg till villkor", "Sortera", "Granska"],
    aiWorkflow: ["Beskriv urvalet", "Vyn filtreras", "Granska", "Boka"],
    promptExamples: ["Visa obokade arbetsordrar med hög prioritet i region Väst."],
    whatHappens: "Du kan hitta, filtrera och sortera poster i en vy utan avancerade filterverktyg.",
    humanResponsibility: "Du kontrollerar att filtret blev rätt och gör själva planeringen.",
    efficiencyBenefit: "Du beskriver urvalet i stället för att bygga ett avancerat filter.",
    automationLevel: "fraga", relatedExamples: ["fs-fraga-data", "fs-forbered-besok", "fs-uppdatera-arbetsorder"],
    ctaType: "produkt", ctaUrl: "/d365fieldservice/",
  }),
  vx({
    slug: "fs-inspektionsmall", title: "Skapa en inspektionsmall från ett befintligt dokument", application: "fieldservice", category: "skapa",
    businessArea: "Fältservice", role: ["servicepersonal"], aiType: "copilot",
    sourceName: "Microsoft Learn: Skapa inspektionsmallar med Copilot", sourceUrl: `${ML}/field-service/inspections-copilot`,
    summary: "Ladda upp en PDF eller bild av en checklista och få ett utkast till inspektionsmall.",
    userGoal: "Vi har checklistor på papper och PDF som behöver bli digitala inspektioner.",
    traditionalWorkflow: ["Läs checklistan", "Skapa mall", "Lägg till frågor en och en", "Testa", "Publicera"],
    aiWorkflow: ["Ladda upp dokumentet", "Copilot skapar utkast", "Redigera", "Publicera"],
    howToStart: "Skapa en inspektionsmall från den här checklistan.", promptExamples: [],
    whatHappens: "Copilot omvandlar uppladdade PDF:er eller bilder till utkast till inspektionsmallar som du kan redigera, publicera och lägga till på arbetsordrar.",
    humanResponsibility: "Du granskar att alla kontrollpunkter kom med korrekt innan mallen publiceras.",
    efficiencyBenefit: "Du utgår från ett utkast som skapats från checklistan i stället för att lägga in frågorna en och en.",
    automationLevel: "assistans", relatedExamples: ["fs-uppdatera-arbetsorder", "fs-forbered-besok", "bc-skapa-produkttext"],
    ctaType: "produkt", ctaUrl: "/d365fieldservice/",
  }),
  // SPRINT 3: PROJECT OPERATIONS (verifierade)
  vx({
    slug: "po-projektplan", title: "Ta fram ett första utkast till projektplan", application: "projectops", category: "skapa",
    businessArea: "Projektledning", role: ["projektledare"], aiType: "copilot",
    sourceName: "Microsoft Learn: Copilot för projekt", sourceUrl: `${ML}/project-operations/project-management/copilot-features`,
    summary: "Få en preliminär uppgiftsplan med föreslagen tid och insats utifrån projektets beskrivning.",
    userGoal: "Jag ska starta ett nytt projekt och vill inte bygga planen från ett tomt blad.",
    traditionalWorkflow: ["Skapa projekt", "Lista uppgifter", "Uppskatta tid", "Strukturera", "Justera"],
    aiWorkflow: ["Beskriv projektet", "Copilot föreslår uppgifter", "Granska och justera", "Spara"],
    promptExamples: ["Skapa en uppgiftsplan för införande av nytt affärssystem på ett mellanstort bolag."],
    whatHappens: "Copilot för projekt kan utifrån projektets namn och beskrivning ta fram en preliminär uppgiftsplan med föreslagen varaktighet och insats per uppgift.",
    humanResponsibility: "Du granskar planen och anpassar den efter verkliga förutsättningar och resurser.",
    efficiencyBenefit: "Du utgår från ett förslag på uppgifter med tid och insats i stället för ett tomt projekt.",
    automationLevel: "assistans", relatedExamples: ["po-status-risk", "po-tidrapport", "po-attest-agent"],
    ctaType: "produkt", ctaUrl: "/d365projectoperations/",
  }),
  vx({
    slug: "po-status-risk", title: "Följ upp projektstatus och risker", application: "projectops", category: "analysera",
    businessArea: "Projektuppföljning", role: ["projektledare"], aiType: "copilot",
    sourceName: "Microsoft Learn: Copilot för projekt", sourceUrl: `${ML}/project-operations/project-management/copilot-features`,
    summary: "Få en riskbedömning och ett utkast till statusrapport för projektet.",
    userGoal: "Jag ska rapportera status till styrgruppen och vill se var riskerna finns.",
    traditionalWorkflow: ["Gå igenom uppgifter", "Kontrollera tid och kostnad", "Bedöm risker", "Skriv rapport"],
    aiWorkflow: ["Be om riskbedömning", "Be om statusrapport", "Granska", "Komplettera"],
    promptExamples: ["Vilka risker finns i projektet?", "Skapa en statusrapport för projektet."],
    whatHappens: "Copilot för projekt har funktioner för riskbedömning och statusrapporter för projekt, samt en chattliknande upplevelse.",
    humanResponsibility: "Microsoft anger att innehållet ska granskas för lämplighet, korrekthet och fullständighet. Du ansvarar för rapporten.",
    efficiencyBenefit: "Du får ett utkast till riskbedömning och statusrapport att granska och komplettera.",
    automationLevel: "assistans", relatedExamples: ["po-projektplan", "po-hitta-vy", "po-attest-agent"],
    ctaType: "produkt", ctaUrl: "/d365projectoperations/",
  }),
  vx({
    slug: "po-hitta-vy", title: "Hitta projekt och resurser genom att beskriva urvalet", application: "projectops", category: "hitta",
    businessArea: "Projekt och resurser", role: ["projektledare"], aiType: "inbyggd",
    sourceName: "Microsoft Learn: Hitta data i en vy", sourceUrl: `${ML}/project-operations/pro/ai-capabilities/find-data-with-ai`,
    summary: "Filtrera en vy med naturligt språk i stället för avancerade filter.",
    userGoal: "Jag vill se mina projekt som ska avslutas i kvartalet.",
    traditionalWorkflow: ["Öppna vyn", "Avancerat filter", "Lägg till villkor", "Sortera"],
    aiWorkflow: ["Beskriv urvalet", "Vyn filtreras", "Granska"],
    promptExamples: ["Visa mina projekt med slutdatum i det här kvartalet."],
    whatHappens: "Funktionen hjälper dig att hitta och avgränsa data i en vy med naturligt språk, utan komplexa filteralternativ.",
    humanResponsibility: "Du kontrollerar att urvalet blev rätt.",
    efficiencyBenefit: "Du beskriver urvalet i stället för att bygga ett filter.",
    automationLevel: "fraga", relatedExamples: ["po-status-risk", "po-projektplan", "fs-planera-vy"],
    ctaType: "produkt", ctaUrl: "/d365projectoperations/",
  }),
  vx({
    slug: "po-tidrapport", title: "Rapportera tid med Copilot", application: "projectops", category: "agera",
    businessArea: "Tid", role: ["projektledare"], aiType: "copilot",
    sourceName: "Microsoft Learn: Copilot i tidsregistrering", sourceUrl: `${ML}/project-operations/time/copilot-in-time-entry`,
    summary: "Ett enklare sätt för projektmedlemmar att göra veckans tidrapportering.",
    userGoal: "Tidrapporteringen tar tid och glöms ofta bort till fredag.",
    traditionalWorkflow: ["Öppna tidrapporten", "Leta upp projekt", "Fyll i rad för rad", "Kontrollera", "Skicka"],
    aiWorkflow: ["Starta med Copilot", "Granska förslagen", "Justera", "Skicka"],
    promptExamples: ["Fyll i min tid för veckan utifrån mina bokningar."],
    whatHappens: "Copilot i tidsregistrering ger projektmedlemmar ett effektivare sätt att hantera aktiviteterna kring veckans tidrapporter.",
    humanResponsibility: "Du ansvarar för att rapporterad tid stämmer innan den skickas.",
    efficiencyBenefit: "Du granskar och justerar förslag i stället för att fylla i rad för rad.",
    automationLevel: "handling", relatedExamples: ["po-tid-agent", "po-attest-agent", "po-utlagg-agent"],
    ctaType: "produkt", ctaUrl: "/d365projectoperations/",
  }),
  vx({
    slug: "po-tid-agent", title: "Låt en agent ta fram utkast till tidrapporter", application: "projectops", category: "automatisera",
    businessArea: "Tid", role: ["projektledare"], aiType: "agent",
    sourceName: "Microsoft Learn: Time Entry Agent", sourceUrl: `${ML}/project-operations/time/enable-time-entry-agent`,
    summary: "Utkast till tidrader skapas utifrån tilldelningar, bokningar och tidigare mönster.",
    userGoal: "Vi missar tidrapporter, vilket försenar faktureringen.",
    traditionalWorkflow: ["Påminn medarbetare", "Medarbetare fyller i", "Kontrollera", "Jaga saknade"],
    aiWorkflow: ["Agenten skapar utkast", "Medarbetaren granskar", "Skicka in"],
    howToStart: "Utkast till tidrader skapas automatiskt.", promptExamples: [],
    whatHappens: "Time Entry Agent (förhandsversion klar för produktion) skapar automatiskt utkast till tidrader utifrån projekttilldelningar, resursbokningar och historiska mönster.",
    humanResponsibility: "Medarbetaren granskar och skickar in. Ni bestämmer hur agenten används.",
    efficiencyBenefit: "Medarbetaren granskar ett utkast i stället för att fylla i tidraderna från början.",
    automationLevel: "automatisering", relatedExamples: ["po-tidrapport", "po-attest-agent", "po-utlagg-agent"],
    ctaType: "partner", ctaUrl: "/agents/",
  }),
  vx({
    slug: "po-utlagg-agent", title: "Från kvitto till utläggsrapport med agent", application: "projectops", category: "automatisera",
    businessArea: "Ekonomi i projekt", role: ["projektledare", "ekonom"], aiType: "agent",
    sourceName: "Microsoft Learn: Expense Agent", sourceUrl: `${ML}/project-operations/expense/expense-agent-setup`,
    summary: "Vidarebefordra kvitton och låt agenten skapa utlägg och rapporter per resa eller projekt.",
    userGoal: "Kvitton samlas på hög och utläggsrapporterna blir sena.",
    traditionalWorkflow: ["Spara kvitton", "Skriv av belopp", "Skapa utlägg", "Gruppera", "Skicka rapport"],
    aiWorkflow: ["Vidarebefordra kvitto", "Agenten skapar utlägg", "Granska rapporten", "Skicka"],
    howToStart: "Kvitton vidarebefordras till en angiven brevlåda.", promptExamples: [],
    whatHappens: "Expense Agent (förhandsversion klar för produktion) läser ut kvittodata, skapar utlägg, delar upp komplexa kvitton och grupperar dem till rapporter per resa eller projekt.",
    humanResponsibility: "Du granskar utläggen och ansvarar för att de följer era regler.",
    efficiencyBenefit: "Du granskar utlägg som skapats från kvittot i stället för att skriva av beloppen själv.",
    automationLevel: "automatisering", relatedExamples: ["po-attest-agent", "po-tid-agent", "finance-avstamning-agent"],
    ctaType: "partner", ctaUrl: "/agents/",
  }),
  vx({
    slug: "po-attest-agent", title: "Förgranskning av tid, utlägg och material med agent", application: "projectops", category: "automatisera",
    businessArea: "Attest", role: ["projektledare"], aiType: "agent",
    sourceName: "Microsoft Learn: Approvals Agent", sourceUrl: `${ML}/project-operations/approvals/approvals-agent-intro`,
    summary: "En agent gör en första granskning av inkommande transaktioner innan du attesterar.",
    userGoal: "Jag lägger mycket tid på att attestera tid och utlägg som nästan alltid är korrekta.",
    traditionalWorkflow: ["Öppna attestlistan", "Granska rad för rad", "Godkänn eller avvisa"],
    aiWorkflow: ["Agenten förgranskar", "Du fokuserar på avvikelser", "Beslut"],
    howToStart: "Inkommande tid, utlägg och material förgranskas.", promptExamples: [],
    whatHappens: "Approvals Agent (förhandsversion klar för produktion) använder en Copilot Studio-agent för att göra en första granskning av inkommande tid-, utläggs- och materialtransaktioner.",
    humanResponsibility: "Du ansvarar fortfarande för attesten och bestämmer reglerna för agenten.",
    efficiencyBenefit: "Rutinfallen förgranskas så att din attest kan fokusera på det som avviker.",
    automationLevel: "automatisering", relatedExamples: ["po-tid-agent", "po-utlagg-agent", "po-status-risk"],
    ctaType: "partner", ctaUrl: "/agents/",
  }),
];

// Officiella skärmbilder från Microsoft Learn (samma artikel som exemplets källa).
import imgBcBank from "@/assets/ai-examples/bc-bankavstamning.webp.asset.json";
import imgSalesPrep from "@/assets/ai-examples/sales-forbered-kundkontakt.webp.asset.json";
import imgFinHelp from "@/assets/ai-examples/finance-hjalp.webp.asset.json";
import imgScmDemand from "@/assets/ai-examples/scm-efterfragan.webp.asset.json";
import imgFsUpdate from "@/assets/ai-examples/fs-uppdatera-arbetsorder.webp.asset.json";
import imgPoApprove from "@/assets/ai-examples/po-attest-agent.webp.asset.json";

const MS_IMAGES: Record<string, { url: string; alt: string; caption: string }> = {
  "bc-bankavstamning": { url: imgBcBank.url, alt: "Copilot föreslår matchningar i fönstret för bankavstämning i Business Central", caption: "Copilot föreslår matchningar mellan bankrader och bokförda poster." },
  "sales-forbered-kundkontakt": { url: imgSalesPrep.url, alt: "Copilot i Sales visar mötesförberedelse i sidopanelen", caption: "Copilot sammanställer underlag inför ett kundmöte." },
  "finance-hjalp": { url: imgFinHelp.url, alt: "Copilots hjälppanel i ekonomi- och driftappar", caption: "Copilot förklarar ett arbetsflöde direkt i appen." },
  "scm-efterfragan": { url: imgScmDemand.url, alt: "Copilot svarar på frågor om en efterfrågeplan", caption: "Copilot analyserar efterfrågeplanen och svarar på frågor." },
  "fs-uppdatera-arbetsorder": { url: imgFsUpdate.url, alt: "Copilot i Field Service mobilapp med val för att sammanfatta och uppdatera arbetsorder", caption: "Teknikern uppdaterar arbetsordern med hjälp av Copilot i mobilen." },
  "po-attest-agent": { url: imgPoApprove.url, alt: "Lista med tidsposter som Approvals Agent har granskat", caption: "Agenten klassar tidsposter, du godkänner eller avvisar." },
};
for (const e of ALL_AI_EXAMPLES) {
  const img = MS_IMAGES[e.slug];
  if (img) Object.assign(e, { imageUrl: img.url, imageAlt: img.alt, imageCaption: img.caption, imageSource: "Microsoft Learn", imageSourceUrl: e.sourceUrl });
}

/** Publicerade exempel: endast verifierade mot produktkälla. */
export const PUBLIC_STATUSES: EditorialStatus[] = ["VERIFIED", "PUBLISHED", "UPDATE_NEEDED"];
export const AI_EXAMPLES: AiExample[] = ALL_AI_EXAMPLES.filter((e) => PUBLIC_STATUSES.includes(e.status) && !!e.sourceUrl && !!e.lastVerified);

/** Intern förvaltning: exempel som behöver granskas (datum passerat, saknat datum eller markerade). */
export function getReviewQueue(today = new Date().toISOString().slice(0, 10)) {
  return ALL_AI_EXAMPLES.flatMap((e) => {
    const reasons: string[] = [];
    if (e.status === "UPDATE_NEEDED") reasons.push(e.updateReason ?? "Markerad för uppdatering");
    if (PUBLIC_STATUSES.includes(e.status)) {
      if (!e.lastVerified) reasons.push("Saknar verifieringsdatum");
      if (e.nextReviewDate && e.nextReviewDate <= today) reasons.push(`Granskning förfallen (${e.nextReviewDate})`);
      if (!e.sourceUrl) reasons.push("Saknar källa");
    }
    return reasons.length ? [{ slug: e.slug, title: e.title, status: e.status, reasons }] : [];
  });
}

export const getExampleBySlug = (slug: string) => AI_EXAMPLES.find((e) => e.slug === slug);
export const getExamplesForApplication = (app: AiApplication) => AI_EXAMPLES.filter((e) => e.application === app);
export const getApplication = (key: AiApplication) => AI_APPLICATIONS.find((a) => a.key === key)!;
export const getCategory = (key: AiCategory) => AI_CATEGORIES.find((c) => c.key === key)!;

export function filterExamples(opts: { categories?: AiCategory[]; applications?: AiApplication[]; roles?: AiRole[]; aiTypes?: AiType[] }) {
  return AI_EXAMPLES.filter(
    (e) =>
      (!opts.categories?.length || opts.categories.includes(e.category)) &&
      (!opts.applications?.length || opts.applications.includes(e.application)) &&
      (!opts.roles?.length || e.role.some((r) => opts.roles!.includes(r))) &&
      (!opts.aiTypes?.length || opts.aiTypes.includes(e.aiType)),
  );
}

export function getRelatedExamples(ex: AiExample, max = 3): AiExample[] {
  // Progression: redaktionella kopplingar, sedan nästa arbetsmoment i samma app (helst samma roll), sedan samma app, sedan samma roll.
  const out: AiExample[] = [];
  const add = (list: AiExample[]) => { for (const e of list) if (out.length < max && e.slug !== ex.slug && !out.includes(e)) out.push(e); };
  const lvl = (e: AiExample) => AI_CATEGORIES.findIndex((c) => c.key === e.category);
  const me = lvl(ex);
  const shares = (e: AiExample) => e.role.some((r) => ex.role.includes(r));
  const sameApp = AI_EXAMPLES.filter((e) => e.application === ex.application);
  const byStep = (list: AiExample[]) => [...list].sort((a, b) => (Number(shares(b)) - Number(shares(a))) || (lvl(a) - lvl(b)) || a.slug.localeCompare(b.slug));
  add((ex.relatedExamples ?? []).map(getExampleBySlug).filter(Boolean) as AiExample[]);
  add(byStep(sameApp.filter((e) => lvl(e) > me)));
  add(byStep(sameApp));
  add(byStep(AI_EXAMPLES.filter(shares)));
  return out;
}

/** Produktlänkens text, med fullständigt produktnamn. */
export const productCtaLabel = (app: AiApplication) =>
  app === "bc" ? "Läs mer om Business Central" : `Läs mer om ${D} ${getApplication(app).label.replace(`${D} `, "")}`;
