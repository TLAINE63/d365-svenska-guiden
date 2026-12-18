import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEOHead from "@/components/SEOHead";
import NotFound from "@/pages/NotFound";
import TidsresanMagazine from "@/components/tidsresan/TidsresanMagazine";
import { TIDSRESAN_CONTENT } from "@/data/tidsresanContent";
import { TIDSRESAN_FINAL_SLUG, TIDSRESAN_OVERVIEW } from "@/data/tidsresanOverview";
import { isSeriesPublic, publishedParts } from "@/lib/tidsresan";

const ORIGIN = "https://d365.se";

/** Tidsresans samlingssida i magasinsutförande, godkänd av Thomas 2026-12-18. */
export default function Tidsresan() {
  // Samlingssidan finns publikt först när en del är publicerad.
  if (!isSeriesPublic()) return <NotFound />;

  const parts = publishedParts();
  const final = parts.find((p) => p.slug === TIDSRESAN_FINAL_SLUG) ?? parts[0];
  const image = final ? TIDSRESAN_CONTENT[final.slug]?.interviews[1].image : undefined;

  return (
    <div className="min-h-screen bg-background">
      <SEOHead
        title={TIDSRESAN_OVERVIEW.seoTitle}
        description={TIDSRESAN_OVERVIEW.seoDescription}
        canonicalPath="/tidsresan"
        {...(image ? { ogImage: `${ORIGIN}${image.url}`, ogImageWidth: image.width, ogImageHeight: image.height, ogImageAlt: image.alt } : {})}
        {...(final ? { dateModified: final.updatedAt || final.publishedAt } : {})}
        breadcrumbs={[
          { name: "Start", url: `${ORIGIN}/` },
          { name: "Tidsresan", url: `${ORIGIN}/tidsresan/` },
        ]}
      />
      <Navbar />
      <main className="nav-offset">
        <TidsresanMagazine />
      </main>
      <Footer />
    </div>
  );
}
