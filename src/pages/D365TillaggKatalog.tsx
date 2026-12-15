import ContextualCta from "@/components/ContextualCta";
import { Link, Navigate, useLocation, useParams, useSearchParams } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEOHead from "@/components/SEOHead";
import BcIsvCatalog from "@/components/BcIsvCatalog";
import IsvCatalogLaunchNote from "@/components/isv/IsvCatalogLaunchNote";
import { BadgeCheck, Layers, ShieldCheck } from "lucide-react";
import { ISV_PRODUCTS } from "@/data/isvProfileOptions";
import { D365_PRODUCT_BRANDING } from "@/data/d365ProductBranding";
import { useIsvSolutions } from "@/hooks/useIsvSolutions";
import catalogSymbol from "@/assets/tillaggslosningar-symbol.webp.asset.json";
import { ISV_CATALOG_PATH, ISV_CATALOG_SCOPES, isvCatalogScope, isvCatalogTarget } from "@/lib/isvCatalogPaths";

const H1_NAME: Record<string, string> = { "Business Central": "Business\u00A0Central", "Finance & Supply Chain Management": "Finance & Supply\u00A0Chain" };
const nameOf = (p: string) => H1_NAME[p] || p;

/**
 * Gemensam tilläggskatalog för hela Dynamics 365. Huvudadressen är /tillagg/ och varje system har en egen
 * adress (/tillagg/business-central/ osv.); äldre länkar med ?produkt= flyttas dit.
 */
