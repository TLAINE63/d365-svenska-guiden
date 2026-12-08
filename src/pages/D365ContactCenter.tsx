import ProductExpansionPaths from "@/components/product/ProductExpansionPaths";
import { ProductPageBody } from "@/components/product/ProductSectionNav";
import { CONTACT_SECTIONS } from "@/components/product/productSectionNavItems";
import SystemvalHandoffNote from "@/components/SystemvalHandoffNote";
import ProductNextSteps from "@/components/product/ProductNextSteps";
import SourcesAndMethod from "@/components/SourcesAndMethod";
import EditorialAssessment from "@/components/EditorialAssessment";
import BuyerFitSection from "@/components/BuyerFitSection";
import ProductIsvSection from "@/components/ProductIsvSection";
import EditorialSource from "@/components/EditorialSource";
import ProductDeepDiveLink from "@/components/ProductDeepDiveLink";
import ProductHero from "@/components/ProductHero";
import RelatedPages, { contactCenterRelatedPages } from "@/components/RelatedPages";
import VideoCard from "@/components/VideoCard";
import PricingCard from "@/components/PricingCard";
import Navbar from "@/components/Navbar";
import AdvisorContactButtons from "@/components/advisory/AdvisorContactButtons";
import { Link } from "react-router-dom";
import ShortAnswer from "@/components/ShortAnswer";
import Footer from "@/components/Footer";
import ProductPartnerNewsSection from "@/components/ProductPartnerNewsSection";
import AktuelltContextSection from "@/components/aktuellt/AktuelltContextSection";
import ApplicationPartners from "@/components/ApplicationPartners";
import BuyerManual from "@/components/BuyerManual";
import CostBreakdown from "@/components/CostBreakdown";
import ComparisonQuickLinks from "@/components/ComparisonQuickLinks";
import { FileText } from "lucide-react";
import ContactCenterDecisionGuide, { trackContactJourney } from "@/components/product/ContactCenterDecisionGuide";
import { useEffect } from "react";
import ContactCenterIcon from "@/assets/icons/ContactCenter.svg";
import SEOHead from "@/components/SEOHead";
import { FAQSchema, ServiceSchema, BreadcrumbSchema } from "@/components/StructuredData";

// Breadcrumb items
const contactCenterBreadcrumbs = [
  { name: "Hem", url: "https://d365.se" },
  { name: "Kundservice", url: "https://d365.se/d365customerservice" },
  { name: "Dynamics 365 Contact Center", url: "https://d365.se/d365contactcenter" },
];
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

