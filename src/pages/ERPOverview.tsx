import erpSymbol from "@/assets/affarssystem-symbol.webp.asset.json";
import SecondOpinionNudge from "@/components/SecondOpinionNudge";
import KeyTakeaways from "@/components/guide/KeyTakeaways";
import ContinueEvaluation from "@/components/ContinueEvaluation";
import GuidePartnerPicks from "@/components/guide/GuidePartnerPicks";
import SourcesAndMethod from "@/components/SourcesAndMethod";
import FitModel from "@/components/FitModel";
import EditorialAssessment from "@/components/EditorialAssessment";
import ContextualCta from "@/components/ContextualCta";
import ProductHero from "@/components/ProductHero";
import { scrollToAnchorWhenReady } from "@/lib/anchorScroll";
import { safeDecode } from "@/lib/safeDecode";
import FunnelCTA from "@/components/FunnelCTA";
import PageOfferBanner from "@/components/PageOfferBanner";
import RelatedPages, { erpRelatedPages } from "@/components/RelatedPages";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import Navbar from "@/components/Navbar";
import AdvisoryOffer from "@/components/advisory/AdvisoryOffer";
import ShortAnswer from "@/components/ShortAnswer";
import Footer from "@/components/Footer";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ClipboardList,
  CheckCircle2,
  AlertTriangle,
  Lightbulb,
  Coins,
  Clock,
  Users,
} from "lucide-react";
import { useEffect } from "react";
import LeadCTA from "@/components/LeadCTA";
import IndustryComparisonWidget from "@/components/IndustryComparisonWidget";
import SEOHead from "@/components/SEOHead";
import { ServiceSchema, BreadcrumbSchema, FAQSchema } from "@/components/StructuredData";
import { resolvePriceTokens } from "@/lib/productPriceFormat";

// Breadcrumb items
const erpBreadcrumbs = [
 { name: "Hem", url: "https://d365.se" },
 { name: "Affärssystem (ERP)", url: "https://d365.se/affarssystem/" },
];


const honestFacts = [
  { icon: Coins, title: "Licenspriset är inte totalkostnaden", body: "Räkna med 3–5x licenskostnaden för implementation första året, och 15–25 % av licensen i löpande förvaltning per år." },
  { icon: Clock, title: "Tiden går till data och processer", body: "60–70 % av projekttiden går till datatvätt, processdefinition och tester. Själva systemkonfigurationen är minoriteten." },
  { icon: Users, title: "Partnervalet slår produktvalet", body: "Samma Business Central kan upplevas helt olika beroende på partner. Branscherfarenhet och referenser är viktigare än timpris." },
  { icon: AlertTriangle, title: "Anpassningar kostar för evigt", body: "Varje specialanpassning måste underhållas vid varje uppgradering. Anpassa bara där det ger äkta konkurrensfördel." },
  { icon: Lightbulb, title: "Standard slår skräddarsytt", body: "Microsoft uppgraderar BC och F&SCM löpande. Den som följer standard får ny funktionalitet gratis. Den som anpassat får teknisk skuld." },
  { icon: CheckCircle2, title: "Börja med en behovsanalys", body: "En behovsanalys utan säljincitament tar några timmar och sparar ofta hundratusentals kronor i felval senare." },
];


