import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Calculator, Users, UserSearch, Sparkles, Puzzle, ArrowLeftRight, FolderCheck, Check } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEOHead from "@/components/SEOHead";
import NoscriptSEO from "@/components/NoscriptSEO";
import { OrganizationSchema, WebSiteSchema } from "@/components/StructuredData";
import AdvisoryOffer from "@/components/advisory/AdvisoryOffer";
import { Button } from "@/components/ui/button";
import { HERO_NODES } from "@/components/home/DecisionModel";
import { HOME_PRODUCTS, HOME_INDUSTRIES } from "@/components/home/HomeEntrySections";
import HomeEditorialPreview from "@/components/home/HomeEditorialPreview";
import HomeFeaturedArticle from "@/components/home/HomeFeaturedArticle";
import HomeMiljonfraga from "@/components/home/HomeMiljonfraga";
import aiImage from "@/assets/home-preview-ai-business-processes.png.asset.json";
import thomasPhoto from "@/assets/thomas/thomas-laine-portratt.webp.asset.json";
import michaelPhoto from "@/assets/michael-uhman.jpg";
import { ORGANIZATION } from "@/data/organization";
import { siteText } from "@/data/siteTexts";
import { nowrapBrand } from "@/lib/nowrapBrand";
import { track } from "@/lib/track";
import { trackFunnelEvent } from "@/utils/trackFunnelEvent";
import type { PublicMiljonfraga } from "@/lib/miljonfragan";

// Senast granskat innehåll på startsidan. Ändras manuellt vid innehållsändringar.
const HOME_LAST_UPDATED = "2026-12-17";

const tools = [
  { icon: Users, title: "Hitta rätt partner", text: "Sök efter produkt, bransch och geografi.", to: "/valjdynamics365partner/", entryId: "partners" },
  { icon: Calculator, title: "Vad kostar det?", text: "Räkna på licenser och införande.", to: "/kostnad/", entryId: "cost" },
  { icon: UserSearch, title: "Hitta expert eller konsult", text: "Hitta kompetens för ert uppdrag.", to: "/kompetens/", entryId: "expert" },
  { icon: Sparkles, title: "Fråga d365.se", text: "Digitala svar om lösningar och möjligheter.", to: "/fraga/", entryId: "ask" },
  { icon: Puzzle, title: "Tillägg och appar", text: "Utforska lösningar som kompletterar systemet.", to: "/tillagg/", entryId: "isv" },
  { icon: ArrowLeftRight, title: "Jämför partners", text: "Jämför partners sida vid sida.", to: "/jamfor-partners/", entryId: "compare" },
];

const trust = ["Köparens perspektiv", "Kostnadsfri vägledning", "Ni väljer själva nästa steg"];

/** Samma intressesignaler som situationskorten alltid skickat: vad besökaren valde, inte hur långt köpet kommit. */
function trackSituation(n: (typeof HERO_NODES)[number]) {
  const meta = { source_page: "/", card_id: n.cardId, intent_type: n.intentType ?? null, destination: n.to, timestamp: new Date().toISOString() };
  track("hero_intent_clicked", { card_id: n.cardId, source_page: meta.source_page, initial_intent: n.intentType ?? null, buyer_stage: null, destination: n.to, timestamp: meta.timestamp });
  track("home_path_click", { path: n.title, to: n.to, ...meta });
  trackFunnelEvent({ event_type: "journey", event_name: "homepage_journey_selected", metadata: { journey_type: n.journey, to: n.to, ...meta } });
}

