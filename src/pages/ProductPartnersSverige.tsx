import NastaSteg from "@/components/NastaSteg";
import CrmMarketSection from "@/components/crm/CrmMarketSection";
import WhyTheseResults from "@/components/WhyTheseResults";
import PartnerSelectionFacts from "@/components/partner/PartnerSelectionFacts";
import { useParams, Link, Navigate } from "react-router-dom";
import { useMemo, type ReactNode } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEOHead from "@/components/SEOHead";
import { BreadcrumbSchema, FAQSchema } from "@/components/StructuredData";
import { resolvePriceTokens } from "@/lib/productPriceFormat";
import { ArrowRight, BadgeCheck, MapPin } from "lucide-react";
import ContextualCta from "@/components/ContextualCta";
import partnerDataJson from "@/data/partnerData.json";
import basicRoutes from "@/data/basicPartnerRoutes.json";
import { getPartnerSelectionFacts } from "@/lib/partnerSelectionFacts";
import { MISSING_TEXT } from "@/components/partner/PartnerSelectionFacts";
import { nowrapBrand } from "@/lib/nowrapBrand";
import { optimizedLogo } from "@/lib/optimizedLogo";
import {
  PRODUCT_PARTNERS_SVERIGE,
  findProductPartnersSverigeConfig,
  type ProductPartnersSverigeConfig,
} from "@/data/productPartnersSverige";
import ProductBasicPartnersSection from "@/components/partner/ProductBasicPartnersSection";
import ProductPagePartnerCard from "@/components/partner/ProductPagePartnerCard";
import { usePartners } from "@/hooks/usePartners";
import { useNeutralOrder } from "@/hooks/useNeutralOrder";
import { employeeRangeText } from "@/lib/segmentRange";

/** Applikationer som grundprofilerna matchas mot per produktsida. */
const BASIC_APPS_BY_PRODUCT: Record<string, string[]> = {
  bc: ["Business Central"],
  fsc: ["Finance & SCM"],
  crm: ["Sales", "Customer Service"],
};

// Sverige-baserad: partner är "i Sverige" om de har minst ett kontor eller en
// region i Sverige, eller har Sverige listad i geography för aktuell produkt.
function isSwedenPartner(p: any, productKey: string): boolean {
  const cities: string[] = p.office_cities || [];
  if (cities.length > 0) return true;
  const pf = p.product_filters?.[productKey];
  const regions: string[] = pf?.swedenRegions || [];
  if (regions.length > 0) return true;
  const geo: string[] = pf?.geography || p.geography || [];
  return geo.includes("Sverige") || geo.includes("Norden");
}

function partnersForConfig(cfg: ProductPartnersSverigeConfig, source: any[]) {
  const featured = source.filter((p) => p.is_featured !== false);
  if (cfg.productKey === "ai") {
    return featured
      .filter((p) => {
        const pfs = p.product_filters || {};
        return (["bc", "fsc", "sales", "service"] as const).some((k) => {
          const caps = pfs[k]?.aiCapabilities || [];
          return Array.isArray(caps) && caps.length > 0;
        });
      })
      .filter((p) => isSwedenPartner(p, "bc") || isSwedenPartner(p, "fsc") || isSwedenPartner(p, "sales") || isSwedenPartner(p, "service"))
      .sort((a, b) => a.name.localeCompare(b.name, "sv"));
  }
  if (cfg.productKey === "crm") {
    return featured
      .filter((p) => !!p.product_filters?.sales || !!p.product_filters?.service)
      .filter((p) => isSwedenPartner(p, "sales") || isSwedenPartner(p, "service"))
      .sort((a, b) => a.name.localeCompare(b.name, "sv"));
  }
  return featured
    .filter((p) => !!p.product_filters?.[cfg.productKey])
    .filter((p) => isSwedenPartner(p, cfg.productKey))
    .sort((a, b) => a.name.localeCompare(b.name, "sv"));
}

interface Props {
  configSlug?: string; // Optional override för SSR/test
}