// Contact Center FAQs for schema
const contactCenterFaqs = [
  { question: "Vad kostar Dynamics 365 Contact Center?", answer: "Dynamics 365 Contact Center kostar från 1 051,40 kr per agent och månad (Microsofts officiella prislista). Priset inkluderar omnichannel-stöd, intelligent routing och AI-assistans. Implementationskostnaden varierar från 250 000 kr för grundläggande telefoni upp till 2 000 000 kr för en fullständig omnichannel-lösning med AI-botar." },
  { question: "Vad är skillnaden mellan Dynamics 365 Contact Center och Customer Service?", answer: "Dynamics 365 Contact Center är specifikt designat för högvolym-kontaktcenter med avancerade telefoni-funktioner (ACD, IVR), intelligent routing, virtuella agenter och real-time övervakning av agentprestanda. Customer Service fokuserar mer på ärendehantering och kunskapsdatabaser. De kan kombineras för en komplett lösning – Contact Center hanterar den inkommande kommunikationen, Customer Service hanterar ärendets livscykel." },
  { question: "Hur fungerar AI-drivna virtuella agenter i Contact Center?", answer: "Virtuella agenter i Contact Center använder Copilot AI och naturlig språkförståelse för att automatiskt hantera 30–60% av vanliga kundförfrågningar via chatt eller telefon. De kan svara på frågor, guida kunder genom processer och vid behov eskalera till mänskliga agenter med full konversationshistorik. Detta minskar väntetider, sänker kostnad per kontakt och frigör agenter för komplexa ärenden." },
  { question: "Vilka kanaler stöds i Dynamics 365 Contact Center?", answer: "Contact Center stöder alla viktiga kommunikationskanaler: telefon (inkommande och utgående med ACD/IVR), live-chatt på webbplats, e-post, SMS, sociala medier (Facebook Messenger, Twitter/X, WhatsApp) och Microsoft Teams. Alla kanaler samlas i ett enhetligt agentgränssnitt så att agenter kan hantera alla interaktioner från samma plats och kunder kan byta kanal utan att förlora kontext." },
  { question: "Hur fungerar intelligent routing i Contact Center?", answer: "Intelligent routing i Dynamics 365 Contact Center matchar automatiskt inkommande ärenden med rätt agent baserat på kompetens, tillgänglighet, kundhistorik, ärendets prioritet och SLA-krav. Copilot AI analyserar ärendets innehåll och rekommenderar den bäst lämpade agenten. Detta minskar genomsnittlig handläggningstid (AHT) och ökar first contact resolution." },
  { question: "Hur länge tar en Contact Center-implementation?", answer: "En grundläggande telefoni-implementation tar 2–3 månader. Med chatt och e-post 5–7 månader. En fullständig omnichannel-lösning med AI-botar och djupintegrationer tar 8–12 månader. Implementationstiden beror på antal agenter, antal kanaler, befintliga system att integrera med och specifika anpassningsbehov." },
  { question: "Dynamics 365 Contact Center vs Genesys/Avaya – vilket ska jag välja?", answer: "Dynamics 365 Contact Center är optimalt för organisationer som redan använder Microsoft 365 och Dynamics 365 CRM, då det ger djup inbyggd integration med Teams, Outlook och kunddata. Genesys är en stark konkurrent för mycket stora kontaktcenter med extremt avancerade routing-behov. Avaya passar organisationer med befintlig Avaya-infrastruktur. Dynamics 365 Contact Center utmärker sig på AI-integration, Microsoft-ekosystemet och lägre total ägandekostnad för Microsoftmiljöer." },
  { question: "Kan Dynamics 365 Contact Center integreras med befintliga system?", answer: "Ja, Contact Center integreras med Dynamics 365 Customer Service och Sales, Microsoft Teams, ERP-system via Power Automate, och externa system via öppna API:er. Det finns även färdiga kopplingar till populära CRM-system, e-handelssystem och ärendehanteringssystem. Integration med telefonibärare sker via Azure Communication Services eller befintliga SIP-trunkar." },
];

