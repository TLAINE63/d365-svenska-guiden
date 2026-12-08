import ProductExpansionPaths from "@/components/product/ProductExpansionPaths";
import { ProductPageBody } from "@/components/product/ProductSectionNav";
import { FIELD_SECTIONS } from "@/components/product/productSectionNavItems";
import SystemvalHandoffNote from "@/components/SystemvalHandoffNote";
import AiExamplesEntry from "@/components/ai-examples/AiExamplesEntry";
import ProductNextSteps from "@/components/product/ProductNextSteps";
import SourcesAndMethod from "@/components/SourcesAndMethod";
import EditorialAssessment from "@/components/EditorialAssessment";
import BuyerFitSection from "@/components/BuyerFitSection";
import ProductIsvSection from "@/components/ProductIsvSection";
import EditorialSource from "@/components/EditorialSource";
import ProductDeepDiveLink from "@/components/ProductDeepDiveLink";
import ProductHero from "@/components/ProductHero";
import RelatedPages, { fieldServiceRelatedPages } from "@/components/RelatedPages";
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
import FieldServiceDecisionGuide, { trackFieldJourney } from "@/components/product/FieldServiceDecisionGuide";
import { useEffect } from "react";
import FieldServiceIcon from "@/assets/icons/FieldService.svg";
import SEOHead from "@/components/SEOHead";
import { FAQSchema, ServiceSchema, BreadcrumbSchema } from "@/components/StructuredData";
import { resolvePriceTokens } from "@/lib/productPriceFormat";

// Breadcrumb items
const fieldServiceBreadcrumbs = [
  { name: "Hem", url: "https://d365.se" },
  { name: "Kundservice", url: "https://d365.se/d365customerservice" },
  { name: "Dynamics 365 Field Service", url: "https://d365.se/d365fieldservice" },
];
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

