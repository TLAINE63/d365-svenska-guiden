import { useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Calendar, Check, Mail } from "lucide-react";

import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEOHead from "@/components/SEOHead";
import ContactFormDialog from "@/components/ContactFormDialog";
import FindersFeeSection from "@/components/partner/FindersFeeSection";
import { Button } from "@/components/ui/button";
import { BreadcrumbSchema, FAQSchema } from "@/components/StructuredData";
import { trackFunnelEvent } from "@/utils/trackFunnelEvent";
import { PARTNER_BOOKING_URL } from "@/data/organization";
import { FINDERS_FEE_CAP_TEXT, FINDERS_FEE_PERIOD_TEXT, FINDERS_FEE_VALUE_TEXT } from "@/lib/partnerOrder";
import heroScene from "@/assets/journey/scene6-agreement.jpg";

/** Fokuserad sida för Affärsförmedling. Villkor, priser och räkneexempel kommer från FindersFeeSection, samma som på Partnerprogram. */
const TITLE = "Affärsförmedling för Dynamics 365-partners | d365.se";
const DESCRIPTION = "Kvalificerade affärsmöjligheter inom Dynamics 365 utan fast avgift. Kundmöten är kostnadsfria. Provision bara vid vunnen affär: 5 % med Grundprofil, 2,5 % med Premium.";

const breadcrumbs = [
  { name: "Hem", url: "https://d365.se/" },
  { name: "För partners", url: "https://d365.se/partnerprogram/" },
  { name: "Affärsförmedling", url: "https://d365.se/partnerprogram/affarsformedling/" },
];

const FACTS = [
  { value: "0\u00A0kr", label: "Fast avgift", text: "Grundprofilen är kostnadsfri. Inget abonnemang krävs." },
  { value: "0\u00A0kr", label: "Per kundmöte", text: "Kundmöten är kostnadsfria, oavsett profilnivå." },
  { value: "5\u00A0%", label: "Vid vunnen affär", text: `Med Grundprofil. Med Premium 2,5\u00A0%. ${FINDERS_FEE_CAP_TEXT}` },
];

const FITS = [
  "Ni vill ha nya affärer utan att binda upp en marknadsbudget.",
  "Ni vill se behovet först och själva välja vilka förfrågningar ni går vidare med.",
  "Ni har kapacitet att ta emot nya projekt, partnerbyten eller expertuppdrag.",
];

const faqs = [
  { question: "Finns det ett tak för avgiften?", answer: `${FINDERS_FEE_CAP_TEXT} Med Premium nås taket vid 4 miljoner kr och med Grundprofil vid 2 miljoner kr i ${FINDERS_FEE_VALUE_TEXT}. Högre värde ger ingen ytterligare provision för samma affär.` },
  { question: "Behöver vi Premium för att vara med?", answer: "Nej. Det räcker med en kostnadsfri Grundprofil. Med Premium halveras provisionssatsen från 5 % till 2,5 %, men Premium är inget krav." },
  { question: "Vad kostar ett möte?", answer: `Ingenting. Kundmöten är kostnadsfria för både Premium och Grundprofil. Ni betalar bara en provision om ni vinner affären, på ${FINDERS_FEE_VALUE_TEXT}. ${FINDERS_FEE_CAP_TEXT}` },
  { question: "Måste vi tacka ja till alla förfrågningar?", answer: "Nej. Ni får se behovsanalysen först och tackar ja eller nej till varje förfrågan." },
  { question: "Hur vet ni vad vi har fakturerat?", answer: `När ni tackar ja registreras introduktionen. Vunnen affär rapporteras inom 14 dagar och fakturerat värde kvartalsvis under ${FINDERS_FEE_PERIOD_TEXT}. Vi kan be om underlag som styrker det rapporterade värdet.` },
  { question: "Kan ni lova ett visst antal affärsmöjligheter?", answer: "Nej. d365.se lovar inga volymer. Vi förmedlar en förfrågan när en köpare har ett konkret behov som passar er kompetens och själv vill bli introducerad." },
  { question: "Påverkar avtalet hur vi visas för köpare?", answer: "Nej. Kommersiella avtal påverkar aldrig relevansordningen i partnersökningen eller vilka partners köparen föreslås." },
];

const track = (event_name: string, event_type: "content_view" | "cta_click", placement?: string) =>
  trackFunnelEvent({ event_type, event_name, metadata: placement ? { placement } : {} });

function RequestButton({ placement, variant }: { placement: string; variant?: "default" | "outline" }) {
  return (
    <ContactFormDialog
      buyerForm={false}
      title="Begär affärsförmedlingsavtal"
      description="Fyll i era kontaktuppgifter så skickar vi partner- och förmedlingsavtalet."
      subject="Ansökan: Affärsförmedlingsavtal"
    >
      <Button size="lg" variant={variant} onClick={() => track("affarsformedling_request_click", "cta_click", placement)}>
        <Mail className="w-4 h-4 mr-2" aria-hidden="true" />
        Begär affärsförmedlingsavtal
      </Button>
    </ContactFormDialog>
  );
}