// ERP FAQs for schema – priser hämtas från product_prices via resolvePriceTokens
const erpFaqsRaw = [
 {
 question: "Vad står ERP för?",
 answer: "ERP står för Enterprise Resource Planning, på svenska affärssystem eller verksamhetssystem. Begreppet betyder att företagets resurser – ekonomi, lager, inköp, försäljning, produktion och personal – planeras och följs upp i ett och samma system med en gemensam databas."
 },
 {
 question: "Vad är ett ERP-system?",
 answer: "Ett ERP-system är den programvara som håller ihop företagets kärnprocesser i en gemensam databas: kundorder, inköp, lagersaldon, tillverkning, projekt och redovisning uppdateras i samma flöde. Microsofts ERP-system heter Dynamics 365 Business Central (mindre och medelstora bolag) samt Dynamics 365 Finance & Supply Chain Management (större koncerner)."
 },
 {
 question: "Vad är skillnaden mellan ERP och affärssystem?",
 answer: "Ingen – det är samma sak. ERP är den engelska förkortningen (Enterprise Resource Planning) och affärssystem är den svenska termen. I svenska upphandlingar används orden omväxlande. Skillnaden du behöver bry dig om är i stället mellan ett ekonomisystem (bokföring och fakturering) och ett fullt affärssystem som även täcker lager, produktion, projekt och service."
 },
 {
 question: "Hur väljer man affärssystem?",
 answer: "I fyra steg: 1) Kartlägg dina processer och vilka av dem som verkligen skiljer dig från konkurrenterna. 2) Skriv en kravspecifikation där kraven är rangordnade – måste, bör, trevligt. 3) Utvärdera 2–3 system mot kraven med demo på din egen data, inte på leverantörens standardexempel. 4) Utvärdera partnern lika hårt som systemet: branscherfarenhet, teamstorlek, förvaltningsmodell och referenser du får ringa upp. På d365.se kan du göra en kostnadsfri behovsanalys och sedan jämföra partners utan att bli kontaktad av säljare i onödan."
 },
 {
 question: "Vilket affärssystem är bäst?",
 answer: "Det finns inget affärssystem som är bäst för alla – frågan är vilket som passar din processprofil, storlek och bransch. Villkoren avgör: har du 5–300 användare och behöver ekonomi, lager, projekt och enklare tillverkning är Business Central oftast rätt nivå. Har du flera juridiska enheter, global supply chain och avancerad tillverkning är Finance & Supply Chain Management rätt nivå. Har du huvudsakligen bokföring och fakturering räcker ofta ett ekonomisystem. Vi rankar inte leverantörer generellt, eftersom ett sådant påstående inte går att belägga."
 },
 {
 question: "Vad ska ett affärssystem innehålla?",
 answer: "Grundmodulerna är redovisning och reskontror, kund- och leverantörshantering, order och fakturering, lager och inköp samt rapportering. Beroende på verksamhet tillkommer produktion (MRP och kapacitetsplanering), projektredovisning, service och fältservice, e-handelsintegration, EDI och e-faktura samt behörighets- och attestflöden. Ta också med tekniska krav: integration mot befintliga system, dataexport, spårbarhet och stöd för svenska regelverk."
 },
 {
 question: "Vad kostar ett affärssystem?",
 answer: "Kostnaden består av tre delar: licens per användare och månad, ett engångspris för implementering och en löpande förvaltningskostnad. För Microsofts ERP är licensen {{price:bc-essentials:short}} för Business Central Essentials, {{price:bc-premium:short}} för Premium och ca {{price:finance:short}} för Dynamics 365 Finance. Paketerade snabbstarter för Business Central finns från 50 000 kr. Ett traditionellt Business Central-projekt räknat på 1 490 kr per timme (8 timmar per konsultdag) ligger på ca 180 000–475 000 kr (litet), 475 000 kr–1,2 MSEK (medelstort) och 1,2–3,0 MSEK (stort). Branschen påverkar mycket: enklare tjänsteföretag ligger lägst och tillverkande industri högst. Ett Finance & Supply Chain Management (F&O)-projekt ligger typiskt på 2–6 MSEK (litet), 6–15 MSEK (medelstort) eller från 15 MSEK (stort). Räkna dessutom med 15–25 % av projektkostnaden per år för förvaltning och vidareutveckling."
 },
 {
 question: "Vilket ERP-system passar för entreprenadföretag?",
 answer: "Entreprenad- och byggföretag behöver projektredovisning med successiv vinstavräkning, ÄTA-hantering, tidrapportering per projekt, maskin- och materialhantering samt uppföljning per arbetsorder. Business Central täcker detta med projektmodulen och ett branschtillägg – i Sverige används bland annat lösningar byggda på Business Central för bygg och installation. Större entreprenadkoncerner med många juridiska enheter hamnar oftare i Finance & Supply Chain Management. Vilket som passar dig avgörs av antal samtidiga projekt, hur mycket egen produktion du har och om du behöver konsolidera flera bolag."
 },
 {
 question: "Vilket ERP system passar bäst i Sverige – jämförelse Business Central vs Finance & Supply Chain Management (F&O)?",
 answer: "ERP system jämförelse Sverige: Business Central är bäst för företag med 5–300 användare och omsättning under 1–2 miljarder – det täcker ekonomi, lager, försäljning och produktion i ett kostnadseffektivt molnsystem. Dynamics 365 Finance & Supply Chain Management (F&SCM) passar stora internationella koncerner med komplexa regulatoriska krav, multinationell ekonomistyrning och avancerad supply chain. Huvudskillnad: BC kostar {{price:bc-essentials:short}} vs F&SCM ca {{price:finance:short}} per användare."
 },
 {
 question: "Vad kostar Microsoft ERP system i Sverige?",
 answer: "Microsoft ERP pris Sverige: Business Central Essentials {{price:bc-essentials:short}}, Business Central Premium {{price:bc-premium:short}}, Dynamics 365 Finance ca {{price:finance:short}} och Supply Chain Management ca {{price:supply-chain-management:short}}. Implementeringskostnaden varierar: Business Central snabbstart från 50 000 kr och traditionella projekt från ca 180 000 kr (stora projekt 1,2–3,0 MSEK), F&SCM-projekt från 2 MSEK (litet 2–6 MSEK, medelstort 6–15 MSEK, stort 15+ MSEK). Välj rätt licens utifrån antal användare och funktionsbehov."
 },
 {
 question: "Vad är skillnaden mellan Business Central och Finance & Supply Chain Management (F&O)?",
 answer: "Business Central är designat för SMB (5–300 användare) och täcker ekonomi, lager, försäljning och produktion (Premium). Finance & Supply Chain Management riktar sig till enterprise med krav på global juridisk struktur, avancerat MRP/MPS, WMS och komplexa internprissättningsregler. Business Central är snabbare att implementera (3–6 mån vs 9–18 mån) och har lägre total ägandekostnad för de flesta medelstora företag."
 },
 {
 question: "Hur lång tid tar ERP implementation i Sverige med Dynamics 365?",
 answer: "ERP implementation Sverige: Business Central tar typiskt 3–6 månader. Dynamics 365 Finance & Supply Chain Management kräver normalt 9–18 månader. Tidsåtgången beror på komplexitet, antal anpassningar och hur väl förberedda processer och data är. Microsoft-certifierade partners arbetar enligt Success by Design-metodik för att säkra projektleveransen."
 },
 {
 question: "Vilket affärssystem passar mitt företag bäst?",
 answer: "Välj Business Central om: du har 5–300 användare, omsättning under 1–2 miljarder, behov av ett komplett men lätthanterligt system. Välj Finance & Supply Chain Management (F&O) om: du är en global koncern med flera juridiska entiteter, komplexa regulatoriska krav, avancerad tillverkning med MRP/MPS eller global supply chain. En behovsanalys innan du pratar med leverantörer hjälper dig välja rätt, utan säljpåverkan."
 },
 {
 question: "Hur byter och upphandlar man ett molnbaserat affärssystem?",
 answer: "Börja med en egen behovsanalys och en rangordnad kravspecifikation, så att alla leverantörer svarar på samma underlag. Ta in offerter från två till tre partners och jämför totalkostnad över tre till fem år, inte bara licens och projektpris. Planera tidigt för datamigrering, integrationer och avveckling av det gamla systemet, och reglera förvaltning, uppsägning och tillgång till er data i avtalet. Offentliga organisationer följer dessutom LOU.",
 link: { text: "Läs upphandlingsguiden för affärssystem", to: "/upphandlingsguiden/" },
 },
 {
 question: "Vad är ett affärssystem?",
 answer: "Ett affärssystem (ERP – Enterprise Resource Planning) är ett samlat verksamhetssystem som hanterar ekonomi, lager, inköp, försäljning, produktion och ofta även projekt och service i en gemensam databas. Syftet är att ersätta öar av Excel och fristående system med en enda källa till sanning så att hela företaget arbetar mot samma siffror i realtid."
 },
 {
 question: "Vilka är de vanligaste misstagen vid val av affärssystem?",
 answer: "1) Att låta licenspris styra mer än totalkostnad och processpassning. 2) Att hoppa över en egen behovsanalys och köpa det partnern råkar sälja mest av. 3) Att underskatta tiden för datatvätt och integration. 4) Att inte involvera nyckelanvändare tidigt. 5) Att välja partner enbart på pris istället för branscherfarenhet och referenser."
 },
 {
 question: "Behöver vi en Microsoft-partner för att implementera Dynamics 365 ERP?",
 answer: "Ja, alla Dynamics 365 ERP-implementeringar görs via Microsoft-certifierade partners (Solutions Partner for Business Applications). Valet av rätt partner är lika viktigt som valet av system – en erfaren partner med branschkännedom kan halvera implementationstiden. På d365.se kan du jämföra och filtrera certifierade ERP-partners baserat på din bransch och geografi kostnadsfritt."
 },
 {
 question: "Kan Microsoft Dynamics 365 ERP integreras med befintliga system?",
 answer: "Ja, Dynamics 365 ERP integreras via REST API:er, Microsoft Power Platform (Power Automate) och ett rikt ekosystem av färdiga kopplings-appar mot vanliga system som Shopify, Magento, EDI-lösningar, lönesystem och branschspecifika applikationer. Business Central har inbyggd Shopify-integration. F&SCM har djupare enterprise-integrationsmöjligheter via Azure Integration Services."
 },
] as { question: string; answer: string; link?: { text: string; to: string } }[];
const erpFaqs = erpFaqsRaw.map((f) => ({ ...f, answer: resolvePriceTokens(f.answer) }));

