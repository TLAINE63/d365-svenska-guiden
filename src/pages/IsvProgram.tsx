import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, BadgeCheck, Box, Calendar, Check, ClipboardCheck, Code, Download, Expand, Handshake, Layers, Search, Settings, Target, Users } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEOHead from "@/components/SEOHead";
import ContactFormDialog from "@/components/ContactFormDialog";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { BreadcrumbSchema, FAQSchema, WebPageSchema } from "@/components/StructuredData";
import IsvPresentation from "@/components/isv/IsvPresentation";
import IsvProfileCheck from "@/components/isv/IsvProfileCheck";
import IsvOrderDialog from "@/components/IsvOrderDialog";
import ProgramNavigation from "@/components/ProgramNavigation";
import { PARTNER_BOOKING_URL } from "@/data/organization";
import isvOfferPdf from "@/assets/isv-erbjudande-2027.pdf.asset.json";
import IsvMarketPulse, { IsvMarketPulseSummary, useIsvMarketPulse, ISV_MARKET_SNAPSHOT } from "@/components/isv/IsvMarketPulse";
import { useIsvSolutions } from "@/hooks/useIsvSolutions";

const breadcrumbs = [
  { name: "Hem", url: "https://d365.se/" },
  { name: "För ISV-leverantörer", url: "https://d365.se/isvprogram/" },
];

const faqs = [
  {
    question: "Finns vår lösning i katalogen även utan ISV Presence?",
    answer:
      "Ja. Relevanta tilläggslösningar sammanställs i katalogen utan avgift. Utan verifiering visas ingen logotyp, ingen länk till er webbplats och inga kontaktuppgifter.",
  },
  {
    question: "Vad kostar ISV Presence?",
    answer:
      "5 000 kr per år och ISV, exklusive moms, inklusive tre verifierade produkter. Varje ytterligare verifierad produkt kostar 500 kr per år. Introduktionspris 2027: 3 500 kr för första året för de första 20 nya ISV-leverantörerna. Avgiften faktureras årsvis i förskott.",
  },
  {
    question: "Påverkar ISV Presence ordningen i katalogen?",
    answer:
      "Nej. Betalning ger ingen rankingvikt eller köpt placering. Verifiering beskriver hur uppgifterna har kontrollerats, inte att lösningen är bättre.",
  },
  {
    question: "Vi är redan verifierad partner på d365.se. Behöver vi ISV Presence?",
    answer:
      "Er leverantörsprofil räknas automatiskt som verifierad och era partneruppgifter kan visas på ISV-sidan. Varje produkt verifieras fortfarande för sig.",
  },
];

const programSections = [
  { id: "marknadspuls", label: "Marknadspuls" },
  { id: "for-isver", label: "Översikt" },
  { id: "isv-presentation", label: "Inspiration" },
  { id: "priser-innehall", label: "Prislista" },
  { id: "isv-profilkoll", label: "Profiler & jämförelser" },
  { id: "verifiering", label: "Verifiering" },
  { id: "formedling", label: "Synlighet & Affärsmöjligheter" },
  { id: "vanliga-fragor", label: "Vanliga frågor" },
];