export default function ProductPartnersSverige({ configSlug }: Props) {
  const params = useParams();
  const slug = configSlug || params.slug || "";
  const cfg = findProductPartnersSverigeConfig(slug);
  if (!cfg) return <Navigate to="/alla-d365-partners/" replace />;

  // Aktuella uppgifter hämtas direkt från registret; byggets kopia visas tills de laddats,
  // så en ändring i profilen (t.ex. nya kontorsorter) syns utan ny publicering.
  const { data: livePartners } = usePartners();
  const source = livePartners?.length ? (livePartners as any[]) : (partnerDataJson as any[]);
  const basePartners = useMemo(() => partnersForConfig(cfg, source), [cfg, source]);
  // Neutral ordning: slumpas per besök, aldrig efter avtal eller bokstav.
  const partners = useNeutralOrder(basePartners);
  // Grundprofiler saknar AI-data, därför visas de inte på AI-sidan.
  const basicApplications = useMemo(() => BASIC_APPS_BY_PRODUCT[cfg.productKey] ?? [], [cfg.productKey]);
  const canonical = `/${cfg.slug}/`;
  const basicCount = (basicRoutes as any[]).filter((b) => Array.isArray(b?.products) && (cfg.productKey === "crm" ? (b.products.includes("sales") || b.products.includes("service")) : b.products.includes(cfg.productKey))).length;
  const fill = (t: string) => t.replace(/\{\{bcVerified\}\}/g, String(partners.length)).replace(/\{\{bcBasic\}\}/g, String(basicCount));
  const faqs = cfg.faq.map((f) => ({ q: f.q, a: fill(resolvePriceTokens(f.a)) }));

  // Länkar första förekomsten av varje konfigurerad fras (i renderordning).
  const usedLinks = new Set<string>();
  const rich = (text: string): ReactNode => {
    for (const l of cfg.links || []) {
      if (usedLinks.has(l.text)) continue;
      const i = text.indexOf(l.text);
      if (i < 0) continue;
      usedLinks.add(l.text);
      return (
        <>
          {rich(text.slice(0, i))}
          <Link to={l.to} className="font-medium text-primary hover:underline">{nowrapBrand(l.text)}</Link>
          {rich(text.slice(i + l.text.length))}
        </>
      );
    }
    return nowrapBrand(text);
  };
  const rows = partners.map((p: any) => {
    const facts = getPartnerSelectionFacts(p, cfg.productKey === "ai" ? null : cfg.productKey);
    const get = (l: string) => facts.find((f) => f.label === l)?.value || "";
    const pf = p.product_filters || {};
    const scoped = cfg.productKey === "crm" ? [pf.sales, pf.service] : cfg.productKey === "ai" ? Object.values(pf) : [pf[cfg.productKey]];
    const sizes = scoped.flatMap((f: any) => f?.companySize || []);
    return {
      p,
      cities: ((p.office_cities || []) as string[]).filter(Boolean),
      industries: get("Bransch").split("; ").filter(Boolean),
      size: employeeRangeText(sizes) || get("Typisk kundstorlek"),
    };
  });

  const breadcrumbs = [
    { name: "Hem", url: "https://d365.se" },
    { name: "Partners", url: "https://d365.se/alla-d365-partners" },
    { name: cfg.h1, url: `https://d365.se${canonical}` },
  ];

  return (
    <div className="min-h-screen bg-background">
      <SEOHead
        title={cfg.metaTitle.replace("{count}", String(partners.length))}
        titleMaxLength={cfg.titleMaxLength ?? (cfg.metaTitle.includes("{count}") ? 75 : undefined)}
        description={cfg.metaDescription}
        canonicalPath={canonical}
      />
      <BreadcrumbSchema items={breadcrumbs} />
      <FAQSchema faqs={faqs.map((f) => ({ question: f.q, answer: f.a }))} />
      <Navbar />

      <main className="nav-offset">
        {/* Hero */}
        <section className="py-8 sm:py-12 bg-gradient-to-br from-secondary/60 to-background">
          <div className="container mx-auto px-4 sm:px-6 max-w-6xl">
            <nav aria-label="Brödsmulor" className="text-xs text-muted-foreground mb-4">
              <Link to="/" className="hover:text-foreground">Hem</Link>
              <span className="mx-2">/</span>
              <Link to="/alla-d365-partners/" className="hover:text-foreground">Partners</Link>
              <span className="mx-2">/</span>
              <span aria-current="page">{cfg.h1}</span>
            </nav>
            <span className="block text-xs font-bold uppercase tracking-[0.2em] text-accent mb-3">
              Partnerguiden
            </span>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-foreground mb-4">
              {cfg.h1}
            </h1>
            {cfg.intro.split(/\n\s*\n/).map((para, i) => (
              <p key={i} className={`text-base sm:text-lg text-muted-foreground${i > 0 ? " mt-3" : ""}`}>{rich(para)}</p>
            ))}
            <p className="text-sm text-muted-foreground mt-4">
              Vill du läsa om produkten i sig?{" "}
              <Link to={cfg.productLandingPath} className="text-primary hover:underline font-medium">
                Till {cfg.productLabel}
              </Link>
            </p>
          </div>
        </section>

        {cfg.leadSection && (
          <section className="py-8 sm:py-10 border-b border-border">
            <div className="container mx-auto px-4 sm:px-6 max-w-6xl">
              <h2 className="text-2xl sm:text-3xl font-bold text-foreground mb-4">{nowrapBrand(cfg.leadSection.heading)}</h2>
              <p className="text-base text-muted-foreground leading-relaxed">{rich(cfg.leadSection.intro)}</p>
              <ul className="mt-4 space-y-2.5">
                {cfg.leadSection.items.map((it) => (
                  <li key={it.label} className="flex gap-2.5 text-base leading-relaxed">
                    <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />
                    <span className="text-muted-foreground">
                      <strong className="font-semibold text-foreground">{it.label}:</strong> {rich(it.text)}
                    </span>
                  </li>
                ))}
              </ul>
              {cfg.leadSection.outro && (
                <p className="mt-4 text-base text-muted-foreground leading-relaxed">{rich(cfg.leadSection.outro)}</p>
              )}
            </div>
          </section>
        )}

        {rows.length > 0 && (
          <section className="py-8 sm:py-12 border-b border-border">
            <div className="container mx-auto px-4 sm:px-6 max-w-6xl">
              <h2 className="text-xl sm:text-2xl font-bold text-foreground">Jämförelse i korthet</h2>
              <p className="mt-2 mb-5 text-sm text-muted-foreground">
                Partnerns egna registrerade uppgifter. Ordningen slumpas för varje besök.
              </p>
              <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-[0_24px_48px_-32px_hsl(var(--foreground)/0.3)]">
                <table className="block w-full border-collapse text-left text-sm md:table">
                  <caption className="sr-only">{cfg.h1}: orter, branscher, typisk kundstorlek och profiltyp</caption>
                  <thead className="premium-table-head hidden md:table-header-group">
                    <tr className="bg-background text-xs font-semibold uppercase tracking-wider text-foreground">
                      <th scope="col" className="px-5 py-3.5">Partner</th>
                      <th scope="col" className="px-4 py-3.5">Orter</th>
                      <th scope="col" className="px-4 py-3.5">Branscher</th>
                      <th scope="col" className="px-4 py-3.5">Typisk kundstorlek</th>
                      <th scope="col" className="px-5 py-3.5">Profiltyp</th>
                    </tr>
                  </thead>
                  <tbody className="block md:table-row-group">{rows.map(({ p, cities, industries, size }) => (
                    <tr key={p.id} className="group block border-b border-border p-4 align-top transition-colors last:border-b-0 hover:bg-secondary/40 md:table-row md:p-0">
                      <th scope="row" className="block pb-3 font-semibold md:table-cell md:px-5 md:py-5 md:align-middle">
                        <Link to={`/partner/${p.slug}/`} className="flex items-center gap-3.5 text-base text-foreground underline-offset-4 hover:text-primary">
                          <span className="flex h-12 w-24 shrink-0 items-center justify-center">
                            {p.logo_url
                              ? <img src={optimizedLogo(p.logo_url, 192)} alt="" loading="lazy" className="max-h-10 max-w-full object-contain" />
                              : <span aria-hidden="true" className="text-lg font-bold text-foreground">{p.name.charAt(0)}</span>}
                          </span>
                          <span className="min-w-0">
                            <span className="block leading-snug">{p.name}</span>
                            <span className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors group-hover:text-primary">
                              Visa profil <ArrowRight className="h-3 w-3" aria-hidden="true" />
                            </span>
                          </span>
                        </Link>
                      </th>
                      <td className="block py-1.5 md:table-cell md:px-4 md:py-5">
                        <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground md:hidden">Orter</span>
                        {cities.length ? (
                          <ul className="flex flex-wrap gap-1.5">
                            {cities.map((c) => (
                              <li key={c} className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-border bg-background px-2.5 py-0.5 text-xs font-medium text-foreground">
                                <MapPin className="h-3 w-3 text-muted-foreground" aria-hidden="true" />{c}
                              </li>
                            ))}
                          </ul>
                        ) : <span className="text-muted-foreground">{MISSING_TEXT}</span>}
                      </td>
                      <td className="block py-1.5 md:table-cell md:px-4 md:py-5">
                        <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground md:hidden">Branscher</span>
                        {industries.length ? (
                          <ul className="flex flex-wrap gap-1.5">
                            {industries.map((i) => (
                              <li key={i} className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium text-foreground">{nowrapBrand(i)}</li>
                            ))}
                          </ul>
                        ) : <span className="text-muted-foreground">{MISSING_TEXT}</span>}
                      </td>
                      <td className="block py-1.5 text-foreground md:table-cell md:px-4 md:py-5">
                        <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground md:hidden">Typisk kundstorlek</span>
                        {size ? <span className="inline-block first-letter:uppercase lg:whitespace-nowrap">{size}</span> : <span className="text-muted-foreground">{MISSING_TEXT}</span>}
                      </td>
                      <td className="block pt-2 md:table-cell md:px-5 md:py-5">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/30 bg-accent/10 px-2.5 py-1 text-xs font-semibold text-foreground">
                          <BadgeCheck className="h-3.5 w-3.5 text-accent" aria-hidden="true" />Verifierad
                        </span>
                      </td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        <NastaSteg typ="partnerlista" product={cfg.productLabel} />

        {/* Produktkontext och neutral ordning delas med produktsidornas partnerkort. */}
        <section className="py-8 sm:py-12">
          <div className="container mx-auto px-4 sm:px-6 max-w-6xl">
            <h2 className="text-2xl sm:text-3xl font-bold text-foreground mb-6">
              {partners.length} {partners.length === 1 ? "partner" : "partners"} att jämföra
            </h2>
            <WhyTheseResults order="neutral" criteria={[cfg.productLabel]} explanation={cfg.productKey === "ai" ? "Dessa partners har registrerade AI-förmågor och uppgifter om svensk närvaro. Registrerad förmåga är inte ett bevis för varje enskilt AI-användningsfall." : undefined} className="mb-5" />
            {partners.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Vi har ännu inte profilerat någon partner med denna inriktning.{" "}
                <Link to="/kontakt/" className="text-primary hover:underline">
                  Kontakta oss
                </Link>{" "}
                så hjälper vi dig att hitta en lämplig kandidat.
              </p>
            ) : (
              <ul className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {partners.map((p: any) => {
                  const cities: string[] = p.office_cities || [];
                  return (
                    <li key={p.id} className="min-w-0">
                      {cfg.productKey === "bc" || cfg.productKey === "fsc" || cfg.productKey === "crm" ? (
                        <ProductPagePartnerCard
                          partner={p}
                          profileUrl={`/partner/${p.slug}/`}
                          productKey={cfg.productKey}
                          productLabel={cfg.productLabel}
                          showCustomerExamples
                        />
                      ) : (
                      <Link
                        to={`/partner/${p.slug}/`}
                        className="group flex flex-col rounded-2xl border border-border bg-card shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-lg hover:-translate-y-1 hover:border-primary/50 transition-all h-full overflow-hidden"
                        aria-label={`${p.name} – ${cfg.productLabel}-partner`}
                      >
                        <div className="flex flex-col items-center gap-3 border-b border-border/60 bg-gradient-to-b from-card to-secondary/30 p-5">
                          {p.logo_url ? (
                            <span className="flex h-20 w-20 items-center justify-center rounded-xl border border-border bg-card p-3 shadow-sm">
                              <img src={optimizedLogo(p.logo_url, 160)} alt="" loading="lazy" className="max-h-14 max-w-full object-contain" />
                            </span>
                          ) : (
                            <span className="flex h-20 w-20 items-center justify-center rounded-xl border border-border bg-secondary/60 text-xl font-bold text-foreground">
                              {p.name.charAt(0)}
                            </span>
                          )}
                          <span className="font-bold text-foreground group-hover:text-primary transition-colors text-center">
                            {p.name}
                          </span>
                          {cities.length > 0 && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                              <MapPin className="w-3 h-3" />
                              {cities.slice(0, 3).join(", ")}
                              {cities.length > 3 ? ` +${cities.length - 3}` : ""}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-1 flex-col gap-1 p-4">
                          <PartnerSelectionFacts partner={p} productKey={cfg.productKey === "ai" ? null : cfg.productKey} showMissing />
                        </div>
                        <span className="mx-4 mb-4 mt-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground shadow-sm transition-all group-hover:brightness-110">
                          Visa fullständig profil
                          <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                        </span>
                      </Link>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
            {basicApplications.length > 0 && (
              <ProductBasicPartnersSection
                applications={basicApplications}
                productLabel={cfg.productKey === "crm" ? "Dynamics 365 CRM" : cfg.productLabel}
                excludeProductKey={cfg.productKey === "bc" || cfg.productKey === "fsc" ? cfg.productKey : undefined}
                verifiedCount={partners.length}
              />
            )}
          </div>
        </section>

        {cfg.closingSection && (
          <section className="py-8 sm:py-10 border-t border-border">
            <div className="container mx-auto px-4 sm:px-6 max-w-6xl">
              <h2 className="text-2xl sm:text-3xl font-bold text-foreground mb-4">{nowrapBrand(cfg.closingSection.heading)}</h2>
              <p className="text-base text-muted-foreground leading-relaxed">{rich(cfg.closingSection.text)}</p>
            </div>
          </section>
        )}

        {cfg.productKey === "crm" && <CrmMarketSection />}

        {/* FAQ */}
        {faqs.length > 0 && (
          <section className="py-8 sm:py-12 bg-secondary/40 border-t border-border">
            <div className="container mx-auto px-4 sm:px-6 max-w-6xl">
              <h2 className="text-2xl sm:text-3xl font-bold text-foreground mb-6">
                Vanliga frågor
              </h2>
              <div className="space-y-6">
                {faqs.map((f, i) => (
                  <div key={i}>
                    <h3 className="font-semibold text-foreground mb-2">{f.q}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">{f.a}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Related landing pages */}
        <section className="py-8 sm:py-12 border-t border-border">
          <div className="container mx-auto px-4 sm:px-6 max-w-6xl">
            <h2 className="text-xl sm:text-2xl font-bold text-foreground mb-6">
              Utforska partners inom andra Dynamics 365-områden
            </h2>
            <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {PRODUCT_PARTNERS_SVERIGE.filter((c) => c.slug !== cfg.slug).map((c) => (
                <li key={c.slug}>
                  <Link
                    to={`/${c.slug}/`}
                    className="block p-3 rounded-md border border-border hover:border-primary/50 hover:bg-secondary/40 transition-all text-sm text-foreground"
                    aria-label={c.h1}
                  >
                    {c.h1}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <ContextualCta
          eyebrow={cfg.productLabel}
          heading={`Vilka ${cfg.productLabel}-partners passar er?`}
          text="Välj bransch och svara på några korta frågor. Därefter får ni en motiverad kortlista att jämföra vidare."
          product={cfg.productKey === "bc" ? "Business Central" : cfg.productKey === "fsc" ? "Finance & Supply Chain Management (F&O)" : cfg.slug.includes("customer-insights") ? "Customer Insights (Marketing)" : cfg.slug.includes("field-service") ? "Field Service" : cfg.slug.includes("contact-center") ? "Contact Center" : cfg.slug.includes("customer-service") ? "Customer Service" : cfg.productKey === "crm" ? "CRM" : undefined}
          source={`product-partners:${cfg.slug}`}
          secondaryLabel="Jämför partners direkt"
          secondaryTo="/jamfor-partners/"
        />
        <NastaSteg typ="partnerlista" product={cfg.productLabel} />
      </main>

      <Footer />
    </div>
  );
}
