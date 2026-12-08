import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Calculator, Users, UserSearch, Sparkles, Puzzle, ArrowLeftRight, FolderCheck } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEOHead from "@/components/SEOHead";
import AdvisoryOffer from "@/components/advisory/AdvisoryOffer";
import { Button } from "@/components/ui/button";
import { HERO_NODES } from "@/components/home/DecisionModel";
import { HOME_PRODUCTS, HOME_INDUSTRIES } from "@/components/home/HomeEntrySections";
import HomeEditorialPreview from "@/components/home/HomeEditorialPreview";
import aiImage from "@/assets/articles/ai-copilot-overview.jpg";
import { nowrapBrand } from "@/lib/nowrapBrand";
import { track } from "@/lib/track";

const tools = [
  { icon: Users, title: "Hitta rätt partner", text: "Sök efter produkt, bransch och geografi.", to: "/valjdynamics365partner/" },
  { icon: Calculator, title: "Vad kostar det?", text: "Räkna på licenser och införande.", to: "/kostnad/" },
  { icon: UserSearch, title: "Hitta expert eller konsult", text: "Hitta kompetens för ert uppdrag.", to: "/kompetens/" },
  { icon: Sparkles, title: "Fråga d365.se", text: "Digitala svar om lösningar och möjligheter.", to: "/fraga/" },
  { icon: Puzzle, title: "Tillägg och appar", text: "Utforska lösningar som kompletterar systemet.", to: "/kunskapscenter/dynamics-365-tillagg/" },
  { icon: ArrowLeftRight, title: "Jämför partners", text: "Jämför partners sida vid sida.", to: "/jamfor-partners/" },
];