// Field Service FAQs for schema – priser hämtas från product_prices via resolvePriceTokens
const fieldServiceFaqsRaw = [
  { question: "Vad är fältservice?", answer: "Fältservice (field service) är det arbete som utförs ute hos kund i stället för på kontoret: installation, förebyggande underhåll, felavhjälpning, besiktning och reparation. Begreppet omfattar hela kedjan från att ett servicebehov uppstår, via planering och tilldelning av tekniker, till arbetsorder, reservdelar, tidrapport och fakturering. Dynamics 365 Field Service är Microsofts system för att styra det arbetet – med schemaläggning, mobilapp för tekniker, avtals- och garantihantering samt IoT-baserat underhåll." },
  { question: "Vad kostar Dynamics 365 Field Service?", answer: "Dynamics 365 Field Service kostar {{price:field-service:exact}} (Microsofts officiella prislista). Priset inkluderar schemaläggning, mobilapp och IoT-grundfunktioner. Implementationskostnaden varierar från 200 000 kr för en enklare driftsättning upp till 1 800 000 kr för en fullständig IoT-integration med Resource Scheduling Optimization." },
  { question: "Hur fungerar intelligent schemaläggning i Field Service?", answer: "Resource Scheduling Optimization (RSO) analyserar automatiskt teknikernas kompetens, geografisk position, restid, prioritet och SLA-krav för att skapa optimala scheman. Systemet kan omplanera i realtid vid akuta arbetsorder eller förseningar och maximerar antalet slutförda besök per dag – typiskt 15–25% fler serviceuppdrag." },
  { question: "Vad innebär IoT-integration i Field Service?", answer: "Med IoT Connected Field Service kan sensorer på maskiner och utrustning automatiskt rapportera status och skapa arbetsorder när något avviker. Detta möjliggör prediktivt underhåll – problem identifieras och åtgärdas innan de orsakar driftstopp. Resultatet är lägre underhållskostnader och nöjdare kunder." },
  { question: "Hur fungerar mobilappen för fälttekniker?", answer: "Field Service Mobile-appen ger tekniker tillgång till arbetsorder, kundinformation, utrustningshistorik, reservdelslagerstatus och kunskapsartiklar – även offline utan internetuppkoppling. De kan uppdatera arbetsstatus, ta bilder, inhämta kundsignaturer och registrera tid och material direkt i appen." },
  { question: "Kan Dynamics 365 Field Service integreras med Customer Service?", answer: "Ja, Field Service integreras sömlöst med Dynamics 365 Customer Service. Ärenden som kräver platsbesök kan eskaleras till arbetsorder med ett klick, och kundserviceagenter ser schemalagda och utförda fältbesök i realtid. Copilot AI hjälper agenter att skapa optimala arbetsorder baserat på tillgängliga tekniker och SLA." },
  { question: "Hur lång tid tar en Field Service-implementation?", answer: "En grundläggande implementation med 10–20 tekniker tar typiskt 2–3 månader. Med schemaoptimering (RSO) 5–7 månader. En komplett lösning med IoT-integration och prediktivt underhåll tar 8–12 månader. Implementationstiden beror på antal tekniker, geografisk spridning, ERP-integrationer och specifika anpassningsbehov." },
  { question: "Vilket underhållshanteringssystem är bäst – Dynamics 365 Field Service eller IFS/SAP?", answer: "Dynamics 365 Field Service är optimalt för organisationer som redan använder Microsoft 365 och Dynamics 365. Det ger inbyggd integration med Teams, Outlook och Power BI. IFS är starkt inom tillverkning och försvar, SAP PM för tunga processindustrier. Dynamics 365 Field Service utmärker sig på AI-driven schemaläggning, mobil användarupplevelse och låg total ägandekostnad i Microsoft-miljöer." },
  { question: "Vilka branscher passar Dynamics 365 Field Service för?", answer: "Field Service passar särskilt väl för: serviceföretag med fälttekniker (hissar, ventilation, säkerhet), tillverkare med eftermarknadstjänster, energi- och nätbolag, medicinsk utrustning och life science, telekom och IT-infrastruktur samt fastighetsförvaltning. Alla branscher som behöver strukturerad schemaläggning, SLA-uppföljning och mobila fälttekniker gynnas av lösningen." },
];
const fieldServiceFaqs = fieldServiceFaqsRaw.map((f) => ({ ...f, answer: resolvePriceTokens(f.answer) }));

