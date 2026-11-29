import NastaSteg from "@/components/NastaSteg";
import BookingOffer from "@/components/advisory/BookingOffer";
import { AGENT_CAPABILITY_OPTIONS, agentCapabilities, matchesAgentCapability } from "@/lib/aiProfile";
import BasicPartnersReveal from "@/components/partner/BasicPartnersReveal";
import ContextualCta from "@/components/ContextualCta";
import { useState, useMemo, useEffect } from "react";
import { optimizedLogo } from "@/lib/optimizedLogo";
import Navbar from "@/components/Navbar";
import ShortAnswer from "@/components/ShortAnswer";
import Footer from "@/components/Footer";
import RelatedPages, { valjPartnerRelatedPages } from "@/components/RelatedPages";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Link, useSearchParams, useLocation } from "react-router-dom";
import { Users, ArrowRight, ArrowLeftRight, Calendar, MessageSquare, Mail, Award, Shield, ExternalLink, Star, Loader2, List, Search, MapPin, Building2, CheckCircle2 } from "lucide-react";
import { FilterButtons, MultiFilterButtons } from "@/components/FilterButtons";
import { applicationFilterLabel } from "@/lib/applicationLabels";
import { SizeFilters } from "@/components/SizeFilters";
import thomasLainePhoto from "@/assets/thomas-laine.jpg";
import ProductHero from "@/components/ProductHero";
import PartnerGuideDialog from "@/components/PartnerGuideDialog";
import LeadMagnetBanner from "@/components/LeadMagnetBanner";
import UrgencyBadge from "@/components/UrgencyBadge";
import PartnerCard from "@/components/PartnerCard";
import WhyTheseResults from "@/components/WhyTheseResults";
import UnprofiledPartnersList from "@/components/UnprofiledPartnersList";
import SEOHead from "@/components/SEOHead";
import { FAQSchema, ServiceSchema, BreadcrumbSchema, ItemListSchema } from "@/components/StructuredData";
import { resolvePriceTokens } from "@/lib/productPriceFormat";
import { usePartnerCompare } from "@/contexts/PartnerCompareContext";
import { appsToProductFilterKeys } from "@/lib/productFilterGroup";
import { trackPartnerEvent, trackPartnerImpression } from "@/utils/trackPartnerEvent";

// Breadcrumb items
const partnerBreadcrumbs = [
 { name: "Hem", url: "https://d365.se" },
 { name: "Välj Partner", url: "https://d365.se/valjdynamics365partner" },
];
import { allIndustries } from "@/data/partners";
import { useCoveredIndustries } from "@/hooks/useCoveredIndustries";
import { usePartners, DatabasePartner } from "@/hooks/usePartners";
import { useTrackFilterExposure } from "@/hooks/useTrackFilterExposure";
import { useCatalogFilterTracking } from "@/hooks/useCatalogFilterTracking";
import { seededShuffle, getSessionSeed } from "@/hooks/usePartnerFilters";
import SwedenOfficeMap from "@/components/SwedenOfficeMap";
import staticPartnerData from "@/data/partnerData.json";
import { buildPartnerProductPath } from "@/lib/partnerProductSlug";
import { useBasicPartners } from "@/hooks/useBasicPartners";
import { filterBasicPartners } from "@/lib/basicPartnerMatch";
import PartnerBasicCard from "@/components/partner/PartnerBasicCard";
import { getCardSummaryData } from "@/lib/partnerCardSummary";
import UnderlagMatchBox from "@/components/underlag/UnderlagMatchBox";
import { saveProfile, getBuyerProfile } from "@/lib/buyerProfile";
import {
 PRODUCT_TO_APP, APP_TO_PRODUCT_KEY, GEO_LABEL, widestGeo, industryNameFromSlug, industrySlugFromName,
 type CompareFilters, type ProductKey as UnderlagProductKey, type CriterionKey, deriveCompareFilters,
} from "@/lib/underlag";
import { trackUnderlagEvent } from "@/utils/trackUnderlagEvent";
import EditorialSource from "@/components/EditorialSource";
import ShortlistButton from "@/components/ShortlistButton";
import AdvisorContactButtons from "@/components/advisory/AdvisorContactButtons";

import { PARTNER_CATEGORIES, partnerCategoryKeys, partnerCategoryLabel, type PartnerCategoryKey } from "@/lib/partnerCategoryTags";

/** Publicerade profiler i en köparkategori, i bokstavsordning (ingen rangordning). */
const CRM_APP_PATTERN = /^(sales|customer service|field service|contact center|customer insights)/i;
const profilePartnersIn = (category: PartnerCategoryKey, appFilter?: RegExp) => (staticPartnerData as any[])
  .filter((p) => p.is_featured && partnerCategoryKeys(p).includes(category))
  .sort((a, b) => a.name.localeCompare(b.name, "sv"))
  .map((p) => ({
    id: p.id as string,
    slug: p.slug as string,
    name: p.name as string,
    apps: (p.applications as string[]).filter((a) => !appFilter || appFilter.test(a)).slice(0, 4),
    // Tillverkningsindustri först om partnern själv anger den, eftersom avsnittet handlar om F&SCM och industri.
    industries: (Array.isArray(p.industries) ? [...(p.industries as string[])] : [])
      .sort((a, b) => Number(b === "Tillverkningsindustri") - Number(a === "Tillverkningsindustri"))
      .slice(0, 3),
  }));
const FSCM_DETAIL_PATTERN = /^(finance|supply chain|f&scm|f&o|project operations)/i;
const fscmProfilePartners = profilePartnersIn("fscm", FSCM_DETAIL_PATTERN);
const crmProfilePartners = profilePartnersIn("crm", CRM_APP_PATTERN);
import { useShortlist } from "@/contexts/ShortlistContext";
import { episodesForPartner } from "@/data/d365Inside";
import {
 PARTNER_NEEDS, type PartnerNeedKey, getPartnerNeed, setPartnerNeed, needLabel, intentForNeed,
 startPartnerSearch, trackPartnerFunnel, neutralPartnerOrder, countPartnerCases,
} from "@/lib/partnerSearchFunnel";
import {
 INFORMATION_STATUSES, PARTNER_SORTS, type InformationStatus, type PartnerSort, isInformationStatus,
 filterByInformationStatus, sortPartners,
} from "@/lib/partnerInformationStatus";
import {
 ASSIGNMENT_TYPES, DELIVERY_FORMS, COMPETENCE_OPTIONS, type AssignmentType,
 matchesAssignmentType, matchesDeliveryForm, matchesCompetence,
} from "@/lib/partnerSearchFilters";
import type { SupportLevel } from "@/data/deliveryProfileFields";
import type { CompetencyArea } from "@/lib/extendedCompetencies";
import { partnerWebsiteUrl } from "@/lib/track";
import { ADVISOR_BOOKING_URL, ADVISOR_BOOKING_CTA, ADVISOR_EMAIL_HREF } from "@/data/organization";
import { trackConsultationLead } from "@/lib/siteIntelligence";

// Partner FAQs for schema – priser hämtas från product_prices via resolvePriceTokens
const partnerFaqsRaw = [
 {
 question: "Hur hittar jag rätt Dynamics 365 partner i Sverige?",
 answer: "Hitta rätt Dynamics 365 partner i Sverige genom att filtrera på din bransch, vald applikation (Business Central, Sales, Customer Service m.fl.) och geografisk täckning. Välj en partner med dokumenterad erfarenhet i din bransch, relevant referensuppdrag och Microsoft-certifiering (Solutions Partner). På d365.se kan du jämföra partners kostnadsfritt och begära matchning."
 },
 {
 question: "Vad är skillnaden mellan olika Dynamics 365 partners i Sverige?",
 answer: "Business Central partner jämförelse: partners skiljer sig i storlek (10–500 konsulter), branschfokus, pris och certifieringsnivå. Stora partners som Stena/Systeam har bredare kapacitet men kan vara dyrare. Mellanstora nischade partners erbjuder ofta djupare branschkompetens och bättre tillgänglighet. Nyckelskillnader: antal certifierade konsulter, antal genomförda projekt, kundreferenser och supportmodell."
 },
 {
 question: "Vad innebär Microsoft-certifiering för Dynamics 365 partners?",
 answer: "Microsoft-certifierade partners (Solutions Partner) har genomgått Microsofts kvalitetsgranskning och uppfyller krav på antal certifierade konsulter, kundnöjdhet och genomförda projekt. Det finns fyra specialiseringar relevanta för Dynamics 365: Business Applications (ERP), Business Applications (CRM), Modern Work och Azure. En certifierad Microsoft partner ger högre trygghet vid implementering och ger kunden tillgång till Microsofts supportkanaler."
 },
 {
 question: "Hur mycket kostar ett Dynamics 365-implementeringsprojekt?",
 answer: "Implementeringskostnader varierar kraftigt: Business Central finns som snabbstart till fast pris från 50 000 kr. Ett traditionellt projekt räknat på 1 490 kr per timme (8 timmar per konsultdag) ligger på ca 180 000–475 000 kr för ett litet projekt, 475 000 kr–1,2 MSEK för ett medelstort och 1,2–3,0 MSEK för ett stort projekt. Finance & Supply Chain Management (F&O) för större företag kostar typiskt 2–6 MSEK (litet), 6–15 MSEK (medelstort) eller från 15 MSEK (stort). Faktorer som påverkar: antal användare, komplexitet av integrationer, befintliga system, branschspecifika krav (tjänsteföretag och grossister ligger lägst, tillverkning högst) och vald partner. Licenskostnaden tillkommer – Business Central från {{price:bc-essentials}}."
 },
 {
 question: "Har partnern erfarenhet av vår bransch?",
 answer: "Välj en partner med erfarenhet från liknande projekt och som förstår dina specifika krav inom din bransch. Många partners har branschspecifika lösningar och acceleratorer som kortar implementationstiden. Be alltid om 2–3 referensuppdrag från liknande bolag i din bransch."
 },
 {
 question: "Hur ser en bra Dynamics 365-implementationsmetodik ut?",
 answer: "Bra partners arbetar enligt beprövade metoder som Microsofts Success by Design och erbjuder tydlig projektledning, förändringsledning och utbildning. Be partnern beskriva hur de hanterar scope creep, förseningar och ändrade krav – det avslöjar deras professionalism."
 },
 {
 question: "Vilken support erbjuder Dynamics 365-partners efter implementationen?",
 answer: "Kontrollera att det finns tydlig plan för support, uppgraderingar och vidareutveckling med dedikerad supportorganisation och SLA:er. Microsoft releases 2 release waves per år – fråga hur partnern hanterar uppgraderingar och om de ingår i supportavtalet."
 },
 {
 question: "Hur transparenta är Dynamics 365-partners med kostnader?",
 answer: "Be om tydlig offert med alla kostnader specificerade – konsulttimmar, licenser, tredjepartslösningar och löpande support. Fråga specifikt hur de hanterar förändringar i projektomfattning (change requests) och om de erbjuder fast pris eller löpande räkning."
 },
];
const partnerFaqs = partnerFaqsRaw.map((f) => ({ ...f, answer: resolvePriceTokens(f.answer) }));


// All available Dynamics 365 applications for filtering
const allApplications = [
 "Business Central",
 "Finance & SCM",
 "Sales",
 "Customer Service",
 "Customer Insights (Marketing)",
 "Field Service",
 "Contact Center",
 "Project Operations",
 "Commerce",
 "Human Resources"
];

