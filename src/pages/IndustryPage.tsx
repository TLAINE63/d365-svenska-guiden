import NastaSteg from "@/components/NastaSteg";
import BasicPartnersReveal from "@/components/partner/BasicPartnersReveal";
import { nowrapBrand } from "@/lib/nowrapBrand";
import { partnerSources } from "@/lib/guideSources";
import SourcesAndMethod from "@/components/SourcesAndMethod";
import EditorialSource from "@/components/EditorialSource";
import ProductPartnerNewsSection from "@/components/ProductPartnerNewsSection";
import AktuelltContextSection from "@/components/aktuellt/AktuelltContextSection";
import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import AdvisoryOffer from "@/components/advisory/AdvisoryOffer";
import { trackFunnelEvent } from "@/utils/trackFunnelEvent";
import { INDUSTRY_HELP_CTA } from "@/lib/industryPartnerCta";
import { optimizedLogo } from "@/lib/optimizedLogo";
import ContextualCta from "@/components/ContextualCta";
import { Link, useParams } from "react-router-dom";
import { INDUSTRY_ERP_SECTIONS } from "@/data/industryErpSections";
import { INDUSTRY_SHARPENING } from "@/data/industrySharpening";
import AdvisorCtaCard from "@/components/advisory/AdvisorCtaCard";
import Navbar from "@/components/Navbar";
import ShortAnswer from "@/components/ShortAnswer";
import Footer from "@/components/Footer";
import IndustryIsvAccordionItem from "@/components/IndustryIsvAccordionItem";
import SEOHead from "@/components/SEOHead";
import { BreadcrumbSchema, FAQSchema, ArticleSchema } from "@/components/StructuredData";

import PartnerBasicCard from "@/components/partner/PartnerBasicCard";
import PartnerCard from "@/components/PartnerCard";
import IndustryVerifiedPartnerCard from "@/components/partner/IndustryVerifiedPartnerCard";
import { useBasicPartners } from "@/hooks/useBasicPartners";
import { filterBasicPartners } from "@/lib/basicPartnerMatch";
import WhyTheseResults from "@/components/WhyTheseResults";
import RelatedPages, { branschRelatedPages } from "@/components/RelatedPages";
import { useIndustryPage } from "@/hooks/useIndustryPage";
import { usePartners } from "@/hooks/usePartners";
import { usePartnerImpressions } from "@/hooks/usePartnerImpressions";
import { findIndustryBySlug, STANDARD_INDUSTRIES } from "@/data/standardIndustries";
import { getIndustrySEO } from "@/data/industrySEO";
import { INDUSTRY_TO_ARTICLE_SLUG } from "@/data/branschguideIndustryMap";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { ArrowRight, Briefcase, Users, AlertTriangle, Layers, HelpCircle, Filter, Building2, Sparkles } from "lucide-react";
import { FilterButtons } from "@/components/FilterButtons";
import { companySizes, geographyOptions, revenueOptions } from "@/data/partners";
import { usePartnerCompare } from "@/contexts/PartnerCompareContext";

const GEOGRAPHY_HIERARCHY = ["Sverige", "Norden", "Europa", "Globalt"];
const matchesGeography = (partnerGeos: string | string[] | undefined, selected: string): boolean => {
  const geos = Array.isArray(partnerGeos) && partnerGeos.length > 0
    ? partnerGeos
    : typeof partnerGeos === "string" && partnerGeos
    ? [partnerGeos]
    : ["Sverige"];
  const selectedIndex = GEOGRAPHY_HIERARCHY.indexOf(selected);
  if (selectedIndex === -1) return false;
  return geos.some((geo) => GEOGRAPHY_HIERARCHY.indexOf(geo) >= selectedIndex);
};

import BusinessCentralIcon from "@/assets/icons/BusinessCentral.svg";
import FinanceIcon from "@/assets/icons/Finance.svg";
import SalesIcon from "@/assets/icons/Sales.svg";
import MarketingIcon from "@/assets/icons/Marketing.svg";
import CustomerServiceIcon from "@/assets/icons/CustomerService.svg";
import FieldServiceIcon from "@/assets/icons/FieldService.svg";
import ContactCenterIcon from "@/assets/icons/ContactCenter.svg";
import ProjectOperationsIcon from "@/assets/icons/ProjectOperations.svg";
import CommerceIcon from "@/assets/icons/Commerce.svg";
import HumanResourcesIcon from "@/assets/icons/HumanResources.svg";

// Industry hero images (webp). Falls back to a default gradient if missing.
import tillverkningImg from "@/assets/industries/tillverkning.webp";
import livsmedelsImg from "@/assets/industries/livsmedel.webp";
import handelDistributionImg from "@/assets/industries/handel-distribution.webp";
import detaljhandelImg from "@/assets/industries/detaljhandel.webp";
import konsultforetagImg from "@/assets/industries/konsultforetag.webp";
import byggEntreprenadImg from "@/assets/industries/bygg-entreprenad.webp";
import fastigheterImg from "@/assets/industries/fastigheter.webp";
import energiImg from "@/assets/industries/energi.webp";
import finansForsakringImg from "@/assets/industries/finans-forsakring.webp";
import lakemedelImg from "@/assets/industries/lakemedel-life-science.webp";
import itTechImg from "@/assets/industries/it-tech.webp";
import transportLogistikImg from "@/assets/industries/transport-logistik.webp";
import mediaPublishingImg from "@/assets/industries/media-publishing.webp";
import jordbrukImg from "@/assets/industries/jordbruk-skogsbruk.webp";
import halsaImg from "@/assets/industries/halsa-sjukvard.webp";
import medlemsorganisationerImg from "@/assets/industries/medlemsorganisationer.webp";
import nonprofitImg from "@/assets/industries/nonprofit.webp";
import utbildningImg from "@/assets/industries/utbildning.webp";
import offentligSektorImg from "@/assets/industries/offentlig-sektor.webp";
import uthyrningImg from "@/assets/industries/uthyrning.webp";
import { collectPartnerIndustries } from "@/lib/partnerIndustries";
import { INDUSTRY_IMAGE_ORIGIN, INDUSTRY_IMAGE_ORIGIN_LABEL } from "@/data/industryImages";
import { INDUSTRY_PAGES_2027_LIVE, INDUSTRY_THEME_PREVIEW } from "@/data/industryThemePrototype";
import IndustryHero2027 from "@/components/industry/IndustryHero2027";
import IndustrySections2027 from "@/components/industry/IndustrySections2027";

