import { PartnerOfferDownload } from "@/components/partner/PartnerOfferDownload";
import partnerOffer from "@/assets/partnererbjudande-2027-utan-gamla-sidnummer.pdf.asset.json";
import { useEffect, useMemo, useRef } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowDown,
  ArrowRight,
  Calendar,
  Check,
  Mail,
  Eye,
  BadgeCheck,
  Video,
  Download,
  Search,
  FileText,
  Users,
  ClipboardCheck,
  Layers,
  Settings,
  Handshake,
  FileCheck2,
  ArrowLeft,
} from "lucide-react";

import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import FindersFeeSection from "@/components/partner/FindersFeeSection";
import ProgramNavigation from "@/components/ProgramNavigation";
import PartnerOrderDialog from "@/components/PartnerOrderDialog";
import PremiumBenefitsVisual from "@/components/PremiumBenefitsVisual";
import SEOHead from "@/components/SEOHead";
import ContactFormDialog from "@/components/ContactFormDialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { BreadcrumbSchema, FAQSchema, WebPageSchema } from "@/components/StructuredData";
import { trackFunnelEvent, type FunnelEventType } from "@/utils/trackFunnelEvent";
import { useBasicPartners } from "@/hooks/useBasicPartners";
import PartnerProgramBenchmark from "@/components/partner/PartnerProgramBenchmark";
import PartnerProfileCheck from "@/components/partner/PartnerProfileCheck";
import VerifiedPartnerBadgeEmbed from "@/components/partner/VerifiedPartnerBadgeEmbed";
import BuyerJourneyStory from "@/components/partner/BuyerJourneyStory";
import BuyerQuestionsSection from "@/components/partner/BuyerQuestionsSection";
import TwoWaysSection from "@/components/partner/TwoWaysSection";
import MarketPulseSection from "@/components/partner/MarketPulseSection";
import PremiumValueStory from "@/components/partner/PremiumValueStory";
import PartnerPresentation from "@/components/partner/PartnerPresentation";
import D365InsideSection from "@/components/D365InsideSection";
import { PremiumInsights, PremiumInvestment } from "@/components/partner/PremiumInsightsAndInvestment";

import partnerData from "@/data/partnerData.json";
import { PARTNER_BOOKING_URL } from "@/data/organization";
import { premiumPriceComparison, MONTHLY_BILLING_TERMS, PREMIUM_MEETING_TERMS, COMMERCIAL_PRINCIPLES, FINDERS_FEE_CAP_TEXT } from "@/lib/partnerOrder";

type SimplePartner = { slug: string; name: string; is_featured: boolean; logo_url?: string | null };

const VERIFIED_PARTNERS = (partnerData as SimplePartner[]).filter((p) => p.is_featured);

const programSections = [
  { id: "priser-innehall", label: "Premiumavtal" },
  { id: "affarsmojligheter", label: "Affärsförmedling" },
  { id: "isv-avtal", label: "ISV-avtal" },
  { id: "marknadspuls", label: "Marknad & köpresa" },
  { id: "vanliga-fragor", label: "Vanliga frågor" },
];

const breadcrumbs = [
  { name: "Hem", url: "https://d365.se/" },
  { name: "För partners", url: "https://d365.se/partnerprogram/" },
];

const faqs = [
  {
    question: "Vad kostar ett möte?",
    answer:
      `Ingenting. Kundmöten är kostnadsfria för både Premium och Grundprofil. Ni betalar bara en provision om ni vinner affären: 2,5 % med Premium och 5 % med Grundprofil, på fakturerat konsult- och projektvärde under de första 12 månaderna. ${FINDERS_FEE_CAP_TEXT}`,
  },
  {
    question: "Måste vi tacka ja till alla förfrågningar?",
    answer: "Nej. Ni får se behovsanalysen först och tackar ja eller nej till varje förfrågan.",
  },
  {
    question: "Hur vet ni vad vi har fakturerat?",
    answer:
      "När ni tackar ja registreras introduktionen. Vunnen affär rapporteras inom 14 dagar och fakturerat värde kvartalsvis under de första 12 månaderna. Vi kan be om underlag som styrker det rapporterade värdet.",
  },
  {
    question: "Finns vi på d365.se även om vi inte profilerar oss?",
    answer:
      "Ja. Ambitionen är att kartlägga den relevanta svenska Dynamics 365-partnermarknaden. Skillnaden är hur mycket information som finns tillgänglig om respektive partner.",
  },
  {
    question: "Påverkar profilering vår ranking?",
    answer:
      "Nej. Betalning ger ingen rankingvikt, bonuspoäng eller köpt placering. Mer komplett och partnerverifierad information kan däremot göra det möjligt för d365.se att bedöma er relevans mer precist.",
  },
  {
    question: "Kan vi själva påverka innehållet?",
    answer:
      "Ja. Profilerade partners får en egen profileringslänk och kan när som helst gå in och uppdatera sina delar – beskrivningar, kompetenser, branscher, kundexempel och kontaktvägar. Utöver det lägger d365.se till en egen AI-baserad analys och sammanfattning för att göra profiler jämförbara; den delen är redaktionell och godkänns inte av partnern, men bygger på den information ni själva lagt in och kan alltid kommenteras eller korrigeras vid faktafel.",
  },
  {
    question: "Kan ni garantera leads?",
    answer:
      "Nej. d365.se kommunicerar inte garanterade leadvolymer. Värdet består av synlighet i köpresan, ett rikare beslutsunderlag, kontaktmöjligheter och ökad digital närvaro.",
  },
  {
    question: "Kan profilen hjälpa vår SEO eller synlighet i AI-sök?",
    answer:
      "Sökmotorer och AI-tjänster värderar vad andra säger om ert företag. En verifierad tredjepartsprofil som bekräftar era produktområden, branscher och kundcase ger era egna uppgifter mer tyngd, och expertinnehåll och video skapar fler relevanta källor. Det kan stärka förutsättningarna att bli hittad och förstådd, men d365.se garanterar aldrig Google-ranking eller AI-citeringar.",
  },
  {
    question: "Vad innebär videointervjun?",
    answer:
      "En redaktionell intervju (d365.se INSIDE) med en eller flera av partnerns experter som kan publiceras på d365.se och YouTube och användas som innehåll på partnerprofilen. INSIDE gäller endast partners med Premium. Intervju och produktion kostar 4 900 kr, exklusive moms. Redaktionellt ansvar ligger hos d365.se.",
  },
  {
    question: "Kostar det att publiceras på d365.se?",
    answer:
      "Nej. En relevant Dynamics 365-partner kan finnas med med en kostnadsfri Grundprofil. Premium inkluderar fördjupad presentation, redaktionell granskning inför verifiering, kvartalsvis genomgång, profilstatistik och namngiven kontaktperson. Efter redaktionens godkännande får profilen märket Verifierad partner, verifierad av d365.se-redaktionen. Premium kostar 1 000 kr/månad för 1 produktområde, 1 300 kr för 2 och 1 500 kr för 3 (CE/CRM-applikationerna räknas som ett produktområde), exklusive moms. Premium År ger samma innehåll med årsvis betalning i förskott: 8 000 kr per år för ett produktområde, 10 500 kr för två och 12 000 kr för tre, exklusive moms. Commerce, Human Resources och Project Operations är kostnadsfria tillvalsprodukter via profileringslänken och räknas inte in i priset. Betalning ger varken automatisk verifiering eller högre relevansordning.",
  },
];