const D365FieldService = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const fieldServicePricing = [
    {
      title: "Field Service",
      description: "Fältservicehantering",
      price: "1 003,70 kr",
      features: [
        "Schemaläggning och resursoptimering",
        "Mobil arbetsorder-app",
        "IoT-integration",
        "Lagerhantering",
        "Kundsignatur och fakturering",
      ],
    },
  ];

  return (
    <div className="min-h-screen">
      <SEOHead 
        title="Dynamics 365 Field Service – pris & partners"
        description={resolvePriceTokens("Dynamics 365 Field Service för arbetsorder, schemaläggning och mobilapp för tekniker. Pris från {{price:field-service:short}}. Jämför svenska partners.")}
        canonicalPath="/d365fieldservice"
        keywords="Dynamics 365 Field Service pris, fältservice system, underhållshantering Microsoft, Field Service mobilapp, IoT fältservice, schemaläggning fälttekniker, prediktivt underhåll, Microsoft Field Service Sverige, fältservicehantering, Resource Scheduling Optimization"
        ogImage="https://d365.se/og-field-service.png"
        ogImageAlt="Dynamics 365 Field Service – köpguide på d365.se"
      />
      <FAQSchema faqs={fieldServiceFaqs} />
      <ServiceSchema 
        name="Microsoft Dynamics 365 Field Service – Fältservice & Underhållshantering"
        description={resolvePriceTokens("Molnbaserat fältservicesystem med intelligent schemaläggning (RSO), IoT-integration för prediktivt underhåll och mobilapp för fälttekniker. Licenspris från {{price:field-service}}. Implementationstid 2–12 månader beroende på komplexitet. Vi står på köparens sida när du väljer Microsoft Dynamics 365-partner.")}
      />
      <BreadcrumbSchema items={fieldServiceBreadcrumbs} />
      <Navbar />
      <main>
      
      {/* Header */}
      <ProductHero
savePlan={{ ref: "field-service", label: "Dynamics 365 Field Service", url: "/d365fieldservice/" }}
        icon={FieldServiceIcon}
        eyebrow="Dynamics 365 Field Service"
        title="Dynamics 365 Field Service"
        titleAccent="Vilket stöd behöver er fältservice?"
        subhead="Börja med era tekniker, arbetsorder och serviceavtal. Bedöm om Field Service passar, ta fram krav och kostnadsbild och hitta partners som kan planering, mobilitet och integration."
        primary={{ label: "Analysera vårt behov", to: "/d365fieldservice/matchningstest/", onClick: () => trackFieldJourney("assess", "/d365fieldservice/matchningstest/", "hero") }}
        secondary={{ label: "Bygg vårt beslutsunderlag", href: "#field-beslutsunderlag", icon: FileText }}
        tertiary={{ label: "Hitta rätt Field Service-partner", href: "#partners" }}
      />
      <ProductPageBody items={FIELD_SECTIONS}>
      <SystemvalHandoffNote page="fs" />
      <FieldServiceDecisionGuide />

      <ShortAnswer title="Vad är Dynamics 365 Field Service">
        <p>
          Dynamics 365 Field Service är Microsofts kompletta lösning för serviceorganisationer som har tekniker, montörer eller installatörer ute hos kund – från VVS, fastighet och energi till tillverkningsindustri, medicinteknik och telekom.
        </p>
        <p>
          Plattformen täcker hela kedjan: arbetsorderhantering, AI-driven schemaläggning och dispatch som matchar rätt tekniker med rätt kompetens till rätt jobb, optimerade körrutter, mobilapp för fält med offline-stöd, digitala checklistor och bildbevis, samt distansstöd via Microsoft Teams där en senior tekniker kan guida en juniorkollega i realtid.
        </p>
        <p>
          Med inbyggt IoT-stöd kan uppkopplade maskiner själva larma och boka in förebyggande service innan de havererar, och Copilot samt autonoma fältagenter sammanfattar ärenden, föreslår reservdelar och förbereder rapporter automatiskt. Field Service är djupt integrerat med Dynamics 365 Customer Service, Sales, Business Central och Finance & Supply Chain Management, vilket gör att fakturering, lager och kundhistorik hänger ihop utan dubbelregistrering.
        </p>
        <p>
          Resultatet är högre andel ärenden lösta vid första besöket, mindre körtid, lägre kostnad per ärende och en kundupplevelse som matchar det allra bästa i branschen – förutsatt att partnern bygger schemaläggningsregler, kompetensmatris och integrationer rätt från start.
        </p>
      </ShortAnswer>
      <BuyerFitSection fitKey="field" />
      <EditorialAssessment assessment="field" />
      <section id="arbetsordersystem" className="py-8 sm:py-10 bg-background scroll-mt-24">
        <div className="container mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="text-2xl sm:text-3xl font-bold text-foreground mb-4"><span className="whitespace-nowrap">Microsoft Dynamics 365</span> Field Service som arbetsordersystem</h2>
          <div className="space-y-4 text-muted-foreground mb-10">
            <p>Field Service hanterar hela arbetsorderflödet: från ärende eller serviceavtal till arbetsorder, planering, utförande, tidrapport och fakturaunderlag.</p>
            <ul className="list-disc pl-5 space-y-2">
              <li><strong className="text-foreground">Schemaläggning:</strong> en planeringstavla och schemaläggningsassistent matchar uppdrag mot tekniker utifrån kompetens, tillgänglighet och plats.</li>
              <li><strong className="text-foreground">Mobilapp:</strong> teknikern ser arbetsorder, checklistor, artiklar och kundhistorik i mobilen, även utan täckning, och rapporterar direkt på plats.</li>
              <li><strong className="text-foreground">Ruttoptimering:</strong> resursschemaläggningen kan optimera rutter och körtider över flera uppdrag och dagar.</li>
            </ul>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-foreground mb-4">Byta arbetsordersystem – sömlös integration med Business Central och ERP</h2>
          <div className="space-y-4 text-muted-foreground">
            <p>Vid byte av arbetsordersystem handlar det mest om data och flöden: kunder, anläggningar, serviceavtal, artiklar och öppna arbetsorder ska flyttas, och fakturering och lager ska fortsätta fungera från första dagen.</p>
            <p>Field Service kan kopplas till Business Central eller annat affärssystem (ERP), så att förbrukat material och arbetstid blir fakturaunderlag och lagersaldon uppdateras. Med Connected Field Service kan uppkopplade maskiner (IoT) skapa larm och arbetsorder automatiskt innan något går sönder.</p>
            <p>Hitta partners med erfarenhet av fältservice i <Link to="/valjdynamics365partner/" className="text-primary underline underline-offset-4">partnerguiden</Link>.</p>
          </div>
        </div>
      </section>
      <section className="py-8 bg-background">
        <div className="container mx-auto max-w-6xl px-4 sm:px-6">
          <div className="rounded-lg border border-border bg-card p-5 sm:p-6">
            <h3 className="text-lg font-semibold text-card-foreground mb-2">Boka 20 minuters kostnadsfri rådgivning med Thomas</h3>
            <p className="text-sm text-muted-foreground mb-4">Utvärderar ni arbetsorder- och fältservicesystem? Gå igenom era krav och alternativ på 20 minuter. Ingen partner deltar i samtalet.</p>
            <AdvisorContactButtons />
          </div>
        </div>
      </section>


      {/* Video Section */}
      <section className="py-8 sm:py-12 md:py-16 bg-secondary/50">
        <div className="container mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-foreground mb-6 sm:mb-8 text-center">
              Se Dynamics 365 Field Service i aktion
            </h2>
            <VideoCard
              title="Dynamics 365 Field Service"
              description="Optimera fältservice med intelligent schemaläggning och mobilitet."
              videoId="OujvbnyGqDY"
              uploadDate="2024-08-09"
            />
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-8 sm:py-12 md:py-16 bg-background">
        <div className="container mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-foreground mb-8 sm:mb-10 md:mb-12 text-center">
              Vanliga frågor om Dynamics 365 Field Service
            </h2>
            
            <Accordion type="single" collapsible className="space-y-3 sm:space-y-4">
              <AccordionItem value="item-1" className="bg-card rounded-lg px-4 sm:px-6 border border-border ">
                <AccordionTrigger className="text-base sm:text-lg md:text-xl font-semibold text-card-foreground hover:no-underline py-4 sm:py-6">
                  ❓ Hur fungerar intelligent schemaläggning?
                </AccordionTrigger>
                <AccordionContent className="text-muted-foreground pb-6">
                  Resource Scheduling Optimization (RSO) analyserar automatiskt faktorer som teknikernas kompetens, geografisk position, restid, prioritet och SLA-krav för att skapa optimala scheman. Systemet kan omplanera i realtid vid förändringar och maximerar antalet slutförda arbetsorder per dag.
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="item-2" className="bg-card rounded-lg px-4 sm:px-6 border border-border ">
                <AccordionTrigger className="text-base sm:text-lg md:text-xl font-semibold text-card-foreground hover:no-underline py-4 sm:py-6">
                  ❓ Vad innebär IoT-integration?
                </AccordionTrigger>
                <AccordionContent className="text-muted-foreground pb-6">
                  Med IoT Connected Field Service kan sensorer på utrustning automatiskt rapportera status och skapa arbetsorder när något avviker från det normala. Detta möjliggör prediktivt underhåll – du kan åtgärda problem innan de orsakar driftstopp, vilket sparar tid och pengar för både dig och kunden.
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="item-3" className="bg-card rounded-lg px-4 sm:px-6 border border-border ">
                <AccordionTrigger className="text-base sm:text-lg md:text-xl font-semibold text-card-foreground hover:no-underline py-4 sm:py-6">
                  ❓ Hur fungerar mobilappen för fälttekniker?
                </AccordionTrigger>
                <AccordionContent className="text-muted-foreground pb-6">
                  Field Service Mobile-appen ger tekniker tillgång till arbetsorder, kundinformation, utrustningshistorik, reservdelslagerstatus och kunskapsartiklar – även offline. De kan uppdatera arbetsstatus, ta bilder, inhämta kundsignaturer och registrera tid och material direkt i appen.
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="item-4" className="bg-card rounded-lg px-4 sm:px-6 border border-border ">
                <AccordionTrigger className="text-base sm:text-lg md:text-xl font-semibold text-card-foreground hover:no-underline py-4 sm:py-6">
                  ❓ Kan Field Service integreras med Customer Service?
                </AccordionTrigger>
                <AccordionContent className="text-muted-foreground pb-6">
                  Ja, Dynamics 365 Field Service integreras sömlöst med Customer Service. Ärenden som kräver platsbesök kan enkelt eskaleras till arbetsorder, och kundserviceagenter har full insyn i schemalagda och utförda fältbesök. Detta ger en komplett bild av kundinteraktioner oavsett kanal.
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
              <img src={FieldServiceIcon} alt="Field Service" className="h-12 w-12" />
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-foreground">
                Licenspriser
              </h2>
            </div>
            <p className="text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto">
              Priser per användare och månad
            </p>
          </div>
          <div className="max-w-2xl mx-auto">
            {fieldServicePricing.map((plan, index) => (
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
                    En typisk implementation av Field Service tar <strong>3-5 månader</strong> beroende på antal tekniker och mobila krav.
                  </p>
                  <ul className="space-y-2 text-muted-foreground">
                    <li>• <strong>Grundläggande (10-20 tekniker):</strong> 2-3 månader</li>
                    <li>• <strong>Med schemaoptimering:</strong> 5-7 månader</li>
                    <li>• <strong>Komplett med IoT:</strong> 8-12 månader</li>
                  </ul>
                </div>
                <div>
                  <h3 className="text-lg sm:text-xl font-semibold text-foreground mb-3">💰 Kostnad</h3>
                  <p className="text-muted-foreground mb-4">
                    Implementationskostnaden beror på antal tekniker, mobilapp-anpassningar och IoT-integrationer.
                  </p>
                  <ul className="space-y-2 text-muted-foreground">
                    <li>• <strong>Grundläggande:</strong> 200 000 - 400 000 kr</li>
                    <li>• <strong>Med schemaoptimering:</strong> 400 000 - 800 000 kr</li>
                    <li>• <strong>Komplett med IoT:</strong> 800 000 - 1 800 000 kr</li>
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
      <BuyerManual product="field-service" />
      <CostBreakdown product="field-service" />
      <ComparisonQuickLinks productKeys="field-service" />


      <ProductDeepDiveLink product="Dynamics 365 Field Service" label="Field Service" />


      <ProductIsvSection product="Field Service" />
      <ApplicationPartners applicationFilter="Field Service" pageSource="D365 Field Service" />

      {/* Sekundärt: relaterat från Partnernytt, långt ned på sidan. */}
      <AktuelltContextSection placement="fieldService" heading="Aktuellt inom Field Service" />
      <ProductPartnerNewsSection productArea="crm-service" heading="Relaterat om Field Service" />
      <RelatedPages pages={fieldServiceRelatedPages} heading="Utforska vidare" />

      </ProductPageBody>
      </main>
      <AiExamplesEntry apps={["fieldservice"]} label={"Se hur AI förändrar arbetet i Field Service"} source="d365fieldservice" />
      <ProductExpansionPaths product="field-service" />
      <ProductNextSteps product="field-service" pageSource="D365 Field Service" />
      <SourcesAndMethod variant="product" />
      <EditorialSource sourceType="Köpguide" />
      <Footer />
    </div>
  );
};

export default D365FieldService;