const Affarsformedling = () => {
  useEffect(() => { track("affarsformedling_page_view", "content_view"); }, []);

  return (
    <div className="min-h-screen bg-background">
      <SEOHead title={TITLE} description={DESCRIPTION} canonicalPath="/partnerprogram/affarsformedling" keywords="affärsförmedling Dynamics 365, kvalificerade affärsmöjligheter, Dynamics 365 partner, leads Dynamics 365" />
      <BreadcrumbSchema items={breadcrumbs} />
      <FAQSchema faqs={faqs} />
      <Navbar />
      <main>
        <header className="pt-28 pb-12 md:pt-32 md:pb-16 bg-gradient-to-b from-secondary/40 to-background border-b border-border">
          <div className="container mx-auto max-w-6xl px-4 sm:px-6">
            <nav aria-label="Brödsmulor" className="mb-4 text-sm text-muted-foreground">
              <Link to="/partnerprogram/" className="underline underline-offset-4 hover:text-foreground">Partnerprogram</Link>
              <span aria-hidden="true"> / </span>
              <span className="text-foreground">Affärsförmedling</span>
            </nav>
            <div className="grid gap-8 lg:grid-cols-2 items-center">
              <div>
                <p className="text-sm font-semibold uppercase tracking-wide text-accent mb-3">Affärsförmedling för <span className="whitespace-nowrap">Dynamics&nbsp;365-partners</span></p>
                <h1 className="text-3xl md:text-4xl font-bold leading-tight text-foreground mb-5 [text-wrap:balance]">Kvalificerade affärsmöjligheter. Ingen fast avgift.</h1>
                <p className="text-lg text-muted-foreground mb-6">Vi hjälper företag som utvärderar CRM- och affärssystem (ERP) att beskriva sitt behov. Ni ser behovsanalysen först och tackar ja eller nej. Kundmöten är kostnadsfria och ni betalar bara när ni vinner en affär.</p>
                <div className="flex flex-wrap gap-3">
                  <RequestButton placement="hero" />
                  <Button asChild size="lg" variant="outline"><a href="#affarsmojligheter">Så fungerar det<ArrowRight className="w-4 h-4 ml-2" aria-hidden="true" /></a></Button>
                </div>
              </div>
              <img src={heroScene} alt="Kundmöte mellan köpare och partner runt ett mötesbord" width={960} height={540} fetchPriority="high" className="w-full rounded-xl aspect-video object-cover border border-border" />
            </div>
            <ul className="mt-10 grid gap-4 sm:grid-cols-3">
              {FACTS.map((f) => (
                <li key={f.label} className="rounded-xl border border-border bg-card p-5">
                  <p className="text-3xl font-bold text-primary whitespace-nowrap">{f.value}</p>
                  <p className="font-semibold text-foreground">{f.label}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{f.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </header>

        <section className="py-10 md:py-12" aria-labelledby="passar-rubrik">
          <div className="container mx-auto max-w-6xl px-4 sm:px-6">
            <h2 id="passar-rubrik" className="text-2xl md:text-3xl font-bold mb-5">Passar er som vill ha affärer, inte ett abonnemang</h2>
            <ul className="grid gap-3 md:grid-cols-3 text-foreground">
              {FITS.map((t) => (
                <li key={t} className="flex gap-2"><Check className="w-5 h-5 text-accent shrink-0 mt-0.5" aria-hidden="true" /><span>{t}</span></li>
              ))}
            </ul>
            <p className="mt-5 text-sm text-muted-foreground">Vi lovar inga volymer. En förfrågan förmedlas när en köpare har ett konkret behov som passar er kompetens och själv vill bli introducerad.</p>
          </div>
        </section>

        <FindersFeeSection eyebrow="Så fungerar det" cta={
          <div className="flex flex-wrap items-center gap-3">
            <RequestButton placement="terms" />
            <Button asChild size="lg" variant="outline" onClick={() => track("affarsformedling_booking_click", "cta_click", "terms")}>
              <a href={PARTNER_BOOKING_URL} target="_blank" rel="noopener noreferrer"><Calendar className="w-4 h-4 mr-2" aria-hidden="true" />Boka avtalsmöte med Thomas</a>
            </Button>
          </div>
        } />

        <section className="py-10 md:py-14" aria-labelledby="fragor-rubrik">
          <div className="container mx-auto max-w-6xl px-4 sm:px-6">
            <h2 id="fragor-rubrik" className="text-2xl md:text-3xl font-bold mb-5">Vanliga frågor om Affärsförmedling</h2>
            <div className="divide-y divide-border border-y border-border">
              {faqs.map((f) => (
                <details key={f.question} className="group py-1">
                  <summary className="cursor-pointer py-3 font-semibold text-foreground">{f.question}</summary>
                  <p className="pb-4 max-w-3xl text-muted-foreground">{f.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="py-10 md:py-12 bg-secondary/30 border-t border-border" aria-labelledby="premium-rubrik">
          <div className="container mx-auto max-w-6xl px-4 sm:px-6 flex flex-wrap items-center justify-between gap-5">
            <div className="max-w-2xl">
              <h2 id="premium-rubrik" className="text-xl md:text-2xl font-bold mb-2">Vill ni också visa mer av er kompetens?</h2>
              <p className="text-muted-foreground">Premium ger en fördjupad partnerprofil, profilstatistik och halverad provisionssats, 2,5&nbsp;%. Det är ett tillval, inget krav för Affärsförmedling.</p>
            </div>
            <Button asChild variant="outline" size="lg"><Link to="/partnerprogram/">Se hela partnerprogrammet<ArrowRight className="w-4 h-4 ml-2" aria-hidden="true" /></Link></Button>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default Affarsformedling;