/** Fire one analytics event per page load. */
function track(
  eventName: string,
  eventType: FunnelEventType,
  partnerSlug?: string | null,
  extra?: Record<string, unknown>,
) {
  trackFunnelEvent({
    event_type: eventType,
    event_name: eventName,
    metadata: { ...(partnerSlug ? { partner: partnerSlug } : {}), ...extra },
  });
}

/** Observes a section and fires a single content_view event when it becomes visible. */
function useSectionView(eventName: string, partnerSlug?: string | null) {
  const ref = useRef<HTMLDivElement | null>(null);
  const fired = useRef(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting && !fired.current) {
            fired.current = true;
            track(eventName, "content_view", partnerSlug);
            obs.disconnect();
          }
        }
      },
      { threshold: 0.3 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [eventName, partnerSlug]);
  return ref;
}


const Partnerprogram = () => {
  const [searchParams] = useSearchParams();
  const partnerSlug = searchParams.get("partner");
  const { data: basicPartners } = useBasicPartners();





  const matchedPartner = useMemo(() => {
    if (!partnerSlug) return null;
    const verified = VERIFIED_PARTNERS.find((p) => p.slug === partnerSlug);
    if (verified) return { name: verified.name, url: `/partner/${verified.slug}/`, verified: true };
    const basic = basicPartners?.find((p) => p.slug === partnerSlug);
    if (basic) return { name: basic.name, url: `/basic/${basic.slug}/`, verified: false };
    return null;
  }, [partnerSlug, basicPartners]);


  // Page view + scroll depth
  useEffect(() => {
    track("partnerprogram_page_view", "content_view", partnerSlug);
    let fired50 = false;
    let fired90 = false;
    const onScroll = () => {

      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      if (max <= 0) return;
      const pct = (window.scrollY / max) * 100;
      if (!fired50 && pct >= 50) {
        fired50 = true;
        track("partnerprogram_scroll_50", "content_view", partnerSlug);
      }
      if (!fired90 && pct >= 90) {
        fired90 = true;
        track("partnerprogram_scroll_90", "content_view", partnerSlug);
      }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [partnerSlug]);

  const seoRef = useSectionView("partnerprogram_seo_section_view", partnerSlug);
  const videoRef = useSectionView("partnerprogram_video_section_view", partnerSlug);

  const bookClick = (placement: string) => track("partnerprogram_book_demo_click", "cta_click", partnerSlug, { placement });
  const profileClick = (placement: string) => track("partnerprogram_view_profile_click", "cta_click", partnerSlug, { placement });
  const checkClick = (placement: string) => track("partnerprogram_profile_check_click", "cta_click", partnerSlug, { placement });

  /** Primär CTA: låg tröskel – visa nuvarande presentation i stället för att be om möte. */
  const CheckButton = ({
    placement,
    className = "",
    size = "lg",
    label = "Se hur ert företag presenteras idag",
  }: {
    placement: string;
    className?: string;
    size?: "default" | "lg" | "sm";
    label?: string;
  }) => (
    <Button asChild size={size} className={className} onClick={() => checkClick(placement)}>
      <a href="#profilkoll">
        <Eye className="w-4 h-4 mr-2" aria-hidden="true" />
        {label}
      </a>
    </Button>
  );

  const BookButton = ({
    placement,
    className = "",
    size = "lg",
    variant = "outline",
    label = "Boka en 20-minuters genomgång",
  }: {
    placement: string;
    className?: string;
    size?: "default" | "lg" | "sm";
    variant?: "default" | "outline";
    label?: string;
  }) => (
    <ContactFormDialog buyerForm={false}>
      <Button size={size} variant={variant} className={className} onClick={() => bookClick(placement)}>
        <Calendar className="w-4 h-4 mr-2" aria-hidden="true" />
        {label}
      </Button>
    </ContactFormDialog>
  );

  return (
    <div className="min-h-screen bg-background">
      <SEOHead webPageSchema={false}
        title="Partnerprogram | Priser och innehåll på d365.se"
        description="Visa er kompetens för företag som utvärderar Dynamics 365. Se priser, partnerprofiler, jämförelser och förmedling för Dynamics 365-partners på d365.se."
        canonicalPath="/partnerprogram"
        keywords="Dynamics 365 partner, partnerprofil, partnerprogram, Microsoft-partner Sverige"
      />
      <WebPageSchema
        name="Partnerprogram | Priser och innehåll på d365.se"
        description="Erbjudanden, priser och innehåll för Dynamics 365-partners på d365.se."
        url="https://d365.se/partnerprogram/"
      />
      <BreadcrumbSchema items={breadcrumbs} />
      <FAQSchema faqs={faqs} />
      <Navbar />
      <main>

      {/* Programväljaren ligger överst, direkt under sajtmenyn */}
      <ProgramNavigation audience="partners" sections={programSections} action={
        <Button asChild variant="outline" className="ml-auto" onClick={() => bookClick("program-nav")}>
          <a href={PARTNER_BOOKING_URL} target="_blank" rel="noopener noreferrer">
            <Calendar className="w-4 h-4 mr-2" aria-hidden="true" />
            Boka avtalsmöte med Thomas
          </a>
        </Button>
      } />

      {/* 1. HERO */}
      <header className="pb-14 md:pb-20 bg-secondary border-b border-border">
        <div className="container mx-auto max-w-6xl px-4 sm:px-6 pt-6 lg:pt-5">
          <div>
            {matchedPartner && (
              <Badge variant="secondary" className="mb-3 text-sm">
                {matchedPartner.name} finns redan på d365.se – se hur profilen kan utvecklas
              </Badge>
            )}
            <p className="text-xs font-semibold uppercase tracking-wide text-accent mb-3 border-b border-primary pb-2">Partnerprogram 2027 · Den osynliga köpresan</p>
            <h1 className="text-3xl sm:text-4xl font-bold leading-tight text-foreground mb-3 [text-wrap:balance]">Vid första kundkontakten kan det redan vara för sent.</h1>
            <p className="text-base sm:text-lg font-medium leading-snug text-foreground border-l-4 border-primary pl-4 mb-5">Kunden söker, jämför och förankrar sina alternativ långt innan ni blir kontaktade.</p>
            <div aria-label="Kundens köpprocess och partnerns säljprocess">
              <h2 className="text-lg sm:text-xl font-bold mb-2">Kundens köpprocess</h2>
              <div className="relative">
                <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  {[
                    { title: "Research", text: "Kartlägga behov och hitta alternativ.", icon: Search },
                    { title: "Utvärdering", text: "Jämföra lösningar, partners och kostnader.", icon: FileText },
                    { title: "Förankring", text: "Bygga intern enighet och beslutsunderlag.", icon: Users },
                    { title: "Beslut", text: "Välja partner, starta projekt och avtal.", icon: ClipboardCheck },
                  ].map(({ title, text, icon: Icon }) => (
                    <li key={title} className="flex items-center gap-3 rounded-lg bg-foreground text-background px-4 py-3">
                      <Icon className="h-7 w-7 shrink-0" aria-hidden="true" />
                      <div className="border-l border-background/40 pl-3"><h3 className="text-base font-semibold text-inherit mb-0.5">{title}</h3><p className="text-xs leading-snug">{text}</p></div>
                    </li>
                  ))}
                </ol>
                <div className="pointer-events-none absolute left-3/4 top-0 bottom-0 hidden lg:block border-l-2 border-dashed border-primary" aria-hidden="true" />
                <div className="relative mt-2 flex items-center justify-between gap-3 rounded-lg bg-accent/10 px-4 py-2 text-accent">
                  <ArrowLeft className="w-6 h-6 shrink-0 hidden sm:block" aria-hidden="true" />
                  <p className="text-center text-base sm:text-lg font-bold flex-1">d365.se, stöd genom hela beslutsprocessen</p>
                  <ArrowRight className="w-6 h-6 shrink-0 hidden sm:block" aria-hidden="true" />
                </div>
              </div>
              {/* Första kundkontakt: pilen leder till säljprocessens första steg */}
              <div className="relative mt-4 lg:mt-0">
                <div className="pointer-events-none absolute inset-0 hidden lg:block" aria-hidden="true">
                  <div className="absolute left-3/4 top-0 bottom-3 border-l-2 border-dashed border-primary" />
                  <div className="absolute left-[calc((100%-40px)/12)] right-1/4 bottom-3 border-t-2 border-primary" />
                  <div className="absolute left-[calc((100%-40px)/12)] bottom-1 h-2 border-l-2 border-primary" />
                  <div className="absolute left-[calc((100%-40px)/12)] -bottom-0.5 -translate-x-[5px] border-x-[6px] border-x-transparent border-t-[8px] border-t-primary" />
                </div>
                <div className="relative flex flex-wrap items-center justify-between gap-2 lg:block lg:h-[4.25rem]">
                  <h2 className="text-lg sm:text-xl font-bold lg:absolute lg:left-0 lg:top-3">Partnerns säljprocess</h2>
                  <p className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-primary-foreground font-semibold text-sm lg:absolute lg:left-3/4 lg:top-3 lg:-translate-x-1/2">Första kundkontakt<ArrowDown className="w-4 h-4 lg:hidden" aria-hidden="true" /></p>
                </div>
              </div>
              <ol className="mt-2 lg:mt-1 grid gap-2 sm:grid-cols-2 lg:grid-cols-6">
                {[
                  { title: "Kvalificering", icon: ClipboardCheck },
                  { title: "Behovsanalys", icon: Search },
                  { title: "Lösningsförslag", icon: Layers },
                  { title: "Lösnings\u00ADvalidering", icon: Settings },
                  { title: "Offert & förhandling", icon: Handshake },
                  { title: "Avtal", icon: FileCheck2 },
                ].map(({ title, icon: Icon }) => (
                  <li key={title} className="flex items-center gap-2 rounded-lg border border-border bg-card px-2.5 py-2.5 min-w-0">
                    <Icon className="h-5 w-5 shrink-0 text-accent" aria-hidden="true" /><span className="text-[13px] leading-tight font-semibold min-w-0">{title}</span>
                  </li>
                ))}
              </ol>
              {/* Efter avtal: leveransen, där d365.se fortsatt är relevant för kunden */}
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-lg border border-accent/40 bg-accent/10 px-3 py-2">
                <p className="text-[13px] font-bold text-foreground">Efter avtal</p>
                <ol aria-label="Efter avtal" className="flex flex-wrap items-center gap-1.5">
                  {["Projekt", "Go Live", "Förvaltning & vidareutveckling"].map((step, i) => (
                    <li key={step} className="flex items-center gap-1.5">
                      {i > 0 && <ArrowRight className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />}
                      <span className="rounded-md border border-border bg-card px-2.5 py-1 text-[13px] font-semibold leading-tight">{step}</span>
                    </li>
                  ))}
                </ol>
                <p className="text-[13px] font-semibold text-accent lg:ml-auto">d365.se, stöd även efter avtal: tillägg, nya behov och vidareutveckling</p>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">Illustration av köpresan. Stegen kan överlappa och tidpunkten för första kontakt varierar.</p>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Button asChild size="lg"><a href="#varfor-premium">Utforska Premium<ArrowRight className="w-4 h-4 ml-2" aria-hidden="true" /></a></Button>
              <Button asChild size="lg" variant="outline"><a href="#priser-innehall">Priser och innehåll</a></Button>
              <Button asChild size="lg" variant="outline" className="h-auto min-h-11 whitespace-normal py-2 text-left">
                <a href={partnerOffer.url} download="d365-partnererbjudande-2027.pdf"><Download className="w-4 h-4 mr-2 shrink-0" aria-hidden="true" />Partnererbjudandet (PDF)</a>
              </Button>
              <p className="text-sm font-medium text-foreground">Från 8&nbsp;000&nbsp;kr/år · Kostnadsfria kundmöten</p>
            </div>
            <div className="mt-8 grid gap-5 lg:grid-cols-2 text-muted-foreground">
              <p>Köpresan börjar långt innan en potentiell kund kontaktar en Microsoftpartner. Företag söker information, jämför lösningar, undersöker kostnader, identifierar krav och utvärderar vilka partners som har rätt kompetens. På d365.se möter vi företag under hela den processen.</p>
              <p>Som Premiumpartner presenterar ni er kompetens, era kundreferenser och ert erbjudande i en relevant miljö utanför era egna marknadskanaler, samtidigt som ni får insikter i vad potentiella kunder faktiskt efterfrågar. Vi arbetar dessutom aktivt med att identifiera kundbehov och förmedla kvalificerade affärsmöjligheter till relevanta partners.</p>
            </div>
            <ul className="mt-6 grid gap-3 sm:grid-cols-3 text-sm text-foreground">
              {[["Synlighet", "Genom hela köpresan"], ["Marknadsinsikter", "Förstå kundernas intresse"], ["Affärsförmedling", "Kvalificerade affärsmöjligheter"]].map(([t, d]) => (
                <li key={t} className="flex gap-2"><Check className="w-4 h-4 text-accent shrink-0 mt-0.5" aria-hidden="true" /><span><strong>{t}</strong> · {d}</span></li>
              ))}
            </ul>
          </div>
          <section id="tre-avtal" aria-labelledby="tre-avtal-rubrik" className="mt-10 scroll-mt-64">
            <h2 id="tre-avtal-rubrik" className="text-2xl md:text-3xl font-bold text-foreground mb-3">Tre sätt att samarbeta med d365.se</h2>
            <p className="max-w-3xl lg:max-w-none text-muted-foreground mb-6">Välj det som passar er. Premium och Affärsförmedling kan tecknas var för sig eller tillsammans. ISV-avtalet är för er som säljer egna tilläggslösningar.</p>
            <div className="grid gap-4 md:grid-cols-3">
              {[
                { n: "1", tag: "Premiumavtal", title: "Visa varför ni är rätt partner", text: "Fördjupad partnerprofil per produktområde med kundcase, experter, länk till er webbplats, redaktionell verifiering och profilstatistik.", price: "8 000 kr/år, eller månadspris", href: "#priser-innehall", cta: "Läs om Premium", border: "border-primary" },
                { n: "2", tag: "Affärsförmedling", title: "Kvalificerade kundmöten", text: "Ni ser behovsanalysen först och godkänner varje förfrågan. Kundmöten är kostnadsfria, ersättning bara vid vunnen affär. " + FINDERS_FEE_CAP_TEXT, price: "2,5 % i Affärsförmedlingsavgift för Premiumpartners (5 % för partners med Grundprofil)", href: "#affarsmojligheter", cta: "Läs om Affärsförmedling", border: "border-accent/60" },
                { n: "3", tag: "ISV-avtal", title: "Visa era tilläggslösningar", text: "ISV Presence ger leverantörspresentation och egna produktsidor i ISV-katalogen och på relevanta produktsidor, med logotyp, länk och kontakt efter verifiering.", price: "Introduktionspris 3.500 för hela 2027 inkl. tre produkter (Ordinarie årsavgift 5.000 kr)", href: "#isv-avtal", cta: "Läs om ISV-avtal", border: "border-border" },
              ].map((c) => (
                <div key={c.n} className={`rounded-xl border-2 ${c.border} bg-card p-6 flex flex-col`}>
                  <p className="text-xs font-semibold uppercase tracking-wide text-primary mb-2">{c.n} · {c.tag}</p>
                  <h3 className="text-xl font-bold text-foreground mb-2">{c.title}</h3>
                  <p className="text-sm text-muted-foreground mb-4">{c.text}</p>
                  <p className="text-sm font-semibold text-foreground mb-4">{c.price}</p>
                  <Button asChild variant="outline" className="mt-auto self-start"><a href={c.href}>{c.cta}<ArrowRight className="w-4 h-4 ml-2" aria-hidden="true" /></a></Button>
                </div>
              ))}
            </div>
            <div className="mt-6 rounded-xl border border-border bg-secondary/30 p-5">
              <h3 className="text-lg font-semibold text-foreground mb-3">Så kan avtalen kombineras</h3>
              <ul className="grid gap-2 sm:grid-cols-2 text-sm text-muted-foreground">
                {[["Bara Affärsförmedling", "Grundprofil 0 kr, 5 % vid vunnen affär."], ["Bara Premium", "Full presentation och verifiering."], ["Premium + Affärsförmedling", "Full presentation och halverad provisionssats, 2,5 %."], ["Partner med egen lösning", "Partnerprofil plus ISV Presence för era tillägg."]].map(([t, d]) => (
                  <li key={t} className="flex gap-2"><Check className="w-4 h-4 text-accent shrink-0 mt-0.5" aria-hidden="true" /><span><strong className="text-foreground">{t}:</strong> {d}</span></li>
                ))}
              </ul>
            </div>
            <p className="mt-4 text-sm text-muted-foreground">Alla priser exklusive moms. Betalning påverkar aldrig relevansordningen och inget avtal innebär garanterade leads.</p>
          </section>
        </div>
      </header>

      <section id="for-partners" className="py-10 md:py-14 scroll-mt-64">
        <div className="container mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="text-2xl md:text-3xl font-bold mb-4">För partners: visa när er kompetens passar</h2>
          <p className="max-w-3xl lg:max-w-none text-muted-foreground mb-6">Hjälp företag som utvärderar CRM- och affärssystem (ERP) att förstå vilka kunder, branscher och projekt ni har erfarenhet av. Er profil blir ett underlag när köparen söker, jämför och skapar sin kortlista.</p>
          <ul className="grid md:grid-cols-3 gap-5 mb-6">
            {[
              { title: "Kompetens och specialisering", text: "Produktområden, branscher och era egna beskrivningar av typiska kunder och projekt." },
              { title: "Belägg och människor", text: "Kundcase, expertprofiler, nyheter och events som visar vad ni kan bidra med." },
              { title: "En aktuell presentation", text: "Egen profileringslänk. Med Premium ingår kvartalsvis genomgång, profilstatistik och en namngiven kontaktperson." },
            ].map((item) => <li key={item.title}><h3 className="text-base font-semibold mb-2">{item.title}</h3><p className="text-sm text-muted-foreground">{item.text}</p></li>)}
          </ul>
          <div className="flex flex-wrap gap-3">
            <CheckButton placement="partner_intro" size="default" />
            <Button asChild variant="outline" onClick={() => profileClick("partner_intro")}><Link to="/valjdynamics365partner/">Se hur kunder jämför partners<ArrowRight className="w-4 h-4 ml-2" aria-hidden="true" /></Link></Button>
          </div>
        </div>
      </section>

      <PartnerPresentation />
      <PremiumValueStory />
      <MarketPulseSection />
      <PremiumInsights />
      <BuyerJourneyStory />
      <BuyerQuestionsSection />
      <TwoWaysSection />
      <PremiumInvestment />
      <PremiumBenefitsVisual />

      <section id="priser-innehall" className="py-10 md:py-14 scroll-mt-64">
        <div className="container mx-auto max-w-6xl px-4 sm:px-6">
          <p className="text-sm font-semibold uppercase tracking-wide text-accent mb-2">Avtal 1 · Premiumavtal</p>
          <h2 className="text-2xl md:text-3xl font-bold mb-4">Premium partner, er presentation och prislista</h2>
          <p className="text-muted-foreground mb-8 max-w-3xl lg:max-w-none">Premium kan tecknas med eller utan affärsförmedlingsavtal, som beskrivs i nästa avsnitt. Betalning ger aldrig högre placering eller automatisk verifiering.</p>
          <div className="grid gap-6 items-start">
            <div className="min-w-0 rounded-xl border-2 border-primary bg-card p-4 sm:p-6">
              <h3 className="text-xl font-bold mb-3">Premium partner - Prislista</h3>
              <p className="text-sm text-muted-foreground mb-4">Kan tecknas med eller utan affärsförmedlingsavtal. Alla priser exklusive moms.</p>
              <div className="rounded-lg bg-secondary/40 p-4 mb-5 text-sm text-muted-foreground space-y-2">
                <h4 className="font-semibold text-foreground">Vad innebär det att vara Premiumpartner?</h4>
                <p>Som Premiumpartner får ni en fördjupad profil där köpare kan se vilka kunder, branscher och projekt ni har erfarenhet av, med kundcase, experter och möjlighet till video.</p>
                <p><strong className="font-semibold text-foreground">Vi verifierar uppgifterna.</strong> Innan profilen får märket Verifierad partner går d365.se-redaktionen igenom produktområden, branscher, kundcase och experter och stämmer av dem med er. Först när uppgifterna håller publiceras märket. Betalningen i sig ger aldrig verifiering.</p>
                <p>Därefter följer vi upp tillsammans varje kvartal, med profilstatistik och en namngiven kontaktperson hos oss.</p>
              </div>
              <h4 className="font-semibold mb-2">Det här ingår</h4>
              <ul className="space-y-2 text-sm text-muted-foreground mb-5">
                <li className="flex gap-2"><Check className="w-4 h-4 text-accent shrink-0 mt-0.5" aria-hidden="true" />Redaktionell granskning och märket Verifierad partner, verifierad av d365.se-redaktionen, efter godkännande.</li>
                <li className="flex gap-2"><Check className="w-4 h-4 text-accent shrink-0 mt-0.5" aria-hidden="true" />Fördjupad profil med kundcase, experter och möjlighet till video.</li>
                <li className="flex gap-2"><Check className="w-4 h-4 text-accent shrink-0 mt-0.5" aria-hidden="true" />Kvartalsvis genomgång, profilstatistik och namngiven kontaktperson.</li>
                <li className="flex gap-2"><Check className="w-4 h-4 text-accent shrink-0 mt-0.5" aria-hidden="true" />Tillvalsprodukterna Commerce, Human Resources och Project Operations via profileringslänken, kostnadsfritt och utanför prislistan.</li>
                <li className="flex gap-2"><Check className="w-4 h-4 text-accent shrink-0 mt-0.5" aria-hidden="true" />Kostnadsfria kvalificerade kundmöten för alla partners och 2,5&nbsp;% vid affär (mot 5&nbsp;% för Grundprofil), om ni även har affärsförmedlingsavtal. {FINDERS_FEE_CAP_TEXT} Premium innehåller inga utlovade möten.</li>
                <li className="flex gap-2"><Check className="w-4 h-4 text-accent shrink-0 mt-0.5" aria-hidden="true" />INSIDE är endast för Premiumpartners och köps separat (4&nbsp;900&nbsp;kr, exklusive moms).</li>
              </ul>
              <div className="max-w-full overflow-x-auto border border-border rounded-lg mb-3">
                <table className="w-full text-sm">
                  <caption className="sr-only">Premiumpriser per produktområde, exklusive moms</caption>
                  <thead className="bg-muted/50"><tr><th scope="col" className="text-left px-3 py-2">Premium</th><th scope="col" className="text-right px-3 py-2">Per år <span className="mt-1 inline-block rounded-full bg-destructive/10 px-2 py-0.5 text-xs font-semibold text-destructive whitespace-nowrap">Spara 33&nbsp;%</span></th><th scope="col" className="text-right px-3 py-2">Motsvarar per månad</th><th scope="col" className="text-right px-3 py-2 font-normal text-muted-foreground">Alternativ: per månad</th><th scope="col" className="text-right px-3 py-2">Ni sparar per år</th></tr></thead>
                  <tbody>
                    {[1, 2, 3].map(premiumPriceComparison).map((price) => (
                      <tr key={price.areas} className="border-t border-border">
                        <th scope="row" className="text-left px-3 py-2 font-normal">{price.areas} produktområde{price.areas > 1 ? "n" : ""}</th>
                        <td className="text-right px-3 py-2 font-bold text-base text-foreground whitespace-nowrap">{price.annual.toLocaleString("sv-SE")}&nbsp;kr</td><td className="text-right px-3 py-2 whitespace-nowrap">{Math.round(price.annual / 12).toLocaleString("sv-SE")}&nbsp;kr</td><td className="text-right px-3 py-2 text-muted-foreground whitespace-nowrap">{price.monthly.toLocaleString("sv-SE")}&nbsp;kr</td>
                        <td className="text-right px-3 py-2 whitespace-nowrap">{price.savings.toLocaleString("sv-SE")}&nbsp;kr ({price.savingsPercent}&nbsp;%)</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-xs text-muted-foreground mb-5">Prislista 2027, uppdaterad 2026-11-26. Årsavtal rekommenderas, månadsbetalning finns som alternativ. Alla priser exklusive moms. {MONTHLY_BILLING_TERMS} {PREMIUM_MEETING_TERMS} År faktureras i förskott. CE/CRM-applikationerna räknas som ett produktområde; upp till tre branscher per område. Commerce, Human Resources och Project Operations är kostnadsfria tillvalsprodukter via profileringslänken och räknas inte som produktområden.</p>
              <h4 className="font-semibold mb-2">Processen</h4>
              <ol className="list-decimal pl-5 space-y-1 text-sm text-muted-foreground mb-5">
                <li>Ni beställer Premium (och vid behov affärsförmedlingsavtalet).</li>
                <li>Ni kompletterar profilen med produktområden, branscher, kundcase och experter.</li>
                <li>Redaktionen granskar uppgifterna och beslutar om verifiering.</li>
                <li>Profilen publiceras med märket Verifierad partner.</li>
                <li>Löpande profilstatistik och kvartalsvis genomgång.</li>
              </ol>
              <div className="flex flex-wrap items-center gap-3"><PartnerOrderDialog /><PartnerOfferDownload /></div>
            </div>
          </div>
          <p className="mt-8 max-w-3xl text-sm text-muted-foreground">Kommersiella avtal påverkar aldrig vilka lösningar eller partners som bedöms relevanta för köparen. Verifiering beslutas manuellt av d365.se-redaktionen, aldrig automatiskt genom betalning.</p>
        </div>
      </section>

      <FindersFeeSection cta={
        <div className="flex flex-wrap gap-3">
          <ContactFormDialog
            buyerForm={false}
            title="Begär affärsförmedlingsavtal"
            description="Fyll i era kontaktuppgifter så skickar vi partner- och förmedlingsavtalet."
            subject="Ansökan: Affärsförmedlingsavtal"
          >
            <Button size="lg" onClick={() => bookClick("affarsmojligheter")}>
              <Mail className="w-4 h-4 mr-2" aria-hidden="true" />
              Begär affärsförmedlingsavtal
            </Button>
          </ContactFormDialog>
          <PartnerOfferDownload />
          <Button asChild size="lg" variant="link"><Link to="/partnerprogram/affarsformedling/">Affärsförmedling som egen sida<ArrowRight className="w-4 h-4 ml-2" aria-hidden="true" /></Link></Button>
        </div>
      } />

      <section className="py-8 bg-secondary/30 border-y border-border"><div className="container mx-auto max-w-6xl px-4 sm:px-6"><h2 className="text-2xl font-bold mb-3">Bli hittad utan köpt placering</h2><p className="max-w-3xl text-muted-foreground">Kommersiella avtal påverkar aldrig relevansordningen eller rekommendationerna. Mer komplett information hjälper oss att bedöma när ni passar. En relevant partner kan finnas med utan ett betalt avtal.</p><h3 className="mt-6 text-lg font-semibold">Generella kommersiella principer</h3><ul className="mt-2 max-w-3xl list-disc pl-5 space-y-1 text-sm text-muted-foreground">{COMMERCIAL_PRINCIPLES.map((p) => <li key={p}>{p}</li>)}</ul></div></section>
      <PartnerProfileCheck initialSlug={partnerSlug} />
      <VerifiedPartnerBadgeEmbed />
      <details id="profiljamforelse" className="container mx-auto max-w-6xl px-4 sm:px-6 py-6 scroll-mt-64">
        <summary className="cursor-pointer text-lg font-semibold py-3 scroll-mt-64">Se skillnaden mellan profiler</summary>
      {/* 2b. BENCHMARK: Basic vs profilerad referensprofil */}
      <PartnerProgramBenchmark
        partnerSlug={partnerSlug}
        renderBookCta={(onClick) => (
          <ContactFormDialog buyerForm={false}
            title="Ansök om en egen profileringslänk"
            description="Fyll i era kontaktuppgifter så skickar vi en profileringslänk där ni kan uppdatera er partnerprofil på d365.se."
            subject="Profileringslänk"
          >
            <Button
              size="lg"
              onClick={() => {
                onClick();
                bookClick("benchmark");
              }}
            >
              <Calendar className="w-4 h-4 mr-2" aria-hidden="true" />
              Ansök om en egen profileringslänk
            </Button>
          </ContactFormDialog>
        )}
      />

      </details>

      <section id="inside" aria-labelledby="inside-rubrik" className="py-10 md:py-14 scroll-mt-64">
        <div className="container mx-auto max-w-6xl px-4 sm:px-6">
          <h2 id="inside-rubrik" className="text-2xl md:text-3xl font-bold mb-3">Videointervju i d365.se INSIDE</h2>
          <p className="max-w-3xl text-muted-foreground mb-6">
            Låt era experter berätta med egna ord. Thomas Laine intervjuar er om specialisering, kundbehov och erfarenheter. Intervjun lyfts fram på startsidan, på sidan för d365.se INSIDE, på er partnerprofil och på YouTube, med en artikel som sammanfattar samtalet. INSIDE är ett tillval för Premiumpartners och kostar 4&nbsp;900 kr, exklusive moms.
          </p>
          <D365InsideSection headingLevel="h3" audience="partner" maxEarlier={3} />
        </div>
      </section>

      <section id="expertinnehall" className="py-10 md:py-14 scroll-mt-64">
        <div className="container mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="text-2xl md:text-3xl font-bold mb-5">Fördjupning om synlighet och expertinnehåll</h2>
          <Accordion type="multiple">
            <AccordionItem value="synlighet">
              <AccordionTrigger>Hur kan er profil bidra till sök- och AI-synlighet?</AccordionTrigger>
              <AccordionContent><div ref={seoRef} className="max-w-3xl space-y-3 text-muted-foreground">
                <p className="font-medium text-foreground">Sökmotorer och AI-tjänster värderar vad andra säger om ett företag, inte bara vad företaget säger om sig självt. En verifierad profil på d365.se är en utomstående källa som bekräftar era produktområden, branscher och kundcase. Det ger era egna uppgifter mer tyngd och gör det lättare för både köpare och AI-tjänster att förstå vad ni är bra på.</p>
                <p>En indexerbar profil med tydliga produktområden, branscher, kundcase och expertinnehåll ger sökmotorer och AI-tjänster ytterligare en källa om er verksamhet. Era egna beskrivningar av kunder och projekt är grunden.</p>
                <p>d365.se garanterar inte sökplaceringar, AI-citeringar eller leadvolymer. Värdet är ett mer komplett och kontrollerbart underlag för företag som utvärderar lösningar och partners.</p>
              </div></AccordionContent>
            </AccordionItem>
            <AccordionItem value="inside">
              <AccordionTrigger>Vad innebär d365.se INSIDE?</AccordionTrigger>
              <AccordionContent><div ref={videoRef} className="max-w-3xl space-y-3 text-muted-foreground">
                <p>En redaktionell intervju med era experter om specialisering, kundbehov och erfarenheter. Den kan publiceras på d365.se, på partnerprofilen och på YouTube, med sammanfattning och expertcitat.</p>
                <p>INSIDE gäller endast partners med Premium. Produktion och distribution kostar 4&nbsp;900 kr, exklusive moms. Redaktionellt ansvar ligger hos d365.se; betalning köper inte en viss slutsats.</p>
              </div></AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>
      </section>

      <section id="isv-avtal" className="py-10 md:py-14 scroll-mt-64">
        <div className="container mx-auto max-w-6xl px-4 sm:px-6">
          <p className="text-sm font-semibold uppercase tracking-wide text-accent mb-2">Avtal 3 · ISV-avtal</p>
          <h2 className="text-2xl md:text-3xl font-bold mb-4">ISV Presence för leverantörer av tilläggslösningar</h2>
          <p className="max-w-3xl lg:max-w-none text-muted-foreground mb-5">En kund som utvärderar Business{"\u00a0"}Central, Finance &amp; Supply Chain, Sales eller Customer{"\u00a0"}Service kan behöva tilläggsapplikationer eller branschlösningar. ISV Presence presenterar era produkter i de köpsituationerna, före, under eller efter valet av partner.</p>
          <ul className="grid gap-2 sm:grid-cols-2 text-sm text-muted-foreground mb-5">
            {["Leverantörspresentation och egna produktsidor per produkt", "Funktioner, användningsområden och kundnytta", "Koppling till Dynamics\u00a0365-produkter och teknisk modell (inbyggd eller ansluten)", "Logotyp, webblänk, kontakt och demofilmer (kräver verifiering)"].map((t) => <li key={t} className="flex gap-2"><Check className="w-4 h-4 text-accent shrink-0 mt-0.5" aria-hidden="true" />{t}</li>)}
          </ul>
          <p className="text-sm text-muted-foreground mb-5">5{"\u00a0"}000{"\u00a0"}kr/år inklusive tre produkter, <span className="font-semibold text-destructive">introduktionspris 3{"\u00a0"}500{"\u00a0"}kr första året</span>, 500{"\u00a0"}kr per extra produkt, exklusive moms.</p>
          <Button asChild variant="outline"><Link to="/isvprogram/">Utforska ISV Presence<ArrowRight className="w-4 h-4 ml-2" aria-hidden="true" /></Link></Button>
        </div>
      </section>

      <section id="kom-igang" className="py-14 md:py-20 bg-secondary/30 border-y border-border scroll-mt-64">
        <div className="container mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-8">Enkelt att komma igång</h2>
          <div className="grid gap-5 md:grid-cols-3">
            {[
              {
                n: "1",
                t: "Vi tar fram ett första underlag",
                d: "d365.se utgår från information som redan finns på er webbplats, publika källor och det material ni skickar till oss.",
              },
              {
                n: "2",
                t: "Ni verifierar och kompletterar",
                d: "Ni säkerställer att produkter, kompetenser, branscher, kundtyper, case och kontaktinformation är korrekta.",
              },
              {
                n: "3",
                t: "Vi publicerar och utvecklar profilen",
                d: "Nya profiler granskas av d365.se innan de publiceras. Därefter syns verifierade partners egna ändringar direkt. För Premiumpartners kan profilen kompletteras med expertintervju i d365.se INSIDE.",
              },
            ].map((s) => (
              <div key={s.n} className="rounded-xl border border-border bg-card p-6">
                <span className="inline-flex w-8 h-8 rounded-full bg-primary text-primary-foreground items-center justify-center font-bold mb-3">
                  {s.n}
                </span>
                <h3 className="text-lg font-semibold text-foreground mb-2">{s.t}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{s.d}</p>
              </div>
            ))}
          </div>
          <h3 className="text-lg font-semibold text-foreground mt-10 mb-4">Vad vi åtar oss</h3>
          <ul className="grid gap-3 md:grid-cols-2 max-w-4xl">
            {[
              "Publicering inom 10 arbetsdagar från att underlaget är komplett",
              "Verifierade partners ändringar i profilen syns direkt",
              "Kvartalsvis genomgång av profilen tillsammans med er",
              "Statistik över profilvisningar",
              "En namngiven kontaktperson på d365.se",
            ].map((i) => (
              <li key={i} className="flex gap-2 text-sm text-foreground">
                <Check className="w-4 h-4 text-accent shrink-0 mt-0.5" aria-hidden="true" />
                {i}
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-col sm:flex-row gap-3">
            <CheckButton placement="process" />
            <BookButton placement="process" label="Boka en genomgång" />
          </div>
        </div>
      </section>

      {/* 10. SOCIAL PROOF */}
      <section className="py-14 md:py-20">
        <div className="container mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-3">
            Partners med partnerverifierad profil på d365.se
          </h2>
          <p className="text-muted-foreground mb-8 max-w-3xl">
            {VERIFIED_PARTNERS.length} Dynamics&nbsp;365-partners har idag en partnerverifierad profil där
            kompetens, branscherfarenhet och kundcase är verifierade av partnern själv och publicerade.
          </p>
          <ul className="grid gap-3 grid-cols-2 md:grid-cols-4 lg:grid-cols-5">
            {VERIFIED_PARTNERS.map((p) => (
              <li key={p.slug}>
                <Link
                  to={`/partner/${p.slug}/`}
                  onClick={() => profileClick("social_proof")}
                  className="h-full flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-3 hover:border-accent/60 transition-colors"
                >
                  <BadgeCheck className="w-4 h-4 text-accent shrink-0" aria-hidden="true" />
                  <span className="text-sm font-medium text-foreground leading-tight">{p.name}</span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-sm text-muted-foreground max-w-3xl">
            d365.se utvecklar successivt mer statistik kring hur partners hittas och jämförs.
          </p>
        </div>
      </section>


      {/* 12. FAQ */}
      <section id="vanliga-fragor" className="py-10 md:py-14 scroll-mt-64">
        <div className="container mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-8">Vanliga frågor</h2>
          <Accordion
            type="single"
            collapsible
            className="max-w-3xl"
            onValueChange={(v) => {
              if (v) track("partnerprogram_faq_open", "content_view", partnerSlug, { question: v });
            }}
          >
            {faqs.map((f) => (
              <AccordionItem key={f.question} value={f.question}>
                <AccordionTrigger className="text-left text-base font-semibold">
                  {f.question}
                </AccordionTrigger>
                <AccordionContent className="text-muted-foreground">{f.answer}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      <section className="py-12 md:py-16 bg-secondary/30 border-t border-border">
        <div className="container mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="text-2xl md:text-3xl font-bold mb-4">Vilken närvaro passar ert företag?</h2>
          <p className="text-muted-foreground max-w-3xl mb-6">Vi går gärna igenom er partnerprofil och hjälper er att förstå vad som ingår.</p>
          <BookButton placement="footer" variant="default" label="Prata med oss om er närvaro" />
        </div>
      </section>

      </main>
      <Footer />
    </div>
  );
};

export default Partnerprogram;