const D365TillaggKatalog = () => {
  const { system } = useParams();
  const { search } = useLocation();
  const [params] = useSearchParams();
  const solutions = useIsvSolutions();
  const scope = isvCatalogScope(system);
  if (system && !scope) return <Navigate to={ISV_CATALOG_PATH} replace />;
  const moved = scope ? null : isvCatalogTarget(search);
  if (moved) return <Navigate to={moved} replace />;

  // Övriga produkter (t.ex. ?produkt=Sales) har ingen egen adress men avgränsar sidan på samma sätt.
  const requested = params.getAll("produkt").flatMap((p) => p.split(","));
  const preselected = scope
    ? scope.products
    : requested.map((p) => ISV_PRODUCTS.find((o) => o.toLowerCase() === p.trim().toLowerCase())).filter((p): p is string => Boolean(p));
  const scopeName = scope ? scope.name : preselected.map(nameOf).join(", ");
  const path = scope ? `${ISV_CATALOG_PATH}${scope.slug}/` : ISV_CATALOG_PATH;
  const solutionId = params.get("losning") || params.get("solution") || undefined;
  const list = (key: string) => params.getAll(key).flatMap((c) => c.split(",")).map((c) => c.trim()).filter(Boolean);

  // Lösningar utan angiven produkt räknas som Business Central-tillägg, som i katalogen.
  const countFor = (products: string[]) => solutions.filter((s) => (s.products?.length ? s.products : ["Business Central"]).some((p) => products.includes(p))).length;
  const tabs = [
    { to: ISV_CATALOG_PATH, label: "Alla system", count: solutions.length, icon: undefined as string | undefined, active: !scope },
    ...ISV_CATALOG_SCOPES.map((s) => ({ to: `${ISV_CATALOG_PATH}${s.slug}/`, label: s.tab, count: countFor(s.products), icon: D365_PRODUCT_BRANDING[s.products[0]]?.icon, active: scope?.slug === s.slug })),
  ];

  return (
    <div className="min-h-screen bg-background">
      <SEOHead
        breadcrumbs={[{ name: "Hem", url: "/" }, { name: "Tilläggslösningar", url: ISV_CATALOG_PATH }, ...(scope ? [{ name: scope.tab, url: path }] : [])]}
        title={scope ? scope.title : "Dynamics 365-tillägg: katalog över ISV-lösningar"}
        description={scope ? scope.description : "ISV- och tilläggslösningar för Dynamics 365: Business Central, Finance & SCM, Sales, Customer Service m.fl. Sök på produkt, leverantör eller behov."}
        canonicalPath={path.replace(/\/$/, "")}
        keywords="dynamics 365 tillägg, isv-lösningar, add-ons, business central appar, finance supply chain tillägg"
      />
      <Navbar />

      <main className="nav-offset plan2027 pb-16">
        <section className="plan2027-header relative overflow-hidden border-b-4 border-primary">
          {/* Symbolbild för tillägg som dockar mot kärnsystemet: ren dekoration, tonas in från höger och visas bara på breda skärmar där den inte krockar med rubrik och systemval. */}
          <img src={catalogSymbol.url} alt="" aria-hidden="true" data-catalog-symbol width={1200} height={900} decoding="async"
            className="pointer-events-none absolute inset-y-0 right-0 hidden h-full w-[38%] object-cover object-[62%_center] mix-blend-screen opacity-90 xl:block print:hidden [mask-image:linear-gradient(to_right,transparent,black_42%)]" />
          <div className="container relative mx-auto max-w-6xl px-4 sm:px-6 py-10 sm:py-14">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-accent">Tilläggslösningar · <span className="whitespace-nowrap">Microsoft&nbsp;Dynamics&nbsp;365</span></p>
            <h1 className="mt-3 text-4xl sm:text-5xl font-semibold leading-tight tracking-tight text-balance xl:max-w-[52rem]">
              Tilläggslösningar för {scopeName || <span className="whitespace-nowrap">Dynamics&nbsp;365</span>}
            </h1>
            <p className="mt-4 max-w-2xl text-base sm:text-lg leading-relaxed text-muted-foreground">
              Lösningar som kompletterar <span className="whitespace-nowrap">Dynamics&nbsp;365</span>, från fakturahantering och
              lagerstyrning till e-faktura, lokalisering och branschlösningar. {scopeName ? <>Här visas bara tillägg för {scopeName}.</> : "Beskriv ert problem, sök en funktion, produkt eller leverantör eller välj system och behov."}
            </p>

            <nav aria-label="Välj system" className="mt-8">
              <ul className="flex flex-wrap gap-2.5">
                {tabs.map((t) => (
                  <li key={t.to}>
                    <Link
                      to={t.to}
                      aria-current={t.active ? "page" : undefined}
                      className={`inline-flex min-h-11 items-center gap-2.5 rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${
                        t.active ? "border-foreground bg-foreground text-background" : "border-border text-foreground hover:border-foreground/60 hover:bg-foreground/10"
                      }`}
                    >
                      {t.icon && <img src={t.icon} alt="" className="h-5 w-5 shrink-0 object-contain" />}
                      <span>{t.label}</span>
                      <span className={`text-xs font-medium tabular-nums ${t.active ? "opacity-70" : "text-muted-foreground"}`}>{t.count}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <ul className="mt-8 flex flex-wrap gap-x-8 gap-y-3 text-sm text-foreground">
              {([
                [Layers, "Sorterat per system och behov"],
                [BadgeCheck, "Informationsstatus på varje lösning"],
                [ShieldCheck, "Inget delas med leverantörer utan ert godkännande"],
              ] as const).map(([Icon, label]) => (
                <li key={label} className="flex items-center gap-2"><Icon aria-hidden="true" className="h-4 w-4 text-accent" />{label}</li>
              ))}
            </ul>
          </div>
        </section>

        <IsvCatalogLaunchNote />
        <div className="container mx-auto px-4 sm:px-6 max-w-6xl py-10 sm:py-14">
          <h2 className="sr-only">Tilläggslösningar</h2>
          <BcIsvCatalog
            key={`${path}?${params.toString()}`}
            showProductFilter
            lockedProducts={preselected}
            openSolutionId={solutionId}
            defaultQuery={params.get("q") || params.get("sok") || ""}
            defaultCategories={list("kategori")}
            defaultCeApps={list("ce")}
            defaultVendor={params.get("leverantor") || ""}
          />
        </div>
        <ContextualCta source="next-step:tillagg-katalog" heading="Hittat tillägg ni behöver?" text="Tillägg installeras nästan alltid av en partner. Se vilka partners som passar er lösning och bransch." primaryLabel="Få rekommenderad partnerlista" links={[{ label: "Business Central-tillägg per kategori", to: "/business-central/tillagg/" }, { label: "Jämför relevanta partners", to: "/jamfor-partners/" }, { label: "Fråga d365.se", to: "/fraga/" }]} />
      </main>

      <Footer />
    </div>
  );
};

export default D365TillaggKatalog;