// Geography filter options
const geographyFilters = [
 { label: "Sverige", value: "Sverige" },
 { label: "Norden", value: "Norden" },
 { label: "Europa", value: "Europa" },
 { label: "Globalt", value: "Globalt" }
];

// Helper function to convert company sizes to readable categories
const getCompanySizeCategories = (sizes: string[]): string[] => {
 const categories = new Set<string>();
 
 sizes.forEach(size => {
 if (size === "1-49" || size === "50-99") {
 categories.add("SMB (1-99 anställda)");
 }
 if (size === "100-249" || size === "250-999") {
 categories.add("Mid-market (100-999)");
 }
 if (size === "1.000-4.999" || size === ">5.000") {
 categories.add("Enterprise (1.000+)");
 }
 });
 
 return Array.from(categories);
};

// Product key type matching the database structure
type ProductKey = 'bc' | 'fsc' | 'sales' | 'service';

// Map application names to product keys
const getProductKeysForApp = (app: string): ProductKey[] => {
 switch (app) {
 case "Business Central":
 return ['bc'];
 case "Finance & SCM":
 return ['fsc'];
 case "Sales":
 return ['sales'];
 case "Customer Service":
 case "Field Service":
 case "Contact Center":
 return ['service'];
 case "Customer Insights (Marketing)":
 return ['sales']; // Marketing is grouped with sales
 // Specialty products - no product key mapping, filtered via applications array
 case "Project Operations":
 case "Commerce":
 case "Human Resources":
 return []; // These are standalone products
 default:
 return [];
 }
};

// Specialty products that are filtered via applications array, not product_filters
const specialtyProducts = ["Project Operations", "Commerce", "Human Resources"];

// Helper to check if a database partner matches product filter criteria
const matchesDbProductFilter = (
 partner: DatabasePartner, 
 productKey: ProductKey,
 industry?: string,
 companySize?: string,
 geography?: string,
 _regions?: unknown,
 revenue?: string
): boolean => {
 const productFilter = partner.product_filters?.[productKey];
 if (!productFilter) return false;
 
 // Check industry filter
 if (industry && !productFilter.industries?.includes(industry)) {
 return false;
 }
 
 // Soft company size filter (empty target = match all)
 if (companySize) {
 const targets = productFilter.companySize || [];
 if (targets.length > 0 && !targets.includes(companySize)) return false;
 }

 // Soft revenue filter (empty target = match all)
 if (revenue) {
 const targets = productFilter.revenue || [];
 if (targets.length > 0 && !targets.includes(revenue)) return false;
 }
 
 // Check geography filter with hierarchy
 if (geography) {
 const partnerGeo = Array.isArray(productFilter.geography) ? productFilter.geography : (productFilter.geography ? [productFilter.geography] : ["Sverige"]);
  const geographyHierarchy = ["Sverige", "Norden", "Europa", "Globalt"];
 const selectedGeoIndex = geographyHierarchy.indexOf(geography);
 const maxPartnerGeoIndex = Math.max(...partnerGeo.map(g => geographyHierarchy.indexOf(g)));
 if (maxPartnerGeoIndex < selectedGeoIndex) {
 return false;
 }
 }
 
 return true;
};

// Helper to get product ranking from database partner
const getDbProductRanking = (partner: DatabasePartner, productKey: ProductKey): number => {
 return partner.product_filters?.[productKey]?.ranking ?? 999;
};