const IsvProcessVisual = ({ compact = false }: { compact?: boolean }) => (
  <div className={compact ? "isv-process-compact" : ""} aria-label="Kundens köpprocess och partnerns val av lösning">
    <h2 className="mb-2 text-lg font-bold sm:text-xl">Kundens köpprocess <span className="text-sm font-normal">(förenklad)</span></h2>
    <ol className="grid gap-2 sm:grid-cols-4">
      {[
        { title: "Research", text: "Identifiera behov och möjliga lösningar.", icon: Search },
        { title: "Utvärdering", text: "Jämföra alternativ, nytta och totalekonomi.", icon: Layers },
        { title: "Förankring", text: "Säkerställa värde, intern enighet och resurser.", icon: Users },
        { title: "Beslut", text: "Välja lösning, partner och införande.", icon: ClipboardCheck },
      ].map(({ title, text, icon: Icon }) => (
        <li key={title} className="flex flex-col items-center gap-2 rounded-lg bg-foreground px-2 py-3 text-background">
          <Icon className="h-7 w-7 shrink-0" aria-hidden="true" />
          <div className="text-center">
            <h3 className="mb-0.5 text-base font-semibold text-inherit">{title}</h3>
            {!compact && <p className="text-xs leading-snug">{text}</p>}
          </div>
        </li>
      ))}
    </ol>
    <div className="mb-4 mt-2 flex items-center justify-between gap-3 rounded-lg bg-accent/10 px-4 py-2 text-accent">
      <ArrowLeft className="hidden h-6 w-6 shrink-0 sm:block" aria-hidden="true" />
      <p className="flex-1 text-center text-base font-bold sm:text-lg">d365.se, gör er lösning synlig och relevant genom hela köpresan</p>
      <ArrowRight className="hidden h-6 w-6 shrink-0 sm:block" aria-hidden="true" />
    </div>
    <h2 className="mb-2 text-lg font-bold sm:text-xl">Partnerns val av lösning <span className="text-sm font-normal">(i dialog med kunden)</span></h2>
    <div className="grid grid-cols-1 gap-2">
      <div className="flex items-center gap-3 rounded-lg border border-border bg-card p-3">
        <Handshake className="h-8 w-8 shrink-0 text-accent" aria-hidden="true" />
        <p className="text-sm font-semibold">Partnern analyserar behovet och lämnar förslag.</p>
      </div>
      <ol className="space-y-2">
        {[
          { title: "ISV-lösning", text: "Etablerad tilläggslösning som kan lösa behovet utan egenutveckling.", icon: Box, highlighted: true },
          { title: "Kundanpassning", text: "Skräddarsydd lösning vid unika eller mer komplexa behov.", icon: Code, highlighted: false },
          { title: "Standard", text: "Ny funktionalitet i Dynamics\u00a0365 eller anpassning av befintlig funktion.", icon: Settings, highlighted: false },
        ].map(({ title, text, icon: Icon, highlighted }) => (
          <li key={title} className={`flex flex-col gap-2 rounded-lg border px-3 py-2 sm:flex-row sm:items-center sm:gap-3 ${highlighted ? "border-accent/20 bg-accent/10" : "border-border bg-card"}`}>
            <div className={`flex items-center gap-2 sm:w-40 sm:shrink-0 ${highlighted ? "text-accent" : "text-foreground"}`}>
              <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-inherit">{title}</h3>
            </div>
            {!compact && <p className="text-[13px] leading-snug sm:border-l sm:border-border sm:pl-3">{text}</p>}
          </li>
        ))}
      </ol>
      <div className="flex flex-col justify-center rounded-lg bg-accent/10 p-3">
        <div className="mb-1 flex items-center gap-2">
          <Target className="h-6 w-6 shrink-0 text-accent" aria-hidden="true" />
          <h3 className="text-base font-bold text-accent">Er lösning på d365.se</h3>
        </div>
        <p className="text-[13px] leading-snug">Hjälp partnern att förstå när just er lösning passar och ta med den i kundens beslutsunderlag.</p>
      </div>
    </div>
    <p className="mt-2 text-xs text-muted-foreground">Illustration av möjliga lösningsval. Alternativen kan kombineras. Synlighet innebär inte garanterade rekommendationer eller affärer.</p>
  </div>
);