export default function HomePreview() {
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
  return <div ref={root} className="min-h-screen bg-background text-foreground">
    <SEOHead title="Startsida 2027, förhandsvisning" description="Förhandsvisning av d365.se:s kompakta startsida med köpguide, personlig vägledning och aktuellt innehåll." canonicalPath="/forhandsvisning/startsida/" noIndex webPageSchema={false} dateModified="2026-12-08" />
    <Navbar />
    <main>
      <section aria-labelledby="preview-home-title" className="relative border-b border-border bg-[hsl(var(--hero-dark))] pb-7 text-primary-foreground" style={{ paddingTop: navHeight + 20 }}>
        <div className="container mx-auto max-w-6xl px-4 sm:px-6">
          <p className="mb-2 text-xs font-bold uppercase text-[hsl(var(--accent-dark-zone))]">Köpguiden till Microsofts affärsapplikationer</p>
          <h1 id="preview-home-title" className="mb-5 text-[20px] font-bold leading-tight sm:text-[32px] lg:text-[40px]">Rätt <span className="whitespace-nowrap">Microsoft&nbsp;Dynamics&nbsp;365-beslut</span> börjar här.</h1>
          <div className="grid items-start gap-5 md:grid-cols-[minmax(0,1fr)_320px] lg:gap-10">
            <div>
              <p className="max-w-2xl text-base leading-relaxed text-primary-foreground/85">Ska ni välja ett nytt CRM- eller affärssystem (ERP) eller utveckla er befintliga <span className="whitespace-nowrap">Dynamics&nbsp;365-lösning</span>?</p>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-primary-foreground/75">Förstå alternativen, jämför lösningar och hitta rätt kompetens.</p>
              <Button asChild size="lg" className="mt-5 w-full sm:w-auto"><Link to="/kom-igang/" onClick={() => track("home_primary_cta_click", { to: "/kom-igang/" })}>Starta behovsguiden<ArrowRight className="h-4 w-4" /></Link></Button>
              <p className="mt-2 text-xs text-primary-foreground/65">Kostnadsfritt. Ni väljer själva nästa steg.</p>
            </div>
            <AdvisoryOffer variant="card" placement="home" pageType="startsida" heading="Osäker på nästa steg?" text="Bolla er situation med mig, även utan ett färdigt projekt." cta="Ställ en fråga till Thomas" />
          </div>
          <nav aria-labelledby="preview-situations" className="mt-5 border-t border-primary-foreground/20 pt-4">
            <h2 id="preview-situations" className="mb-3 text-lg font-bold">Vilken situation befinner ni er i?</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{HERO_NODES.map(n => <Button asChild key={n.cardId} variant="ghost" className="h-auto min-h-36 w-full flex-col items-start justify-start gap-2 whitespace-normal rounded-lg border border-primary-foreground/20 p-3 text-left text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"><Link to={n.to}><n.icon className="h-5 w-5 shrink-0 text-[hsl(var(--accent-dark-zone))]" /><span className="text-base font-bold leading-snug">{n.title}</span><span className="text-xs font-normal leading-relaxed text-primary-foreground/70">{n.text}</span><span className="mt-auto pt-1 text-xs font-semibold">{n.cta} →</span></Link></Button>)}</div>
          </nav>
        </div>
      </section>
      <section aria-labelledby="preview-tools" className="border-b border-border bg-secondary/30 py-8">
        <div className="container mx-auto max-w-6xl px-4 sm:px-6"><h2 id="preview-tools" className="mb-5 text-xl font-bold">Vet ni redan vad ni söker?</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{tools.map(t => <Button asChild key={t.to} variant="outline" className="h-auto min-h-24 whitespace-normal bg-card p-4 text-left"><Link to={t.to} className="flex justify-start gap-3"><t.icon className="h-5 w-5 shrink-0 text-accent" /><span className="min-w-0 flex-1"><span className="block text-sm font-bold">{t.title}</span><span className="mt-1 block text-xs font-normal text-muted-foreground">{t.text}</span></span><ArrowRight className="h-4 w-4 shrink-0 text-accent" /></Link></Button>)}</div>
        </div>
      </section>
      <section aria-labelledby="preview-ai" className="relative isolate overflow-hidden bg-[hsl(var(--hero-dark))] py-10 text-primary-foreground sm:py-12">
        <img src={aiImage} alt="" loading="lazy" className="absolute inset-0 -z-20 h-full w-full object-cover" /><div className="absolute inset-0 -z-10 bg-[hsl(var(--hero-dark))]/90" />
        <div className="container mx-auto max-w-6xl px-4 sm:px-6"><p className="mb-2 text-xs font-bold uppercase text-[hsl(var(--accent-dark-zone))]">AI i verksamheten</p><h2 id="preview-ai" className="text-2xl font-bold sm:text-3xl">AI, Copilot och agenter</h2><p className="mt-3 max-w-xl text-sm leading-relaxed text-primary-foreground/80">Vad kan förändras i era affärsprocesser? Se konkreta exempel och vad ni behöver bedöma inför nästa investering.</p><Button asChild variant="outline" className="mt-5 border-primary-foreground/30 bg-transparent text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"><Link to="/ai/">Utforska AI och agenter<ArrowRight className="h-4 w-4" /></Link></Button></div>
      </section>
      <section aria-labelledby="preview-products" className="border-b border-border py-9">
        <div className="container mx-auto max-w-6xl px-4 sm:px-6"><h2 id="preview-products" className="mb-5 text-2xl font-bold">Utforska lösningarna</h2><div className="grid gap-6 md:grid-cols-3">{HOME_PRODUCTS.slice(0,3).map(p => <div key={p.to} className="min-w-0 border-t border-border pt-4"><p.icon className="mb-3 h-6 w-6 text-accent" /><h3 className="text-lg font-bold">{p.title}</h3><p className="mt-2 text-sm text-muted-foreground">{nowrapBrand(p.text)}</p><Button asChild variant="link" className="mt-2 px-0"><Link to={p.to}>Se lösningen<ArrowRight className="h-4 w-4" /></Link></Button></div>)}</div><nav aria-label="Lösningar per bransch" className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-border pt-4">{HOME_INDUSTRIES.map(i => <Button asChild variant="link" className="h-auto p-0 text-sm text-muted-foreground" key={i.to}><Link to={i.to}>{i.label}<ArrowRight className="h-3 w-3" /></Link></Button>)}</nav></div>
      </section>
      <section aria-labelledby="preview-plan" className="border-b border-border bg-secondary/30 py-7"><div className="container mx-auto flex max-w-6xl flex-col gap-4 px-4 sm:flex-row sm:items-center sm:px-6"><FolderCheck className="h-8 w-8 shrink-0 text-accent" /><div className="flex-1"><h2 id="preview-plan" className="text-xl font-bold">Samla ert beslutsunderlag i Min plan</h2><p className="mt-1 text-sm text-muted-foreground">Spara val och beräkningar utan konto. Fortsätt när det passar er.</p></div><Button asChild variant="outline"><Link to="/underlag/">Öppna Min plan<ArrowRight className="h-4 w-4" /></Link></Button></div></section>
      <HomeEditorialPreview />
      <section aria-labelledby="preview-about" className="py-8"><div className="container mx-auto flex max-w-6xl flex-col gap-3 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6"><div><h2 id="preview-about" className="text-lg font-bold">Om d365.se</h2><p className="mt-1 max-w-2xl text-sm text-muted-foreground">Kunskap och jämförelser för er som utvärderar <span className="whitespace-nowrap">Microsoft&nbsp;Dynamics&nbsp;365</span> och relaterade tjänster.</p><p className="mt-2 text-xs text-muted-foreground">Förhandsvisning granskad 2026-12-08</p></div><Button asChild variant="link"><Link to="/om-oss/">Möt personerna bakom d365.se<ArrowRight className="h-4 w-4" /></Link></Button></div></section>
    </main>
    <Footer />
  </div>;
}
