import { Link, useParams } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEOHead from "@/components/SEOHead";
import IndustryPage from "@/pages/IndustryPage";
import { STANDARD_INDUSTRIES } from "@/data/standardIndustries";
import { INDUSTRY_THEME_PREVIEW } from "@/data/industryThemePrototype";

/** En bransch i den nya mallen, på sin egen oindexerade förhandsvisningsadress. */
export function IndustryPreviewRoute() {
  const { slug } = useParams<{ slug: string }>();
  return <IndustryPage key={slug} previewSlug={slug} />;
}

/** Samlad översikt över alla branschinledningar i förhandsvisningen (noindex, omätt). */
export default function IndustryPreviewIndex() {
  return (
    <>
      <SEOHead title="Förhandsvisning: Branschsidor 2027" description="Intern förhandsvisning av den gemensamma branschmallen." canonicalPath="/forhandsvisning/branscher/" noIndex />
      <Navbar />
      <main className="min-h-screen bg-background page-top pb-16">
        <div className="container mx-auto max-w-6xl px-4">
          <h1 className="text-3xl font-bold">Branschsidor 2027, förhandsvisning</h1>
          <p className="mt-3 max-w-2xl text-muted-foreground">Alla {STANDARD_INDUSTRIES.length} branscher i den gemensamma mallen. Sidorna är inte publicerade, mäts inte och visas inte för sökmotorer.</p>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {STANDARD_INDUSTRIES.map((i) => {
              const t = INDUSTRY_THEME_PREVIEW[i.slug];
              if (!t) return null;
              return (
                <li key={i.slug}>
                  <Link to={`/forhandsvisning/bransch/${i.slug}/`} className="group block overflow-hidden rounded-lg border border-border transition hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
                    <div className="relative" style={{ background: `hsl(${t.background})` }}>
                      <span aria-hidden className="absolute inset-x-0 top-0 z-10 h-1" style={{ background: `hsl(${t.accentOnDark})` }} />
                      <img src={t.image.url} alt={t.image.alt} loading="lazy" className="aspect-[16/9] w-full object-cover" style={{ objectPosition: t.image.position }} />
                      <div className="px-4 py-3 text-white">
                        <h2 className="text-lg font-semibold leading-snug">{t.title ?? i.name}</h2>
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-3 bg-card px-4 py-2.5 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-2"><span aria-hidden className="h-3 w-3 rounded-full" style={{ background: `hsl(${t.accent})` }} />{t.tone}</span>
                      <span>{t.image.file}</span>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </main>
      <Footer />
    </>
  );
}