const INDUSTRY_IMAGES: Record<string, string> = {
 "tillverkning": tillverkningImg,
 "livsmedel-processindustri": livsmedelsImg,
 "grossist-distribution": handelDistributionImg,
 "retail-ehandel": detaljhandelImg,
 "konsulttjanster": konsultforetagImg,
 "bygg-entreprenad": byggEntreprenadImg,
 "fastighet-forvaltning": fastigheterImg,
 "energi-utilities": energiImg,
 "finans-forsakring": finansForsakringImg,
 "life-science-medtech": lakemedelImg,
 "telekom-it-tjanster": itTechImg,
 "logistik-transport": transportLogistikImg,
 "media-publishing": mediaPublishingImg,
 "jordbruk-skogsbruk": jordbrukImg,
 "halsa-sjukvard": halsaImg,
 "nonprofit-organisationer": nonprofitImg,
 "medlemsorganisationer": medlemsorganisationerImg,
 "utbildning": utbildningImg,
 "offentlig-sektor": offentligSektorImg,
 "uthyrning": uthyrningImg,
};

// Product filters mapped to product_filters keys in the database.
// Visningen är granulär (Sales / Customer Insights / Customer Service / Field Service / Contact Center)
// men matchningen sker mot de fyra underliggande nycklarna i product_filters.
type UnderlyingKey = "bc" | "fsc" | "sales" | "service";
type FilterKey = "bc" | "fsc" | "sales" | "ci" | "cs" | "fs" | "cc" | "po" | "commerce" | "hr";
const FILTER_TO_UNDERLYING: Record<FilterKey, UnderlyingKey> = {
 bc: "bc",
 fsc: "fsc",
 sales: "sales",
 ci: "sales",
 cs: "service",
 fs: "service",
 cc: "service",
 po: "fsc",
 commerce: "fsc",
 hr: "fsc",
};
const PRODUCT_FILTERS: { key: FilterKey; label: string; icon: string }[] = [
 { key: "bc", label: "Business Central", icon: BusinessCentralIcon },
 { key: "fsc", label: "Finance & Supply Chain Management (F&O)", icon: FinanceIcon },
 { key: "sales", label: "Sales", icon: SalesIcon },
 { key: "ci", label: "Customer Insights (Marketing Automation)", icon: MarketingIcon },
 { key: "cs", label: "Customer Service", icon: CustomerServiceIcon },
 { key: "fs", label: "Field Service", icon: FieldServiceIcon },
 { key: "cc", label: "Contact Center", icon: ContactCenterIcon },
 { key: "po", label: "Project Operations", icon: ProjectOperationsIcon },
 { key: "commerce", label: "Commerce", icon: CommerceIcon },
 { key: "hr", label: "Human Resources", icon: HumanResourcesIcon },
];

const PlanContactDialog = lazy(() => import("@/components/plan/PlanContactDialog"));
const HELP_CTA = INDUSTRY_HELP_CTA;

// Simple seeded shuffle for stable random order per session+industry
const seededShuffle = <T,>(arr: T[], seed: number): T[] => {
 const out = [...arr];
 let s = seed || 1;
 for (let i = out.length - 1; i > 0; i--) {
 s = (s * 1103515245 + 12345) & 0x7fffffff;
 const j = Math.floor((s / 0x7fffffff) * (i + 1));
 [out[i], out[j]] = [out[j], out[i]];
 }
 return out;
};