import BusinessCentralIcon from "@/assets/icons/BusinessCentral-new.webp";
import FinanceIcon from "@/assets/icons/Finance.svg";
import SupplyChainIcon from "@/assets/icons/SupplyChain.svg";
import EditorialSource from "@/components/EditorialSource";
import AdvisorCtaCard from "@/components/advisory/AdvisorCtaCard";
import AktuelltContextSection from "@/components/aktuellt/AktuelltContextSection";

const ERPOverview = () => {
 useEffect(() => {
 if (window.location.hash) {
 return scrollToAnchorWhenReady(safeDecode(window.location.hash.replace("#", "")));
 } else {
 window.scrollTo(0, 0);
 }
 }, []);

 return (
 <div className="min-h-screen">
  <SEOHead 
 title="Köpguide: Välja & byta affärssystem för medelstora företag | d365.se"
 titleMaxLength={70}
 description="Guide för dig som ska välja eller byta affärssystem: jämförelser, checklista för kravspecifikation och hur du väljer rätt lösning i Microsoft Dynamics 365."
 canonicalPath="/affarssystem"
 keywords="affärssystem, erp, erp system, erp system sverige, vad är ett affärssystem, affärssystem sverige, affärssystem jämförelse, affärssystem pris, välja affärssystem, microsoft erp, dynamics 365 erp, business central vs finance scm, dynamics 365 finance supply chain, microsoft affärssystem"
 ogImage="https://d365.se/og-erp.png"
 ogImageAlt="Affärssystem och ERP – köpguide på d365.se"
 />
 <ServiceSchema 
 name="Affärssystem & Microsoft Dynamics 365 ERP – köparsidig guide"
 description="Köparsidig guide och jämförelse av affärssystem i Sverige med fokus på Microsoft Dynamics 365: Business Central för mindre och medelstora företag, Finance & Supply Chain Management för stora organisationer. Vi står på köparens sida när du väljer Microsoft Dynamics 365-partner."
 />
 <FAQSchema faqs={erpFaqs} />
 <BreadcrumbSchema items={erpBreadcrumbs} />
 <Navbar />
 <main>
 
 {/* Header */}
 <ProductHero
 symbol={erpSymbol.url}
 eyebrow="Pelarsida · Guide inför systemvalet"
 title="Välja och byta affärssystem – komplett köpguide för medelstora företag"
 subhead="Att byta eller uppgradera affärssystem är en stor strategisk investering. Här går vi igenom vad ett modernt affärssystem innebär, när det är dags att byta, hur ni väljer rätt lösning och vad som skiljer standardlösningar från skräddarsydda plattformar."
 primary={{ label: "Gör en kostnadsfri behovsanalys", to: "/ERPbehovsanalys/", icon: ClipboardList }}
 secondary={{ label: "Jämför Business Central vs Finance & Supply Chain Management (F&O)", href: "#comparison" }}
  />
   <section className="py-8 sm:py-12 bg-background">
 <div className="container mx-auto max-w-6xl px-4 sm:px-6">
 <div className="max-w-5xl">
 {/* Kort svar */}
 <p className="text-lg text-muted-foreground mb-4">
 Ett affärssystem (ERP – Enterprise Resource Planning) är ett samlat verksamhetssystem som hanterar
 ekonomi, lager, inköp, försäljning, produktion och ofta även projekt och service i en gemensam
 databas. Syftet är enkelt: en sanning för hela företaget i stället för Excel-ark som inte stämmer
 överens med varandra.
 </p>
 <p className="text-lg text-muted-foreground mb-4">
 Från traditionellt affärssystem till en modern affärsplattform: Microsoft{"\u00A0"}Dynamics{"\u00A0"}365 knyter ihop ekonomi, logistik, sälj och AI i ett och samma ekosystem. Läs mer i <Link to="/vad-ar-dynamics-365/" className="text-primary font-medium hover:underline">Vad är Microsoft{"\u00A0"}Dynamics{"\u00A0"}365?</Link>
 </p>
 <p className="text-lg text-muted-foreground mb-4">
 I praktiken är affärssystemet den ryggrad som styr hur ordrar, fakturor, lagersaldon, inköp och
 redovisning hänger ihop. När en säljare lägger en order ska den synas på lagret, i ekonomin och i
 rapporterna – utan dubbelregistrering. Det är där värdet uppstår, och det är också där de flesta
 ERP-projekt misslyckas: när processerna inte är genomtänkta innan systemet införs.
 </p>
 <p className="text-lg text-muted-foreground">
 Microsoft erbjuder två affärssystem inom Dynamics 365-familjen:&nbsp;
 <Link to="/businesscentral/" className="text-primary font-medium hover:underline">Business Central ERP</Link> för mindre och medelstora bolag, och&nbsp;
 <Link to="/finance-supply-chain/" className="text-primary font-medium hover:underline">Finance &amp; Supply Chain Management</Link> för stora, internationella organisationer. Jämförelsen längre ned visar var skillnaderna får praktisk betydelse – i ekonomi, supply chain, internationell drift och i hur mycket som kan konfigureras kontra utvecklas. Se även <Link to="/businesscentral/" className="text-primary font-medium hover:underline">Business Central pris</Link> för aktuella licensintervall och implementationskostnader.
 </p>
 </div>
 </div>
 </section>
  <div className="container mx-auto max-w-6xl px-4 sm:px-6"><div className="max-w-5xl">
  <KeyTakeaways
   partnersAnchor="guide-partners"
   items={[
    "Ett affärssystem samlar ekonomi, inköp, order, lager, projekt och produktion i en gemensam databas.",
    "Business Central passar ofta mindre och medelstora bolag med standardnära processer.",
    "Finance & Supply Chain Management passar större, internationella organisationer med koncernstruktur eller avancerad supply chain.",
    "Jämför totalkostnad över tid och partnerns erfarenhet av er bransch, inte bara licenspriset.",
   ]}
  />
  </div></div>
  <EditorialAssessment assessment="erp" />

  <div className="container mx-auto max-w-6xl px-4 sm:px-6 py-6">
   <AdvisoryOffer
    variant="inline"
    placement="next_step_help"
    pageType="affarssystem"
    cta="Boka 20 min rådgivning"
    heading="Osäker på vilket system som passar er?"
    text="Boka 20 minuter med Thomas Laine. Ni får en neutral genomgång av er situation, ungefärlig budget och vilka partners som brukar passa, innan ni pratar med någon leverantör."
   />
  </div>

  <section id="kopguide-affarssystem" className="scroll-mt-24 py-8 sm:py-12 bg-background">
   <div className="container mx-auto max-w-6xl px-4 sm:px-6">
    <div className="max-w-5xl space-y-5">
     <h2 id="modernt-affarssystem" className="scroll-mt-24 text-2xl sm:text-3xl font-bold text-foreground">Vad är ett modernt affärssystem, och vad ska det innehålla?</h2>
     <p className="text-muted-foreground">Många företag börjar med ett renodlat ekonomisystem för bokföring och fakturering. När verksamheten växer behövs ett komplett affärssystem (ERP) som samlar fler processer i en gemensam databas:</p>
     <ul className="space-y-3 text-muted-foreground">
      <li><strong className="text-foreground">Ekonomi och koncernredovisning:</strong> Automatiserad fakturahantering, anläggningsregister, flerbolagshantering och valutor.</li>
      <li><strong className="text-foreground">Lager, inköp och logistik:</strong> Realtidssaldon, automatiserade beställningspunkter och spårbarhet.</li>
      <li><strong className="text-foreground">Order, sälj och kundservice:</strong> Integrerat flöde från offert till leverans och faktura.</li>
      <li><strong className="text-foreground">Projektredovisning:</strong> Tidrapportering, resursplanering och löpande projektuppföljning.</li>
     </ul>
     <p className="text-muted-foreground">För de flesta företag är ett standardiserat affärssystem i molnet (SaaS) det mest användarvänliga och kostnadseffektiva valet. Moderna molnsystem uppdateras löpande, har öppna API:er och minskar behovet av kostsamma specialanpassningar.</p>

     <h2 className="text-2xl sm:text-3xl font-bold text-foreground pt-6">När är det dags att byta affärssystem? Fem tydliga tecken</h2>
     <ol className="space-y-3 text-muted-foreground list-decimal pl-5">
      <li><strong className="text-foreground">Excel är limmet mellan era system:</strong> Information exporteras och importeras manuellt mellan olika verktyg.</li>
      <li><strong className="text-foreground">Ingen realtidsinsyn:</strong> Ledningen får siffrorna först veckor efter månadsslut.</li>
      <li><strong className="text-foreground">Det nuvarande systemet är en återvändsgränd:</strong> Leverantören har slutat utveckla systemet eller saknar moderna molnfunktioner.</li>
      <li><strong className="text-foreground">Hög personberoende sårbarhet:</strong> Bara ett fåtal nyckelpersoner förstår hur integrationer och rutiner hänger ihop.</li>
      <li><strong className="text-foreground">Systemet hämmar tillväxten:</strong> Det är svårt att starta nya dotterbolag, hantera nya valutor eller expandera internationellt.</li>
     </ol>

     <h2 className="text-2xl sm:text-3xl font-bold text-foreground pt-6">Affärssystem för medelstora företag i Sverige: Business Central eller Finance &amp; Supply Chain?</h2>
     <p className="text-muted-foreground">Inom Microsoft&nbsp;Dynamics&nbsp;365 finns två huvudsakliga affärssystem. Valet styrs av processernas komplexitet, inte bara av företagets storlek.</p>
     <ul className="space-y-4 text-muted-foreground">
      <li><strong className="text-foreground">Microsoft&nbsp;Dynamics&nbsp;365 Business&nbsp;Central:</strong> För små och medelstora företag som behöver ett komplett affärssystem för ekonomi, lager, handel och projekt. <Link to="/businesscentral/" className="text-primary font-medium hover:underline">Läs mer om Business Central</Link>.</li>
      <li><strong className="text-foreground">Microsoft&nbsp;Dynamics&nbsp;365 Finance &amp; Supply Chain Management:</strong> För större koncerner och multinationella bolag med komplex tillverkning, avancerad global logistik eller långtgående processkrav. <Link to="/finance-supply-chain/" className="text-primary font-medium hover:underline">Läs mer om Finance &amp; Supply Chain Management</Link>.</li>
     </ul>

     <h2 className="text-2xl sm:text-3xl font-bold text-foreground pt-6">Hur väljer man rätt affärssystem? Checklista i fyra steg</h2>
     <ol className="space-y-4 text-muted-foreground list-decimal pl-5">
      <li><strong className="text-foreground">Fokusera på processer framför funktionslistor:</strong> Kartlägg var era verkliga flaskhalsar finns i stället för att skriva en hundrasidig önskelista.</li>
      <li><strong className="text-foreground">Välj standard i första hand:</strong> Sikta på att 80–90&nbsp;% av behoven täcks av standardfunktioner och certifierade appar.</li>
      <li><strong className="text-foreground">Räkna på totalkostnaden (TCO):</strong> Licenser är bara en del. Räkna in implementation, utbildning, integrationer och löpande förvaltning.</li>
      <li><strong className="text-foreground">Välj partner med omsorg:</strong> Branscherfarenhet, referenser och samarbetsmodell är avgörande. <Link to="/valjdynamics365partner/" className="text-primary font-medium hover:underline">Läs guiden om att välja Dynamics&nbsp;365-partner</Link>.</li>
     </ol>
     <p className="text-muted-foreground">Ta fram ett gemensamt underlag med <Link to="/kravspecifikation/" className="text-primary font-medium hover:underline">kravspecifikationsverktyget</Link> och läs guiden om <Link to="/guider/kravspecifikation-affarssystem/" className="text-primary font-medium hover:underline">kravspecifikation för affärssystem</Link>. Vid byte från ett äldre system ska ni också planera för datamigrering, användartester, utbildning och en tydlig go-live-period.</p>

     <h2 className="text-2xl sm:text-3xl font-bold text-foreground pt-6">Översikt: Affärssystem på den svenska marknaden</h2>
     <p className="text-muted-foreground">När svenska företag utvärderar affärssystem jämförs Microsoft&nbsp;Dynamics&nbsp;365 ofta med lösningar i olika storleks- och komplexitetsklasser:</p>
     <ul className="space-y-3 text-muted-foreground">
      <li><strong className="text-foreground">Mindre ekonomisystem:</strong> Fortnox, Visma eEkonomi och Björn Lundén kan passa mindre bolag med enklare behov.</li>
      <li><strong className="text-foreground">System för medelstora företag:</strong> Visma Administration, Jeeves och Monitor används i olika svenska branscher, där Monitor är särskilt etablerat inom tillverkning.</li>
      <li><strong className="text-foreground">Globala molnsystem:</strong> NetSuite och SAP S/4HANA Cloud utvärderas ofta av internationella verksamheter.</li>
     </ul>
     <p className="text-muted-foreground">En styrka med Microsoft&nbsp;Dynamics&nbsp;365 är ekosystemet med integrationer till Microsoft 365, Teams, Power BI, Power Platform och Copilot. Jämför ändå hela lösningen, totalkostnaden och partnerns leverans utifrån era egna processer.</p>
    </div>
   </div>
  </section>
  <AdvisorCtaCard
   id="affarssystem-radgivning"
   heading="Står ni inför att välja eller byta affärssystem?"
   text="Att upphandla affärssystem är ett stort beslut med många fallgropar. Thomas Laine hjälper er att prioritera behoven, sålla bland leverantörerna och formulera rätt krav. Samtalet är kostnadsfritt och förutsättningslöst, och ingen partner deltar."
   bookingLabel="Boka 20 min med Thomas"
  />
 <FitModel model="erp" heading="Vad avgör valet?" />

  {/* Introduction Section */}
  <section id="comparison-intro" className="py-8 sm:py-12 md:py-16 bg-background scroll-mt-24">
  <div className="container mx-auto max-w-6xl px-4 sm:px-6">
  <div className="text-center">
  <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-foreground mb-6">
  Vilket ERP passar er verksamhet?
  </h2>
  <p className="text-lg text-muted-foreground mb-8">
  Båda systemen tillhör Dynamics 365-familjen, men de är konstruerade för olika typer av komplexitet. Nedanstående jämförelse visar var skillnaderna faktiskt får praktisk betydelse – i ekonomihantering, supply chain, internationell drift och i hur stor del av lösningen som behöver konfigureras kontra utvecklas.
  </p>

  {/* Industry Comparison Widget */}
  <div id="branschjamforelse" className="bg-card rounded p-6 sm:p-8 border border-border mb-8 scroll-mt-24">
  <h3 className="text-xl font-semibold text-foreground mb-2 text-center">Branschjämförelse: Business Central vs Finance & Supply Chain Management</h3>
  <p className="text-sm text-muted-foreground text-center mb-4">Välj din bransch, storlek och geografi för att få en skräddarsydd rekommendation</p>
  <p className="text-xs text-muted-foreground leading-relaxed mb-6 max-w-3xl mx-auto">
  <strong className="text-foreground">En viktig reservation:</strong> Det är svårt att ge en helt rättvisande bild enbart utifrån dessa parametrar. Verkligheten är mer nyanserad – processernas komplexitet, befintliga systemlandskap, interna resurser och långsiktig tillväxtstrategi spelar alla in. Dessutom finns det ett brett ekosystem av tilläggsapplikationer till båda produkterna som tillför significant funktionalitet. Det gäller i synnerhet Business Central, där Microsofts Marketplace-marknadsplats innehåller hundratals etablerade tilläggsappar som täcker branschspecifika behov, avancerad WMS, APS, BI och mycket mer. Aktivera "Inkludera etablerade tilläggsappar till BC" nedan för att se hur BC:s ekosystem täpper igen gapen mot F&SCM i det valda segmentet – och få en mer rättvisande helhetsbild.
  </p>
  <IndustryComparisonWidget />
  </div>

  <div className="bg-primary/10 rounded p-6 sm:p-8 border border-primary/20">
  <div className="flex items-center justify-center gap-2 mb-4">
  <ClipboardList className="h-6 w-6 text-primary" />
  <h3 className="text-xl font-semibold text-foreground">Osäker på valet?</h3>
  </div>
  <p className="text-muted-foreground mb-4">
  Gör vår kostnadsfria ERP-behovsanalys för att få en personlig rekommendation
  baserad på er verksamhet, storlek och specifika behov.
  </p>
  <Link to="/ERPbehovsanalys/">
  <Button className="bg-[hsl(var(--cta-orange))] hover:bg-[hsl(var(--cta-orange-hover))] text-white">
  Skapa en behovsanalys
  <ArrowRight className="ml-2 h-4 w-4" />
  </Button>
  </Link>
  </div>
  </div>
  </div>
  </section>

 {/* TAYA: Vad är ett affärssystem */}


 {/* TAYA: Ärliga fakta */}
 <section className="py-8 sm:py-12 bg-secondary/40">
 <div className="container mx-auto max-w-6xl px-4 sm:px-6">
 <div className="w-full">
 <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-foreground mb-3 text-center">
 Risker att tänka på vid ett ERP-införande
 </h2>
 <p className="text-center text-muted-foreground mb-10 max-w-2xl mx-auto">
 Vi tror på radikal transparens. Här är de sex sakerna som avgör om ett ERP-projekt blir lyckat
 eller en mardröm.
 </p>

 <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
 {honestFacts.map((item) => (
 <div key={item.title} className="bg-card border border-border rounded p-6">
 <div className="flex items-center gap-3 mb-3">
 <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
 <item.icon className="h-5 w-5 text-primary" />
 </div>
 <h3 className="font-semibold text-card-foreground">{item.title}</h3>
 </div>
 <p className="text-sm text-muted-foreground leading-relaxed">{item.body}</p>
 </div>
 ))}
 </div>
 </div>
 </div>
 </section>


 {/* Comparison Section */}
 <section id="comparison" className="py-8 sm:py-12 md:py-16 bg-secondary/50">
 <div className="container mx-auto max-w-6xl px-4 sm:px-6">
 <div className="w-full">
 <div className="text-center mb-12">
 <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-foreground mb-4">
 Jämförelse: Business Central och Finance & Supply Chain Management (F&O)
 </h2>
 <p className="text-lg text-muted-foreground">
 Två kraftfulla ERP-system – men för olika behov
 </p>
 </div>
 
 <div className="grid md:grid-cols-2 gap-8 [&>*]:min-w-0">
 {/* Business Central */}
 <div className="bg-card rounded-lg p-6 sm:p-8 border border-border ">
 <div className="flex items-center gap-3 mb-4">
 <img src={BusinessCentralIcon} alt="Business Central" className="h-10 w-10" />
 <h2 className="text-xl sm:text-2xl font-bold text-card-foreground">Dynamics&nbsp;365 Business Central</h2>
 </div>
 <p className="text-sm font-semibold uppercase tracking-wide text-primary mb-2">För små och medelstora företag</p>
 
 <p className="text-muted-foreground mb-6">
 Perfekt för mindre och medelstora företag som behöver ett komplett, 
 kraftfullt och användarvänligt affärssystem.
 </p>
  <p className="text-sm text-muted-foreground mb-4">Se <Link to="/businesscentral/" className="text-primary hover:underline font-medium">Business Central pris</Link> för licensnivåer och implementationsintervall.</p>
  <p className="text-sm text-muted-foreground mb-4">Fördjupning: <a href="https://businesscentral.se/kostnad" className="text-primary hover:underline font-medium">Se fullständig prisöversikt och licenskalkylator för Business&nbsp;Central på businesscentral.se/kostnad</a>.</p>
 
 <ul className="space-y-3 text-muted-foreground mb-6">
 <li className="flex items-start gap-2">
 <span className="text-xl">🏪</span>
 <span>Anpassat för mindre och medelstora företag</span>
 </li>
 <li className="flex items-start gap-2">
 <span className="text-xl">⚡</span>
 <span>Snabb implementation (vanligt med 3-6 månader)</span>
 </li>
 <li className="flex items-start gap-2">
 <span className="text-xl">💰</span>
 <span>Jämförelsevis låga licenskostnader och ofta väldigt bra TCO</span>
 </li>
 <li className="flex items-start gap-2">
 <span className="text-xl">🎯</span>
 <span>Enkel att använda och lära sig</span>
 </li>
 <li className="flex items-start gap-2">
 <span className="text-xl">📊</span>
 <span>Ekonomi, order, lager, inköp, tillverkning/montering, serviceorder och försäljning samlat i ett rollanpassat verksamhetssystem</span>
 </li>
 <li className="flex items-start gap-2">
 <span className="text-xl">🔌</span>
 <span>Rikt ekosystem av tillägg via Microsoft Marketplace med fler än 7.000 tilläggsappar</span>
 </li>
 </ul>
 
 <Link to="/businesscentral/">
 <Button variant="outline" className="w-full h-auto py-2.5 whitespace-normal text-center border-business-central text-business-central hover:bg-business-central hover:text-white">
 Business Central – priser, funktioner och partners
 <ArrowRight className="ml-2 h-4 w-4" />
 </Button>
 </Link>
 </div>

 {/* Finance & Supply Chain Management */}
 <div className="bg-card rounded-lg p-6 sm:p-8 border border-border ">
 <div className="flex items-center gap-3 mb-4">
 <img src={FinanceIcon} alt="Dynamics 365 Finance" className="h-10 w-10" />
 <img src={SupplyChainIcon} alt="Supply Chain" className="h-10 w-10" />
 <h2 className="text-xl sm:text-2xl font-bold text-card-foreground">Dynamics&nbsp;365 Finance &amp; Supply Chain Management</h2>
 </div>
 <p className="text-sm font-semibold uppercase tracking-wide text-primary mb-2">För större koncerner, komplex tillverkning och internationell handel</p>
 
 <p className="text-muted-foreground mb-6">
 Kraftfull lösning för större, internationella organisationer med 
 komplexa behov och höga krav.
 </p>
 
 <ul className="space-y-3 text-muted-foreground mb-6">
 <li className="flex items-start gap-2">
 <span className="text-xl">🏢</span>
 <span>Anpassat för större, internationella organisationer</span>
 </li>
 <li className="flex items-start gap-2">
 <span className="text-xl">🌍</span>
 <span>Enterprise‑skala från start: Flerbolag, flervaluta och flerspråk med inbyggd lokalisering och regelefterlevnad för global drift</span>
 </li>
 <li className="flex items-start gap-2">
 <span className="text-xl">📊</span>
 <span>Avancerad finansiell styrning och konsolidering</span>
 </li>
 <li className="flex items-start gap-2">
 <span className="text-xl">🔗</span>
 <span>Optimerad supply chain och AI-driven logistik</span>
 </li>
 <li className="flex items-start gap-2">
 <span className="text-xl">🌐</span>
 <span>Global skalbarhet och efterlevnad</span>
 </li>
 <li className="flex items-start gap-2">
 <span className="text-xl">🏭</span>
 <span>Flera branschspecifika applikationer inom bl.a. tillverkning och supply chain</span>
 </li>
 <li className="flex items-start gap-2">
 <span className="text-xl">🧩</span>
 <span>Djup integration med hela Microsoft-ekosystemet</span>
 </li>
 </ul>
 
 <Link to="/finance-supply-chain/">
 <Button variant="outline" className="w-full h-auto py-2.5 whitespace-normal text-center border-finance-supply text-finance-supply hover:bg-finance-supply hover:text-white">
 Läs mer om Finance & Supply Chain Management (F&O)
 <ArrowRight className="ml-2 h-4 w-4" />
 </Button>
 </Link>
 </div>
 </div>
 </div>
 </div>
 </section>


 {/* FAQ */}
 <section className="py-8 sm:py-12 bg-background">
 <div className="container mx-auto max-w-6xl px-4 sm:px-6">
 <div className="max-w-5xl">
 <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-foreground mb-8 text-center">
 Vanliga frågor om affärssystem
 </h2>
 <div className="space-y-4">
 {erpFaqs.map((f) => (
 <details key={f.question} className="group bg-card border border-border rounded p-5">
 <summary className="cursor-pointer font-semibold text-card-foreground list-none flex justify-between items-center gap-4">
 {f.question}
 <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-open:rotate-90 shrink-0" />
 </summary>
 <p className="mt-3 text-muted-foreground leading-relaxed">{f.answer}</p>
 {f.link && (
 <Link to={f.link.to} className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 hover:underline">
 {f.link.text}
 <ArrowRight className="h-4 w-4" aria-hidden="true" />
 </Link>
 )}
 </details>
 ))}
 </div>
 </div>
 </div>
 </section>

 {/* CTA Section */}
 <section className="py-8 sm:py-12 md:py-16 bg-background">

 <div className="container mx-auto max-w-6xl px-4 sm:px-6">
 <div className="max-w-3xl mx-auto text-center mb-12">
 <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-foreground mb-6">
 Så går du vidare med ert ERP-val
 </h2>
 <p className="text-lg text-muted-foreground mb-8">
 Vår ERP-behovsanalys tar bara några minuter och ger dig en 
 vägledning baserad på ditt företags specifika förutsättningar.
 </p>
 <Link to="/ERPbehovsanalys/">
  <Button 
  size="lg"
  className="bg-[hsl(var(--cta-orange))] hover:bg-[hsl(var(--cta-orange-hover))] text-white text-lg h-14 sm:h-16 rounded px-8"
  >
 <ClipboardList className="mr-2 h-5 w-5" />
 Starta ERP Behovsanalysen
 </Button>
 </Link>
 </div>
 
 {/* Premium Contact CTA Card */}
 <div className="max-w-xl mx-auto">
 <article className="relative rounded overflow-hidden ">
 {/* Gradient background */}
 <div className="absolute inset-0 bg-gradient-to-br from-[hsl(210_20%_12%)] via-[hsl(210_18%_16%)] to-[hsl(210_20%_12%)]" />
 <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-primary/30 via-transparent to-transparent" />
 <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,_var(--tw-gradient-stops))] from-accent/25 via-transparent to-transparent" />
 
 {/* Animated orb */}
 <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-bl from-primary/40 to-transparent rounded animate-pulse" />
 
 <div className="relative p-6 sm:p-8">
 <div className="flex items-start gap-4 mb-6">
 <div className="p-3 rounded bg-gradient-to-br from-primary to-accent shadow-primary/30">
 <span className="text-xl">✨</span>
 </div>
 <div>
 <h3 className="text-xl sm:text-2xl font-bold text-white mb-1">
 Vill du prata med oss direkt?
 </h3>
 <p className="text-white/70 text-sm sm:text-base">
 Låt oss hjälpa dig hitta rätt ERP-lösning och partner – helt kostnadsfritt.
 </p>
 </div>
 </div>
 
 {/* Filter context with glass effect */}
 <div className="mb-6 p-4 bg-white/10 rounded border border-white/20">
 <p className="text-xs font-bold text-white uppercase tracking-widest mb-3 flex items-center gap-2">
 <span className="w-1.5 h-1.5 rounded bg-cta-orange animate-pulse" />
 Produktområde
 </p>
 <div className="flex flex-wrap gap-2">
 <Badge className="bg-primary/40 text-white border-primary/50 py-1.5 px-3 ">
 ERP / Affärssystem
 </Badge>
 </div>
 </div>
 
 <LeadCTA 
 sourcePage="/affarssystem"
 variant="inline" 
 selectedProduct="ERP"
 />
 </div>
 </article>
 </div>
 </div>
 </section>

 <SecondOpinionNudge sourcePage="/affarssystem/" className="my-8" />
        <ContinueEvaluation path="/affarssystem/" />
 <AktuelltContextSection placement="affarssystem" heading="Aktuellt inom affärssystem" />
 <RelatedPages pages={erpRelatedPages} heading="Fördjupning om affärssystem, kostnader och partner" />
 <section className="py-8">
   <div className="container mx-auto px-4 max-w-6xl">
     <PageOfferBanner />
   </div>
 </section>
 
<GuidePartnerPicks
 heading="Verifierade partners för båda affärssystemen"
 intro="Lika många platser för Business Central och Finance & Supply Chain Management, så att ni kan jämföra specialister för det system som passar er."
 groups={[{ key: "bc", label: "Business Central", application: "Business Central", allHref: "/businesscentral/#partners" }, { key: "fsc", label: "Finance & Supply Chain", application: "Finance & SCM", allHref: "/finance-supply-chain/#partners" }]}
 pageSource="affarssystem"
/>
<ContextualCta source="next-step:erp" heading="Så går du vidare med ert ERP-val" text="Om ni är osäkra på vilket affärssystem som passar, börja med behovsanalysen. Vet ni redan, gå direkt till partnerlistan." primaryLabel="Få rekommenderad partnerlista" goal="erp" links={[{ label: "Gör behovsanalys för affärssystem", to: "/ERPbehovsanalys/" }, { label: "Jämför relevanta partners", to: "/jamfor-partners/" }, { label: "Se partners för tillverkning", to: "/branscher/tillverkning/" }]} />
<SourcesAndMethod />
      </main>
      <EditorialSource sourceType="Köpguide" />
 <Footer />
 </div>
 );
};

export default ERPOverview;