const IsvProgram = () => {
  const market = useIsvMarketPulse();
  const marketData = market.data ?? ISV_MARKET_SNAPSHOT;
  const solutions = useIsvSolutions();
  const vendorCount = new Set(solutions.map((s) => s.vendorSlug).filter(Boolean)).size;
  return (
    <div className="min-h-screen bg-background">
      <SEOHead
        title="För ISV-leverantörer | ISV Presence på d365.se"
        description="Visa er Dynamics 365-tilläggslösning med logotyp, webblänk och kontakt. ISV Presence 5 000 kr/år inkl. tre produkter, introduktionspris 3 500 kr första året."
        webPageSchema={false}
        canonicalPath="/isvprogram"
        dateModified="2026-12-18"
      />
      <BreadcrumbSchema items={breadcrumbs} />
      <WebPageSchema name="För ISV-leverantörer" description="ISV Presence för leverantörer av Dynamics 365-tilläggslösningar." url="https://d365.se/isvprogram/" />
      <FAQSchema faqs={faqs} />
      <Navbar />
      <main>
        <ProgramNavigation audience="isv" sections={programSections} action={
          <Button asChild variant="outline" className="ml-auto">
            <a href={PARTNER_BOOKING_URL} target="_blank" rel="noopener noreferrer">
              <Calendar className="w-4 h-4 mr-2" aria-hidden="true" />
              Boka avtalsmöte med Thomas
            </a>
          </Button>
        } />

        <section className="bg-secondary text-foreground pb-10 lg:pb-12 border-b border-border">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 lg:pt-5">
            <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
              <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-accent border-b border-primary pb-2 mb-3">ISV-program 2027</p>
            <h1 className="text-3xl sm:text-4xl font-bold leading-tight [text-wrap:balance]">
              När behovet uppstår, vilken lösning rekommenderar partnern?
            </h1>
            <p className="mt-3 mb-5 text-base sm:text-lg font-medium leading-snug border-l-4 border-primary pl-4">
              Kunden söker en lösning på ett verksamhetsbehov. Partnern utvärderar alternativen, ofta med flera vägar framåt.
            </p>
            <p className="mt-5 text-muted-foreground max-w-5xl">
              d365.se hjälper företag att upptäcka och utvärdera tilläggslösningar för Microsoft&nbsp;Dynamics&nbsp;365. Genom vårt ISV-program kan du presentera din lösning för potentiella kunder och partners som söker information, jämför alternativ och undersöker hur de kan utveckla sin Dynamics&nbsp;365-miljö.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <ContactFormDialog subject="ISV Presence" buyerForm={false}>
                <Button size="lg">
                  Anmäl intresse <ArrowRight className="w-4 h-4 ml-1" />
                </Button>
              </ContactFormDialog>
              <Button asChild size="lg" variant="outline" className="h-auto min-h-11 max-w-full whitespace-normal text-left">
                <a href={PARTNER_BOOKING_URL} target="_blank" rel="noopener noreferrer">
                  <Calendar className="w-4 h-4 mr-2" aria-hidden="true" />
                  Boka kostnadsfritt rådgivningsmöte med Thomas (d365.se)
                </a>
              </Button>
              <Button asChild size="lg" variant="outline">
                <a href={isvOfferPdf.url} download="d365-isv-erbjudande-2027.pdf"><Download className="w-4 h-4 mr-2 shrink-0" aria-hidden="true" />Ladda ner ISV-erbjudandet (PDF)</a>
              </Button>
            </div>
              </div>
              <div className="min-w-0">
                <IsvProcessVisual compact />
                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="outline" className="mt-3">
                      <Expand className="mr-2 h-4 w-4" aria-hidden="true" />Förstora ISV-processen
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-h-[95dvh] w-[calc(100%-2rem)] max-w-6xl overflow-y-auto">
                    <DialogHeader>
                      <DialogTitle>Kundens köpprocess och partnerns lösningsval</DialogTitle>
                      <DialogDescription>Illustration av möjliga lösningsval. Alternativen kan kombineras. Synlighet innebär inte garanterade rekommendationer eller affärer.</DialogDescription>
                    </DialogHeader>
                    <IsvProcessVisual />
                  </DialogContent>
                </Dialog>
              </div>
            </div>
            <IsvMarketPulseSummary data={marketData} solutionCount={solutions.length} vendorCount={vendorCount} live={market.isSuccess && !market.isPlaceholderData} />
            <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 text-sm">
              {["Synlighet hos både kunder och partners", "Produktinformation i rätt köpfas", "Underlag för dialog om relevanta behov"].map((text) => <li key={text} className="flex gap-2"><Check className="w-5 h-5 shrink-0 text-accent" aria-hidden="true" />{text}</li>)}
            </ul>

          </div>
        </section>

        <IsvMarketPulse data={marketData} failed={market.isError} />

        <section id="for-isver" className="py-10 md:py-14 scroll-mt-64">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <h2 className="text-2xl md:text-3xl font-bold mb-4">Visa vilka behov era produkter löser</h2>
            <p className="max-w-3xl text-muted-foreground mb-6">d365.se hjälper företag att hitta rätt väg framåt med Microsoft&nbsp;Dynamics&nbsp;365 och hjälper ISV-leverantörer att komma i kontakt med företag och partners som har relevanta behov.</p>
            <ul className="grid md:grid-cols-3 gap-5">
              {[
                { title: "Produkten i rätt sammanhang", text: "Beskriv funktioner, användningsområden, målgrupp och vilka produktområden lösningen kompletterar." },
                { title: "En tydlig väg till er", text: "Logotyp, webblänk och kontakt kräver både ISV Presence och verifierad leverantör och produkt." },
                { title: "Visa lösningen i praktiken", text: "Utökad produktpresentation med bilder, demofilmer, funktioner och kundcase när material finns. Möjlighet till visning på businesscentral.se för relevanta BC-appar." },
              ].map((item) => <li key={item.title}><h3 className="text-base font-semibold mb-2">{item.title}</h3><p className="text-sm text-muted-foreground">{item.text}</p></li>)}
            </ul>
          </div>
        </section>

        <IsvPresentation />

        <section id="priser-innehall" className="pt-8 pb-14 scroll-mt-64">
          <div className="max-w-6xl mx-auto px-4">
            <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-6">Prislista</h2>
            <p className="max-w-3xl text-muted-foreground mb-8 -mt-3">ISV Presence. Betalning ger aldrig högre placering eller automatisk verifiering.</p>
            <div className="grid gap-6 items-start">
              <div className="rounded-xl border-2 border-primary bg-card p-6 md:p-8 flex flex-col max-w-2xl">
                <h3 className="text-2xl font-bold text-foreground mb-2">ISV Presence - Prislista</h3>
                <p className="text-sm text-muted-foreground mb-5">Alla priser exklusive moms.</p>
                <div className="rounded-lg bg-secondary/30 p-5 mb-6 space-y-3 text-sm text-muted-foreground">
                  <h4 className="text-base font-semibold text-foreground">Vad innebär ISV Presence?</h4>
                  <p>Med ISV Presence får er produkt en utökad produktpresentation där köpare och Dynamics&nbsp;365-partners ser vilka behov lösningen löser, med logotyp, webblänk, kontakt och demofilmer.</p>
                  <p><strong className="font-semibold text-foreground">Vi verifierar uppgifterna.</strong> Innan märkena Verifierad ISV och Verifierad tilläggslösning visas går d365.se-redaktionen igenom leverantör, produkt och kopplingen till Dynamics&nbsp;365. Betalningen i sig ger aldrig verifiering.</p>
                  <p>Utan ISV Presence finns lösningen kvar som grundprofil (0 kr) i katalogen, utan logotyp, länk eller kontaktuppgifter.</p>
                </div>
                <h4 className="text-lg font-semibold text-foreground mb-3">Det här ingår</h4>
                <ul className="text-sm text-muted-foreground space-y-2 mb-6">
                  {[
                    "Tre tilläggsprodukter ingår i grundpriset",
                    "Verifieringsprocessen (grundkontroll) ingår",
                    "Logotyp, webblänk och kontaktuppgifter för verifierad leverantör och produkt",
                    "Upp till tre aktiva demofilmer från YouTube per produkt",
                    "Filmerna visas under Produktdemonstrationer i d365.se INSIDE",
                    "Märkena Verifierad ISV och Verifierad tilläggslösning med datum när respektive verifiering är godkänd",
                    "Möjlighet till visning på businesscentral.se för BC-appar",
                  ].map((t) => (
                    <li key={t} className="flex gap-2"><Check className="w-4 h-4 text-accent shrink-0 mt-0.5" aria-hidden="true" />{t}</li>
                  ))}
                </ul>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">Årspris exklusive moms</p>
                <ul className="text-sm text-foreground space-y-1 mb-4">
                  <li className="rounded-md bg-primary/10 px-3 py-2">Introduktionspris första året: <strong>3&nbsp;500&nbsp;kr</strong> <span className="text-muted-foreground">(de första 20 nya ISV-leverantörerna)</span></li>
                  <li>Ordinarie pris per ISV inklusive tre produkter: <strong>5&nbsp;000&nbsp;kr&nbsp;/&nbsp;år</strong></li>
                  <li>Per extra produkt utöver de tre som ingår: <strong>500&nbsp;kr&nbsp;/&nbsp;år</strong></li>
                  <li>Produktion av d365.se INSIDE-film: <strong>separat offert</strong></li>
                </ul>
                <p className="text-xs text-muted-foreground leading-relaxed mt-auto">Avgiften faktureras årsvis i förskott.</p>
                <IsvOrderDialog />
              </div>
            </div>
            <div id="verifiering" className="mt-8 max-w-4xl rounded-xl border border-border bg-secondary/30 p-6 scroll-mt-64">
              <h3 className="text-lg font-semibold text-foreground mb-3 flex items-center gap-2">
                <BadgeCheck className="w-5 h-5 text-accent" aria-hidden="true" /> Verifiering och avtal hålls isär
              </h3>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex gap-2"><Check className="w-4 h-4 text-accent shrink-0 mt-0.5" aria-hidden="true" />Verifieringsprocessen ingår, men verifierad status kan inte köpas eller garanteras.</li>
                <li className="flex gap-2"><Check className="w-4 h-4 text-accent shrink-0 mt-0.5" aria-hidden="true" /><span>Grundkontrollen omfattar företag, produkt och centrala uppgifter samt kopplingen till <span className="whitespace-nowrap">Dynamics 365</span>. Utökad kontroll görs bara vid behov.</span></li>
                <li className="flex gap-2"><Check className="w-4 h-4 text-accent shrink-0 mt-0.5" aria-hidden="true" />Leverantör och produkt verifieras var för sig.</li>
                <li className="flex gap-2"><Check className="w-4 h-4 text-accent shrink-0 mt-0.5" aria-hidden="true" />En verifierad produkt betyder inte att alla länder, lokala partners eller supportuppgifter är verifierade. Varje sådan uppgift har egen källa och status.</li>
                <li className="flex gap-2"><Check className="w-4 h-4 text-accent shrink-0 mt-0.5" aria-hidden="true" />Leverantörer som redan är verifierade partners på d365.se räknas automatiskt som verifierade leverantörer.</li>
                <li className="flex gap-2"><Check className="w-4 h-4 text-accent shrink-0 mt-0.5" aria-hidden="true" />Betalning påverkar aldrig ordningen i katalogen eller våra rekommendationer.</li>
              </ul>
            </div>
          </div>
        </section>

        <IsvProfileCheck />

        <section id="formedling" className="py-10 md:py-14 bg-secondary/30 border-y border-border scroll-mt-64">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <h2 className="text-2xl md:text-3xl font-bold mb-4">Synlighet &amp; Affärsmöjligheter</h2>
            <p className="max-w-3xl text-muted-foreground mb-4">Produktprofilen hjälper köpare och Dynamics&nbsp;365-partners att förstå när er lösning passar. Belagda partnerrelationer kan visas på produktsidan; en relation antas aldrig enbart för att partnern arbetar med samma produktområde.</p>
            <p className="max-w-3xl text-muted-foreground mb-6">ISV Presence innebär inte garanterade leads. Eventuell förmedling och kommersiella villkor diskuteras separat och påverkar aldrig katalogordningen eller rekommendationerna.</p>
            
            <div className="flex flex-wrap gap-3">
              <Button asChild variant="outline"><Link to="/tillagg/">Se tilläggskatalogen<ArrowRight className="w-4 h-4 ml-2" /></Link></Button>
            </div>
          </div>
        </section>

        <section id="vanliga-fragor" className="py-14 bg-muted/30 scroll-mt-64">
          <div className="max-w-6xl mx-auto px-4">
            <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-6">Vanliga frågor</h2>
            <Accordion type="single" collapsible className="max-w-4xl">
              {faqs.map((f, i) => (
                <AccordionItem key={i} value={`f${i}`}>
                  <AccordionTrigger className="text-left">{f.question}</AccordionTrigger>
                  <AccordionContent className="text-muted-foreground">{f.answer}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
            <p className="mt-8 text-sm text-muted-foreground">
              Se katalogen: <Link to="/tillagg/" className="text-primary underline underline-offset-2">Tilläggslösningar för <span className="whitespace-nowrap">Dynamics 365</span></Link>. Partner? Se <Link to="/partnerprogram/" className="text-primary underline underline-offset-2">Partnerprogram</Link>.
            </p>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default IsvProgram;
