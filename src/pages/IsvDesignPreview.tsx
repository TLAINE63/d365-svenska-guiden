import { Link, useSearchParams } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEOHead from "@/components/SEOHead";
import IsvSolutionCard from "@/components/isv/IsvSolutionCard";
import IsvProductPresentation from "@/components/isv/IsvProductPresentation";
import IsvVendorPresentation from "@/components/isv/IsvVendorPresentation";
import { useIsvSolutions, useIsvVendors } from "@/hooks/useIsvSolutions";
import { IsvBrandPreviewContext } from "@/lib/isvBrand";
import { ISV_BRAND_THEMES } from "@/data/isvBrandThemes";
import { PB_FONT_HREF } from "@/components/partner-brand";

/**
 * Förhandsvisning av varumärkesanpassade ISV-kort, produktsidor och leverantörsprofiler (noindex, mäts inte).
 * Visar de verkliga produkterna med ISV Presence och deras registrerade uppgifter. Publicerade sidor
 * påverkas inte förrän leverantörens kortnamn läggs i ISV_BRAND_LIVE.
 */
const PATH = "/forhandsvisning/isv-design/";
const WRAP = "mx-auto w-full max-w-6xl px-5 sm:px-8";
const VIEWS = [["kort", "Produktkort"], ["produkt", "Produktsida"], ["leverantor", "Leverantörsprofil"]] as const;
const pill = (active: boolean) => `rounded-full border px-3 py-1.5 text-sm font-medium ${active ? "border-foreground bg-foreground text-background" : "border-border bg-background text-foreground hover:border-foreground"}`;