const ValjPartner = () => {
 const { data: dbPartners, isLoading } = usePartners();
 const { data: basicPartners } = useBasicPartners();
 const [searchParams, setSearchParams] = useSearchParams();
 // Underlagsfilter: ?product=fscm,sales&industry=<slug>&size=<anställda>&geo=sverige,europa
 const underlagMode = searchParams.get("underlag") === "1";
 const productParam = searchParams.get("product");
 const urlProducts = (productParam || "").split(",").filter((k): k is UnderlagProductKey => k in PRODUCT_TO_APP);
 const urlGeo = (searchParams.get("geo") || "").split(",").filter((g) => g in GEO_LABEL);
 const aiParam = searchParams.get("ai");
 const [showLeadMagnet, setShowLeadMagnet] = useState(true);
 const [guideOpen, setGuideOpen] = useState(!!aiParam);

 // Re-open guide when navigating to /valjdynamics365partner/?ai=1 from elsewhere
 // (e.g. Navbar "Så väljer du rätt Dynamics 365-partner" menu item).
 // Strip the ?ai=1 query so the URL stays clean.
 useEffect(() => {
 if (aiParam) {
 setGuideOpen(true);
 if (typeof window !== "undefined") {
 const clean = window.location.pathname + window.location.hash;
 window.history.replaceState(null, "", clean);
 }
 }
 }, [aiParam]);
 // Guider och andra ingångar kan förvälja produktområde via ?apps=Business Central
 const appsParam = searchParams.get("apps");
 const [selectedApplications, setSelectedApplications] = useState<string[]>(() =>
  urlProducts.length ? urlProducts.map((k) => PRODUCT_TO_APP[k]) : appsParam ? appsParam.split(",").map((a) => a.trim()).filter(Boolean) : []
 );

 useEffect(() => {
  if (!appsParam) return;
  setSelectedApplications(appsParam.split(",").map((a) => a.trim()).filter(Boolean));
 }, [appsParam]);
 const [staticCategory, setStaticCategory] = useState<PartnerCategoryKey | null>(null);
 const [selectedIndustry, setSelectedIndustry] = useState<string | null>(() => industryNameFromSlug(searchParams.get("industry")) ?? null);
 const [selectedCompanySize, setSelectedCompanySize] = useState<string | null>(() => searchParams.get("size") || null);
 const [selectedRevenue, setSelectedRevenue] = useState<string | null>(null);
 const [selectedGeography, setSelectedGeography] = useState<string | null>(() => widestGeo(urlGeo) ?? null);
 // Kriterier från underlaget (visas på korten, filtrerar aldrig bort partners).
 const [underlagCriteria] = useState<CriterionKey[]>(() => (underlagMode ? deriveCompareFilters(getBuyerProfile()).criteria : []));

 useEffect(() => {
  if (underlagMode) trackUnderlagEvent("compare_prefilled", { products: urlProducts });
  // eslint-disable-next-line react-hooks/exhaustive-deps
 }, []);

 // Ändrade filter skrivs tillbaka till URL:en och till underlaget.
 useEffect(() => {
  if (!underlagMode) return;
  const products = selectedApplications.map((a) => APP_TO_PRODUCT_KEY[a]).filter(Boolean);
  const sp = new URLSearchParams();
  if (products.length) sp.set("product", products.join(","));
  const indSlug = industrySlugFromName(selectedIndustry);
  if (indSlug) sp.set("industry", indSlug);
  if (selectedCompanySize) sp.set("size", selectedCompanySize);
  const geoKey = Object.entries(GEO_LABEL).find(([, v]) => v === selectedGeography)?.[0];
  if (geoKey) sp.set("geo", geoKey);
  sp.set("underlag", "1");
  if (sp.toString() !== searchParams.toString()) setSearchParams(sp, { replace: true });
  const PRODUCT_SCOPE: Record<UnderlagProductKey, string[]> = { fscm: ["finance", "scm"], sales: ["sales"], customer_service: ["customer_service"], field_service: ["field_service"], customer_insights: ["customer_insights"], contact_center: ["contact_center"] };
  const allProductScope = Object.values(PRODUCT_SCOPE).flat();
  const cur = (getBuyerProfile().scope.apps as string[]) || [];
  const keepOther = cur.filter((a) => !allProductScope.includes(a));
  const keepFscmSplit = cur.filter((a) => (a === "finance" || a === "scm"));
  const fromFilter = products.flatMap((k) => (k === "fscm" && keepFscmSplit.length ? keepFscmSplit : PRODUCT_SCOPE[k]));
  saveProfile({
   scope: { apps: Array.from(new Set([...keepOther, ...fromFilter])) },
   company: { industry: indSlug ?? null, employees: selectedCompanySize ?? null },
  });
  // eslint-disable-next-line react-hooks/exhaustive-deps
 }, [underlagMode, selectedApplications, selectedIndustry, selectedCompanySize, selectedGeography]);

 const underlagFilters: CompareFilters | null = underlagMode
  ? {
    product: selectedApplications.map((a) => APP_TO_PRODUCT_KEY[a]).filter(Boolean),
    industry: industrySlugFromName(selectedIndustry),
    size: selectedCompanySize ?? undefined,
    geo: (() => { const g = Object.entries(GEO_LABEL).find(([, v]) => v === selectedGeography)?.[0]; return g ? [g] : undefined; })(),
    criteria: underlagCriteria,
   }
  : null;
 // Sprint 1.1: informationsstatus (Alla = null), sortering och extra filter.
 const [infoStatus, setInfoStatus] = useState<InformationStatus | null>(null);
 const [sortOrder, setSortOrder] = useState<PartnerSort>("relevant");
 const [assignmentType, setAssignmentType] = useState<AssignmentType | null>(null);
 const [deliveryForm, setDeliveryForm] = useState<SupportLevel | null>(null);
 const [competence, setCompetence] = useState<CompetencyArea | null>(null);
 const [agentCap, setAgentCap] = useState<string | null>(null);
 const extraFiltersActive = !!(assignmentType || deliveryForm || competence || agentCap);
 // Grundprofiler är alltid "Automatiskt sammanställd" och saknar uppgifter för de extra filtren.
 const showBasicPartners = (!infoStatus || infoStatus === "compiled") && !extraFiltersActive;
 const [nameQuery, setNameQuery] = useState("");
 // Grundprofiler följer samma filter som övriga partners; utan filter visas den samlade listan längre ned.
 const anyBasicFilter = selectedApplications.length > 0 || !!selectedIndustry || !!selectedGeography || !!selectedCompanySize || !!selectedRevenue || nameQuery.trim().length > 0;

 // Sprint 1.1 steg 1: behovet sparas bara under besöket och styr varken urval eller ordning.
 const location = useLocation();
 const { items: shortlistItems } = useShortlist();
 const [need, setNeed] = useState<PartnerNeedKey | null>(null);
 useEffect(() => {
  setNeed(getPartnerNeed());
  startPartnerSearch(searchParams.get("source") || (location.hash === "#hitta-partners" ? "hitta-partners" : "sida"));
  // eslint-disable-next-line react-hooks/exhaustive-deps
 }, []);
 const selectNeed = (key: string | null) => {
  const k = (PARTNER_NEEDS.find((n) => n.key === key)?.key ?? null) as PartnerNeedKey | null;
  setNeed(k);
  setPartnerNeed(k);
  if (k) trackPartnerFunnel("partner_need_selected", { need: k, intent_type: intentForNeed(k) });
 };

 // Publish current filters to the partner-compare context so a "Jämför"
 // navigation carries product/industry/geo/size into the compare page.
 const { setFilterContext: setCompareFilters } = usePartnerCompare();
 useEffect(() => {
  const productKeys = appsToProductFilterKeys(selectedApplications);
  setCompareFilters({
   product: productKeys.length > 0 ? productKeys.join(",") : null,
   industry: selectedIndustry || null,
   geography: selectedGeography || null,
   companySize: selectedCompanySize || null,
   revenue: selectedRevenue || null,
  });
 }, [selectedApplications, selectedIndustry, selectedGeography, selectedCompanySize, selectedRevenue, setCompareFilters]);

 // Filter to only show featured partners from database
 const partners = useMemo(() => {
 return (dbPartners || []).filter(p => p.is_featured === true);
 }, [dbPartners]);

 // Show only industries that have at least one featured partner profiled
 // against them via product_filters (same source as /branscher).
 const { covered: coveredIndustries } = useCoveredIndustries();
 const availableIndustries = useMemo(
 () => allIndustries.filter((ind) => coveredIndustries.has(ind)),
 [coveredIndustries],
 );

 const toggleApplication = (app: string) => {
 setSelectedApplications(prev => 
 prev.includes(app) 
 ? prev.filter(a => a !== app)
 : [...prev, app]
 );
 };

 // Helper to get the lowest industry index for a partner (for sorting by industry priority)
 const getIndustryPriority = (partner: DatabasePartner, industry: string | null): number => {
 if (!industry) return 0;
 for (let i = 0; i < (partner.industries || []).length; i++) {
 if ((partner.industries || [])[i].toLowerCase().includes(industry.toLowerCase()) ||
 industry.toLowerCase().includes((partner.industries || [])[i].toLowerCase())) {
 return i;
 }
 }
 return Infinity;
 };

 // Helper to determine which product ranking to use based on selected applications
 const getProductRanking = (partner: DatabasePartner): number => {
 // Determine which product type is primarily selected (excluding specialty products)
 const hasBCApp = selectedApplications.includes("Business Central");
 const hasFSCApp = selectedApplications.includes("Finance & SCM");
 const hasSalesApp = selectedApplications.some(app => 
 ["Sales", "Customer Insights (Marketing)"].includes(app)
 );
 const hasServiceApp = selectedApplications.some(app => 
 ["Customer Service", "Field Service", "Contact Center"].includes(app)
 );
 
 if (hasBCApp && !hasFSCApp && !hasSalesApp && !hasServiceApp) {
 return getDbProductRanking(partner, 'bc');
 }
 if (hasFSCApp && !hasBCApp && !hasSalesApp && !hasServiceApp) {
 return getDbProductRanking(partner, 'fsc');
 }
 if (hasSalesApp && !hasBCApp && !hasFSCApp && !hasServiceApp) {
 return getDbProductRanking(partner, 'sales');
 }
 if (hasServiceApp && !hasBCApp && !hasFSCApp && !hasSalesApp) {
 return getDbProductRanking(partner, 'service');
 }
 
 // If mixed or no specific apps selected, return lowest ranking across all
 const bcRank = getDbProductRanking(partner, 'bc');
 const fscRank = getDbProductRanking(partner, 'fsc');
 const salesRank = getDbProductRanking(partner, 'sales');
 const serviceRank = getDbProductRanking(partner, 'service');
 return Math.min(bcRank, fscRank, salesRank, serviceRank);
 };

 // Helper to build partner profile URL with filter context
 const buildPartnerProfileUrl = (partnerSlug: string) => {
 const basePath = buildPartnerProductPath(
 partnerSlug,
 selectedApplications.length > 0 ? selectedApplications[0] : undefined,
 );
 const params = new URLSearchParams();
 if (selectedIndustry) {
 params.set("industry", selectedIndustry);
 }
 const qs = params.toString();
 return qs ? `${basePath}?${qs}` : basePath;
 };

 // Filter and sort partners - only show featured partners from database
 // Visa bara agentval som minst en partner har angett.
 const agentOptions = useMemo(() => {
  const present = new Set(partners.flatMap((p) => agentCapabilities((p as any).ai_profile)));
  return AGENT_CAPABILITY_OPTIONS.filter((o) => present.has(o.value)).map((o) => ({ label: o.label, value: o.value }));
 }, [partners]);

 const filteredPartners = useMemo(() => {
 // Determine which product type is selected (excluding specialty products)
 const hasBCApp = selectedApplications.includes("Business Central");
 const hasFSCApp = selectedApplications.includes("Finance & SCM");
 const hasSalesApp = selectedApplications.some(app => 
 ["Sales", "Customer Insights (Marketing)"].includes(app)
 );
 const hasServiceApp = selectedApplications.some(app => 
 ["Customer Service", "Field Service", "Contact Center"].includes(app)
 );
 
 // Check for specialty products (filtered via applications array)
 const selectedSpecialtyProducts = selectedApplications.filter(app => 
 specialtyProducts.includes(app)
 );
 
 let result: DatabasePartner[] = [];
 
 if (selectedApplications.length === 0) {
 // No application selected - show all featured partners that have any productFilter
 result = partners.filter(partner => 
 partner.product_filters?.bc || partner.product_filters?.fsc || 
 partner.product_filters?.sales || partner.product_filters?.service
 );
 } else if (selectedSpecialtyProducts.length > 0 && !hasBCApp && !hasFSCApp && !hasSalesApp && !hasServiceApp) {
 // Only specialty products selected - filter by applications array
 result = partners.filter(partner => 
 selectedSpecialtyProducts.every(app => partner.applications?.includes(app))
 );
 } else {
 // Filter based on selected applications (product_filters)
 const matchingPartners = new Set<DatabasePartner>();
 
 partners.forEach(partner => {
 let matchesProductFilter = false;
 
 if (hasBCApp && partner.product_filters?.bc) {
 if (matchesDbProductFilter(partner, 'bc', selectedIndustry || undefined, selectedCompanySize || undefined, selectedGeography || undefined, undefined, selectedRevenue || undefined)) {
 matchesProductFilter = true;
 }
 }
 if (hasFSCApp && partner.product_filters?.fsc) {
 if (matchesDbProductFilter(partner, 'fsc', selectedIndustry || undefined, selectedCompanySize || undefined, selectedGeography || undefined, undefined, selectedRevenue || undefined)) {
 matchesProductFilter = true;
 }
 }
 if (hasSalesApp && partner.product_filters?.sales) {
 if (matchesDbProductFilter(partner, 'sales', selectedIndustry || undefined, selectedCompanySize || undefined, selectedGeography || undefined, undefined, selectedRevenue || undefined)) {
 matchesProductFilter = true;
 }
 }
 if (hasServiceApp && partner.product_filters?.service) {
 if (matchesDbProductFilter(partner, 'service', selectedIndustry || undefined, selectedCompanySize || undefined, selectedGeography || undefined, undefined, selectedRevenue || undefined)) {
 matchesProductFilter = true;
 }
 }
 
 // If specialty products are also selected, partner must have them in applications
 const matchesSpecialtyProducts = selectedSpecialtyProducts.length === 0 || 
 selectedSpecialtyProducts.every(app => partner.applications?.includes(app));
 
 if (matchesProductFilter && matchesSpecialtyProducts) {
 matchingPartners.add(partner);
 }
 });
 
 result = Array.from(matchingPartners);
 }
 
 // Apply additional filters for when no apps are selected
 if (selectedApplications.length === 0) {
 if (selectedIndustry) {
 result = result.filter(partner => 
 (partner.industries || []).some(ind => ind === selectedIndustry)
 );
 }
 
 if (selectedGeography) {
 const geographyHierarchy = ["Sverige", "Norden", "Europa", "Globalt"];
 const selectedGeoIndex = geographyHierarchy.indexOf(selectedGeography);
 result = result.filter(partner => {
 // Check geography in any product filter - geography is now an array
 const getMaxGeoIndex = (geo: string | string[] | undefined) => {
 const geoArray = Array.isArray(geo) ? geo : (geo ? [geo] : ["Sverige"]);
 return Math.max(...geoArray.map(g => geographyHierarchy.indexOf(g)));
 };
 const bcGeoIdx = getMaxGeoIndex(partner.product_filters?.bc?.geography);
 const fscGeoIdx = getMaxGeoIndex(partner.product_filters?.fsc?.geography);
 const salesGeoIdx = getMaxGeoIndex(partner.product_filters?.sales?.geography);
 const serviceGeoIdx = getMaxGeoIndex(partner.product_filters?.service?.geography);
 const maxGeoIndex = Math.max(bcGeoIdx, fscGeoIdx, salesGeoIdx, serviceGeoIdx);
 return maxGeoIndex >= selectedGeoIndex;
 });
 }
 }
 
 // Sessionsstabil seedad ordning (samma seed som övriga partnerlistor,
 // så ordningen hoppar inte vid filterändringar).
 const seed = getSessionSeed();
   const q = nameQuery.trim().toLowerCase();
   if (q) result = result.filter(p => p.name.toLowerCase().includes(q));
   const productKeys = appsToProductFilterKeys(selectedApplications);
   result = result.filter((p) =>
    matchesAssignmentType(p as any, assignmentType, productKeys) &&
    matchesDeliveryForm(p as any, deliveryForm, productKeys) &&
    matchesCompetence(p as any, competence) &&
    matchesAgentCapability((p as any).ai_profile, agentCap),
   );
   result = filterByInformationStatus(result, infoStatus);
   // Neutral ordning: avtal, premium eller andra kommersiella relationer påverkar inte placeringen.
   // Alla som matchar filtren har likvärdig fit, så informationsstatus är bara sekundär tiebreaker.
   return sortPartners(neutralPartnerOrder(result, seededShuffle, seed), sortOrder);
  }, [partners, selectedApplications, selectedIndustry, selectedCompanySize, selectedRevenue, selectedGeography, nameQuery, assignmentType, deliveryForm, competence, agentCap, infoStatus, sortOrder]);

 // Track which partners get shown in filter results (admin sales summary)
 // MUST be called before any early return to preserve hook order
 useTrackFilterExposure({
 partners: filteredPartners.map((p) => ({ slug: p.slug, id: p.id })),
 pagePath: "/valjdynamics365partner",
 filterContext: {
 product: selectedApplications.join(", ") || null,
 industry: selectedIndustry,
 size: selectedCompanySize,
 geography: selectedGeography,
  },
 enabled: !isLoading,
  });
 useCatalogFilterTracking({
  pagePath: "/valjdynamics365partner",
  filters: {
   produkt: selectedApplications.map(applicationFilterLabel),
   bransch: selectedIndustry,
   geografi: selectedGeography,
   storlek: selectedCompanySize,
  },
  search: nameQuery,
  enabled: !isLoading,
 });

  // Partner Performance – matchningsexponering (nivå 1) och rekommendation (nivå 3)
  const matchIntent: "erp" | "crm" | null = useMemo(() => {
    const keys = appsToProductFilterKeys(selectedApplications);
    if (keys.some((k) => k === "bc" || k === "fsc")) return "erp";
    if (keys.some((k) => k === "sales" || k === "service")) return "crm";
    return null;
  }, [selectedApplications]);

  useEffect(() => {
    if (isLoading || filteredPartners.length === 0) return;
    const ctx = {
      product: selectedApplications.join(", ") || null,
      industry: selectedIndustry,
      size: selectedCompanySize,
      geography: selectedGeography,
    };
    trackPartnerImpression(
      "partner_match_impression",
      filteredPartners.map((p) => ({ slug: p.slug, id: p.id })),
      ctx,
    );
    filteredPartners.slice(0, 5).forEach((p, i) => {
      trackPartnerEvent({
        event: "partner_match_recommended",
        partnerSlug: p.slug,
        partnerId: p.id,
        intentTrack: matchIntent,
        metadata: { ...ctx, position: i + 1, total: filteredPartners.length },
      });
    });
  }, [
    isLoading,
    filteredPartners,
    matchIntent,
    selectedApplications,
    selectedIndustry,
    selectedCompanySize,
    selectedGeography,
  ]);

 // Sprint 1.1 steg 2: mät när besökaren preciserar sökningen (bara valda filtervärden, ingen fritext).
 useEffect(() => {
  if (isLoading) return;
  if (!selectedApplications.length && !selectedIndustry && !selectedGeography && !selectedCompanySize && !selectedRevenue) return;
  const t = window.setTimeout(() => trackPartnerFunnel("partner_filters_applied", {
   product: selectedApplications.join(", ") || null,
   industry: selectedIndustry,
   geography: selectedGeography,
   size: selectedCompanySize,
   revenue: selectedRevenue,
   assignment_type: assignmentType,
   delivery_form: deliveryForm,
   competence,
   results: filteredPartners.length,
  }), 800);
  return () => window.clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
 }, [isLoading, selectedApplications, selectedIndustry, selectedGeography, selectedCompanySize, selectedRevenue, assignmentType, deliveryForm, competence]);

 const selectInfoStatus = (v: string | null) => {
  const next = isInformationStatus(v) ? v : null;
  if (next === infoStatus) return;
  setInfoStatus(next);
  trackPartnerFunnel("partner_verification_filter_applied", { information_status: next ?? "alla" });
 };

 // Från startsidans val "En Dynamics 365-partner": landa direkt på steg 1.
 useEffect(() => {
  if (isLoading || location.hash !== "#hitta-partners") return;
  const t = window.setTimeout(() => document.getElementById("hitta-partners")?.scrollIntoView({ block: "start" }), 60);
  return () => window.clearTimeout(t);
  }, [isLoading, location.hash]);

 // Basic-partners (observerad data) som matchar samma filter
  const filteredBasicPartners = useMemo(
   () => {
    const list = filterBasicPartners(basicPartners || [], {
     applications: selectedApplications,
     industry: selectedIndustry,
     companySize: selectedCompanySize,
     revenue: selectedRevenue,
     geography: selectedGeography,
    });
    const q = nameQuery.trim().toLowerCase();
    return q ? list.filter((p) => (p.name || "").toLowerCase().includes(q)) : list;
   },
   [basicPartners, selectedApplications, selectedIndustry, selectedCompanySize, selectedRevenue, selectedGeography, nameQuery],
  );



 if (isLoading) {
 return (
 <div className="min-h-screen bg-background flex items-center justify-center">
 <Loader2 className="h-8 w-8 animate-spin text-primary" />
 </div>
 );
 }

 return (
 <div className="min-h-screen bg-background">
 <SEOHead 
 title="Välja certifierad Microsoft Dynamics 365-partner i Sverige | Guide & Rådgivning"
 titleMaxLength={80}
 description="Ska ni välja implementeringspartner för Microsoft Dynamics 365 eller Finance & Operations? Jämför certifierade partners och få kostnadsfri rådgivning."
 canonicalPath="/valjdynamics365partner"
 keywords="Dynamics 365 partner, Microsoft Dynamics partner, Dynamics 365 återförsäljare, Dynamics 365 reseller, F&SCM partner, Dynamics 365 partner tillverkande industri, Dynamics 365 konsult, Dynamics 365 konsultbolag, Business Central partner jämförelse, Dynamics 365 implementering Sverige, ERP partner Sverige, CRM partner Sverige, Business Central konsult"
 ogImage="https://d365.se/og-partner.png"
 ogImageAlt="Jämför Dynamics 365-partners i Sverige på d365.se"
 />
 <FAQSchema faqs={partnerFaqs} />
 <ServiceSchema 
 name="Dynamics 365 Partnerval"
 description="Hjälp att välja rätt Microsoft Dynamics 365 implementeringspartner baserat på bransch, storlek och behov. Vi står på köparens sida när du väljer Microsoft Dynamics 365-partner."
 />
 <BreadcrumbSchema items={partnerBreadcrumbs} />
 <ItemListSchema
 name="Dynamics 365-partners i Sverige"
 description="Lista över Dynamics 365-partners i Sverige presenterade på d365.se."
 items={partners.map((p) => ({
 name: p.name,
 url: `https://d365.se/partner/${p.slug}`,
 }))}
 />
 <Navbar />
 <main>
 {/* Partner Guide Dialog */}
 <PartnerGuideDialog 
 open={guideOpen} 
 onOpenChange={setGuideOpen} 
 partners={partners}
 initialAiInterest={aiParam || undefined}
 />
 
  <ProductHero
  title={"Välj rätt Microsoft Dynamics\u00A0365-partner"}
  subhead={"Att välja rätt implementeringspartner är avgörande för en lyckad satsning på Dynamics\u00A0365. Jämför partners utifrån branscherfarenhet, systemfokus (Business Central, Finance & Supply Chain eller CRM) och geografisk närvaro."}
  primary={{ label: "Guidad väg till rätt partner", onClick: () => setGuideOpen(true), icon: ArrowRight }}
  secondary={{ label: "Jämför tre partners sida vid sida", to: "/jamfor-partners/", icon: ArrowLeftRight }}
  tertiary={{ label: "Gå till partnerlistan", onClick: () => document.getElementById("hitta-partners")?.scrollIntoView({ behavior: "smooth", block: "start" }), icon: List }}
  />

  <ShortAnswer className="[&_.max-w-4xl]:max-w-3xl" title={"Vad är en Dynamics\u00A0365-partner"}>
 Rätt Dynamics{"\u00A0"}365-partner har bevisad erfarenhet av respektive produktområde (Business Central, Finance & Supply Chain Management (F&O), Sales, Customer Service m.fl.), din bransch och en storlek som matchar dig. På d365.se kan du jämföra svenska ERP-partners, CRM-partners och andra återförsäljare av Microsoft{"\u00A0"}Dynamics{"\u00A0"}365 (ofta kallade resellers) utifrån bransch, geografi och AI-mognad, och få rekommendationer utifrån era behov via vår partnerguide.
 </ShortAnswer>

  {/* Rådgivning med Thomas, högt upp innan partnerlistan */}
  <section className="py-6 sm:py-8" aria-labelledby="radgivning-thomas">
   <div className="container mx-auto max-w-6xl px-4 sm:px-6">
    <div className="w-full flex flex-col sm:flex-row gap-5 items-start rounded-xl border-2 border-primary/30 bg-primary/5 p-5 sm:p-6">
     <img
      src={thomasLainePhoto}
      alt="Thomas Laine, rådgivare på d365.se"
      width={96}
      height={96}
      loading="lazy"
      className="h-20 w-20 sm:h-24 sm:w-24 shrink-0 rounded-full object-cover object-[50%_0%] border-2 border-primary/20"
     />
     <div className="min-w-0">
      <h2 id="radgivning-thomas" className="text-xl sm:text-2xl font-bold text-foreground mb-2">
       Boka 20-minuters kostnadsfri rådgivning med Thomas
      </h2>
      <p className="text-muted-foreground leading-relaxed mb-2">
       Står ni inför att välja eller utvärdera implementeringspartner för Microsoft{"\u00A0"}Dynamics{"\u00A0"}365? Jag hjälper er att bena ut behoven och hitta partners som passar er bransch och storlek. Det kostar ingenting för er.
      </p>
      <AdvisorContactButtons bookingLabel="Boka 20 min rådgivning" />
     </div>
    </div>
   </div>
  </section>

 <section className="py-8 sm:py-10" aria-labelledby="krav-pa-partner">
 <div className="container mx-auto max-w-6xl px-4 sm:px-6">
 <div className="w-full">
 <h2 id="krav-pa-partner" className="text-xl sm:text-2xl font-bold text-foreground mb-3">
 Vad ska du kräva av en certifierad Dynamics partner?
 </h2>
 <p className="max-w-3xl text-muted-foreground mb-5">
 En certifiering visar att partnern uppfyller Microsofts krav, men säger inte allt om hur projektet och förvaltningen kommer att fungera för just er. Be om belägg för de här fyra punkterna innan ni går vidare.
 </p>
 <ul className="grid gap-4 sm:grid-cols-2">
 {[
 { t: "Microsoft Solutions Partner-beteckning", d: <>Fråga om partnern har Microsofts beteckning Solutions Partner for Business Applications och kontrollera den i Microsofts partnerkatalog. Beteckningen bygger på kunder, certifierade konsulter och leveranser inom Business Applications.</> },
 { t: "Dokumenterad erfarenhet i er bransch", d: <>Be om referenskunder i er bransch och storlek, och prata med minst en av dem. Fråga vilka branschtillägg partnern själv har byggt eller levererat.</> },
 { t: "Tydliga SLA-nivåer och supportorganisation", d: <>Kontrollera vem som tar över efter driftsättning, vilka svarstider som gäller per prioritet och hur Microsofts uppdateringar hanteras. Se vår guide om <Link to="/guider/dynamics-365-support-forvaltning/" className="text-primary underline underline-offset-2">support och förvaltning</Link>.</> },
 { t: "Transparent prismodell", d: <>Begär timpriser per roll, hur förändringar i omfattningen prissätts och vad förvaltningen kostar per månad. Jämför med typiska nivåer på <Link to="/priser/" className="text-primary underline underline-offset-2">prissidan</Link>.</> },
 ].map((item) => (
 <li key={item.t} className="rounded-lg border border-border bg-card p-5">
 <p className="flex items-start gap-2 font-semibold text-foreground mb-2">
 <CheckCircle2 className="h-5 w-5 shrink-0 text-accent mt-0.5" aria-hidden />
 {item.t}
 </p>
 <p className="text-sm text-muted-foreground leading-relaxed">{item.d}</p>
 </li>
 ))}
 </ul>
 <div className="mt-6 rounded-lg border border-border bg-secondary/40 p-5">
 <p className="font-semibold text-foreground mb-3">Visa partners per modul</p>
 <div className="flex flex-wrap gap-2">
 {[
 { label: "CRM / Sales", app: "Sales" },
 { label: "Customer Service", app: "Customer Service" },
 { label: "Business Central", app: "Business Central" },
 { label: "Finance & Supply Chain", app: "Finance & SCM" },
 ].map((m) => (
 <Button
 key={m.app}
 type="button"
 variant={selectedApplications.length === 1 && selectedApplications[0] === m.app ? "default" : "outline"}
 className="min-h-11"
 onClick={() => {
 setSelectedApplications([m.app]);
 document.getElementById("hitta-partners")?.scrollIntoView({ behavior: "smooth", block: "start" });
 }}
 >
 {m.label}
 </Button>
 ))}
 </div>
 <p className="mt-3 text-xs text-muted-foreground">Väljer modulen i filtret nedan. Ni kan sedan lägga till bransch, geografi och storlek.</p>
 </div>
 </div>
 </div>
  </section>

 <section className="py-8 sm:py-10" aria-labelledby="kundcase-referenser">
 <div className="container mx-auto max-w-6xl px-4 sm:px-6">
 <div className="w-full rounded-lg border border-border bg-card p-6">
 <h2 id="kundcase-referenser" className="text-xl sm:text-2xl font-bold text-foreground mb-3">
 Kundcase och referenstagning: vad ska du kräva av din Microsoft{"\u00A0"}Dynamics{"\u00A0"}365-partner?
 </h2>
 <div className="max-w-3xl space-y-3 text-muted-foreground">
 <p>När du ska välja partner för Microsoft{"\u00A0"}Dynamics{"\u00A0"}365 är relevanta kundcase ett av de viktigaste beslutsunderlagen. Nöj dig inte med generiska logotyper på en webbplats. Be alltid om att få tala direkt med 2–3 referenskunder som har en liknande verksamhet, bransch och komplexitet som ert företag.</p>
 <p className="font-semibold text-foreground">Viktiga frågor att ställa till partnerns referenser:</p>
 <ol className="list-decimal pl-5 space-y-1">
 <li>Höll projektet tidsplan och budget?</li>
 <li>Hur fungerade partnerns verksamhetsförståelse under förstudien och kravarbetet?</li>
 <li>Hur hanterades förvaltningen (AMS) efter go-live?</li>
 </ol>
 <p>Vill du ha vägledning inför partnervalet eller bolla vilka referensfrågor som är viktigast för ert systembyte? Boka 20{"\u00A0"}minuters kostnadsfri rådgivning med Thomas{"\u00A0"}Laine.</p>
 </div>
 <div className="mt-4"><AdvisorContactButtons bookingLabel="Boka 20 min rådgivning" /></div>
 </div>
 </div>
  </section>

 <section className="py-8 sm:py-10">
 <div className="container mx-auto max-w-6xl px-4 sm:px-6">
 <div className="w-full rounded-lg border border-border bg-card p-6">
 <h2 className="text-xl sm:text-2xl font-bold text-foreground mb-3">
 Dynamics{"\u00A0"}365 konsult eller Microsoft-partner, vad är skillnaden?
 </h2>
 <div className="max-w-3xl space-y-3 text-muted-foreground">
 <p>Många söker en Dynamics{"\u00A0"}365 konsult när de egentligen behöver ett helt leveransteam. En Microsoft Dynamics-partner är ett bolag med avtal och kompetens hos Microsoft, och ansvarar ofta för hela införandet: projektledning, lösningsdesign, utveckling, migrering, utbildning och förvaltning. En fristående konsult bidrar oftast med en specifik roll eller expertis.</p>
 <p>För ett nytt införande eller ett partnerbyte är en partner normalt rätt startpunkt. En enskild konsult kan passa när ni redan har en fungerande lösning och behöver förstärkning inom ett avgränsat område. Fråga alltid vem som bär ansvaret om något går fel och vem som äger dokumentation, kod och administratörsåtkomst.</p>
 <p>
 Redan kund och vill se över ert upplägg? Läs om{" "}
 <a href="/guider/dynamics-365-support-forvaltning/" className="text-primary underline underline-offset-2">Dynamics{"\u00A0"}365 support och förvaltning</a>{" "}
 eller{" "}
 <a href="/guider/byta-dynamics-partner/" className="text-primary underline underline-offset-2">byte av Dynamics{"\u00A0"}365-partner</a>.
 </p>
 </div>
 </div>
 </div>
 </section>

 <section className="py-8 sm:py-10" aria-labelledby="helhetsleverans">
 <div className="container mx-auto max-w-6xl px-4 sm:px-6">
 <div className="w-full">
 <h2 id="helhetsleverans" className="text-xl sm:text-2xl font-bold text-foreground mb-3">
 Vem kan implementera Dynamics{"\u00A0"}365 som helhetsleverans?
 </h2>
 <p className="max-w-3xl text-muted-foreground mb-5">
 Tre saker avgör om en partner klarar hela införandet och inte bara levererar enskilda konsulter.
 </p>
 <div className="grid gap-4 md:grid-cols-3">
 <div className="rounded-lg border border-border bg-card p-5">
 <h3 className="font-semibold text-foreground mb-2">Kriterier för helhetsleverans</h3>
 <ul className="space-y-1.5 text-sm text-muted-foreground list-disc pl-4">
 <li>Egen lösningsarkitekt som ansvarar för helheten</li>
 <li>Erfarenhet av integrationer mot era övriga system</li>
 <li>Projektledning och förändringsledning för användarna</li>
 <li>Förvaltning med tydliga SLA-nivåer efter driftsättning</li>
 </ul>
 </div>
 <div className="rounded-lg border border-border bg-card p-5">
 <h3 className="font-semibold text-foreground mb-2">Business Central eller Finance & Operations?</h3>
 <p className="text-sm text-muted-foreground leading-relaxed">
 Finance & Supply Chain Management (tidigare Finance and Operations, F&O) kräver större team, längre projekt och annan specialistkompetens än Business Central. Många partners arbetar bara med det ena. Kontrollera att partnern har genomförda projekt i just er produkt och storlek. Läs mer om{" "}
 <Link to="/finance-supply-chain/" className="text-primary underline underline-offset-2">Finance & Supply Chain</Link>.
 </p>
 </div>
 <div className="rounded-lg border border-border bg-card p-5">
 <h3 className="font-semibold text-foreground mb-2">Checklista inför partnermötet</h3>
 <ul className="space-y-1.5 text-sm text-muted-foreground list-disc pl-4">
 <li>Vilka namngivna seniorer sitter i vårt projekt?</li>
 <li>Hur hanteras ändringar i omfattningen och vad kostar de?</li>
 <li>Hur ser förvaltningsorganisationen ut efter go-live?</li>
 <li>Vilken referenskund i vår bransch får vi prata med?</li>
 </ul>
 </div>
 </div>
 </div>
 </div>
 </section>

 {/* Fem viktiga frågor Section */}
 <section className="py-8 sm:py-12 md:py-16 bg-secondary/50">
 <div className="container mx-auto max-w-6xl px-4 sm:px-6">
 <div className="w-full">
 <div className="text-center mb-8 sm:mb-10 md:mb-12">
 <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-foreground mb-3 sm:mb-4">
 Fem viktiga frågor vid val av implementationspartner
 </h2>
 <p className="max-w-3xl mx-auto text-base sm:text-lg text-muted-foreground mb-4">
 Valet av implementationspartner är ofta den viktigaste faktorn för en lyckad Dynamics 365-implementation. 
 En bra partner kan vara skillnaden mellan ett framgångsrikt projekt och ett som kostar mer tid och pengar än planerat.
 </p>
 <p className="max-w-3xl mx-auto text-base sm:text-lg text-muted-foreground">
 Här är fem viktiga frågor du (eller din organisation) bör ställa din själva inför valet av implementationspartner för Dynamics 365
 </p>
 </div>

 <div className="space-y-6">
 {/* Fråga 1 */}
 <Card className="border-0 bg-gradient-to-br from-card via-card to-muted/30 transition-all">
 <CardHeader>
 <CardTitle className="flex items-start gap-3 text-lg sm:text-xl">
 <span className="text-2xl">✅</span>
 Har partnern erfarenhet av vår bransch och våra processer?
 </CardTitle>
 </CardHeader>
 <CardContent>
 <ul className="space-y-2 text-muted-foreground">
 <li>• Har de genomfört liknande projekt tidigare?</li>
 <li>• Förstår de våra specifika krav inom t.ex. tillverkning, tjänster, handel eller offentlig sektor?</li>
 <li>• Har de en branschspecifik lösning som passar vår verksamhet?</li>
 </ul>
 </CardContent>
 </Card>

 {/* Fråga 2 */}
 <Card className="border-0 bg-gradient-to-br from-card via-card to-muted/30 transition-all">
 <CardHeader>
 <CardTitle className="flex items-start gap-3 text-lg sm:text-xl">
 <span className="text-2xl">✅</span>
 Hur ser deras implementationsmetodik ut?
 </CardTitle>
 </CardHeader>
 <CardContent>
 <ul className="space-y-2 text-muted-foreground">
 <li>• Arbetar de enligt en beprövad metod (t.ex. Microsoft's Success by Design)?</li>
 <li>• Hur hanterar de projektledning, förändringsledning och utbildning?</li>
 <li>• Erbjuder de en snabbstart eller paketerad lösning?</li>
 </ul>
 </CardContent>
 </Card>

 {/* Fråga 3 */}
 <Card className="border-0 bg-gradient-to-br from-card via-card to-muted/30 transition-all">
 <CardHeader>
 <CardTitle className="flex items-start gap-3 text-lg sm:text-xl">
 <span className="text-2xl">✅</span>
 Vilken typ av support och förvaltning erbjuder de efter implementationen?
 </CardTitle>
 </CardHeader>
 <CardContent>
 <ul className="space-y-2 text-muted-foreground">
 <li>• Finns det en tydlig plan för support, uppgraderingar och vidareutveckling?</li>
 <li>• Har de en dedikerad supportorganisation?</li>
 <li>• Erbjuder de SLA:er och proaktiv förvaltning?</li>
 </ul>
 </CardContent>
 </Card>

 {/* Fråga 4 */}
 <Card className="border-0 bg-gradient-to-br from-card via-card to-muted/30 transition-all">
 <CardHeader>
 <CardTitle className="flex items-start gap-3 text-lg sm:text-xl">
 <span className="text-2xl">✅</span>
 Hur transparenta är de med kostnader och tidsplan?
 </CardTitle>
 </CardHeader>
 <CardContent>
 <ul className="space-y-2 text-muted-foreground">
 <li>• Får vi en tydlig offert med alla kostnader specificerade?</li>
 <li>• Hur hanterar de förändringar i omfattning?</li>
 <li>• Har de referensprojekt med liknande budget och tidsram?</li>
 </ul>
 </CardContent>
 </Card>

 {/* Fråga 5 */}
 <Card className="border-0 bg-gradient-to-br from-card via-card to-muted/30 transition-all">
 <CardHeader>
 <CardTitle className="flex items-start gap-3 text-lg sm:text-xl">
 <span className="text-2xl">✅</span>
 Hur väl passar de vår organisationskultur och arbetssätt?
 </CardTitle>
 </CardHeader>
 <CardContent>
 <ul className="space-y-2 text-muted-foreground">
 <li>• Är de lyhörda, pedagogiska och samarbetsvilliga?</li>
 <li>• Känns de som en långsiktig partner snarare än bara en leverantör?</li>
 <li>• Har vi god personkemi med deras team?</li>
 </ul>
 </CardContent>
 </Card>
 </div>
 </div>
 </div>
 </section>

 {/* Lead Magnet Banner after Fem viktiga frågor */}
 {showLeadMagnet && (
 <section id="guide" className="py-8 bg-muted/30">
 <div className="container mx-auto max-w-6xl px-4 sm:px-6">
 <LeadMagnetBanner 
 sourcePage="/valjdynamics365partner" 
 onClose={() => setShowLeadMagnet(false)}
 />
 </div>
 </section>
 )}


 <section id="hitta-partners" className="py-8 sm:py-12 md:py-16 bg-background">
 <div className="container mx-auto max-w-6xl px-4 sm:px-6">
 <div className="flex flex-col md:flex-row items-center gap-6 md:gap-10 mb-8 sm:mb-10 md:mb-12">
              {/* Partner Map */}
              <div className="shrink-0 w-56 md:w-72">
                <SwedenOfficeMap showLegend={false} />
              </div>


 <div className="text-center md:text-left flex-1">
 <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-foreground mb-3 sm:mb-4">
 Så hittar du 2–4 relevanta partners att kontakta
 </h2>
 <p className="text-base sm:text-lg text-muted-foreground">
 Använd filtreringen nedan för att ta fram en första kortlista av Microsoft Dynamics 365-partners som arbetar i Sverige och som har kontor på platserna kartan visar. Tänk på att rätt partner handlar om mer än bara filter – kompetens inom applikationsområdet, branschförståelse, metodik, team och kemi väger minst lika tungt.
 </p>
 </div>
 </div>


 {/* Steg 1: behov */}
 <div className="w-full">
  <FilterButtons
   title="Vad behöver ni hjälp med?"
   icon="need"
   options={PARTNER_NEEDS.map((n) => ({ label: n.label, value: n.key }))}
   selectedValue={need}
   onSelect={selectNeed}
   colorScheme="amber"
  />
  <p className="-mt-4 mb-8 text-center text-xs text-muted-foreground">
   Valet följer med om ni ber d365.se om hjälp. Det ändrar inte vilka partners som visas eller i vilken ordning.
   {need === "utvardera" && <> Funderar ni på att byta partner? <Link to="/guider/byta-dynamics-partner/" className="font-semibold text-foreground underline underline-offset-4">Läs guiden om partnerbyte</Link>.</>}
  </p>
  <p className="mb-6 text-center text-sm font-semibold text-foreground">Precisera sökningen</p>
 </div>

 {/* Fritextsökning på partnernamn */}
 <div className="mb-8 w-full">
  <label htmlFor="partner-name-search" className="sr-only">Sök partner på namn</label>
  <div className="relative">
   <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
   <input
    id="partner-name-search"
    type="search"
    value={nameQuery}
    onChange={(e) => setNameQuery(e.target.value)}
    placeholder="Sök partner på namn…"
    className="w-full rounded-lg border border-border bg-background py-2.5 pl-10 pr-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
   />
  </div>
 </div>

 {underlagMode && (
  <p className="mb-6 w-full rounded-lg border border-primary/30 bg-primary/5 px-4 py-2 text-center text-sm text-foreground">
   Filtren är förifyllda från ert underlag.{" "}
   <Link to="/underlag/" className="text-primary underline">ändra</Link>
  </p>
 )}

 {/* Industry Filter */}
 <FilterButtons
 title="Filtrera på bransch (rekommenderat)"
 icon="industry"
 options={availableIndustries.map(ind => ({ label: ind, value: ind }))}
 selectedValue={selectedIndustry}
 onSelect={setSelectedIndustry}
 colorScheme="amber"
 />

 {/* Application Filter (obligatoriskt) */}
 <MultiFilterButtons
 title="Filtrera på Dynamics 365 Applikation (obligatoriskt)"
 icon="application"
 options={allApplications.map(app => ({ label: applicationFilterLabel(app), value: app }))}
 selectedValues={selectedApplications}
 onToggle={toggleApplication}
 colorScheme="amber"
 showApplicationIcons={true}
 />

 {/* Optional size filters */}
 <SizeFilters
 selectedCompanySize={selectedCompanySize}
 selectedRevenue={selectedRevenue}
 onCompanySizeChange={setSelectedCompanySize}
 onRevenueChange={setSelectedRevenue}
 colorScheme="amber"
 />

 {/* Geography Filter */}
  <FilterButtons
  title="Var behöver du leverans och support? (Sverige, Norden, Europa, Globalt)"
 icon="geography"
 options={geographyFilters.map(f => ({ label: f.label, value: f.value }))}
 selectedValue={selectedGeography}
 onSelect={setSelectedGeography}
 colorScheme="amber"
 />

 {/* Sprint 1.1: uppdragstyp, leveransform och kompetens (befintliga partneruppgifter) */}
 <FilterButtons
  title="Vilken typ av uppdrag gäller det?"
  icon="assignment"
  options={ASSIGNMENT_TYPES.map((a) => ({ label: a.label, value: a.value }))}
  selectedValue={assignmentType}
  onSelect={(v) => setAssignmentType((v as AssignmentType) || null)}
  colorScheme="amber"
 />
 <ul className="mx-auto -mt-4 mb-8 max-w-2xl space-y-1 text-center text-xs text-muted-foreground">
  <li><strong className="text-foreground">Införande och projekt:</strong> nytt system eller större projekt.</li>
  <li><strong className="text-foreground">Vidareutveckling:</strong> bygga vidare på en lösning ni redan har.</li>
  <li><strong className="text-foreground">Support och förvaltning:</strong> löpande hjälp efter driftstart.</li>
  <li>Bygger på partnerns egna beskrivningar per applikation.</li>
 </ul>
 <FilterButtons
  title="Hur långsiktigt ska partnern stötta er?"
  icon="delivery"
  options={DELIVERY_FORMS.map((d) => ({ label: d.label, value: d.value }))}
  selectedValue={deliveryForm}
  onSelect={(v) => setDeliveryForm((v as SupportLevel) || null)}
  colorScheme="amber"
 />
 <ul className="mx-auto -mt-4 mb-8 max-w-2xl space-y-1 text-center text-xs text-muted-foreground">
  <li><strong className="text-foreground">Projektfokus:</strong> främst projekt, begränsad förvaltning efteråt.</li>
  <li><strong className="text-foreground">Förvaltningserbjudande:</strong> fast supportavtal med definierade nivåer efter driftstart.</li>
  <li><strong className="text-foreground">Livscykelpartner:</strong> förvaltning plus planerad vidareutveckling över flera år.</li>
  <li>d365.se:s bedömning av partnerns underlag. Ett val visar även partners på högre nivå.</li>
 </ul>

 <FilterButtons
  title="Behöver ni Copilot- eller AI-kompetens?"
  icon="competence"
  options={COMPETENCE_OPTIONS.filter((c) => c.value !== "power_platform").map((c) => ({ label: c.label, value: c.value }))}
  selectedValue={competence}
  onSelect={(v) => setCompetence((v as CompetencyArea) || null)}
  colorScheme="amber"
 />
 <p className="mx-auto -mt-4 mb-8 max-w-2xl text-center text-xs text-muted-foreground">
  Visar partners där d365.se har bedömt minst dokumenterad kompetens. Uppgifter som inte är bekräftade räknas inte. Ordningen påverkas inte.
 </p>

 {agentOptions.length > 0 && (
  <>
   <FilterButtons
    title="Behöver ni hjälp med AI-agenter?"
    icon="assignment"
    options={agentOptions}
    selectedValue={agentCap}
    onSelect={(v) => setAgentCap(v || null)}
    colorScheme="amber"
   />
   <p className="mx-auto -mt-4 mb-8 max-w-2xl text-center text-xs text-muted-foreground">
    Bygger på partnerns egna uppgifter i AI-profilen. Partners som inte har fyllt i AI-profilen visas bara när inget val är gjort.
   </p>
  </>
 )}

 {/* Enda statusfiltret för köpare: visa endast partners verifierade av d365.se. */}
 <div className="mb-3 flex justify-center">
  <label className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm font-medium cursor-pointer">
   <input
    type="checkbox"
    className="h-4 w-4 accent-[hsl(var(--accent))]"
    checked={infoStatus === "verified"}
    onChange={(e) => selectInfoStatus(e.target.checked ? "verified" : null)}
   />
   Endast partners verifierade av d365.se
  </label>
 </div>
 <p className="mb-8 text-center text-xs text-muted-foreground max-w-2xl mx-auto">
  Verifierad betyder att d365.se har granskat partnerns uppgifter. Det påverkar inte vilka partners som passar er, och avtal eller betald presentation ger aldrig verifieringsstatus.
 </p>

 <NastaSteg className="[&>.container]:px-0" typ="partnerlista" product={selectedApplications.length === 1 ? selectedApplications[0] : undefined} industry={selectedIndustry} />

 {/* Ankare för startsidans sökruta: landa precis ovanför resultatlistan. */}
 <div id="partner-resultat" className="relative -top-10 scroll-mt-28" aria-hidden="true" />
 {/* Filter Results Summary */}
 {(selectedApplications.length > 0 || selectedIndustry || selectedGeography || selectedCompanySize || selectedRevenue || extraFiltersActive || infoStatus) && (
 <div className="text-center mb-8">
 <p className="text-sm text-muted-foreground">
 Visar <span className="font-semibold text-foreground">{filteredPartners.length}</span> partners
 {selectedApplications.length > 0 && <> som levererar <span className="font-semibold text-primary">{selectedApplications.map(applicationFilterLabel).join(', ')}</span></>}
 {selectedIndustry && <> inom <span className="font-semibold text-accent">{selectedIndustry}</span></>}
 {selectedGeography && <> i <span className="font-semibold text-accent">{selectedGeography}</span></>}
 {selectedCompanySize && <> · storlek <span className="font-semibold text-accent">{selectedCompanySize}</span></>}
 {selectedRevenue && <> · omsättning <span className="font-semibold text-accent">{selectedRevenue}</span></>}
 </p>
 <Button 
 variant="ghost" 
 size="sm" 
 onClick={() => {
 setSelectedApplications([]);
 setSelectedIndustry(null);
 setSelectedGeography(null);
 setSelectedCompanySize(null);
 setSelectedRevenue(null);
 setAssignmentType(null);
 setDeliveryForm(null);
 setCompetence(null);
 setAgentCap(null);
 setInfoStatus(null);
 }}
 className="mt-2 text-muted-foreground hover:text-foreground"
 >
 Rensa alla filter
 </Button>
 </div>
 )}

 {selectedApplications.length === 0 ? (
 <div className="text-center py-10 bg-muted/30 rounded border border-border/50">
 <Award className="h-12 w-12 text-primary mx-auto mb-4" />
 <h3 className="text-xl font-semibold text-foreground mb-2">
 Välj först ett produktområde
 </h3>
 <p className="text-muted-foreground max-w-lg mx-auto">
 För att visa relevanta partners behöver du välja minst en Dynamics 365-applikation ovan (t.ex. Business Central, Sales eller Customer Service). Bransch är valfritt men rekommenderat.
 </p>
 </div>
 ) : filteredPartners.length === 0 ? (
 <div className="text-center py-6 bg-muted/30 rounded border border-border/50">
 <Users className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
 <h3 className="text-xl font-semibold text-foreground mb-2">
 Inga partner listas med denna filtrering?
 </h3>
 <p className="text-muted-foreground mb-6 max-w-md mx-auto">
 Ingen fara, kontakta oss så hjälper vi dig att hitta en eller ett par partners som passar för din verksamhet.
 </p>
 <div className="flex flex-col sm:flex-row gap-4 justify-center">
 <Button 
 variant="outline"
 onClick={() => {
 setSelectedApplications([]);
 setSelectedIndustry(null);
 setSelectedGeography(null);
 setAssignmentType(null);
 setDeliveryForm(null);
 setCompetence(null);
 setAgentCap(null);
 setInfoStatus(null);
 }}
 >
 Rensa alla filter
 </Button>
 <Button asChild className="bg-cta-orange hover:bg-cta-orange-hover text-white">
 <Link to="/kontakt/">
 <MessageSquare className="w-4 h-4 mr-2" />
 Kontakta oss för hjälp
 </Link>
 </Button>
 </div>
 </div>
  ) : (
   <>
    {searchParams.get("source") === "min-d365-plan" && (selectedApplications.length > 0 || selectedIndustry) && <p className="mb-4 w-full rounded-md border border-border bg-card p-3 text-sm text-foreground">Utifrån er D365-plan visar vi partners inom {[...selectedApplications.map(applicationFilterLabel), selectedIndustry?.toLocaleLowerCase("sv")].filter(Boolean).join(" och ").replace(/Dynamics 365/g, "Dynamics\u00a0365")}. Ordningen påverkas inte av planen och ni kan ändra filtren fritt.</p>}
    <WhyTheseResults className="mb-6 w-full" criteria={[...selectedApplications.map(applicationFilterLabel), selectedIndustry, selectedGeography]} />
    <div className="mb-6 w-full flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-md border border-primary/40 bg-primary/5 p-4">
      <div className="text-sm text-foreground">
       <p><span className="font-semibold">Nästa steg:</span> spara 1–3 partners i kortlistan och jämför dem. Kontakta sedan en partner själva eller be d365.se om hjälp med urvalet.</p>
       <p className="mt-1 text-xs text-muted-foreground">"Besök partnern" öppnar partnerns egen webbplats. d365.se skickar inga uppgifter om er till partnern.</p>
      </div>
      <Button asChild size="sm"><Link to="/kortlista/">Gå till kortlistan <ArrowRight className="h-4 w-4 ml-1" /></Link></Button>
    </div>
     <div className="mb-4 flex items-center justify-end gap-2 text-sm">
      <label htmlFor="partner-sort" className="text-muted-foreground">Sortera</label>
      <select
       id="partner-sort"
       value={sortOrder}
       onChange={(e) => setSortOrder(e.target.value as PartnerSort)}
       className="h-9 rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
       {PARTNER_SORTS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
     </div>
     <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
 {filteredPartners.map((partner, index) => {
 // Determine which product key to use for this partner
 const hasBCApp = selectedApplications.includes("Business Central");
 const hasFSCApp = selectedApplications.includes("Finance & SCM");
 const hasCRMApp = selectedApplications.some(app => 
 ["Sales", "Customer Service", "Customer Insights (Marketing)", "Field Service", "Contact Center", "Project Operations"].includes(app)
 );
 
 let productKey: 'bc' | 'fsc' | 'crm' | null = null;
 if (hasBCApp && partner.product_filters?.bc) productKey = 'bc';
 else if (hasFSCApp && partner.product_filters?.fsc) productKey = 'fsc';
 else if (hasCRMApp && (partner.product_filters?.crm || partner.product_filters?.sales || partner.product_filters?.service)) productKey = 'crm';
 else if (partner.product_filters?.bc) productKey = 'bc';
 else if (partner.product_filters?.fsc) productKey = 'fsc';
 else if (partner.product_filters?.crm || partner.product_filters?.sales || partner.product_filters?.service) productKey = 'crm';

 return (
 <div key={partner.id} className="flex flex-col gap-3">
 <PartnerCard
 partner={partner}
 profileUrl={buildPartnerProfileUrl(partner.slug)}
 colorScheme="amber"
 productKey={productKey}
 highlightedProduct={selectedApplications.length > 0 ? selectedApplications.join(", ") : undefined}
 highlightedIndustry={selectedIndustry || undefined}
 highlightedCompanySize={selectedCompanySize || undefined}
 highlightedRevenue={selectedRevenue || undefined}
 highlightedGeography={selectedGeography || undefined}
 showRandomIndicator={true}
 />
 {underlagFilters && <UnderlagMatchBox partner={partner as any} filters={underlagFilters} />}
 {(() => {
  const cases = countPartnerCases(partner as any);
  const inside = episodesForPartner(partner.slug).length > 0;
  if (!cases && !inside) return null;
  return (
   <p className="text-xs text-muted-foreground">
    {cases > 0 && <>Kundcase i profilen: <span className="font-semibold text-foreground">{cases}</span></>}
    {cases > 0 && inside && " · "}
    {inside && <Link to={buildPartnerProfileUrl(partner.slug)} className="font-semibold text-foreground underline underline-offset-4">Intervju i d365.se INSIDE</Link>}
   </p>
  );
 })()}
 <div className="flex flex-wrap items-center gap-2">
  {(() => {
   // Conversion Exit A (självservice): direkt till partnerns webbplats, ingen kontaktdata från d365.se.
   const site = partnerWebsiteUrl(partner.website);
   const onVisit = () => {
    trackPartnerFunnel("partner_selfservice_clicked", { partner_slug: partner.slug, via: site ? "besok_partnern" : "besok_partnern_profil" });
    if (site) trackPartnerEvent({ event: "klick_utgaende_partnersajt", partnerSlug: partner.slug, metadata: { via: "partnervaljaren" } });
   };
   return site ? (
    <Button asChild variant="outline"><a href={site} target="_blank" rel="noopener" onClick={onVisit}>Besök partnern <ArrowRight className="h-4 w-4 ml-1" aria-hidden="true" /></a></Button>
   ) : (
    <Button asChild variant="outline"><Link to={buildPartnerProfileUrl(partner.slug)} onClick={onVisit}>Besök partnern <ArrowRight className="h-4 w-4 ml-1" aria-hidden="true" /></Link></Button>
   );
  })()}
  <div className="min-w-[12rem]">
   <ShortlistButton entry={{ slug: partner.slug, name: partner.name, url: buildPartnerProfileUrl(partner.slug), verified: true }} cardType="verifierad" productArea={selectedApplications[0] || null} />
  </div>
 </div>
 </div>
 );
 })}
  </div>
  </>
)}

{/* Basic-partners som matchar samma filter */}
{showBasicPartners && anyBasicFilter && filteredBasicPartners.length > 0 && (
 <div className="mt-12 border-t border-dashed border-border pt-8">
  <div className="max-w-3xl mb-6">
    <h3 className="text-xl sm:text-2xl font-bold text-foreground mb-2">
     {underlagMode ? "Info från publika sajter" : "Profiler som matchar din filtrering"} ({filteredBasicPartners.length})
    </h3>
   <p className="text-sm text-muted-foreground">
    Grundläggande information om partnern baserad på offentligt tillgängliga uppgifter.
    Profilerna har ännu inte verifierats av partnern och innehåller därför varken
    kontaktperson, kontaktuppgifter, kundcase eller detaljerade kompetenser – och kan
    inte väljas till jämförelse. Vill du komma i kontakt med någon av dem, hör av dig
    till oss så hjälper vi till.
   </p>
  </div>
  <BasicPartnersReveal count={filteredBasicPartners.length}>
  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
   {filteredBasicPartners.map((p) => (
    <PartnerBasicCard key={p.id} partner={p} variant="list" />
   ))}
  </div>
  </BasicPartnersReveal>
 </div>
)}



 {/* Sprint 1.1 Conversion Exit B: hjälp från d365.se (internt granskningsärende, inget skickas till partner) */}
 <BookingOffer
  className="w-full mt-12"
  placement="partnerlista" advisoryPlacement="partner_search"
  submitEvent="partner_selection_help_requested"
  sections={[
   ...(need ? [{ key: "partnerbehov", label: "Valt behov", lines: [needLabel(need) as string] }] : []),
   ...(selectedApplications.length ? [{ key: "losning", label: "Dynamics-produkt", lines: selectedApplications.map(applicationFilterLabel) }] : []),
   ...(selectedIndustry || selectedGeography || selectedCompanySize ? [{ key: "partnerurval", label: "Bransch, geografi och storlek", lines: [selectedIndustry && `Bransch: ${selectedIndustry}`, selectedGeography && `Geografi: ${selectedGeography}`, selectedCompanySize && `Storlek: ${selectedCompanySize} anställda`].filter(Boolean) as string[] }] : []),
   ...(extraFiltersActive ? [{ key: "uppdrag", label: "Uppdragstyp, leveransform och kompetens", lines: [assignmentType && `Uppdragstyp: ${ASSIGNMENT_TYPES.find((a) => a.value === assignmentType)?.label}`, deliveryForm && `Leveransform: ${DELIVERY_FORMS.find((d) => d.value === deliveryForm)?.label}`, competence && `Kompetens: ${COMPETENCE_OPTIONS.find((c) => c.value === competence)?.label}`, agentCap && `AI-agenter: ${AGENT_CAPABILITY_OPTIONS.find((c) => c.value === agentCap)?.label}`].filter(Boolean) as string[] }] : []),
   ...(shortlistItems.length ? [{ key: "kortlista", label: "Partners i er kortlista", lines: shortlistItems.map((i) => i.name) }] : []),
  ]}
  metadata={{ need: need ?? null, intent_type: intentForNeed(need), products: selectedApplications.length, shortlist: shortlistItems.length }}
 />
 <p className="w-full mt-4 rounded-lg border border-border bg-muted/40 p-4 text-sm text-muted-foreground">
  <span className="font-semibold text-foreground">Har ni redan ett förslag från en partner?</span>{" "}
  Låt d365.se göra en rimlighetsbedömning av upplägg, timmar och licenser innan ni skriver på.{" "}
  <Link to="/second-opinion/" className="font-semibold text-foreground underline underline-offset-4 hover:text-accent">Få en second opinion</Link>
 </p>
 </div>
  </section>

  {/* Fördjupning: F&SCM-specialister och tillverkande industri */}
  <section className="py-10 sm:py-12 border-t border-border" aria-labelledby="fscm-partners">
   <div className="container mx-auto max-w-6xl px-4 sm:px-6">
    <div className="w-full">
     <h2 id="fscm-partners" className="text-2xl sm:text-3xl font-bold text-foreground mb-3">
      Vilka partners är specialiserade på Finance & Operations (F&SCM)?
     </h2>
     <p className="max-w-3xl text-muted-foreground leading-relaxed mb-5">
      Implementering av Finance & Supply Chain Management (F&SCM) ställer helt andra krav på projektmetodik, lösningsarkitektur och certifieringar än mindre system. Betydligt färre partners i Sverige arbetar med F&SCM än med Business Central, och erfarenheten av storskaliga projekt varierar mycket. Be därför om referenser i er egen skala. Osäker på vilka som har rätt kompetens för er? Boka en kort avstämning så går vi igenom era krav.
     </p>
     {fscmProfilePartners.length > 0 && (
      <div className="mb-5">
       <p className="text-sm font-semibold text-foreground mb-3">Verifierade profiler som anger Finance & Supply Chain</p>
       <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {fscmProfilePartners.map((p) => (
         <li key={p.id}>
          <Link to={`/partner/${p.slug}/`} className="group flex h-full flex-col rounded-lg border border-border bg-card p-4 hover:border-primary transition-colors">
           <h3 className="font-semibold text-foreground group-hover:text-primary mb-2">{p.name}</h3>
           <p className="text-xs text-muted-foreground mb-1"><span className="font-medium text-foreground">Produktområden:</span> {p.apps.join(", ")}</p>
           <p className="text-xs text-muted-foreground"><span className="font-medium text-foreground">Branscher:</span> {p.industries.length ? p.industries.join(", ") : "anges inte i profilen"}</p>
          </Link>
         </li>
        ))}
       </ul>
       <p className="mt-3 text-xs text-muted-foreground">
        Bokstavsordning, ingen rangordning. Uppgifterna kommer från partnernas egna profiler. Fler partners med F&SCM, även grundprofiler, hittar ni genom att välja Finance & Supply Chain i filtret ovan.
       </p>
      </div>
     )}
     <div className="flex flex-wrap items-center gap-3">
      <AdvisorContactButtons />
      <Button
       type="button"
       variant="outline"
       className="min-h-10"
       onClick={() => {
        setSelectedApplications(["Finance & SCM"]);
        document.getElementById("hitta-partners")?.scrollIntoView({ behavior: "smooth", block: "start" });
       }}
      >
       Visa alla F&SCM-partners
      </Button>
     </div>

     <h2 id="partner-tillverkande-industri" className="text-2xl sm:text-3xl font-bold text-foreground mt-12 mb-3">
      Att tänka på vid val av Microsoft{"\u00A0"}Dynamics{"\u00A0"}365-partner för tillverkande industri
     </h2>
     <p className="max-w-3xl text-muted-foreground leading-relaxed mb-5">
      För industriföretag handlar valet sällan bara om ekonomi – det avgörs av partnerns förmåga inom avancerad produktionsplanering, lageroptimering, spårbarhet och maskinintegrationer. Välj en partner som förstår verkstadsgolvet och tillverkande processer, inte bara standardkonfigurationer.
     </p>
     <div className="flex flex-wrap gap-3">
      <Button
       type="button"
       variant="outline"
       className="min-h-10"
       onClick={() => {
        setSelectedIndustry("Tillverkningsindustri");
        document.getElementById("hitta-partners")?.scrollIntoView({ behavior: "smooth", block: "start" });
       }}
      >
       Visa partners inom tillverkningsindustri
      </Button>
      <Button asChild variant="outline" className="min-h-10">
       <Link to="/branscher/tillverkning/">Läs om affärssystem för tillverkning</Link>
      </Button>
     </div>

     <h2 id="crm-partners" className="text-2xl sm:text-3xl font-bold text-foreground mt-12 mb-3">
      Partners för Dynamics{"\u00A0"}365 CRM (Sales & Customer Service)
     </h2>
     <p className="max-w-3xl text-muted-foreground leading-relaxed mb-5">
      Söker ni en partner som kan bygga sömlösa säljprocesser, kundservice eller fältservice i Microsoft{"\u00A0"}Dynamics{"\u00A0"}365? Flera svenska konsulthus är specialiserade på just Customer Engagement-plattformen (CRM), medan andra främst arbetar med affärssystem (ERP). Kontrollera därför att partnern har CRM-referenser, inte bara ERP-projekt.
     </p>
     {crmProfilePartners.length > 0 && (
      <div className="mb-5">
       <p className="text-sm font-semibold text-foreground mb-3">Verifierade profiler som anger CRM-produkter</p>
       <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {crmProfilePartners.map((p) => (
         <li key={p.id}>
          <Link to={`/partner/${p.slug}/`} className="group flex h-full flex-col rounded-lg border border-border bg-card p-4 hover:border-primary transition-colors">
           <h3 className="font-semibold text-foreground group-hover:text-primary mb-2">{p.name}</h3>
           <p className="text-xs text-muted-foreground"><span className="font-medium text-foreground">CRM-produkter:</span> {p.apps.join(", ")}</p>
          </Link>
         </li>
        ))}
       </ul>
       <p className="mt-3 text-xs text-muted-foreground">
        Bokstavsordning, ingen rangordning. Uppgifterna kommer från partnernas egna profiler.
       </p>
      </div>
     )}
     <div className="flex flex-wrap gap-3">
      <Button
       type="button"
       variant="outline"
       className="min-h-10"
       onClick={() => {
        setSelectedApplications(["Sales", "Customer Service"]);
        document.getElementById("hitta-partners")?.scrollIntoView({ behavior: "smooth", block: "start" });
       }}
      >
       Visa alla CRM-partners
      </Button>
      <Button asChild variant="outline" className="min-h-10">
       <Link to="/crm/">Läs om CRM-system i Dynamics{"\u00A0"}365</Link>
      </Button>
     </div>
    </div>
   </div>
  </section>

  {/* Compare partners CTA section - black background */}
  <section className="relative py-10 sm:py-14 md:py-16 bg-[hsl(var(--hero-dark))] overflow-hidden">
    <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-primary/20 via-transparent to-transparent opacity-60" />
    <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,_var(--tw-gradient-stops))] from-accent/15 via-transparent to-transparent opacity-40" />
    <div className="relative container mx-auto max-w-6xl px-4 sm:px-6">
      <div className="w-full text-center">
        <div className="inline-flex items-center justify-center gap-2 px-3 py-1.5 rounded-full bg-white/10 border border-white/20 text-white/90 text-sm font-medium mb-5">
          <ArrowLeftRight className="h-4 w-4" />
          Sida vid sida
        </div>
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-white mb-4">
          Jämför upp till tre partners innan du kontaktar dem
        </h2>
        <p className="text-base sm:text-lg text-white/70 mb-8 max-w-2xl mx-auto">
          Välj två till tre partners i listan ovan och få en jämförelsevy över produktområden, branscher, geografisk närvaro, storlek och AI-mognad – så att du kan gå vidare med rätt kortlista.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Button
            asChild
            size="lg"
            className="bg-[hsl(var(--cta-orange))] hover:bg-[hsl(var(--cta-orange-hover))] text-white h-14 text-base sm:text-lg px-8 font-semibold transition-all rounded"
          >
            <Link to="/jamfor-partners/">
              <ArrowLeftRight className="w-5 h-5 mr-2" />
              Jämför partners
            </Link>
          </Button>
        </div>
      </div>
    </div>
  </section>

  {/* Statisk partnerlista för SEO/AI – renderas i HTML även utan JS */}
 <section className="py-12 bg-background border-t border-border" aria-labelledby="alla-partners-rubrik">
 <div className="container mx-auto max-w-6xl px-4 sm:px-6">
 <div className="w-full">
 <h2 id="alla-partners-rubrik" className="text-2xl md:text-3xl font-bold text-foreground mb-3">
 Alla verifierade partnerprofiler
 </h2>
 <p className="max-w-3xl text-muted-foreground mb-5">
 Komplett lista i bokstavsordning över partners som har en profil på d365.se. Taggarna visar vilka områden partnern själv anger. Välj ett område för att visa bara de partnerna.
 </p>
 <div className="flex flex-wrap gap-2 mb-6" role="group" aria-label="Visa partners per område">
  {[{ key: null as PartnerCategoryKey | null, label: "Alla" }, ...PARTNER_CATEGORIES].map((c) => (
   <Button
    key={c.label}
    type="button"
    size="sm"
    variant={staticCategory === c.key ? "default" : "outline"}
    aria-pressed={staticCategory === c.key}
    className="min-h-10"
    onClick={() => setStaticCategory(c.key)}
   >
    {c.label}
   </Button>
  ))}
 </div>
 <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
 {[...staticPartnerData]
 .filter((p: any) => p.is_featured)
 .filter((p: any) => !staticCategory || partnerCategoryKeys(p).includes(staticCategory))
 .sort((a: any, b: any) => a.name.localeCompare(b.name, "sv"))
.map((p: any) => {
const cardSummary = getCardSummaryData(p as DatabasePartner);
const cardText = p.ai_summary || p.ai_profile?.card_ai_summary || p.positioning_statement || "";
const categoryKeys = partnerCategoryKeys(p);
return (
<li key={p.id}>
<Link
to={`/partner/${p.slug}/`}
aria-label={p.name}
className="group relative flex flex-col h-full p-4 rounded-lg border-2 border-primary/25 bg-card shadow-sm hover:border-primary hover:shadow-md transition-all"
>
<div className="flex items-start justify-between gap-3 mb-1">
<div className="min-w-0 flex-1">
{p.logo_url ? (
<img
src={optimizedLogo(p.logo_url)}
alt={`${p.name} logotyp`}
loading="lazy"
className="h-10 max-w-[160px] object-contain mb-2"
/>
) : null}
<h3 className="font-semibold text-sm text-foreground group-hover:text-primary transition-colors leading-snug">
{p.name}
</h3>
</div>
<ArrowRight className="w-4 h-4 mt-2 shrink-0 text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 transition-all" />
</div>
{cardText && (
<p className="text-xs text-muted-foreground leading-snug line-clamp-2 mb-2">
{cardText}
</p>
)}
{categoryKeys.length > 0 && (
<div className="flex flex-wrap gap-1 mb-3" aria-label="Områden">
{categoryKeys.map((key) => (
<Badge
key={key}
variant="outline"
className="text-[10px] px-1.5 py-0 border-primary/30 text-primary bg-primary/5"
>
{partnerCategoryLabel(key)}
</Badge>
))}
</div>
)}
<div className="mt-auto pt-2 border-t border-border/60 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
<span className="inline-flex items-center gap-1">
<MapPin className="w-3 h-3" />
{cardSummary.location}
</span>
<span className="inline-flex items-center gap-1">
<Building2 className="w-3 h-3" />
{cardSummary.industry}
</span>
<span className="inline-flex items-center gap-1">
<Users className="w-3 h-3" />
{cardSummary.size}
</span>
</div>
</Link>
</li>
);
})}
 </ul>
 </div>
 </div>
 </section>

 {showBasicPartners && !anyBasicFilter && <UnprofiledPartnersList variant="teaser" />}


 {/* CTA Section */}
 <section className="py-10 bg-secondary/50">
 <div className="container mx-auto max-w-6xl px-4 sm:px-6">
 <div className="w-full">
 <div className="flex flex-col md:flex-row gap-8 items-center mb-8">
 <div className="flex-shrink-0">
 <img 
 src={thomasLainePhoto} 
 alt="Thomas Laine" 
 className="w-48 h-48 rounded object-cover object-[50%_0%] border-4 border-primary/20"
 />
 </div>
 <div className="text-center md:text-left">
 <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
 Svårt att välja mellan flera partners?
 </h2>
 <p className="text-lg text-muted-foreground">
 Boka 20 minuters kostnadsfri rådgivning med Thomas. Ni får vägledning i hur partnerna skiljer sig åt för just ert behov och stöd i kravställningen inför offertförfrågan. Ingen partner deltar i samtalet.
 </p>
 </div>
 </div>
 <div className="flex flex-col sm:flex-row gap-4 justify-center">
 <Button asChild size="lg" className="bg-[hsl(var(--cta-orange))] hover:bg-[hsl(var(--cta-orange-hover))] text-white h-14 text-base sm:text-lg px-6 sm:px-8 font-semibold transition-all rounded">
 <Link to="/kontakt/">
 <MessageSquare className="w-5 h-5 mr-2" />
 Kontakta oss
 </Link>
 </Button>
 <Button 
 asChild
 size="lg" 
 className="bg-[hsl(var(--cta-orange))] hover:bg-[hsl(var(--cta-orange-hover))] text-white h-auto min-h-14 py-3 whitespace-normal text-center text-base sm:text-lg px-6 sm:px-8 font-semibold transition-all rounded"
 >
 <a
 href={ADVISOR_BOOKING_URL}
 target="_blank"
 rel="noopener noreferrer"
 onClick={() => trackConsultationLead("bookings_20min_thomas")}
 >
 <Calendar className="w-5 h-5 mr-2 flex-shrink-0" />
 {ADVISOR_BOOKING_CTA}
 </a>
 </Button>
 <Button asChild size="lg" className="bg-muted hover:bg-muted/80 text-muted-foreground h-14 text-base sm:text-lg px-6 sm:px-8 font-semibold transition-all rounded border border-border">
 <a href={ADVISOR_EMAIL_HREF} onClick={() => trackConsultationLead("email_cta_thomas")}>
 <Mail className="w-5 h-5 mr-2" />
 Emaila mig
 </a>
 </Button>
 </div>
 </div>
 </div>
 </section>

 <RelatedPages heading="Skapa underlag innan du kontaktar partners" pages={valjPartnerRelatedPages} />
 <ContextualCta source="next-step:valj-partner" heading="Vet ni vad ni ska leta efter hos en partner nu?" text="Gör kriterierna konkreta. Svara på sex frågor så får ni en kortlista att jämföra mot det ni just läst." primaryLabel="Få rekommenderad partnerlista" links={[{ label: "Jämför relevanta partners", to: "/jamfor-partners/" }, { label: "Skapa kravspecifikation", to: "/kravspecifikation/" }, { label: "Se partners per bransch", to: "/branscher/" }]} />
<NastaSteg typ="partnerlista" product={selectedApplications.length === 1 ? selectedApplications[0] : undefined} industry={selectedIndustry} />
</main>
 <EditorialSource sourceType="Partnerguide" />
 <Footer />
 </div>
 );
};

export default ValjPartner;