const D365ContactCenter = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const contactCenterPricing = [
    {
      title: "Contact Center",
      description: "Modern kontaktcenterlösning",
      price: "Från 1 051,40 kr",
      features: [
        "Omnichannel-stöd (telefon, chatt, e-post)",
        "AI-driven samtalsassistent",
        "Real-time analytics",
        "Intelligent routing",
        "Integration med Teams",
      ],
    },
  ];

  return (
    <div className="min-h-screen">
      <SEOHead 
        title="Dynamics 365 Contact Center – pris & partners"
        description="Dynamics 365 Contact Center: AI-drivet kontaktcenter för telefoni, chatt och e-post. Pris från 1 051 kr/agent/mån och svenska partners att jämföra."
        canonicalPath="/d365contactcenter"
        keywords="Dynamics 365 Contact Center pris, contact center Microsoft, omnichannel kontaktcenter, virtuella agenter AI, intelligent routing, Genesys alternativ, Avaya alternativ Microsoft, kontaktcenter system Sverige, Teams kontaktcenter, contact center molntjänst"
        ogImage="https://d365.se/og-contact-center.png"
        ogImageAlt="Dynamics 365 Contact Center – köpguide på d365.se"
      />
      <FAQSchema faqs={contactCenterFaqs} />
      <ServiceSchema 
        name="Microsoft Dynamics 365 Contact Center – Omnichannel & AI-kontaktcenter"
        description="Molnbaserat contact center med omnichannel-stöd (telefon, chatt, e-post, SMS, sociala medier), AI-drivna virtuella agenter och intelligent routing. Licenspris från 1 051 kr per agent och månad. Implementationstid 2–12 månader. Vi står på köparens sida när du väljer Microsoft Dynamics 365-partner."
      />
      <BreadcrumbSchema items={contactCenterBreadcrumbs} />
      <Navbar />
      <main>
      
      {/* Header */}
      <ProductHero
savePlan={{ ref: "contact-center", label: "Dynamics 365 Contact Center", url: "/d365contactcenter/" }}
        icon={ContactCenterIcon}
        eyebrow="Dynamics 365 Contact Center"
        title="Dynamics 365 Contact Center"
        titleAccent="Vilket stöd behöver ert kontaktcenter?"
        subhead="Microsofts AI-drivna kontaktcenter med Copilot. Börja med era kanaler, volymer och agenternas vardag. Bedöm om Contact Center passar eller om Customer Service räcker, ta fram krav och kostnadsbild och hitta partners med kontaktcentererfarenhet."
        primary={{ label: "Analysera vårt behov", to: "/d365contactcenter/matchningstest/", onClick: () => trackContactJourney("assess", "/d365contactcenter/matchningstest/", "hero") }}
        secondary={{ label: "Bygg vårt beslutsunderlag", href: "#contact-beslutsunderlag", icon: FileText }}
        tertiary={{ label: "Hitta rätt Contact Center-partner", href: "#partners" }}
      />
      <ProductPageBody items={CONTACT_SECTIONS}>
      <SystemvalHandoffNote page="cc" />
      <ContactCenterDecisionGuide />

      <ShortAnswer title="Vad är Microsoft Dynamics 365 Contact Center?">
        <p>
          Dynamics 365 Contact Center är Microsofts AI-drivna omnikanal-plattform för moderna kundservicecenter – en fristående lösning som kan användas ovanpå ett befintligt CRM (Salesforce, ServiceNow eller Dynamics 365) eller som en del av en samlad Microsoft-värld.
        </p>
        <p>
          Plattformen samlar röst, chatt, SMS, e-post, sociala medier, WhatsApp och digital självbetjäning i en enda agentupplevelse, med inbyggd telefoni via Azure Communication Services och avancerad IVR där kunden kan beskriva sitt ärende i klartext istället för att navigera knappval.
        </p>
        <p>
          Hela plattformen är byggd för AI: Copilot och autonoma serviceagenter besvarar enkla frågor självständigt, kvalificerar inkommande samtal, transkriberar och sammanfattar pågående konversationer i realtid, föreslår nästa-bästa-åtgärd och kunskapsartiklar för handläggaren, samt analyserar sentiment och eskalerar smidigt till människa när det behövs.
        </p>
        <p>
          Realtidsdashboards och historiska analyser ger driftansvariga full kontroll på SLA, bemanning, första-svarstid och kundnöjdhet, medan integration med Microsoft 365, Teams, Dataverse och Power Platform gör det enkelt att bygga skräddarsydda flöden och rapporter.
        </p>
        <p>
          Lösningen passar både rena callcenter och bredare kundserviceorganisationer som vill konsolidera kanaler, sänka samtalstider och låta AI ta hand om den enkla volymen – men design av röstflöden, kunskapsbas och integrationer avgör hur stort lyftet faktiskt blir.
        </p>
      </ShortAnswer>
      <BuyerFitSection fitKey="contact" />
      <EditorialAssessment assessment="contact" />
      <section id="val-av-kontaktcentersystem" className="py-8 sm:py-10 bg-background scroll-mt-24">
        <div className="container mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="text-2xl sm:text-3xl font-bold text-foreground mb-4">Val av kontaktcentersystem – krav och integrationer</h2>
          <div className="space-y-4 text-muted-foreground">
            <p>Börja kravställningen i kanalerna och volymerna: vilka kanaler ska hanteras (röst, chatt, e-post, sociala medier), hur många agenter arbetar samtidigt och vilka svarstider och SLA ni behöver följa.</p>
            <p>Integrationerna avgör ofta projektets storlek. Kartlägg kopplingen till ert CRM, befintlig telefoni och nummer, kunskapsbas, ärendesystem samt affärssystem (ERP) för order- och fakturafrågor. Bestäm också vilka frågor AI och Copilot ska få besvara själva och när ärendet ska lämnas över till en människa.</p>
            <p>Behöver ni hjälp att hitta en partner med erfarenhet av kontaktcenterprojekt? Använd <Link to="/valjdynamics365partner/" className="text-primary underline underline-offset-4">guiden för att välja <span className="whitespace-nowrap">Dynamics 365</span>-partner</Link>.</p>
          </div>
        </div>
      </section>
      <section className="py-8 bg-background">
        <div className="container mx-auto max-w-6xl px-4 sm:px-6">
          <div className="rounded-lg border border-border bg-card p-5 sm:p-6">
            <h3 className="text-lg font-semibold text-card-foreground mb-2">Planerar ni att modernisera ert kontaktcenter?</h3>
            <p className="text-sm text-muted-foreground mb-4">Boka 20 minuters kostnadsfri rådgivning med Thomas för en genomgång av era krav och alternativ. Ingen partner deltar i samtalet.</p>
            <AdvisorContactButtons />
          </div>
        </div>
      </section>


      {/* Video Section */}
      <section className="py-8 sm:py-12 md:py-16 bg-secondary/50">
        <div className="container mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-foreground mb-6 sm:mb-8 text-center">
              Se Dynamics 365 Contact Center i aktion
            </h2>
            <VideoCard
              title="Dynamics 365 Contact Center"
              description="Modern och innovativ kontaktcenterlösning med Omnichannel, AI och automation."
              videoId="MYl0lN5_-L8"
              uploadDate="2025-08-07"
            />
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-8 sm:py-12 md:py-16 bg-background">
        <div className="container mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-foreground mb-8 sm:mb-10 md:mb-12 text-center">
              Vanliga frågor om Dynamics 365 Contact Center
            </h2>
            
            <Accordion type="single" collapsible className="space-y-3 sm:space-y-4">
              <AccordionItem value="item-1" className="bg-card rounded-lg px-4 sm:px-6 border border-border ">
                <AccordionTrigger className="text-base sm:text-lg md:text-xl font-semibold text-card-foreground hover:no-underline py-4 sm:py-6">
                  ❓ Vad är skillnaden mellan Contact Center och Customer Service?
                </AccordionTrigger>
                <AccordionContent className="text-muted-foreground pb-6">
                  Dynamics 365 Contact Center är specifikt designat för högvolym-kontaktcenter med avancerade telefoni-funktioner, intelligent routing, virtuella agenter och real-time övervakning. Customer Service fokuserar mer på ärendehantering och kunskapsdatabaser. Contact Center kan användas tillsammans med Customer Service för en komplett lösning.
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="item-2" className="bg-card rounded-lg px-4 sm:px-6 border border-border ">
                <AccordionTrigger className="text-base sm:text-lg md:text-xl font-semibold text-card-foreground hover:no-underline py-4 sm:py-6">
                  ❓ Hur fungerar virtuella agenter?
                </AccordionTrigger>
                <AccordionContent className="text-muted-foreground pb-6">
                  Virtuella agenter i Contact Center använder AI och naturlig språkförståelse för att automatiskt hantera vanliga kundförfrågningar via chatt eller telefon. De kan svara på frågor, guida kunder genom processer och vid behov eskalera till mänskliga agenter med full konversationshistorik. Detta minskar väntetider och frigör agenter för mer komplexa ärenden.
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="item-3" className="bg-card rounded-lg px-4 sm:px-6 border border-border ">
                <AccordionTrigger className="text-base sm:text-lg md:text-xl font-semibold text-card-foreground hover:no-underline py-4 sm:py-6">
                  ❓ Vilka kanaler stöds?
                </AccordionTrigger>
                <AccordionContent className="text-muted-foreground pb-6">
                  Contact Center stöder telefon (inkommande och utgående), chatt, e-post, SMS, sociala medier (Facebook, Twitter) och Microsoft Teams. Alla kanaler samlas i ett enhetligt gränssnitt så att agenter kan hantera alla interaktioner från samma plats och kunder kan byta kanal utan att förlora kontext.
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="item-4" className="bg-card rounded-lg px-4 sm:px-6 border border-border ">
                <AccordionTrigger className="text-base sm:text-lg md:text-xl font-semibold text-card-foreground hover:no-underline py-4 sm:py-6">
                  ❓ Hur fungerar integration med Microsoft Teams?
                </AccordionTrigger>
                <AccordionContent className="text-muted-foreground pb-6">
                  Contact Center integreras djupt med Microsoft Teams, vilket gör det möjligt att hantera kundsamtal direkt i Teams-gränssnittet. Agenter kan enkelt konsultera kollegor eller experter via Teams under pågående kundsamtal, och övervakning och rapportering kan göras via Teams-kanaler.
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-8 sm:py-12 md:py-16 bg-secondary/50">
        <div className="container mx-auto max-w-6xl px-4 sm:px-6">
          <div className="text-center mb-12 sm:mb-16">
            <div className="flex justify-center items-center gap-3 mb-4">
              <img src={ContactCenterIcon} alt="Contact Center" className="h-12 w-12" />
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-foreground">
                Licenspriser
              </h2>
            </div>
            <p className="text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto">
              Priser per användare och månad
            </p>
          </div>
          <div className="max-w-2xl mx-auto">
            {contactCenterPricing.map((plan, index) => (
              <PricingCard key={index} {...plan} />
            ))}
          </div>
          <p className="text-sm italic text-muted-foreground text-center mt-8 max-w-4xl mx-auto">
            Observera: Priserna ovan är exempelpriser baserade på Microsofts offentliga prislista vid tidpunkten för sammanställningen. För exakta och aktuella priser, inklusive eventuella rabatter eller volymavtal, rekommenderas att en offert tas fram i samråd med en auktoriserad Microsoft-partner eller direkt via Microsoft.
          </p>
        </div>
      </section>

      {/* Implementation Section */}
      <section className="py-8 sm:py-12 md:py-16 bg-background">
        <div className="container mx-auto max-w-6xl px-4 sm:px-6">
          <div>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-foreground mb-6 sm:mb-8 text-center">
              Hur lång tid tar en implementation och vad ligger kostnaden på?
            </h2>
            <div className="bg-card rounded p-6 sm:p-8 border border-border ">
              <div className="grid md:grid-cols-2 gap-6 sm:gap-8">
                <div>
                  <h3 className="text-lg sm:text-xl font-semibold text-foreground mb-3">⏱️ Tidsåtgång</h3>
                  <p className="text-muted-foreground mb-4">
                    En typisk implementation av Contact Center tar <strong>3-6 månader</strong> beroende på kanaler och integrationer.
                  </p>
                  <ul className="space-y-2 text-muted-foreground">
                    <li>• <strong>Grundläggande telefoni:</strong> 2-3 månader</li>
                    <li>• <strong>Med chatt och e-post:</strong> 5-7 månader</li>
                    <li>• <strong>Full omnikanal med AI:</strong> 8-12 månader</li>
                  </ul>
                </div>
                <div>
                  <h3 className="text-lg sm:text-xl font-semibold text-foreground mb-3">💰 Kostnad</h3>
                  <p className="text-muted-foreground mb-4">
                    Implementationskostnaden beror på antal agenter, kanaler och AI-funktionalitet.
                  </p>
                  <ul className="space-y-2 text-muted-foreground">
                    <li>• <strong>Grundläggande:</strong> 250 000 - 500 000 kr</li>
                    <li>• <strong>Med fler kanaler:</strong> 500 000 - 900 000 kr</li>
                    <li>• <strong>Komplett med AI-bots:</strong> 900 000 - 2 000 000 kr</li>
                  </ul>
                </div>
              </div>
              <p className="text-sm text-muted-foreground mt-6 italic">
                * Priserna är uppskattningar och varierar beroende på partner, omfattning och specifika krav. Kontakta en partner för en exakt offert.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Partners Section */}
      <BuyerManual product="contact-center" />
      <CostBreakdown product="contact-center" />
      <ComparisonQuickLinks productKeys="contact-center" />


      <ProductDeepDiveLink product="Dynamics 365 Contact Center" label="Contact Center" />


      <ProductIsvSection product="Contact Center" />
      <ApplicationPartners applicationFilter="Contact Center" pageSource="D365 Contact Center" showUnprofiledList={false} />

      {/* Sekundärt: relaterat från Partnernytt, långt ned på sidan. */}
      <AktuelltContextSection placement="contactCenter" heading="Aktuellt inom Contact Center" />
      <ProductPartnerNewsSection productArea="crm-service" heading="Relaterat om Contact Center" />
      <RelatedPages pages={contactCenterRelatedPages} heading="Utforska vidare" />

      </ProductPageBody>
      </main>
      <ProductExpansionPaths product="contact-center" />
      <ProductNextSteps product="contact-center" pageSource="D365 Contact Center" />
      <SourcesAndMethod variant="product" />
      <EditorialSource sourceType="Köpguide" />
      <Footer />
    </div>
  );
};

export default D365ContactCenter;