export default function IsvDesignPreview() {
  const [params] = useSearchParams();
  const solutions = useIsvSolutions();
  const vendors = useIsvVendors();
  const themed = solutions.filter((s) => s.hasPresence && s.vendorSlug && ISV_BRAND_THEMES[s.vendorSlug]);
  const basic = solutions.find((s) => !s.hasPresence && s.useCases.length > 0);
  const view = VIEWS.some(([v]) => v === params.get("visa")) ? params.get("visa")! : "kort";
  const product = themed.find((s) => s.id === params.get("produkt")) ?? themed[0];
  const vendorSlugs = [...new Set(themed.map((s) => s.vendorSlug!))];
  const vendorSlug = vendorSlugs.includes(params.get("leverantor") || "") ? params.get("leverantor")! : vendorSlugs[0];
  const vendor = vendorSlug ? vendors[vendorSlug] : undefined;
  const h2 = "text-xl font-semibold";
  const lead = "mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground";

  return (
    <div className="min-h-screen bg-background">
      <SEOHead title="Förhandsvisning: ISV-design" description="Intern förhandsvisning." canonicalPath={PATH} noIndex />
      <Helmet><link rel="stylesheet" href={PB_FONT_HREF} /></Helmet>
      <Navbar />
      <IsvBrandPreviewContext.Provider value={true}>
        <main className="page-top pb-16">
          <div className={WRAP}>
            <p className="text-sm font-semibold text-accent">Förhandsvisning, inte publicerad</p>
            {view === "kort"
              ? <h1 className="mt-2 max-w-3xl text-3xl font-semibold leading-tight sm:text-4xl">Tilläggsprodukter i leverantörens egna färger</h1>
              : <p className="mt-2 max-w-3xl text-3xl font-semibold leading-tight sm:text-4xl" data-heading>Tilläggsprodukter i leverantörens egna färger</p>}
            <p className="mt-4 max-w-2xl leading-relaxed text-muted-foreground">
              Produkter med ISV Presence får samma formspråk som Premiumpartnernas profiler: leverantörens färger, en illustrationsbild och ett färgat toppstreck. Texter, märkning, logotyp och kontaktvägar är de registrerade uppgifterna och följer samma regler som i dag. Ordning och urval ändras inte.
            </p>
            <nav aria-label="Vyer i förhandsvisningen" className="mt-6 flex flex-wrap gap-2">
              {VIEWS.map(([v, label]) => <Link key={v} to={`${PATH}?visa=${v}`} aria-current={view === v ? "page" : undefined} className={pill(view === v)}>{label}</Link>)}
            </nav>
          </div>

          {themed.length === 0 && <p className={`${WRAP} mt-10 text-muted-foreground`}>Hämtar produkterna…</p>}

          {view === "kort" && themed.length > 0 && <div className={WRAP}>
            <section className="mt-12" data-preview="full">
              <h2 className={h2}>Stort kort: tilläggskatalogen och produktlistor</h2>
              <p className={lead}>Alla fem produkter som i dag har ISV Presence. Bilderna är illustrationer framtagna av d365.se och märks så.</p>
              <ul className="mt-5 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {themed.map((s) => <li key={s.id}><IsvSolutionCard solution={s} vendor={s.vendorSlug ? vendors[s.vendorSlug] : undefined} /></li>)}
              </ul>
            </section>

            <section className="mt-14" data-preview="levels">
              <h2 className={h2}>Tre nivåer</h2>
              <p className={lead}>Samma kort i tre utföranden: med leverantörens tema, med den mörkblå standarden för ISV Presence utan tema, och den ljusa standarden för övriga produkter.</p>
              <ul className="mt-5 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                <li><p className="mb-2 text-sm font-semibold">ISV Presence med eget tema</p><IsvSolutionCard solution={themed[0]} heading="h3" vendor={themed[0].vendorSlug ? vendors[themed[0].vendorSlug] : undefined} fill={false} /></li>
                <li><p className="mb-2 text-sm font-semibold">ISV Presence utan tema (som i dag)</p><IsvBrandPreviewContext.Provider value={false}><IsvSolutionCard solution={themed[0]} heading="h3" vendor={themed[0].vendorSlug ? vendors[themed[0].vendorSlug] : undefined} fill={false} /></IsvBrandPreviewContext.Provider></li>
                {basic && <li><p className="mb-2 text-sm font-semibold">Övriga produkter (som i dag)</p><IsvSolutionCard solution={basic} heading="h3" fill={false} /></li>}
              </ul>
            </section>

            <section className="mt-14" data-preview="compact">
              <h2 className={h2}>Litet kort: bransch-, applikations- och partnersidor</h2>
              <p className={lead}>Det lilla kortet får färgerna och toppstrecket men ingen bild, så att listorna förblir lätta att läsa.</p>
              <ul className="mt-5 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {themed.map((s) => <li key={s.id}><IsvSolutionCard solution={s} variant="compact" vendor={s.vendorSlug ? vendors[s.vendorSlug] : undefined} /></li>)}
              </ul>
            </section>
          </div>}

          {view === "produkt" && product && <>
            <div className={`${WRAP} mt-6 flex flex-wrap gap-2`} role="group" aria-label="Välj produkt">
              {themed.map((s) => <Link key={s.id} to={`${PATH}?visa=produkt&produkt=${encodeURIComponent(s.id)}`} aria-current={s.id === product.id ? "true" : undefined} className={pill(s.id === product.id)}>{s.name}</Link>)}
            </div>
            <div className="mt-8 border-t border-border" data-preview="product"><IsvProductPresentation key={product.id} solution={product} /></div>
          </>}

          {view === "leverantor" && vendor && <>
            <div className={`${WRAP} mt-6 flex flex-wrap gap-2`} role="group" aria-label="Välj leverantör">
              {vendorSlugs.map((slug) => <Link key={slug} to={`${PATH}?visa=leverantor&leverantor=${slug}`} aria-current={slug === vendorSlug ? "true" : undefined} className={pill(slug === vendorSlug)}>{vendors[slug]?.name || slug}</Link>)}
            </div>
            <div className="mt-8 border-t border-border" data-preview="vendor"><IsvVendorPresentation key={vendor.slug} vendor={vendor} products={solutions.filter((s) => s.vendorSlug === vendor.slug)} /></div>
          </>}
        </main>
      </IsvBrandPreviewContext.Provider>
      <Footer />
    </div>
  );
}
