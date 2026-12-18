import { Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEOHead from "@/components/SEOHead";
import TidsresanMagazine from "@/components/tidsresan/TidsresanMagazine";
import { TIDSRESAN_OVERVIEW } from "@/data/tidsresanOverview";

/** Förhandsvisning av Tidsresans nya översikt. Den publicerade sidan /tidsresan/ är orörd tills Thomas har godkänt. */
export default function TidsresanPreview() {
  return (
    <div className="min-h-screen bg-background">
      <SEOHead title={TIDSRESAN_OVERVIEW.seoTitle} description={TIDSRESAN_OVERVIEW.seoDescription} canonicalPath="/forhandsvisning/tidsresan/" noIndex />
      <Navbar />
      <main className="nav-offset">
        <p role="status" data-preview-bar className="border-b border-border bg-card px-4 py-2 text-center text-sm text-foreground">
          <strong className="font-semibold">Förhandsvisning, inte publicerad.</strong> Den publicerade sidan finns kvar på <Link to="/tidsresan/" className="underline underline-offset-4">/tidsresan/</Link>.
        </p>
        <TidsresanMagazine />
      </main>
      <Footer />
    </div>
  );
}
