import NastaSteg from "@/components/NastaSteg";
import BasicPartnersReveal from "@/components/partner/BasicPartnersReveal";
import { Link, useSearchParams } from "react-router-dom";
import SEOHead from "@/components/SEOHead";
import { BreadcrumbSchema } from "@/components/StructuredData";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { usePartners, type DatabasePartner } from "@/hooks/usePartners";
import { STANDARD_INDUSTRIES } from "@/data/standardIndustries";
import { collectPartnerIndustries } from "@/lib/partnerIndustries";
import { ArrowRight, Building2 } from "lucide-react";
import partnerDataJson from "@/data/partnerData.json";
import { getBasicPartnerIndustries } from "@/lib/basicPartnerMatch";
import { useBasicPartners } from "@/hooks/useBasicPartners";
import BasicIndustryFootnote from "@/components/BasicIndustryFootnote";
import { useRef, useState } from "react";
import PageHeroDark from "@/components/PageHeroDark";
import branschSymbol from "@/assets/bransch-symbol.webp.asset.json";
import VerifiedOnlyToggle from "@/components/VerifiedOnlyToggle";
import PartnerCard from "@/components/PartnerCard";
import IndustryVerifiedPartnerCard from "@/components/partner/IndustryVerifiedPartnerCard";
import PartnerBasicCard from "@/components/partner/PartnerBasicCard";
import { usePartnerImpressions } from "@/hooks/usePartnerImpressions";


// Static featured-partner snapshot bundled at build time. Used as the
// source for the initial render (SSG/crawlers) so partnernamn, branscher
// och länkar finns i HTML utan att kräva klient-side JavaScript.
const STATIC_FEATURED = (partnerDataJson as any[]).filter(
  (p) => p.is_featured !== false,
) as unknown as DatabasePartner[];

