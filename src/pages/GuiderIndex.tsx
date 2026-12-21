import EditorialSource from "@/components/EditorialSource";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEOHead from "@/components/SEOHead";
import PageHeroDark from "@/components/PageHeroDark";
import guiderSymbol from "@/assets/guider-symbol.webp.asset.json";
import GuideCTA from "@/components/guides/GuideCTA";
import GuideSearch from "@/components/guides/GuideSearch";
import { Link } from "react-router-dom";
import { ArrowRight, BookOpen } from "lucide-react";
import { PARTNER_GUIDES, guidePath } from "@/data/partnerGuides";
import { nowrapBrand } from "@/lib/nowrapBrand";

const breadcrumbs = [
  { name: "Start", url: "/" },
  { name: "Guider", url: "/guider/" },
];

const GuiderIndex = () => (
  <>
    <SEOHead
      title="Guider för partnerval – Dynamics 365"
      description="Guider för att välja Dynamics 365-partner, med fördjupningar för Business Central, Finance & Supply Chain, Sales, Customer Service och Field Service."
      canonicalPath="/guider/"
      breadcrumbs={breadcrumbs}
    />
    <Navbar />
    <main className="min-h-screen pb-16">
      <PageHeroDark
        crumbs={breadcrumbs}
        eyebrow="Guider för partnerval"
        icon={BookOpen}
        symbol={guiderSymbol.url}
        title={nowrapBrand("Guider: välja Dynamics 365-partner")}
        lead="Huvudguiden täcker urvalsprocessen oavsett applikation. Produktguiderna går djupare in på det som skiljer respektive upphandling åt."
      >
        <GuideSearch className="max-w-xl" />
      </PageHeroDark>
      <div className="container mx-auto max-w-6xl px-4 pt-10 sm:px-6 sm:pt-12">
        <div className="grid gap-4 sm:grid-cols-2">
          {PARTNER_GUIDES.map((g, i) => (
            <Link
              key={g.key}
              to={guidePath(g)}
              className="group relative flex flex-col overflow-hidden rounded-xl border border-border bg-card p-6 shadow-sm transition-all before:absolute before:inset-x-0 before:top-0 before:h-1 before:bg-accent hover:-translate-y-0.5 hover:border-[hsl(var(--cta-orange))] hover:shadow-lg hover:before:bg-[hsl(var(--cta-orange))]"
            >
              <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-accent">Guide {String(i + 1).padStart(2, "0")}</p>
              <h2 className="text-lg font-bold mb-1.5">{g.cardTitle}</h2>
              <p className="text-sm text-muted-foreground leading-relaxed mb-4 flex-1">
                {g.cardDescription}
              </p>
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[hsl(var(--cta-orange))]">
                Läs guiden
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          ))}
        </div>

        <section className="mt-12" aria-labelledby="planering-guider">
          <h2 id="planering-guider" className="text-xl font-bold tracking-tight mb-4">Planering och uppföljning</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Link
              to="/guider/budget-prognos-planering-dynamics-365/"
              className="group relative flex flex-col overflow-hidden rounded-xl border border-border bg-card p-6 shadow-sm transition-all before:absolute before:inset-x-0 before:top-0 before:h-1 before:bg-accent hover:-translate-y-0.5 hover:border-[hsl(var(--cta-orange))] hover:shadow-lg hover:before:bg-[hsl(var(--cta-orange))]"
            >
              <h3 className="text-base font-bold mb-1.5">{nowrapBrand("Budget, prognos och säljplanering i Dynamics 365")}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed mb-4 flex-1">
                {nowrapBrand("Rullande prognoser och säljplanering i Business Central, Finance & Supply Chain Management och Dynamics 365 Sales med Power BI och Fabric.")}
              </p>
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[hsl(var(--cta-orange))]">
                Läs guiden
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          </div>
        </section>

        <GuideCTA
          variant="final"
          heading="Redo att börja jämföra partners?"
          text="Använd d365.se för att identifiera relevanta Dynamics 365-partners och skapa en kortlista innan du börjar boka möten."
          buttonLabel="Jämför Dynamics 365-partners"
          to="/valjdynamics365partner/#hitta-partners"
          source="/guider/"
        />
      </div>
    </main>
    <EditorialSource sourceType="Partnerguide" />
    <Footer />
  </>
);

export default GuiderIndex;