const hashString = (s: string): number => {
 let h = 0;
 for (let i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0;
 return Math.abs(h);
};

interface IndustryPageProps {
 initialPartners?: any[] | null;
}

const IndustryPage = ({ initialPartners }: IndustryPageProps = {}) => {
 const { slug } = useParams<{ slug: string }>();
 const meta = slug ? findIndustryBySlug(slug) : undefined;
 const { page, loading } = useIndustryPage(slug);
 const { data: partnersLive } = usePartners();
 const { data: basicPartners, isLoading: basicLoading } = useBasicPartners();
 // Branschsidor 2027: rådgivningen öppnas från inledningen när branschen saknar registrerade partners.
 const [helpOpen, setHelpOpen] = useState(false);
 // Prefer live data after hydration; fall back to SSR-injected partners
 const partners = partnersLive ?? initialPartners ?? undefined;
 // Tills båda partnerkällorna är hämtade i webbläsaren lovar sidan varken ett antal eller en tom lista.
 // Den förrenderade sidan har bara ett förenklat urval av verifierade partners och inga grundprofiler, så den räknar aldrig.
 const [hydrated, setHydrated] = useState(false);
 useEffect(() => setHydrated(true), []);
 const partnersLoading = !hydrated || partnersLive === undefined || basicLoading;
 const [selected, setSelected] = useState<FilterKey[]>([]);
 const [selectedGeography, setSelectedGeography] = useState<string | null>(null);
 const [selectedCompanySize, setSelectedCompanySize] = useState<string | null>(null);
 const [selectedRevenue, setSelectedRevenue] = useState<string | null>(null);

 // Publish current filters to partner-compare so a "Jämför"-navigering
 // carries product/industry/geo/size into the compare page.
 const { setFilterContext: setCompareFilters } = usePartnerCompare();
 useEffect(() => {
  const industryName = meta?.name || null;
  const productKeys = Array.from(new Set(selected.map((k) => FILTER_TO_UNDERLYING[k])));
  setCompareFilters({
   product: productKeys.length > 0 ? productKeys.join(",") : null,
   industry: industryName,
   geography: selectedGeography || null,
   companySize: selectedCompanySize || null,
   revenue: selectedRevenue || null,
  });
 }, [selected, meta, selectedGeography, selectedCompanySize, selectedRevenue, setCompareFilters]);

 const industryName = page?.name || meta?.name || "Bransch";
 // Ett sidbesök sparar ingen bransch. Branschen följer bara med som förslag i länken till Behovsguiden.
 const heroImage = slug ? INDUSTRY_IMAGES[slug] : undefined;
 const seoDefaults = getIndustrySEO(slug);
 const sharpening = slug ? INDUSTRY_SHARPENING[slug] : undefined;
 // Branschsidor 2027: den nya presentationen gäller branscher med ett tema, så länge utrullningen är påslagen.
 const theme2027 = INDUSTRY_PAGES_2027_LIVE && slug ? INDUSTRY_THEME_PREVIEW[slug] : undefined;
 const is2027 = Boolean(theme2027 && page);

 const matchingPartners = useMemo(() => {
 if (!partners || !meta) return [];
 const industryName = meta.name;

 const underlyingSelected = Array.from(
 new Set(selected.map((k) => FILTER_TO_UNDERLYING[k])),
 );
 const productKeysToCheck: UnderlyingKey[] =
 underlyingSelected.length > 0 ? underlyingSelected : ["bc", "fsc", "sales", "service"];

 const filtered = partners.filter((p: any) => {
 if (p.is_featured !== true) return false;
 const pf = p.product_filters || {};
 // Bransch måste matcha (inom valda produkter om filter satt, annars valfri källa)
 const industryMatch =
 underlyingSelected.length > 0
 ? underlyingSelected.some((k) => {
 const inds = pf[k]?.industries || [];
 const sec = pf[k]?.secondaryIndustries || [];
 return inds.includes(industryName) || sec.includes(industryName);
 })
 : collectPartnerIndustries(p).has(industryName);
 if (!industryMatch) return false;

 // Geografi/storlek: kräver att MINST EN produkt (av de relevanta) uppfyller filtren
 if (selectedGeography || selectedCompanySize || selectedRevenue) {
 return productKeysToCheck.some((k) => {
 const f = pf[k];
 if (!f) return false;
 const inds = f.industries || [];
 const sec = f.secondaryIndustries || [];
 if (!inds.includes(industryName) && !sec.includes(industryName)) return false;
 if (selectedGeography && !matchesGeography(f.geography, selectedGeography)) return false;
 if (selectedCompanySize && !(f.companySize || []).includes(selectedCompanySize)) return false;
 if (selectedRevenue && !((f as any).revenue || []).includes(selectedRevenue)) return false;
 return true;
 });
 }
 return true;
 });

 const seed = hashString(`${slug}-${selected.join(",")}-${selectedGeography || ""}-${selectedCompanySize || ""}-${selectedRevenue || ""}`);
 return seededShuffle(filtered, seed);
 }, [partners, meta, selected, slug, selectedGeography, selectedCompanySize, selectedRevenue]);

 const matchingBasicPartners = useMemo(() => {
  if (!meta) return [];
  const underlyingSelected = Array.from(new Set(selected.map((k) => FILTER_TO_UNDERLYING[k])));
  const labelByKey: Record<string, string> = {
   bc: "Business Central",
   fsc: "Finance & SCM",
   sales: "Sales",
   service: "Customer Service",
  };
  return filterBasicPartners(basicPartners || [], {
   applications: underlyingSelected.map((k) => labelByKey[k]).filter(Boolean),
   industry: meta.name,
   companySize: selectedCompanySize,
   revenue: selectedRevenue,
   geography: selectedGeography,
  });
 }, [basicPartners, meta, selected, selectedGeography, selectedCompanySize, selectedRevenue]);

 // Nivå 1 – exponering: partners som visas på branschsidan räknas i månadsrapporten.
 usePartnerImpressions(
  "partner_filter_impression",
  matchingPartners as any[],
  { industry: meta?.name ?? slug ?? null, surface: "industry_page", products: selected.join(",") || null },
  Boolean(meta),
 );
 usePartnerImpressions(
  "partner_filter_impression",
  matchingBasicPartners as any[],
  { industry: meta?.name ?? slug ?? null, surface: "industry_page_basic", products: selected.join(",") || null },
  Boolean(meta),
 );


 const openHelp = () => {
  trackFunnelEvent({ event_type: "advisory", event_name: "advisory_cta_click", metadata: { placement: "partner_search", cta: HELP_CTA, page_type: "industry_page", variant: "industry_no_partners", industry: meta?.slug } });
  setHelpOpen(true);
 };
 const filtersActive = selected.length > 0 || Boolean(selectedGeography || selectedCompanySize || selectedRevenue);
 const clearFilters = () => { setSelected([]); setSelectedGeography(null); setSelectedCompanySize(null); setSelectedRevenue(null); };

 if (!loading && !page) {
 return (
 <>
 <SEOHead
 title={`${industryName} – Dynamics 365`}
 description="Branschsidan är inte publicerad ännu."
 canonicalPath={`/branscher/${slug}`}
 noIndex
 />
 <Navbar />
 <main className="min-h-screen bg-background page-top">
 <div className="container mx-auto px-4 max-w-6xl text-center py-10">
 <h1 className="text-2xl md:text-3xl font-bold mb-3">{industryName}</h1>
 <p className="text-muted-foreground mb-6">
 Innehållet för denna bransch är på väg. Under tiden kan du hitta partners eller göra en behovsanalys.
 </p>
 <div className="flex flex-wrap gap-3 justify-center">
 <Link to={`/valjdynamics365partner/${slug ? `?industry=${encodeURIComponent(slug)}` : ""}`} className="text-primary hover:underline">Hitta rätt partner →</Link>
 <Link to="/ERPbehovsanalys" className="text-primary hover:underline">Gör en behovsanalys →</Link>
 <Link to="/branscher" className="text-primary hover:underline">Alla branscher →</Link>
 </div>
 </div>
 </main>
 <EditorialSource sourceType="Branschguide" updatedAt={page?.updated_at} />
 <Footer />
 </>
 );
 }

 return (
 <>
 <SEOHead
 title={
 page?.meta_title ||
 seoDefaults?.title ||
 `${industryName} – Microsoft Dynamics 365`
 }
 description={
 page?.meta_description ||
 seoDefaults?.description ||
 `Microsoft Dynamics 365 för ${industryName.toLowerCase()}: affärsprocesser, utmaningar, roller och partners.`
 }
 canonicalPath={`/branscher/${slug}`}
 ogImage={heroImage}
 ogImageAlt={`${industryName} – Microsoft Dynamics 365`}
 ogType="article"
 articlePublishedTime={(page as any)?.updated_at || "2024-01-01T00:00:00+01:00"}
 articleModifiedTime={(page as any)?.updated_at || "2024-01-01T00:00:00+01:00"}
 articleAuthor="Thomas Laine"
 articleSection={industryName}
 />
 {<BreadcrumbSchema
 items={[
 { name: "Hem", url: "https://d365.se/" },
 { name: "Branscher", url: "https://d365.se/branscher" },
 { name: industryName, url: `https://d365.se/branscher/${slug}` },
 ]}
 />}
 {<ArticleSchema
 headline={(page as any)?.h1 || `${industryName} – Microsoft Dynamics 365`}
 description={
 page?.meta_description ||
 `Microsoft Dynamics 365 för ${industryName.toLowerCase()}: affärsprocesser, utmaningar, roller och partners.`
 }
 url={`https://d365.se/branscher/${slug}/`}
 image={heroImage}
 datePublished={(page as any)?.created_at || (page as any)?.updated_at || "2024-01-01T00:00:00+01:00"}
 dateModified={(page as any)?.updated_at || "2024-01-01T00:00:00+01:00"}
 section={industryName}
 />}
 {page?.faq && page.faq.length > 0 && (
 <FAQSchema faqs={page.faq.map((f) => ({ question: f.q, answer: f.a }))} />
 )}

 <Navbar />
 <main className="min-h-screen bg-background nav-offset">
 {is2027 && theme2027 && page && <>
  <IndustryHero2027 theme={theme2027} industryName={industryName} partnerCount={matchingPartners.length} basicCount={matchingBasicPartners.length} basicLoading={partnersLoading} onHelp={openHelp} processes={page.processes.slice(0, 5).map((p) => p.title)} />
  <IndustrySections2027 page={page} theme={theme2027} industrySlug={meta?.slug} noPartners={!partnersLoading && matchingPartners.length === 0 && matchingBasicPartners.length === 0} onHelp={openHelp} />
 </>}
 {/* Hero med bakgrundsbild */}
 {!is2027 && <section className="relative border-b border-border overflow-hidden min-h-[320px] md:min-h-[420px] flex items-center">
 {heroImage ? (
 <>
 <div
 className="absolute inset-0 bg-cover bg-center scale-105"
 style={{ backgroundImage: `url(${heroImage})` }}
 aria-hidden
 />
 <div className="absolute inset-0 bg-gradient-to-r from-background/90 via-background/60 to-background/20" aria-hidden />
 <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent" aria-hidden />
 {slug && INDUSTRY_IMAGE_ORIGIN[slug] && (
 <span data-industry-image-origin className="absolute bottom-2 right-3 z-10 rounded bg-background/70 px-1.5 py-0.5 text-[10px] text-muted-foreground">{INDUSTRY_IMAGE_ORIGIN_LABEL[INDUSTRY_IMAGE_ORIGIN[slug]]}</span>
 )}
 </>
 ) : (
 <div className="absolute inset-0 bg-gradient-to-b from-muted/40 to-background" aria-hidden />
 )}
 <div className="relative container mx-auto px-4 max-w-6xl py-8 md:py-12">
 <nav className="text-xs text-muted-foreground mb-2">
 <Link to="/" className="hover:text-foreground">Hem</Link>
 <span className="mx-2">/</span>
 <Link to="/branscher" className="hover:text-foreground">Branscher</Link>
 <span className="mx-2">/</span>
 <span className="text-foreground">{industryName}</span>
 </nav>
 <h1 className="text-xl md:text-2xl font-bold text-foreground mb-2 drop-">
 {nowrapBrand(sharpening?.h1 ?? `Vilken Dynamics 365-lösning och partner passar ${industryName.toLowerCase()}?`)}
 </h1>
 <div className="mb-3">
 <span
 title="Innehållet har tagits fram med stöd av AI. Partneruppgifterna bygger på registrerad information i d365.se:s partnerregister."
 className="inline-flex items-center gap-1.5 text-[11px] font-medium px-2 py-0.5 rounded bg-primary/10 text-primary border border-primary/20"
 >
 <Sparkles className="w-3 h-3" />
 AI-assisterat innehåll
 </span>
 </div>
 {page?.intro && (
 <section aria-label="Om branschen">
 <p className="text-xs md:text-sm text-foreground/90 leading-relaxed max-w-3xl whitespace-pre-line">
 {page.intro}
 </p></section>
 )}
          {sharpening?.lead && (
            <p className="mt-3 text-xs md:text-sm text-foreground/90 max-w-3xl leading-relaxed">{nowrapBrand(sharpening.lead)}</p>
          )}
          <p className="mt-3 text-xs md:text-sm text-muted-foreground max-w-3xl leading-relaxed">
            Välj applikation och partner utifrån branschens processer, inte bara efter produktnamn. Läs vår guide om{" "}
            <Link to="/affarssystem/" className="text-primary hover:underline font-medium">
              affärssystem (ERP): pris, funktioner och implementationstid
            </Link>{" "}
            innan du jämför partners nedan.
          </p>
 <a
 href="#partners"
 className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:opacity-90"
 >
 <Building2 className="w-4 h-4" />
 Se {matchingPartners.length === 1 ? 'en partner' : `${matchingPartners.length} partners`} inom {industryName.toLowerCase()}
 <ArrowRight className="w-4 h-4" />
 </a>
 </div>
 </section>}

      {/* Dold tills vidare: Hur passar Dynamics 365 för branschen */}
      {false && (
        <ShortAnswer title={`Hur passar Dynamics 365 för ${industryName.toLowerCase()}`}>
          För <strong>{industryName.toLowerCase()}</strong> är Microsoft Dynamics 365 en bred plattform där rätt
          val av app (Business Central, Finance &amp; Supply Chain, Sales, Customer Service m.fl.) och
          partner spelar större roll än produkten i sig. På d365.se hittar du {matchingPartners.length}{' '}
          {matchingPartners.length === 1 ? 'partner' : 'partners'} med dokumenterad erfarenhet av{' '}
          {industryName.toLowerCase()} – jämför kompetens, branschreferenser och geografisk närvaro
          utifrån era behov, utan att bli kontaktad förrän du själv väljer det.
        </ShortAnswer>
      )}

 {/* Innehåll – full bredd */}
 <section className="pt-4 md:pt-6 pb-10 border-b border-border">
 <div className="container mx-auto px-4 max-w-6xl space-y-10">
 {sharpening?.sections && (
  <div>
   <h2 className="text-lg md:text-xl font-bold text-foreground mb-4">{sharpening.sectionsHeading}</h2>
   <div className="grid gap-4 md:grid-cols-2">
    {sharpening.sections.map((s) => (
     <div key={s.heading} className="rounded-lg border border-border bg-card p-5">
      <h3 className="font-semibold text-foreground mb-2">{s.heading}</h3>
      <p className="text-sm text-muted-foreground leading-relaxed">{nowrapBrand(s.text)}</p>
     </div>
    ))}
   </div>
  </div>
 )}
 {/* Collapsible sektioner – endast rubriker visas tills man klickar */}
 <Accordion type="multiple" className="space-y-3">
 {is2027 && page?.intro && (
 <AccordionItem value="om-branschen" className="border border-border rounded-lg bg-card px-5">
 <AccordionTrigger headingLevel="h2" className="hover:no-underline py-4">
 <span className="flex items-center gap-2 text-lg md:text-xl font-bold">
 <Building2 className="w-5 h-5 text-primary" />
 Om branschen och digitaliseringen
 </span>
 </AccordionTrigger>
 <AccordionContent>
 <div className="max-w-4xl space-y-3 pb-4 text-sm leading-relaxed text-muted-foreground">
 <p className="whitespace-pre-line">{page.intro}</p>
 {sharpening?.lead && <p>{nowrapBrand(sharpening.lead)}</p>}
 <p>
 Utgå från branschens processer och era behov, inte bara från produktnamn. Läs vår guide om{" "}
 <Link to="/affarssystem/" className="text-primary hover:underline font-medium">affärssystem (ERP): pris, funktioner och implementationstid</Link>{" "}
 om ni vill fördjupa er innan ni jämför partners nedan.
 </p>
 </div>
 </AccordionContent>
 </AccordionItem>
 )}
 {!is2027 && page?.processes && page.processes.length > 0 && (
 <AccordionItem value="processes" className="border border-border rounded-lg bg-card px-5">
 <AccordionTrigger headingLevel="h2" className="hover:no-underline py-4">
 <span className="flex items-center gap-2 text-lg md:text-xl font-bold">
 <Briefcase className="w-5 h-5 text-primary" />
 Vad avgör valet? Branschens affärsprocesser
 </span>
 </AccordionTrigger>
 <AccordionContent>
 <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 pb-4">
 {page.processes.map((p, i) => (
 <div key={i} className="rounded-lg border border-border bg-background p-5">
 <h3 className="font-semibold text-foreground mb-2">{p.title}</h3>
 <p className="text-sm text-muted-foreground">{p.description}</p>
 </div>
 ))}
 </div>
 </AccordionContent>
 </AccordionItem>
 )}


 {page?.challenges && page.challenges.length > (is2027 ? 3 : 0) && (
 <AccordionItem value="challenges" className="border border-border rounded-lg bg-card px-5">
 <AccordionTrigger headingLevel="h2" className="hover:no-underline py-4">
 <span className="flex items-center gap-2 text-lg md:text-xl font-bold">
 <AlertTriangle className="w-5 h-5 text-primary" />
 {is2027 ? "Fler risker att tänka på" : "Risker att tänka på"}
 </span>
 </AccordionTrigger>
 <AccordionContent>
 <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 pb-4">
 {(is2027 ? page.challenges.slice(3) : page.challenges).map((c, i) => (
 <div key={i} className="rounded-lg border border-border bg-background p-5">
 <h3 className="font-semibold text-foreground mb-2">{c.title}</h3>
 <p className="text-sm text-muted-foreground">{c.description}</p>
 </div>
 ))}
 </div>
 </AccordionContent>
 </AccordionItem>
 )}

            {/* Dold tills vidare: Roller & funktioner */}
            {false && page?.roles && page.roles.length > 0 && (
              <AccordionItem value="roles" className="border border-border rounded-lg bg-card px-5">
                <AccordionTrigger headingLevel="h2" className="hover:no-underline py-4">
                  <span className="flex items-center gap-2 text-lg md:text-xl font-bold">
                    <Users className="w-5 h-5 text-primary" />
                    Roller & funktioner
                  </span>
                </AccordionTrigger>
                <AccordionContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 pb-4">
                    {page.roles.map((r, i) => (
                      <div key={i} className="rounded-lg border border-border bg-background p-5">
                        <h3 className="font-semibold text-foreground mb-2">{r.role}</h3>
                        <p className="text-sm text-muted-foreground">{r.needs}</p>
                      </div>
                    ))}
                  </div>
                </AccordionContent>
              </AccordionItem>
            )}

 {page?.applications && page.applications.length > 0 && (
 <AccordionItem value="applications" className="border border-border rounded-lg bg-card px-5">
 <AccordionTrigger headingLevel="h2" className="hover:no-underline py-4">
 <span className="flex items-center gap-2 text-lg md:text-xl font-bold">
 <Layers className="w-5 h-5 text-primary" />
 {is2027 ? nowrapBrand("Så används Dynamics 365-applikationer i branschen") : "Jämförelse av applikationer för branschen"}
 </span>
 </AccordionTrigger>
 <AccordionContent>
 {is2027 && <p className="max-w-4xl pt-1 text-sm leading-relaxed text-muted-foreground">Exempel på hur applikationerna används i branschen. Vilka som är relevanta för er beror på era behov, inte på branschen i sig.</p>}
 <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 pb-4">
 {page.applications.map((a, i) => (
 <div key={i} className="rounded-lg border border-border bg-background p-5">
 <Badge variant="outline" className="mb-2">{a.app}</Badge>
 <p className="text-sm text-muted-foreground">{a.relevance}</p>
 </div>
 ))}
 </div>
 </AccordionContent>
 </AccordionItem>
 )}

 {slug && meta && <IndustryIsvAccordionItem industrySlug={slug} industryName={meta.name} />}

 {page?.faq && page.faq.length > 0 && (
 <AccordionItem value="faq" className="border border-border rounded-lg bg-card px-5">
 <AccordionTrigger headingLevel="h2" className="hover:no-underline py-4">
 <span className="flex items-center gap-2 text-lg md:text-xl font-bold">
 <HelpCircle className="w-5 h-5 text-primary" />
 Vanliga frågor
 </span>
 </AccordionTrigger>
 <AccordionContent>
 <div className="space-y-3 pt-2 pb-4">
 {page.faq.map((f, i) => (
 <div key={i} className="rounded-lg border border-border bg-background p-5">
 <h3 className="font-semibold text-foreground mb-2">{f.q}</h3>
 <p className="text-sm text-muted-foreground whitespace-pre-line">{f.a}</p>
 </div>
 ))}
 </div>
 </AccordionContent>
 </AccordionItem>
 )}
 </Accordion>
 </div>
 </section>

 <NastaSteg typ="partnerlista" industry={industryName} product={selected.length === 1 ? PRODUCT_FILTERS.find(p => p.key === selected[0])?.label : undefined} />

 {slug && INDUSTRY_ERP_SECTIONS[slug] && (() => {
   const erp = INDUSTRY_ERP_SECTIONS[slug];
   return (
     <section id="affarssystem" className="scroll-mt-24 py-10 md:py-12 border-b border-border" aria-labelledby="bransch-affarssystem">
       <div className="container mx-auto px-4 max-w-6xl">
         <h2 id="bransch-affarssystem" className="text-2xl font-bold text-foreground mb-3">
           {nowrapBrand(erp.heading)}
         </h2>
         <p className="text-sm md:text-base text-muted-foreground max-w-3xl mb-6">{nowrapBrand(erp.intro)}</p>
         {erp.marketStandard && (
           <p className="text-sm md:text-base text-foreground/90 max-w-3xl mb-6 leading-relaxed rounded-lg border border-border bg-muted/30 p-4">
             {nowrapBrand(erp.marketStandard)}
           </p>
         )}
         <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
           {erp.points.map((pt) => (
             <div key={pt.title} className="rounded-lg border border-border bg-card p-5">
               <h3 className="font-semibold text-foreground mb-2">{pt.title}</h3>
               <p className="text-sm text-muted-foreground">{pt.text}</p>
             </div>
           ))}
         </div>
         <p className="text-sm text-muted-foreground max-w-3xl mb-2">{erp.packagesNote}</p>
         <Link to={erp.packagesLink.to} className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 hover:underline">
           {erp.packagesLink.text}
           <ArrowRight className="w-4 h-4" aria-hidden="true" />
         </Link>
         {erp.extraLinks?.map((l) => (
           <div key={l.to}>
             <Link to={l.to} className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 hover:underline">
               {l.text}
               <ArrowRight className="w-4 h-4" aria-hidden="true" />
             </Link>
           </div>
         ))}
         <div className="mt-6">
           <Link to={erp.cta.to} className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:opacity-90">
             {erp.cta.text}
             <ArrowRight className="w-4 h-4" aria-hidden="true" />
           </Link>
         </div>
       </div>
     </section>
   );
 })()}

 {/* Fördjupande H2-avsnitt för branschen (manuellt underhållna) */}
 {slug && INDUSTRY_ERP_SECTIONS[slug]?.subSections?.map((sub) => (
   <section key={sub.id} id={sub.id} className="scroll-mt-24 py-10 md:py-12 border-b border-border" aria-labelledby={`${sub.id}-rubrik`}>
     <div className="container mx-auto px-4 max-w-6xl">
       <h2 id={`${sub.id}-rubrik`} className="text-2xl font-bold text-foreground mb-3">
         {nowrapBrand(sub.h2)}
       </h2>
       <div className="max-w-3xl space-y-4">
         {sub.paragraphs.map((p, i) => (
           <p key={i} className="text-sm md:text-base text-muted-foreground leading-relaxed">{nowrapBrand(p)}</p>
         ))}
       </div>
       {sub.links && sub.links.length > 0 && (
         <div className="mt-5 flex flex-col gap-1">
           {sub.links.map((l) => (
             <Link key={l.to + l.text} to={l.to} className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 hover:underline">
               {l.text}
               <ArrowRight className="w-4 h-4" aria-hidden="true" />
             </Link>
           ))}
         </div>
       )}
     </div>
   </section>
 ))}

 {/* Partners + produktfilter längst ned */}
 <section id="partners" className="scroll-mt-24 py-12 border-b border-border bg-muted/20">
 <div className="container mx-auto px-4 max-w-6xl">
 <div className="flex items-center gap-2 mb-2">
 <Building2 className="w-5 h-5 text-primary" />
 <h2 className="text-2xl font-bold">
 {nowrapBrand(`Partner och kompetens inom ${industryName.toLowerCase()}`)}
 </h2>
 </div>
 <p className="text-sm text-muted-foreground mb-6">
 Profilerade mot {industryName.toLowerCase()}. Filtrera per produktområde nedan.
 </p>

 <div className="mb-6">
 <div className="flex items-center justify-between mb-3">
 <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground uppercase tracking-wide">
 <Filter className="w-3.5 h-3.5" />
 Filtrera per produktområde
 </div>
 {selected.length > 0 && (
 <button
 onClick={() => setSelected([])}
 className="text-xs text-primary hover:underline"
 >
 Rensa
 </button>
 )}
 </div>
 <div className="flex flex-wrap gap-2">
 {PRODUCT_FILTERS.map((f) => {
 const active = selected.includes(f.key);
 return (
 <button
 key={f.key}
 onClick={() =>
 setSelected((prev) =>
 active ? prev.filter((k) => k !== f.key) : [...prev, f.key],
 )
 }
 className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium border transition-all ${
 active
 ? "bg-primary text-primary-foreground border-primary "
 : "bg-background text-foreground border-border hover:border-primary/50 hover:bg-muted/40"
 }`}
 >
 <img src={f.icon} alt="" className="w-4 h-4 flex-shrink-0" />
 <span>{f.label}</span>
 </button>
 );
 })}
  </div>
 </div>

 <div className="mb-6 rounded-lg border border-border bg-background p-4">
 <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground uppercase tracking-wide mb-3">
 <Filter className="w-3.5 h-3.5" />
 Filtrera ytterligare – antal anställda, omsättning och geografi
 </div>
 <FilterButtons
 title="Hur många anställda har din verksamhet?"
 icon="employees"
 options={companySizes.map((s) => ({ label: s, value: s }))}
 selectedValue={selectedCompanySize}
 onSelect={setSelectedCompanySize}
 colorScheme="primary"
 />
 <FilterButtons
 title="Vilken omsättning har din verksamhet? (MSEK)"
 icon="revenue"
 options={revenueOptions.map((r) => ({ label: r, value: r }))}
 selectedValue={selectedRevenue}
 onSelect={setSelectedRevenue}
 colorScheme="primary"
 />
  <FilterButtons
  title="Var behöver du leverans och support? (Sverige, Norden, Europa, Globalt)"
 icon="geography"
 options={geographyOptions.map((g) => ({ label: g, value: g }))}
 selectedValue={selectedGeography}
 onSelect={setSelectedGeography}
 colorScheme="primary"
 />
 </div>

 {matchingPartners.length === 0 && is2027 ? (
  // Branschsidor 2027: en tom lista leder till rådgivningen. Finns grundprofiler visas de direkt nedanför.
  matchingBasicPartners.length === 0 && !partnersLoading && (
   <div data-industry-empty>
    <AdvisoryOffer
     variant="inline"
     placement="partner_search"
     cta={HELP_CTA}
     pageType="industry_page"
     heading={filtersActive ? "Inga partners matchar era val just nu" : `Inga partners är registrerade inom ${industryName.toLowerCase()} just nu`}
     text="Berätta kort om er verksamhet och era behov, så hjälper vi er att hitta partners med relevant kompetens."
     helpWith={`Hitta rätt partner inom ${industryName}`}
     metadata={{ industry: meta?.slug, empty: filtersActive ? "filter" : "industry" }}
    />
    {filtersActive && <button type="button" onClick={clearFilters} className="mt-3 text-sm font-medium text-primary underline underline-offset-4">Rensa filter och visa alla partners inom branschen</button>}
   </div>
  )
 ) : matchingPartners.length === 0 ? (
 <div className="text-center py-10 text-muted-foreground text-sm rounded-lg border border-dashed border-border bg-background">
 <p className="mb-3">Inga matchande partners just nu.</p>
 <Link to="/kontakt/" className="text-primary hover:underline">
 Kontakta oss →
 </Link>
 </div>
   ) : (
    <>
    <WhyTheseResults className="mb-4" criteria={[industryName, ...selected.map(key => PRODUCT_FILTERS.find(f => f.key === key)?.label)]} />
     <ul className="grid grid-cols-1 lg:grid-cols-2 gap-6">
       {matchingPartners.map((p) => {
          const partner = p as import("@/hooks/usePartners").DatabasePartner;
          const selectedProductKeys = Array.from(
            new Set(selected.map((key) => FILTER_TO_UNDERLYING[key])),
          );
          const selectedProductKey = selectedProductKeys.length === 1 ? selectedProductKeys[0] : null;
          const selectedProductLabel =
            selected.length === 1
              ? PRODUCT_FILTERS.find((filter) => filter.key === selected[0])?.label || null
              : null;
         return (
           <li key={partner.id}>
              {partner.is_featured === true ? (
                <PartnerCard
                  partner={partner}
                  profileUrl={`/partner/${partner.slug}/`}
                  productKey={selectedProductKey}
                  highlightedProduct={selectedProductLabel || undefined}
                  highlightedIndustry={industryName}
                />
              ) : (
                <IndustryVerifiedPartnerCard
                  partner={partner}
                  industry={industryName}
                  productKey={selectedProductKey}
                  productLabel={selectedProductLabel}
                />
              )}
          </li>
        );
      })}
    </ul>
    </>
   )}

 {matchingBasicPartners.length > 0 && (
  <div className={is2027 && matchingPartners.length === 0 ? "" : "mt-10 border-t border-dashed border-border pt-8"}>
   <h3 className="text-lg md:text-xl font-bold text-foreground mb-2">
    {is2027 && matchingPartners.length === 0
     ? (matchingBasicPartners.length === 1 ? "1 partner med grundprofil" : `${matchingBasicPartners.length} partners med grundprofil`)
     : matchingBasicPartners.length === 1
     ? "1 övrig partner"
     : `${matchingBasicPartners.length} övriga partners`}{" "}

    inom {industryName}
   </h3>
   <p className="text-sm text-muted-foreground mb-5 max-w-3xl">
     Grundprofiler sammanställda av d365.se utifrån publikt tillgängliga uppgifter.
     Informationen har inte granskats eller bekräftats av partnern och profilerna saknar
     därför kontaktuppgifter och detaljerade kompetenser. Hör av dig till oss så hjälper
     vi dig vidare.
   </p>
   <BasicPartnersReveal count={matchingBasicPartners.length}>
   <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
    {matchingBasicPartners.map((bp) => (
     <PartnerBasicCard key={bp.id} partner={bp} variant="list" />
    ))}
   </div>
   </BasicPartnersReveal>
  </div>
 )}
 </div>
 </section>

 {/* Branschguide-artikel + andra branscher */}
 <section className="py-10 border-b border-border">
 <div className="container mx-auto px-4 max-w-6xl">
 {slug && INDUSTRY_TO_ARTICLE_SLUG[slug] && (
 <div className="mb-8 rounded-lg border border-primary/20 bg-primary/5 p-5">
 <p className="text-xs font-semibold uppercase tracking-wider text-primary mb-1">
 Fördjupande artikel
 </p>
 <Link
 to={`/artiklar/${INDUSTRY_TO_ARTICLE_SLUG[slug]}/`}
 className="text-base md:text-lg font-semibold text-foreground hover:text-primary inline-flex items-center gap-2"
 >
 Dynamics 365 för {industryName} – branschguide
 <ArrowRight className="w-4 h-4" />
 </Link>
 </div>
 )}
 <h2 className="text-base md:text-lg font-semibold text-foreground mb-4">
 Jämför krav i andra branscher
 </h2>
 <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
 {STANDARD_INDUSTRIES.filter((i) => i.slug !== slug).map((i) => (
 <Link
 key={i.slug}
 to={`/branscher/${i.slug}/`}
 className="text-sm text-muted-foreground hover:text-primary hover:underline truncate"
 >
 {i.name}
 </Link>
 ))}
 </div>
 </div>
 </section>

 {/* Relaterade pelarsidor – interna länkar för SEO/AIO */}
 {/* Sekundärt: relaterat från Partnernytt för branschen, visas bara vid träffar. */}
 <AktuelltContextSection industry={industryName} heading={`Aktuellt för ${industryName.toLowerCase()}`} />
 <ProductPartnerNewsSection industry={industryName} heading={`Relaterat för ${industryName.toLowerCase()}`} />
 <RelatedPages heading="Utforska Dynamics 365" pages={branschRelatedPages} />

 <AdvisorCtaCard
  id="bransch-radgivning"
  heading={sharpening?.advisory?.heading ?? "Boka 20-minuters kostnadsfri rådgivning med Thomas"}
  text={nowrapBrand(sharpening?.advisory?.text ?? `Få en genomgång av vilka Microsoft Dynamics 365-lösningar och partners som passar ${industryName.toLowerCase()}. Ingen partner deltar i samtalet och ni förbinder er inte till något.`)}
  bookingLabel={sharpening?.advisory ? "Boka 20 min rådgivning" : undefined}
  link={{ to: "/valjdynamics365partner/", label: "Hitta partners med dokumenterad branscherfarenhet" }}
 />

 <ContextualCta
  eyebrow={`Partner för ${industryName}`}
  heading={`Vilka partners kan er bransch och ert behov?`}
  text={`Svara på sex frågor och få en kortlista där erfarenhet från ${industryName.toLowerCase()} väger tyngst.`}
  industry={industryName}
  source={`industry:${slug}`}
  secondaryLabel="Skapa en kravspecifikation för er bransch"
  secondaryTo={`/kravspecifikation/?bransch=${encodeURIComponent(industryName)}`}
 />
<NastaSteg typ="partnerlista" industry={industryName} product={selected.length === 1 ? PRODUCT_FILTERS.find(p => p.key === selected[0])?.label : undefined} />
<SourcesAndMethod partnerEvidence={partnerSources} />
      </main>
 <EditorialSource sourceType="Branschguide" />
 {helpOpen && (
  <Suspense fallback={null}>
   <PlanContactDialog
    mode="advisory"
    onClose={() => setHelpOpen(false)}
    topic={{
     title: HELP_CTA,
     description: "Resonera med oss om lösning, partner eller kompetens utifrån er situation. Kostnadsfritt och utan förpliktelser. Ingen partner deltar och ingen kontaktas utan ert godkännande.",
     helpWith: `Hitta rätt partner inom ${industryName}`,
     startEvent: "advisory_form_opened",
     submitEvent: "advisory_booking_completed",
     metadata: { variant: "industry_no_partners", industry: meta?.slug },
     advisory: { placement: "partner_search", cta: HELP_CTA, pageType: "industry_page" },
    }}
   />
  </Suspense>
 )}
 <Footer />
 </>
 );
};

export default IndustryPage;