/** Startsida 2027 (Thomas 2026-12-08): kompakt köpguide med redaktionella flöden. */
export default function Index({ initialQuestions = null }: { initialQuestions?: PublicMiljonfraga[] | null }) {
  const root = useRef<HTMLDivElement>(null);
  const [navHeight, setNavHeight] = useState(112);
  useEffect(() => {
    const nav = root.current?.querySelector("nav");
    if (!nav) return;
    const measure = () => setNavHeight(nav.getBoundingClientRect().bottom);
    measure();
    const observer = new ResizeObserver(measure); observer.observe(nav);
    return () => observer.disconnect();
  }, []);
  return <div ref={root} className="home-preview min-h-screen bg-background text-foreground">
    <SEOHead title="Dynamics 365 i Sverige: översikt, kostnad och partners" description="Vad är Microsoft Dynamics 365? Översikt över CRM- och affärssystem (ERP), priser i SEK, kostnadsfri behovsanalys och svenska partners per bransch." canonicalPath="/" ogImage="https://d365.se/og-erp.png" dateModified={HOME_LAST_UPDATED} />
    <OrganizationSchema />
    <WebSiteSchema />
    <NoscriptSEO
      title="Microsoft Dynamics 365 Sverige – guide till ERP & CRM"
      description="d365.se är en guide till Microsoft Dynamics 365. Vi hjälper svenska företag att jämföra ERP- och CRM-lösningar. Du kan hitta och jämföra Dynamics 365-partners och göra en kostnadsfri behovsanalys."
      sections={[
        { heading: "Vad är Microsoft Dynamics 365?", text: "Microsoft Dynamics 365 är Microsofts molnplattform för affärssystem (ERP) och kundhantering (CRM). Business Central och Finance & Supply Chain Management används för ERP. Sales, Customer Service, Field Service och Customer Insights används för CRM." },
        { heading: "Hitta rätt Dynamics 365-partner i Sverige", text: "Rätt partner avgör om projektet lyckas. En bra partner har erfarenhet av er bransch. Den har referenskunder av liknande storlek. Den kan också den applikation ni ska införa." },
      ]}
    />
    <Navbar />
    <main>
      <section aria-labelledby="preview-home-title" className="relative border-b border-border bg-[hsl(var(--hero-dark))] pb-5 text-primary-foreground" style={{ paddingTop: navHeight + 32 }}>
        <div className="container mx-auto max-w-6xl px-4 sm:px-6">
          <p className="mb-2 text-xs font-bold uppercase text-[hsl(var(--accent-dark-zone))]">Köpguiden till Microsofts affärsapplikationer</p>
          <h1 id="preview-home-title" className="mb-4 text-[20px] font-bold leading-tight sm:text-[32px] lg:text-[40px]">Rätt <span className="whitespace-nowrap">Microsoft&nbsp;Dynamics&nbsp;365-beslut</span> börjar här.</h1>
          <div className="grid items-start gap-5 md:grid-cols-[minmax(0,1fr)_350px] lg:gap-8">
            <div>
              <p className="max-w-2xl text-base leading-relaxed text-primary-foreground/85">Ska ni välja ett nytt CRM- eller affärssystem (ERP), hitta rätt partner eller utveckla er befintliga <span className="whitespace-nowrap">Dynamics&nbsp;365-lösning</span>?</p>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-primary-foreground/75">Förstå alternativen, jämför lösningar och hitta rätt kompetens, även inom AI och agenter.</p>
              <Button asChild size="lg" className="mt-5 w-full sm:w-auto"><Link to="/kom-igang/" data-home-primary-cta onClick={() => track("home_primary_cta_click", { to: "/kom-igang/" })}>Starta behovsguiden<ArrowRight className="h-4 w-4" /></Link></Button>
              <p className="mt-2 text-xs text-primary-foreground/65">Cirka 3 minuter. Ingen e-post krävs.</p>
              <ul aria-label="Så arbetar d365.se" className="mt-5 hidden flex-wrap gap-x-5 gap-y-2 border-t border-primary-foreground/15 pt-4 text-xs font-semibold text-primary-foreground/85 sm:flex">{trust.map(t => <li key={t} className="flex items-center gap-1.5 whitespace-nowrap"><Check className="h-3.5 w-3.5 shrink-0 text-[hsl(var(--accent-dark-zone))]" />{t}</li>)}</ul>
            </div>
            <AdvisoryOffer className="home-preview-advisory" variant="card" placement="home" pageType="startsida" heading="Osäker på nästa steg?" text="Bolla er situation med mig, även utan ett färdigt projekt." cta="Ställ en fråga till Thomas" />
          </div>
          <nav aria-labelledby="preview-situations" className="mt-4 border-t border-primary-foreground/20 pt-4">
            <h2 id="preview-situations" className="mb-3 text-lg font-bold">Vilken situation befinner ni er i?</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{HERO_NODES.map(n => <Button asChild key={n.cardId} variant="ghost" className="h-auto min-h-32 w-full flex-col items-start justify-start gap-2 whitespace-normal rounded-lg border border-primary-foreground/20 p-3 text-left text-primary-foreground transition-all duration-200 hover:-translate-y-0.5 hover:border-[hsl(var(--accent-dark-zone))] hover:bg-primary-foreground/15 hover:text-primary-foreground hover:shadow-[0_0_0_1px_hsl(var(--accent-dark-zone)),0_10px_28px_hsl(var(--accent-dark-zone)/0.3)] focus-visible:border-[hsl(var(--accent-dark-zone))] focus-visible:bg-primary-foreground/15"><Link to={n.to} data-card-title={n.title} onClick={() => trackSituation(n)}><n.icon className="h-5 w-5 shrink-0 text-[hsl(var(--accent-dark-zone))]" /><span className="text-base font-bold leading-snug">{n.title}</span><span className="text-xs font-normal leading-relaxed text-primary-foreground/70">{n.text}</span><span className="mt-auto pt-1 text-xs font-semibold">{n.cta} →</span></Link></Button>)}</div>
          </nav>
        </div>
      </section>
      <section aria-labelledby="preview-tools" className="border-b border-border bg-card py-7">
        <div className="container mx-auto max-w-6xl px-4 sm:px-6"><h2 id="preview-tools" className="mb-5 text-xl font-bold">Vet ni redan vad ni söker?</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{tools.map(t => <Button asChild key={t.to} variant="outline" className="home-preview-tool h-auto min-h-24 whitespace-normal border-border bg-card p-4 text-left text-foreground hover:border-primary hover:bg-card hover:text-foreground"><Link to={t.to} onClick={() => track("home_direct_entry_click", { entry_id: t.entryId, to: t.to })} className="flex justify-start gap-3"><t.icon className="h-5 w-5 shrink-0 text-accent" /><span className="min-w-0 flex-1"><span className="block text-sm font-bold">{t.title}</span><span className="mt-1 block text-xs font-normal text-muted-foreground">{t.text}</span></span><ArrowRight className="h-4 w-4 shrink-0 text-accent" /></Link></Button>)}</div>
        </div>
      </section>
      <HomeFeaturedArticle />
      <HomeMiljonfraga initialQuestions={initialQuestions} />
      <section aria-labelledby="preview-ai" className="home-preview-ai overflow-hidden py-6 text-primary-foreground sm:py-7">
        <div className="container mx-auto grid max-w-6xl items-center gap-6 px-4 sm:px-6 md:grid-cols-2">
          <div><p className="mb-2 text-xs font-bold uppercase text-[hsl(var(--accent-dark-zone))]">Framtidens affärsprocesser</p><h2 id="preview-ai" className="text-2xl font-bold sm:text-3xl">AI, Copilot och agenter</h2><p className="mt-3 max-w-xl text-sm leading-relaxed text-primary-foreground/80">Vad innebär AI och autonoma agenter för era affärsprocesser, befintliga system och framtida investeringar?</p><Button asChild variant="ghost" className="mt-5 border border-primary-foreground/30 bg-transparent text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"><Link to="/ai/">Utforska AI och agenter<ArrowRight className="h-4 w-4" /></Link></Button></div>
          <img src={aiImage.url} alt="AI-agenter kopplar samman fakturahantering, lager, kundservice och analys" loading="lazy" width={1792} height={1008} className="aspect-video w-full object-contain md:w-[82%] md:justify-self-end" />
        </div>
      </section>
      <section aria-labelledby="preview-products" className="border-b border-border py-9">
        <div className="container mx-auto max-w-6xl px-4 sm:px-6"><h2 id="preview-products" className="mb-5 text-2xl font-bold">Utforska lösningarna</h2><div className="grid gap-6 md:grid-cols-3">{HOME_PRODUCTS.slice(0,3).map(p => <div key={p.to} className="min-w-0 border-t border-border pt-4"><p.icon className="mb-3 h-6 w-6 text-accent" /><h3 className="text-lg font-bold">{p.title}</h3><p className="mt-2 text-sm text-muted-foreground">{nowrapBrand(p.text)}</p><Button asChild variant="link" className="mt-2 px-0"><Link to={p.to} onClick={() => track("home_product_click", { product: p.to })}>Se lösningen<ArrowRight className="h-4 w-4" /></Link></Button></div>)}</div><nav aria-label="Lösningar per bransch" className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-border pt-4">{HOME_INDUSTRIES.map(i => <Button asChild variant="link" className="h-auto p-0 text-sm text-muted-foreground" key={i.to}><Link to={i.to} onClick={() => track("home_industry_click", { industry: i.to })}>{i.label}<ArrowRight className="h-3 w-3" /></Link></Button>)}</nav></div>
      </section>
      <section aria-labelledby="preview-plan" className="border-b border-border bg-secondary/30 py-7"><div className="container mx-auto flex max-w-6xl flex-col gap-4 px-4 sm:flex-row sm:items-center sm:px-6"><FolderCheck className="h-8 w-8 shrink-0 text-accent" /><div className="flex-1"><h2 id="preview-plan" className="text-xl font-bold">Samla ert beslutsunderlag i Min plan</h2><p className="mt-1 text-sm text-muted-foreground">Samla behov, lösningsval, kalkyler och valda partners utan konto. Fortsätt när det passar er.</p></div><Button asChild variant="outline"><Link to="/underlag/" onClick={() => track("home_plan_click", {})}>Öppna Min plan<ArrowRight className="h-4 w-4" /></Link></Button></div></section>
      <HomeEditorialPreview />
      <section aria-labelledby="preview-about" className="border-b border-border py-8"><div className="container mx-auto grid max-w-6xl gap-6 px-4 sm:px-6 lg:grid-cols-2">
        <div><p className="mb-2 text-xs font-bold uppercase text-accent">Utifrån era behov</p><h2 id="preview-about" className="text-2xl font-bold">En köpguide på era villkor</h2><p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">d365.se hjälper er att förstå alternativen, utvärdera lösningar och fatta välgrundade beslut inom Microsofts affärsapplikationer. Era behov är utgångspunkten, inte en enskild leverantörs erbjudande.</p><Button asChild variant="link" className="mt-3 h-auto justify-start px-0"><Link to="/om-oss/">Möt personerna bakom d365.se<ArrowRight className="h-4 w-4" /></Link></Button></div>
        <div className="grid gap-5 sm:grid-cols-2">{ORGANIZATION.advisors.map((advisor, i) => <div key={advisor.name} className="flex items-start gap-3"><img src={i === 0 ? thomasPhoto.url : michaelPhoto} alt={advisor.name} loading="lazy" width={64} height={64} className="h-16 w-16 shrink-0 rounded-full object-cover object-top" /><div className="min-w-0"><h3 className="text-base font-bold">{advisor.name}</h3><p className="mt-1 text-xs leading-relaxed text-muted-foreground">{nowrapBrand(siteText(i === 0 ? "founder.thomas.role" : "founder.michael.role"))}</p></div></div>)}</div>
      </div></section>
    </main>
    <Footer />
  </div>;
}