const PartnersPerBransch = () => {
  const { data: livePartners = [], isLoading } = usePartners();
  const { data: basicPartners = [] } = useBasicPartners();
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  // Vald bransch ligger i adressen (?bransch=<slug>) så att urvalet går att dela; okända värden ignoreras.
  const [searchParams, setSearchParams] = useSearchParams();
  const selected = STANDARD_INDUSTRIES.find((i) => i.slug === searchParams.get("bransch")) ?? null;
  const listRef = useRef<HTMLElement>(null);
  const chooseIndustry = (slug: string | null) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (slug) next.set("bransch", slug); else next.delete("bransch");
      return next;
    }, { replace: true });
    window.requestAnimationFrame(() => listRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };
  // Use live DB data when available, otherwise the static snapshot so the
  // prerendered HTML always contains the full partner-per-bransch grid.
  const partners: DatabasePartner[] = livePartners.length > 0 ? livePartners : STATIC_FEATURED;

  // Group Basic partners by industry (from observed_industries per product area)
  const basicByIndustry = new Map<string, typeof basicPartners>();
  STANDARD_INDUSTRIES.forEach((i) => basicByIndustry.set(i.name, []));
  basicPartners.forEach((p) => {
    getBasicPartnerIndustries(p).forEach((ind) => {
      if (basicByIndustry.has(ind)) basicByIndustry.get(ind)!.push(p);
    });
  });
  basicByIndustry.forEach((list) =>
    list.sort((a, b) => a.name.localeCompare(b.name, "sv")),
  );

  // Build map: industry name -> partners[]
  const byIndustry = new Map<string, DatabasePartner[]>();
  STANDARD_INDUSTRIES.forEach((i) => byIndustry.set(i.name, []));

  partners.forEach((p) => {
    const inds = collectPartnerIndustries(p);
    inds.forEach((name) => {
      if (byIndustry.has(name)) byIndustry.get(name)!.push(p);
    });
  });

  // Neutral ordning: alfabetisk, avtal påverkar inte.
  byIndustry.forEach((list) => {
    list.sort((a, b) => {
      return a.name.localeCompare(b.name, "sv");
    });
  });

  // Nivå 1 – exponering: alla partners som listas på sidan.
  usePartnerImpressions("partner_list_impression", partners as any[], { surface: "partners-per-bransch" });
  usePartnerImpressions("partner_list_impression", basicPartners as any[], { surface: "partners-per-bransch-basic" });

  return (
    <>
      <SEOHead
        title="Dynamics 365-partners per bransch – Sverige | d365.se"
        description="Hitta Dynamics 365-partners per bransch i Sverige: tillverkning, retail, finans, offentlig sektor, hälsa & sjukvård m.fl. Jämför partners utifrån er bransch."
        canonicalPath="/partners-per-bransch/"
      />
      <BreadcrumbSchema
        items={[
          { name: "Hem", url: "https://d365.se/" },
          { name: "Partners per bransch", url: "https://d365.se/partners-per-bransch/" },
        ]}
      />
      <Navbar />
      <main className="min-h-screen bg-background">
        <PageHeroDark
          eyebrow="Översikt"
          icon={Building2}
          symbol={branschSymbol.url}
          title={"Dynamics\u00A0365-partners per bransch"}
          lead="Alla listade partners grupperade efter bransch. Välj en bransch i listan för att bara se de partnerna, eller klicka på en partner för att se profil, referenscase och kontaktväg."
        >
          <VerifiedOnlyToggle checked={verifiedOnly} onChange={setVerifiedOnly} />
        </PageHeroDark>

        <section ref={listRef} className="scroll-mt-28 py-10">
          <div className="container mx-auto max-w-6xl px-4 lg:grid lg:grid-cols-[14.5rem_minmax(0,1fr)] lg:gap-10">
            <nav aria-label="Välj bransch" data-industry-filter className="mb-8 lg:mb-0">
              <div className="lg:sticky lg:top-[calc(var(--site-nav-h)+1.25rem)] lg:max-h-[calc(100vh-var(--site-nav-h)-2.5rem)] lg:overflow-y-auto lg:rounded-xl lg:border lg:border-border lg:bg-card lg:p-3 lg:shadow-sm">
                <p className="mb-2 px-1 text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground lg:px-2">Välj bransch</p>
                <ul className="flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:pb-0">
                  {[null, ...STANDARD_INDUSTRIES].map((industry) => {
                    const active = (industry?.slug ?? null) === (selected?.slug ?? null);
                    const n = industry ? (byIndustry.get(industry.name) || []).length : null;
                    return (
                      <li key={industry?.slug ?? "alla"} className="shrink-0">
                        <button
                          type="button"
                          aria-pressed={active}
                          onClick={() => chooseIndustry(industry?.slug ?? null)}
                          className={`flex w-full items-center justify-between gap-3 whitespace-nowrap rounded-full border px-3 py-1.5 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:whitespace-normal lg:rounded-md lg:border-transparent lg:px-2 ${active ? "border-primary bg-primary font-semibold text-primary-foreground" : "border-border bg-card text-foreground hover:bg-muted"} ${n === 0 && !active ? "lg:text-muted-foreground" : ""}`}
                        >
                          <span>{industry ? industry.name : "Alla branscher"}</span>
                          {n !== null && <span className={`text-xs tabular-nums ${active ? "opacity-80" : "text-muted-foreground"}`}>{n}</span>}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </nav>
            <div className="min-w-0">
            {isLoading && partners.length === 0 ? (
              <p className="text-muted-foreground">Laddar partners…</p>
            ) : (
              <div className="space-y-10">
                {STANDARD_INDUSTRIES.filter((i) => !selected || i.slug === selected.slug)
                  .sort((a, b) => {
                    const ac = (byIndustry.get(a.name) || []).length;
                    const bc = (byIndustry.get(b.name) || []).length;
                    if ((ac === 0) !== (bc === 0)) return ac === 0 ? 1 : -1;
                    return 0;
                  })
                  .map((industry) => {
                  const list = byIndustry.get(industry.name) || [];
                  return (
                    <div key={industry.slug} id={industry.slug} className="scroll-mt-24">
                      <div className="flex items-center justify-between gap-4 mb-4 pb-2 border-b border-border">
                        <h2 className="text-xl md:text-2xl font-semibold text-foreground">
                          <Link
                            to={`/branscher/${industry.slug}/`}
                            className="hover:text-primary transition-colors"
                          >
                            Dynamics 365-partners för {industry.name}
                          </Link>
                          <span className="ml-2 text-sm font-normal text-muted-foreground">
                            ({list.length})
                          </span>
                        </h2>
                        <Link
                          to={`/branscher/${industry.slug}/`}
                          className="text-sm text-primary hover:underline inline-flex items-center gap-1 shrink-0"
                        >
                          Branschguide <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>

                      {list.length === 0 ? (
                        <p className="text-sm text-muted-foreground italic">
                          Inga listade partners för denna bransch ännu.{" "}
                          <Link to="/kontakt/" className="text-primary hover:underline">
                            Kontakta oss
                          </Link>{" "}
                          för vägledning.
                        </p>
                      ) : (
                        <ul className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                          {list.map((p) => (
                            <li key={p.id} className="h-full">
                              {p.is_featured === true ? (
                                <PartnerCard partner={p} profileUrl={`/partner/${p.slug}/`} highlightedIndustry={industry.name} />
                              ) : (
                                <IndustryVerifiedPartnerCard partner={p} industry={industry.name} />
                              )}
                            </li>
                          ))}
                        </ul>

                      )}
                    </div>
                  );
                })}
              </div>
            )}
            </div>
          </div>
        </section>

        <NastaSteg typ="partnerlista" />

        {/* Basic partners per bransch – observed data, same layout as /alla-d365-partners/ */}
        {!verifiedOnly && basicPartners.length > 0 && (!selected || (basicByIndustry.get(selected.name) || []).length > 0) && (
        <section className="py-10 bg-secondary/40 border-t border-border">
          <div className="container mx-auto px-4 max-w-6xl">
            <div className="mb-8">
              <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-2">
                Fler partners som arbetar med Dynamics 365
              </h2>
              <p className="text-sm text-muted-foreground max-w-3xl">
                Profilerna bygger på publikt tillgängliga uppgifter och har ännu inte
                verifierats tillsammans med partnern. De innehåller därför varken
                kontaktperson, kundcase eller detaljerade kompetenser – här visas de
                grupperade per bransch.
              </p>
              <BasicIndustryFootnote />
            </div>

              <div className="space-y-10">
                {STANDARD_INDUSTRIES.filter((i) => !selected || i.slug === selected.slug)
                  .sort((a, b) => {
                    const ac = (basicByIndustry.get(a.name) || []).length;
                    const bc = (basicByIndustry.get(b.name) || []).length;
                    if ((ac === 0) !== (bc === 0)) return ac === 0 ? 1 : -1;
                    return 0;
                  })
                  .map((industry) => {
                    const list = basicByIndustry.get(industry.name) || [];
                    if (list.length === 0) return null;
                    return (
                      <div key={`basic-${industry.slug}`} className="scroll-mt-24">
                        <div className="flex items-center justify-between gap-4 mb-4 pb-2 border-b border-border">
                          <h3 className="text-lg md:text-xl font-semibold text-foreground">
                            {industry.name}
                            <span className="ml-2 text-sm font-normal text-muted-foreground">
                              ({list.length})
                            </span>
                          </h3>
                        </div>
                        <BasicPartnersReveal count={list.length}>
                        <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                          {list.map((p) => (
                            <li key={p.id}>
                              <PartnerBasicCard partner={p} variant="list" />
                            </li>
                          ))}
                        </ul>
                        </BasicPartnersReveal>

                      </div>
                    );
                  })}
              </div>
            </div>
          </section>
        )}
        <NastaSteg typ="partnerlista" />
      </main>
      <Footer />
    </>
  );
};

export default PartnersPerBransch;
