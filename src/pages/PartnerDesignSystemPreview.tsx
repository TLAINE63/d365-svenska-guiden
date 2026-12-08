import { Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEOHead from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import InformationStatusBadge from "@/components/partner/InformationStatusBadge";
import { usePartners, type DatabasePartner } from "@/hooks/usePartners";
import { Helmet } from "react-helmet-async";
import { d365PartnerBrand, partnerBrandFromD365, registeredFacts } from "@/lib/partnerBrandModel";
import { PB_FONT_HREF, PartnerBrandCard, PartnerBrandCompare, partnerBrandNewsletterHtml, resolvePartnerBrand } from "@/components/partner-brand";

/**
 * Förhandsvisning av Partner Design System (noindex, inte i sitemap, förrenderas inte).
 * Visar kort, jämförelse och månadsbrev härledda ur den befintliga partnerinledningen, med partnernas
 * publicerade uppgifter. Läser bara; inga publicerade sidor använder komponenterna ännu.
 */
const WRAP = "mx-auto w-full max-w-6xl px-5 sm:px-8";
const EXAMPLES = ["nab-solutions", "bisqo", "fellowmind"];
const REFERENCE = "/partner/nab-solutions/business-central/";

export default function PartnerDesignSystemPreview() {
  const { data: partners = [], isLoading } = usePartners();
  const chosen = EXAMPLES.map((slug) => partners.find((p) => p.slug === slug)).filter((p): p is DatabasePartner => Boolean(p));
  const resolved = chosen.map((partner) => ({ partner, brand: resolvePartnerBrand(d365PartnerBrand(partner)) }));
  // Reservdesignen visas med en verklig partners uppgifter men utan dess färger, bild och redaktionella text.
  const fallback = chosen[0] ? resolvePartnerBrand(partnerBrandFromD365(chosen[0] as never)) : null;
  const badge = (p: DatabasePartner, verified: boolean) => (verified ? <InformationStatusBadge partner={p as { information_status?: string | null; information_verified_at?: string | null }} /> : undefined);
  const letter = resolved[0] ? partnerBrandNewsletterHtml(resolved[0].brand, { profileUrl: `https://d365.se/partner/${resolved[0].partner.slug}/` }) : "";

  return (
    <div className="min-h-screen bg-background">
      <SEOHead title="Förhandsvisning: Partner Design System" description="Intern förhandsvisning." canonicalPath="/forhandsvisning/partner-design-system/" noIndex />
      <Helmet><link rel="stylesheet" href={PB_FONT_HREF} /></Helmet>
      <Navbar />
      <main className={`${WRAP} page-top pb-16`}>
        <p className="text-sm font-semibold text-accent">Förhandsvisning, inte publicerad</p>
        <h1 className="mt-2 max-w-3xl text-3xl font-semibold leading-tight sm:text-4xl">Hur ser en partner ut i kort, jämförelse och månadsbrev?</h1>
        <p className="mt-4 max-w-2xl leading-relaxed text-muted-foreground">
          De tre nya presentationerna är härledda ur den befintliga partnerinledningen och använder samma färger, logotyp, applikationstaggar och punkter. Originalet är oförändrat: <Link to={REFERENCE} className="font-semibold text-primary underline underline-offset-4">se inledningen hos NAB Solutions</Link>. Ingen publicerad sida använder de nya delarna ännu.
        </p>
        {isLoading && <p className="mt-10 text-muted-foreground">Hämtar partneruppgifter…</p>}

        {resolved.length > 0 && <>
          <section className="mt-12" data-preview="card">
            <h2 className="text-xl font-semibold">Kompakt partnerkort</h2>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground">Partnerns färger och bild bär kortet. Raden längst ned är sajtens egen, med samma knappar och märkning för alla.</p>
            <ul className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {resolved.map(({ partner, brand }) => <li key={partner.slug}>
                <PartnerBrandCard brand={brand} href={`/partner/${partner.slug}/`} linkAs={Link} badge={badge(partner, brand.verified)}
                  footer={<Button asChild variant="outline" size="sm"><Link to={`/jamfor-partners/?a=${partner.slug}`}>Jämför partner</Link></Button>} />
              </li>)}
            </ul>
          </section>

          {fallback && <section className="mt-12" data-preview="fallback">
            <h2 className="text-xl font-semibold">Reservdesign</h2>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground">Så visas en partner som saknar egna färger och bild: d365.se:s mörkblå yta, partnerns egen rubrik och egna punkter. Exemplet använder uppgifterna från {chosen[0].name}.</p>
            <div className="mt-5 max-w-sm"><PartnerBrandCard brand={fallback} badge={badge(chosen[0], fallback.verified)} /></div>
          </section>}

          <section className="mt-12" data-preview="compare">
            <h2 className="text-xl font-semibold">Partnerjämförelse</h2>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground">Varje partner får ett lågt huvud i sina färger. Raderna är sajtens egna och visas i den ordning sajten bestämmer.</p>
            <div className="mt-5">
              <PartnerBrandCompare caption="Jämförelse av tre partner" linkAs={Link}
                columns={resolved.map(({ partner, brand }) => ({ brand, href: `/partner/${partner.slug}/`, badge: badge(partner, brand.verified) }))}
                rows={[
                  { label: "Det här lyfter partnern fram", values: resolved.map(({ brand }) => (brand.differentiators.length ? <ul className="list-disc space-y-1 pl-4">{brand.differentiators.map((d) => <li key={d}>{d}</li>)}</ul> : null)) },
                  { label: "Geografi", values: resolved.map(({ partner }) => registeredFacts(partner).geography.join(", ") || null) },
                  { label: "Uppgifterna granskade", values: resolved.map(({ brand }) => brand.verifiedAt) },
                ]} />
            </div>
          </section>

          <section className="mt-12" data-preview="newsletter">
            <h2 className="text-xl font-semibold">Partneranpassat månadsbrev</h2>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground">Blocket är ren e-postkod utan bild, eftersom partnerbilderna ännu saknar e-postsäkra versioner. Inget skickas härifrån.</p>
            <iframe title="Exempel på partnerblock i månadsbrev" srcDoc={`<!doctype html><html lang="sv"><body style="margin:0;padding:24px 0;background:#f3f5f6">${letter}</body></html>`} className="mt-5 h-[30rem] w-full max-w-[42rem] rounded-lg border border-border bg-muted" />
          </section>
        </>}
      </main>
      <Footer />
    </div>
  );
}
