import { lazy, Suspense, useEffect } from "react";
import ChunkErrorBoundary from "@/components/ChunkErrorBoundary";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "next-themes";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { PartnerCompareProvider } from "@/contexts/PartnerCompareContext";
import { ShortlistProvider } from "@/contexts/ShortlistContext";
import { InquiryProvider } from "@/contexts/InquiryContext";

import PartnerCompareBar from "@/components/PartnerCompareBar";
import ScrollToTop from "@/components/ScrollToTop";
import CleanAddress from "@/components/CleanAddress";
import CopyAttribution from "@/components/CopyAttribution";
import PageStageMeta from "@/components/PageStageMeta";
import RedirectTo from "@/components/RedirectTo";
import { PARTNER_SLUG_RENAMES, partnerSlugTarget } from "@/data/partnerSlugRenames";
import { AKTUELLT_SLUG_RENAMES, aktuelltSlugTarget } from "@/data/aktuelltSlugRenames";
import TrailingSlashRedirect from "@/components/TrailingSlashRedirect";
import { useDeferredLoad } from "@/hooks/useDeferredLoad";
import { ContentInviteProvider } from "@/components/ContentInviteProvider";

import Index from "./pages/Index";

// Lazy load non-critical UI shell components
const Toaster = lazy(() => import("@/components/ui/toaster").then(m => ({ default: m.Toaster })));
const Sonner = lazy(() => import("@/components/ui/sonner").then(m => ({ default: m.Toaster })));
const CookieBanner = lazy(() => import("@/components/CookieBanner"));
const ExitIntentOffer = lazy(() => import("@/components/ExitIntentOffer"));
import SnitcherTracking from "@/components/SnitcherTracking";
import SessionPagesRecorder from "@/components/SessionPagesRecorder";
import { isPreviewTraffic, previewBoundaryCrossed, isCampaignPath } from "@/lib/previewTraffic";
const PostHogTracking = lazy(() => import("@/components/PostHogTracking"));
// Besöksmätningen laddas eagerly (mycket liten) – som lazy chunk tappades
// sidvisningar från besökare som lämnade innan chunken hunnit laddas.
import VisitorTracking from "@/components/VisitorTracking";

// Lazy load pages for code splitting
const NotFound = lazy(() => import("./pages/NotFound"));
const CRM = lazy(() => import("./pages/CRM"));
const BusinessCentral = lazy(() => import("./pages/BusinessCentral"));
const NavTillBusinessCentral = lazy(() => import("./pages/NavTillBusinessCentral"));
const FinanceSupplyChain = lazy(() => import("./pages/FinanceSupplyChain"));
const FscmMatchningstest = lazy(() => import("./pages/FscmMatchningstest"));
const BcMatchningstest = lazy(() => import("./pages/BcMatchningstest"));
const Underlag = lazy(() => import("./pages/Underlag"));
const CrmUnderlagTest = lazy(() => import("./pages/CrmUnderlagTest"));
const CrmMatchningstest = lazy(() => import("./pages/CrmMatchningstest"));
const CrmMatchningstestResultat = lazy(() => import("./pages/CrmMatchningstestResultat"));
const BcRoiCalculator = lazy(() => import("./pages/BcRoiCalculator"));
const SalesRoiCalculator = lazy(() => import("./pages/SalesRoiCalculator"));
const ProductRoiPage = lazy(() => import("./pages/ProductRoiPage"));
const ErpComparisonsHub = lazy(() => import("./pages/ErpComparisonsHub"));
const ErpComparisonPage = lazy(() => import("./pages/ErpComparisonPage"));
const ERPOverview = lazy(() => import("./pages/ERPOverview"));

const Copilot = lazy(() => import("./pages/Copilot"));
const Agents = lazy(() => import("./pages/Agents"));
const AIOverview = lazy(() => import("./pages/AIOverview"));
const AiHub = lazy(() => import("./pages/AiHub"));
const AiExempel = lazy(() => import("./pages/AiExempel"));
const AiExempelDetalj = lazy(() => import("./pages/AiExempelDetalj"));
const AIReadiness = lazy(() => import("./pages/AIReadiness"));
const QA = lazy(() => import("./pages/QA"));
const ContactUs = lazy(() => import("./pages/ContactUs"));
const OmThomasLaine = lazy(() => import("./pages/OmThomasLaine"));
const OmOss = lazy(() => import("./pages/OmOss"));
const OmMichaelUhman = lazy(() => import("./pages/OmMichaelUhman"));
const ValjPartner = lazy(() => import("./pages/ValjPartner"));
const BuyerGuide2026 = lazy(() => import("./pages/BuyerGuide2026"));
const Shortlist = lazy(() => import("./pages/Shortlist"));
const Forfragan = lazy(() => import("./pages/Forfragan"));
const InquiryThanks = lazy(() => import("./pages/InquiryThanks"));
const ThanksPage = lazy(() => import("./pages/ThanksPage"));
const BekraftaResultat = lazy(() => import("./pages/BekraftaResultat"));
const BekraftaForfragan = lazy(() => import("./pages/BekraftaForfragan"));
const InquiryResponse = lazy(() => import("./pages/InquiryResponse"));

const AllD365Partners = lazy(() => import("./pages/AllD365Partners"));
const PartnersPerBransch = lazy(() => import("./pages/PartnersPerBransch"));
const ProductPartnersSverige = lazy(() => import("./pages/ProductPartnersSverige"));
const PartnerMarketReport2026 = lazy(() => import("./pages/PartnerMarketReport2026"));
const PartnersSitemap = lazy(() => import("./pages/PartnersSitemap"));
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy"));
const NeedsAnalysis = lazy(() => import("./pages/NeedsAnalysis"));

const SalesMarketingNeedsAnalysis = lazy(() => import("./pages/SalesMarketingNeedsAnalysis"));
const CustomerServiceNeedsAnalysis = lazy(() => import("./pages/CustomerServiceNeedsAnalysis"));
const Branschlosningar = lazy(() => import("./pages/Branschlosningar"));
const D365Sales = lazy(() => import("./pages/D365Sales"));
const D365Marketing = lazy(() => import("./pages/D365Marketing"));
const D365CustomerService = lazy(() => import("./pages/D365CustomerService"));
const D365FieldService = lazy(() => import("./pages/D365FieldService"));
const D365ContactCenter = lazy(() => import("./pages/D365ContactCenter"));
const D365ProjectOperations = lazy(() => import("./pages/D365ProjectOperations"));
const D365Commerce = lazy(() => import("./pages/D365Commerce"));
const D365HumanResources = lazy(() => import("./pages/D365HumanResources"));
const PartnerProfile = lazy(() => import("./pages/PartnerProfile"));
const PartnerBasicProfile = lazy(() => import("./pages/PartnerBasicProfile"));
const PremiumBrandPreview = lazy(() => import("./pages/PremiumBrandPreview"));
const PartnerDesignSystemPreview = lazy(() => import("./pages/PartnerDesignSystemPreview"));
const IsvDesignPreview = lazy(() => import("./pages/IsvDesignPreview"));
const MinPlanPreview = lazy(() => import("./pages/MinPlanPreview"));
const Aktuellt2027 = lazy(() => import("./pages/Aktuellt2027"));
const PartnerExtendedContent = lazy(() => import("./pages/PartnerExtendedContent"));
const AdminDashboard = lazy(() => import("./pages/AdminDashboard"));
const AdminExporter = lazy(() => import("./pages/AdminExporter"));
const AdminKopare = lazy(() => import("./pages/AdminKopare"));
const AdminStadier = lazy(() => import("./pages/AdminStadier"));
const Redaktion = lazy(() => import("./pages/Redaktion"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const AdminMcpTest = lazy(() => import("./pages/AdminMcpTest"));
const AdminRelevanceTest = lazy(() => import("./pages/AdminRelevanceTest"));
const PartnerUpdate = lazy(() => import("./pages/PartnerUpdate"));
const Events = lazy(() => import("./pages/Events"));
const EventDetail = lazy(() => import("./pages/EventDetail"));
const PartnerEvents = lazy(() => import("./pages/PartnerEvents"));
const RequirementsSpec = lazy(() => import("./pages/RequirementsSpec"));
const RequirementsSpecSales = lazy(() => import("./pages/RequirementsSpecSales"));
const RequirementsSpecMarketing = lazy(() => import("./pages/RequirementsSpecMarketing"));
const RequirementsSpecCustomerService = lazy(() => import("./pages/RequirementsSpecCustomerService"));
const Kunskapscenter = lazy(() => import("./pages/Kunskapscenter"));
const KunskapscenterHub = lazy(() => import("./pages/KunskapscenterHub"));
const D365TillaggKatalog = lazy(() => import("./pages/D365TillaggKatalog"));
const CeIsvCategoryPage = lazy(() => import("./pages/CeIsvCategoryPage"));
const BcIsvCategoryPage = lazy(() => import("./pages/BcIsvCategoryPage"));
const Upphandlingsguiden = lazy(() => import("./pages/Upphandlingsguiden"));
const PartnerGuidePage = lazy(() => import("./pages/PartnerGuidePage"));
const GuiderIndex = lazy(() => import("./pages/GuiderIndex"));
const KompetensOversikt = lazy(() => import("./pages/KompetensOversikt"));
const CompetenceGuidePage = lazy(() => import("./pages/CompetenceGuidePage"));
const RoleGuidance = lazy(() => import("./pages/RoleGuidance"));
const BusinessValuePage = lazy(() => import("./pages/BusinessValuePage"));
const BefintligKund = lazy(() => import("./pages/BefintligKund"));
const BytaPartner = lazy(() => import("./pages/BytaPartner"));
const KravspecCrmGuide = lazy(() => import("./pages/KravspecCrmGuide"));
const KravspecErpGuide = lazy(() => import("./pages/KravspecErpGuide"));
const SecondOpinion = lazy(() => import("./pages/SecondOpinion"));
const PartnersInSweden = lazy(() => import("./pages/PartnersInSweden"));
const OptimeraDynamics365 = lazy(() => import("./pages/OptimeraDynamics365"));
const Dynamics365VsSalesforce = lazy(() => import("./pages/Dynamics365VsSalesforce"));
const SupportForvaltning = lazy(() => import("./pages/SupportForvaltning"));
const BudgetPrognosPlanering = lazy(() => import("./pages/BudgetPrognosPlanering"));
const VadArDynamics365 = lazy(() => import("./pages/VadArDynamics365"));
const VideoLanding = lazy(() => import("./pages/VideoLanding"));
const VideoIndex = lazy(() => import("./pages/VideoIndex"));
const D365Inside = lazy(() => import("./pages/D365Inside"));
const Branscher = lazy(() => import("./pages/Branscher"));
const IndustryPage = lazy(() => import("./pages/IndustryPage"));
const IndustryPreviewRedirect = lazy(() => import("./pages/IndustryPreviewIndex"));
const DeepDiveArticle = lazy(() => import("./pages/DeepDiveArticle"));
const BlogArticle = lazy(() => import("./pages/BlogArticle"));
const KomIgang = lazy(() => import("./pages/KomIgang"));
const Behovsguide = lazy(() => import("./pages/Behovsguide"));
const Partnerprogram = lazy(() => import("./pages/Partnerprogram"));
const Affarsformedling = lazy(() => import("./pages/Affarsformedling"));
const IsvProgram = lazy(() => import("./pages/IsvProgram"));
const IsvProduct = lazy(() => import("./pages/IsvProduct"));
const IsvVendor = lazy(() => import("./pages/IsvVendor"));
const PartnerStats = lazy(() => import("./pages/PartnerStats"));
const PartnerPerformance = lazy(() => import("./pages/PartnerPerformance"));
const PartnerAgreement = lazy(() => import("./pages/PartnerAgreement"));
const SmartSearch = lazy(() => import("./pages/SmartSearch"));
const AskAi = lazy(() => import("./pages/AskAi"));
const Konto = lazy(() => import("./pages/Konto"));
const Beslutsmognadsindex = lazy(() => import("./pages/Beslutsmognadsindex"));
const BeslutsmognadDiagnostik = lazy(() => import("./pages/BeslutsmognadDiagnostik"));
const BeslutsmognadTack = lazy(() => import("./pages/BeslutsmognadTack"));
const TackNedladdning = lazy(() => import("./pages/TackNedladdning"));
const BeslutsmognadResultat = lazy(() => import("./pages/BeslutsmognadResultat"));
const OwnershipAndInterests = lazy(() => import("./pages/OwnershipAndInterests"));
const Friskrivning = lazy(() => import("./pages/Friskrivning"));
const Backlankar = lazy(() => import("./pages/Backlankar"));
const Priser = lazy(() => import("./pages/Priser"));
const Kostnad = lazy(() => import("./pages/Kostnad"));
const CrmCategoryGuide = lazy(() => import("./pages/CrmCategoryGuide"));
const ImplementationCalculator = lazy(() => import("./pages/ImplementationCalculator"));
const ComparePartners = lazy(() => import("./pages/ComparePartners"));
const Partnernytt = lazy(() => import("./pages/Partnernytt"));
const PartnerNewsDetail = lazy(() => import("./pages/PartnerNewsDetail"));
const Aktuellt = lazy(() => import("./pages/Aktuellt"));
const AktuelltArticle = lazy(() => import("./pages/AktuelltArticle"));
const IsvCompare = lazy(() => import("./pages/IsvCompare"));
const Webinars = lazy(() => import("./pages/Webinars"));
const WebinarDetail = lazy(() => import("./pages/WebinarDetail"));
const WebinarThanks = lazy(() => import("./pages/WebinarThanks"));
const WebinarCancel = lazy(() => import("./pages/WebinarCancel"));
const Miljonfragan = lazy(() => import("./pages/Miljonfragan"));
const MiljonfragaDetail = lazy(() => import("./pages/MiljonfragaDetail"));
const Tidsresan = lazy(() => import("./pages/Tidsresan"));
const TidsresanDel = lazy(() => import("./pages/TidsresanDel"));
const NewsletterTokenAction = lazy(() => import("./pages/NewsletterTokenAction"));
const IsvProfile = lazy(() => import("./pages/IsvProfile"));
const IsvOffer = lazy(() => import("./pages/IsvOffer"));
const AiChatBubble = lazy(() => import("@/components/AiChatBubble"));

const queryClient = new QueryClient();

// Simple loading fallback
const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center bg-background">
    <div className="animate-pulse text-muted-foreground">Laddar...</div>
  </div>
);

// Inner component to use hooks
/** Förhandsvisningen av Premiumprofil 2027 är införd; gamla länkar leder till den publicerade profilen. */

const AppShell = () => {
  const deferredReady = useDeferredLoad(4000);
  const { pathname } = useLocation();
  // Förhandsvisningar: sidan mäts inte och inga formulär skickas (prenumeration, förfrågan m.m.).
  const previewTraffic = isPreviewTraffic();
  // Mätskripten startas eller stoppas vid sidladdning. Går fliken mellan förhandsvisning och vanlig sida
  // laddas sidan därför om, så att vanliga sidor alltid mäts som vid ett vanligt besök.
  useEffect(() => {
    if (previewBoundaryCrossed()) window.location.reload();
  }, [pathname]);
  // Kampanjsidor mäts inte som vanliga besök, men deras beställningsformulär ska fungera.
  const blockForms = previewTraffic && !isCampaignPath(pathname);
  useEffect(() => {
    if (!blockForms) return;
    const preventSend = (event: Event) => {
      event.preventDefault();
      event.stopImmediatePropagation();
      window.alert("Förhandsvisning: inget skickas och ingen prenumeration skapas.");
    };
    document.addEventListener("submit", preventSend, true);
    return () => document.removeEventListener("submit", preventSend, true);
  }, [blockForms]);

  return (
    <>
      <ScrollToTop />
      <CleanAddress />
      {!previewTraffic && <SessionPagesRecorder />}
      <CopyAttribution />
      <PageStageMeta />
      <TrailingSlashRedirect />
      
      <ChunkErrorBoundary>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/forhandsvisning/startsida" element={<RedirectTo to="/" />} />
          <Route path="/crm" element={<CRM />} />
          <Route path="/businesscentral" element={<BusinessCentral />} />
          <Route path="/nav-till-business-central" element={<NavTillBusinessCentral />} />
          <Route path="/nav-till-business-central/resultat" element={<NavTillBusinessCentral />} />
          <Route path="/business-central" element={<RedirectTo to="/businesscentral" />} />
          <Route path="/businesscentral/matchningstest" element={<BcMatchningstest />} />
          <Route path="/businesscentral/matchningstest/resultat" element={<BcMatchningstest />} />
          <Route path="/underlag" element={<Underlag />} />
          <Route path="/plan" element={<Navigate to="/underlag/" replace />} />
          <Route path="/min-plan" element={<Navigate to="/underlag/" replace />} />
          <Route path="/crm/matchningstest" element={<CrmUnderlagTest />} />
          <Route path="/crm/matchningstest/resultat" element={<CrmUnderlagTest />} />
          <Route path="/business-central/matchningstest" element={<RedirectTo to="/businesscentral/matchningstest" />} />
          <Route path="/businesscentral/roi-kalkylator" element={<BcRoiCalculator />} />
          <Route path="/business-central/roi-kalkylator" element={<RedirectTo to="/businesscentral/roi-kalkylator" />} />
          <Route path="/d365sales/roi-kalkylator" element={<SalesRoiCalculator />} />
          <Route path="/finance-supply-chain/roi-kalkylator" element={<ProductRoiPage productKey="finance-scm" />} />
          <Route path="/finance-supply-chain-management/roi-kalkylator" element={<RedirectTo to="/finance-supply-chain/roi-kalkylator" />} />
          <Route path="/d365customerservice/roi-kalkylator" element={<ProductRoiPage productKey="customer-service" />} />
          <Route path="/d365marketing/roi-kalkylator" element={<ProductRoiPage productKey="customer-insights" />} />
          <Route path="/d365contactcenter/roi-kalkylator" element={<ProductRoiPage productKey="contact-center" />} />
          <Route path="/d365fieldservice/roi-kalkylator" element={<ProductRoiPage productKey="field-service" />} />
          <Route path="/jamfor" element={<ErpComparisonsHub />} />
          <Route path="/jamfor/dynamics-365-vs-salesforce" element={<Dynamics365VsSalesforce />} />
          <Route path="/jamfor/:slug" element={<ErpComparisonPage />} />
          <Route path="/finance-supply-chain" element={<FinanceSupplyChain />} />
          <Route path="/finance-supply-chain-management/matchningstest" element={<FscmMatchningstest />} />
          <Route path="/finance-supply-chain-management/matchningstest/resultat" element={<FscmMatchningstest />} />
          <Route path="/finance-supply-chain/matchningstest" element={<RedirectTo to="/finance-supply-chain-management/matchningstest" />} />
          <Route path="/d365sales/matchningstest" element={<CrmMatchningstest productKey="sales" />} />
          <Route path="/d365sales/matchningstest/resultat" element={<CrmMatchningstestResultat productKey="sales" />} />
          <Route path="/d365customerservice/matchningstest" element={<CrmMatchningstest productKey="customer-service" />} />
          <Route path="/d365customerservice/matchningstest/resultat" element={<CrmMatchningstestResultat productKey="customer-service" />} />
          <Route path="/d365marketing/matchningstest" element={<CrmMatchningstest productKey="marketing" />} />
          <Route path="/d365marketing/matchningstest/resultat" element={<CrmMatchningstestResultat productKey="marketing" />} />
          <Route path="/d365fieldservice/matchningstest" element={<CrmMatchningstest productKey="field-service" />} />
          <Route path="/d365fieldservice/matchningstest/resultat" element={<CrmMatchningstestResultat productKey="field-service" />} />
          <Route path="/d365contactcenter/matchningstest" element={<CrmMatchningstest productKey="contact-center" />} />
          <Route path="/d365contactcenter/matchningstest/resultat" element={<CrmMatchningstestResultat productKey="contact-center" />} />
          <Route path="/erp" element={<RedirectTo to="/affarssystem/" />} />
          <Route path="/d365projectoperations" element={<D365ProjectOperations />} />
          <Route path="/d365commerce" element={<D365Commerce />} />
          <Route path="/d365humanresources" element={<D365HumanResources />} />
          <Route path="/affarssystem" element={<ERPOverview />} />
          <Route path="/affarssystem/partners" element={<RedirectTo to="/business-central-partners-sverige/" />} />
          <Route path="/copilot" element={<Copilot />} />
          <Route path="/agents" element={<Agents />} />
          <Route path="/aioversikt" element={<AIOverview />} />
          <Route path="/ai" element={<AiHub />} />
          <Route path="/ai/exempel" element={<AiExempel />} />
          <Route path="/ai/exempel/bc-agent-repetitiv" element={<RedirectTo to="/ai/exempel/bc-sales-order-agent/" />} />
          <Route path="/ai/exempel/finance-hitta-ekonomisk-information" element={<RedirectTo to="/ai/exempel/finance-fraga-data/" />} />
          <Route path="/ai/exempel/fscm-forsta-affarsdata" element={<RedirectTo to="/ai/exempel/" />} />
          <Route path="/ai/exempel/fscm-analysera-data" element={<RedirectTo to="/ai/exempel/scm-efterfragan/" />} />
          <Route path="/ai/exempel/:slug" element={<AiExempelDetalj />} />
          <Route path="/ai-oversikt" element={<RedirectTo to="/aioversikt" />} />
          <Route path="/ai-readiness" element={<AIReadiness />} />
          <Route path="/ai-readiness/resultat" element={<AIReadiness />} />
          <Route path="/qa" element={<QA />} />
          <Route path="/kunskapscenter/fragor-och-svar" element={<RedirectTo to="/qa/" />} />
          <Route path="/kontakt" element={<ContactUs />} />
          <Route path="/om-thomas-laine" element={<OmThomasLaine />} />
          <Route path="/om-michael-uhman" element={<OmMichaelUhman />} />
          
          <Route path="/valjdynamics365partner" element={<ValjPartner />} />
          <Route path="/guider" element={<GuiderIndex />} />
          <Route path="/kompetens" element={<KompetensOversikt />} />
          <Route path="/kompetens/:slug" element={<CompetenceGuidePage />} />
          <Route path="/roller" element={<RoleGuidance />} />
          <Route path="/verksamhetsvardering" element={<BusinessValuePage />} />
          <Route path="/befintlig-kund" element={<BefintligKund />} />
          <Route path="/befintlig-kund/paborjad" element={<BefintligKund />} />
          <Route path="/befintlig-kund/resultat" element={<BefintligKund />} />
          <Route path="/guider/byta-dynamics-partner" element={<BytaPartner />} />
          <Route path="/guider/kravspecifikation-crm" element={<KravspecCrmGuide />} />
          <Route path="/guider/kravspecifikation-affarssystem" element={<KravspecErpGuide />} />
          <Route path="/second-opinion" element={<SecondOpinion />} />
          <Route path="/dynamics-365-partners-in-sweden" element={<PartnersInSweden />} />
          <Route path="/guider/optimera-dynamics-365" element={<OptimeraDynamics365 />} />
          <Route path="/dynamicskonsult" element={<RedirectTo to="/valjdynamics365partner/" />} />
          <Route path="/dynamicskonsult/" element={<RedirectTo to="/valjdynamics365partner/" />} />
          <Route path="/guider/dynamics-365-support-forvaltning" element={<SupportForvaltning />} />
          <Route path="/guider/budget-prognos-planering-dynamics-365" element={<BudgetPrognosPlanering />} />
          <Route path="/vad-ar-dynamics-365" element={<VadArDynamics365 />} />
          <Route path="/byta-partner" element={<Navigate to="/guider/byta-dynamics-partner/" replace />} />
          <Route path="/guider/valja-dynamics-365-partner" element={<PartnerGuidePage guideKey="hub" />} />
          <Route path="/guider/valja-business-central-partner" element={<PartnerGuidePage guideKey="bc" />} />
          <Route path="/guider/valja-finance-supply-chain-partner" element={<PartnerGuidePage guideKey="fscm" />} />
          <Route path="/guider/valja-dynamics-365-sales-partner" element={<PartnerGuidePage guideKey="sales" />} />
          <Route path="/guider/valja-customer-service-field-service-partner" element={<PartnerGuidePage guideKey="service" />} />
          <Route path="/erp-koparguiden-2026" element={<BuyerGuide2026 variant="erp" />} />
          <Route path="/crm-koparguiden-2026" element={<BuyerGuide2026 variant="crm" />} />
          <Route path="/kortlista" element={<Shortlist />} />
          <Route path="/shortlist" element={<RedirectTo to="/kortlista/" />} />
          <Route path="/forfragan" element={<Forfragan />} />
          <Route path="/forfragan/tack" element={<InquiryThanks />} />
          <Route path="/tack/:kind" element={<ThanksPage />} />
          <Route path="/bekrafta-resultat" element={<BekraftaResultat />} />
          <Route path="/bekrafta-forfragan" element={<BekraftaForfragan />} />
          <Route path="/forfragan/svar/:token" element={<InquiryResponse mode="buyer" />} />
          <Route path="/partnersvar/:token" element={<InquiryResponse mode="partner" />} />
          <Route path="/valj-partner" element={<RedirectTo to="/valjdynamics365partner" />} />

          <Route path="/valj-partner/*" element={<RedirectTo to="/valjdynamics365partner" />} />
          <Route path="/valjpartner" element={<RedirectTo to="/valjdynamics365partner" />} />
          <Route path="/partners" element={<RedirectTo to="/alla-d365-partners" />} />
          <Route path="/partners/:slug" element={<RedirectTo to="/alla-d365-partners" />} />
          <Route path="/partner-news" element={<RedirectTo to="/partnernytt" />} />
          <Route path="/knowledge" element={<RedirectTo to="/kunskapscenter" />} />
          <Route path="/kravspecifikation-erp" element={<RedirectTo to="/kravspecifikation" />} />
          <Route path="/alla-d365-partners" element={<AllD365Partners />} />
          <Route path="/partners-per-bransch" element={<PartnersPerBransch />} />
          <Route path="/partners-sitemap" element={<PartnersSitemap />} />
          <Route path="/business-central-partners-sverige" element={<ProductPartnersSverige configSlug="business-central-partners-sverige" />} />
          <Route path="/finance-supply-chain-partners-sverige" element={<ProductPartnersSverige configSlug="finance-supply-chain-partners-sverige" />} />
          <Route path="/dynamics-365-crm-partners-sverige" element={<ProductPartnersSverige configSlug="dynamics-365-crm-partners-sverige" />} />
          <Route path="/dynamics-365-sales-partners-sverige" element={<RedirectTo to="/dynamics-365-crm-partners-sverige/" />} />
          <Route path="/dynamics-365-marketing-partners-sverige" element={<RedirectTo to="/dynamics-365-crm-partners-sverige/" />} />
          <Route path="/dynamics-365-customer-service-partners-sverige" element={<RedirectTo to="/dynamics-365-crm-partners-sverige/" />} />
          <Route path="/dynamics-365-field-service-partners-sverige" element={<RedirectTo to="/dynamics-365-crm-partners-sverige/" />} />
          <Route path="/dynamics-365-contact-center-partners-sverige" element={<RedirectTo to="/dynamics-365-crm-partners-sverige/" />} />
          <Route path="/dynamics-365-ai-copilot-partners-sverige" element={<ProductPartnersSverige configSlug="dynamics-365-ai-copilot-partners-sverige" />} />
          <Route path="/rapporter/dynamics-365-partnersverige-2026" element={<PartnerMarketReport2026 />} />
          <Route path="/dataskydd" element={<PrivacyPolicy />} />
          <Route path="/ERPbehovsanalys" element={<NeedsAnalysis />} />
          <Route path="/ERPbehovsanalys/paborjad" element={<NeedsAnalysis />} />
          <Route path="/ERPbehovsanalys/resultat" element={<NeedsAnalysis />} />
          <Route path="/behovsanalys" element={<RedirectTo to="/ERPbehovsanalys" />} />
          <Route path="/kom-igang" element={<Behovsguide />} />
          <Route path="/behovsguide" element={<RedirectTo to="/kom-igang/" />} />
          <Route path="/behovsguiden" element={<RedirectTo to="/kom-igang/" />} />
          <Route path="/kom-igang/resultat" element={<Behovsguide />} />
          <Route path="/kom-igang/paborjad" element={<Behovsguide />} />
          <Route path="/kom-igang/systemval" element={<RedirectTo to="/kom-igang/" />} />
          <Route path="/kom-igang/snabbguide" element={<KomIgang />} />
          <Route path="/kom-igang/snabbguide/resultat" element={<KomIgang />} />
          <Route path="/partnerprogram" element={<Partnerprogram />} />
          <Route path="/partnerprogram/affarsformedling" element={<Affarsformedling />} />
          <Route path="/isvprogram" element={<IsvProgram />} />
          <Route path="/isv-program" element={<RedirectTo to="/isvprogram/" />} />
          <Route path="/isv/produkt/:id" element={<IsvProduct />} />
          <Route path="/isv/leverantor/:slug" element={<IsvVendor />} />
          
          <Route path="/CRMbehovsanalys" element={<SalesMarketingNeedsAnalysis />} />
          <Route path="/CRMbehovsanalys/paborjad" element={<SalesMarketingNeedsAnalysis />} />
          
          <Route path="/CRMbehovsanalys/resultat" element={<SalesMarketingNeedsAnalysis />} />
          <Route path="/salj-marknad-behovsanalys" element={<RedirectTo to="/CRMbehovsanalys" />} />
          <Route path="/kundservice-behovsanalys" element={<CustomerServiceNeedsAnalysis />} />
          <Route path="/kundservice-behovsanalys/paborjad" element={<CustomerServiceNeedsAnalysis />} />
          <Route path="/kundservice-behovsanalys/resultat" element={<CustomerServiceNeedsAnalysis />} />
          <Route path="/branschlosningar" element={<RedirectTo to="/branscher" />} />
          <Route path="/branschlosningar/*" element={<RedirectTo to="/branscher" />} />
          <Route path="/branscher" element={<Branscher />} />
          <Route path="/branscher/:slug" element={<IndustryPage />} />
          <Route path="/forhandsvisning/bransch-livsmedel" element={<RedirectTo to="/branscher/livsmedel-processindustri/" />} />
          <Route path="/forhandsvisning/branscher" element={<RedirectTo to="/branscher/" />} />
          <Route path="/forhandsvisning/bransch/:slug" element={<IndustryPreviewRedirect />} />
          <Route path="/d365sales" element={<D365Sales />} />
          <Route path="/d365-sales" element={<RedirectTo to="/d365sales" />} />
          <Route path="/d365marketing" element={<D365Marketing />} />
          <Route path="/d365-marketing" element={<RedirectTo to="/d365marketing" />} />
          <Route path="/d365customerservice" element={<D365CustomerService />} />
          <Route path="/d365-customer-service" element={<RedirectTo to="/d365customerservice" />} />
          <Route path="/d365fieldservice" element={<D365FieldService />} />
          <Route path="/d365-field-service" element={<RedirectTo to="/d365fieldservice" />} />
          <Route path="/d365contactcenter" element={<D365ContactCenter />} />
          <Route path="/d365-contact-center" element={<RedirectTo to="/d365contactcenter" />} />
          <Route path="/customer-service" element={<RedirectTo to="/d365customerservice" />} />
          <Route path="/field-service" element={<RedirectTo to="/d365fieldservice" />} />
          <Route path="/customer-insights" element={<RedirectTo to="/d365marketing" />} />
          <Route path="/ai-mognadsanalys" element={<RedirectTo to="/ai-readiness" />} />
          <Route path="/ai-mognad" element={<RedirectTo to="/ai-readiness" />} />
          <Route path="/dynamics365-sales" element={<RedirectTo to="/d365sales" />} />
          <Route path="/dynamics365-customer-service" element={<RedirectTo to="/d365customerservice" />} />
          <Route path="/dynamics365-customer-insights" element={<RedirectTo to="/d365marketing" />} />
          <Route path="/dynamics365-contact-center" element={<RedirectTo to="/d365contactcenter" />} />
          <Route path="/dynamics365-field-service" element={<RedirectTo to="/d365fieldservice" />} />
          <Route path="/kravspecifikation-customer-service" element={<RedirectTo to="/kravspecifikation-kundservice" />} />
          <Route path="/partner/goodfellows" element={<RedirectTo to="/partner/modia/" />} />
          <Route path="/partner/goodfellows/*" element={<RedirectTo to="/partner/modia/" />} />
          {PARTNER_SLUG_RENAMES.flatMap((r) => ["/partner/", "/basic/"].flatMap((b) => [
            <Route key={b + r.from} path={b + r.from} element={<RedirectTo to={partnerSlugTarget(r)} />} />,
            <Route key={b + r.from + "*"} path={b + r.from + "/*"} element={<RedirectTo to={partnerSlugTarget(r)} />} />,
          ]))}
          {/* Aktuellt 2027 är infört på /aktuellt/; förhandsvisningens adress leder dit. */}
          <Route path="/forhandsvisning/aktuellt" element={<RedirectTo to="/aktuellt/" />} />
          <Route path="/forhandsvisning/partner-design-system" element={<PartnerDesignSystemPreview />} />
          <Route path="/forhandsvisning/isv-design" element={<IsvDesignPreview />} />
          <Route path="/forhandsvisning/min-d365-plan" element={<MinPlanPreview />} />
          {/* Tidsresans nya översikt är införd på /tidsresan/; förhandsvisningens adress leder dit. */}
          <Route path="/forhandsvisning/tidsresan" element={<RedirectTo to="/tidsresan/" />} />
          <Route path="/forhandsvisning/premiumprofil" element={<PremiumBrandPreview />} />
          <Route path="/forhandsvisning/premiumprofil/:slug" element={<PremiumBrandPreview />} />
          <Route path="/partner/:slug" element={<PartnerProfile />} />
          <Route path="/partner/:slug/fordjupning" element={<PartnerExtendedContent />} />
          <Route path="/partner/:slug/fordjupning/" element={<PartnerExtendedContent />} />
          <Route path="/partner/:slug/:productSlug" element={<PartnerProfile />} />
          <Route path="/kunskapscenter/d365fieldservice/remote-assist-och-mixed-reality/" element={<RedirectTo to="/d365fieldservice/" />} />
          <Route path="/basic/dynamicskonsult" element={<RedirectTo to="/valjdynamics365partner/" />} />
          <Route path="/basic/dynamicskonsult/" element={<RedirectTo to="/valjdynamics365partner/" />} />
          <Route path="/basic/:slug" element={<PartnerBasicProfile />} />
          <Route path="/basic/:slug/" element={<PartnerBasicProfile />} />
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/exporter" element={<AdminExporter />} />
          <Route path="/admin/kopare" element={<AdminKopare />} />
          <Route path="/admin/stadier" element={<AdminStadier />} />
          <Route path="/redaktion" element={<Redaktion />} />
          <Route path="/redaktion/" element={<Redaktion />} />
          <Route path="/redaktion/nyhetsbrev" element={<Redaktion />} />
          <Route path="/redaktion/export" element={<Redaktion />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/admin/mcp-test" element={<AdminMcpTest />} />
          <Route path="/admin/relevans-test" element={<AdminRelevanceTest />} />
          <Route path="/partner-admin" element={<RedirectTo to="/admin" />} />
          <Route path="/lead-admin" element={<RedirectTo to="/admin" />} />
          <Route path="/partner-update/:token" element={<PartnerUpdate />} />
          {/* Redirects for old/legacy URLs (44 st 404 i GSC) */}
          <Route path="/kontakta-oss" element={<RedirectTo to="/kontakt/" />} />
          <Route path="/affarssystem-bygg-installation" element={<RedirectTo to="/artiklar/affarssystem-bygg-installation/" />} />
          <Route path="/om-oss" element={<OmOss />} />
          <Route path="/om-oss/" element={<OmOss />} />
          <Route path="/våra-tjänster" element={<RedirectTo to="/" />} />
          <Route path="/vara-tjanster" element={<RedirectTo to="/" />} />
          <Route path="/nyheter" element={<RedirectTo to="/events/" />} />
          <Route path="/nyheter/f/*" element={<RedirectTo to="/events/" />} />
          <Route path="/start/f/*" element={<RedirectTo to="/events/" />} />
          <Route path="/f/*" element={<RedirectTo to="/events/" />} />
          <Route path="/dynamics-365-introduktion" element={<RedirectTo to="/" />} />
          <Route path="/dynamics-365-demos" element={<RedirectTo to="/" />} />
          <Route path="/partner" element={<RedirectTo to="/valjdynamics365partner/" />} />
          <Route path="/konfigurator" element={<RedirectTo to="/" />} />
          <Route path="/sekretesspolicy" element={<RedirectTo to="/dataskydd/" />} />
          <Route path="/start" element={<RedirectTo to="/" />} />
          <Route path="/evenemang" element={<RedirectTo to="/events/" />} />
          <Route path="/dynamics-365-customer-engagement-crm" element={<RedirectTo to="/crm/" />} />
          <Route path="/dynamics-365-erp-business-central" element={<RedirectTo to="/businesscentral/" />} />
          <Route path="/projektpaket" element={<RedirectTo to="/" />} />
          <Route path="/fraga" element={<SmartSearch />} />
          <Route path="/AI-sok" element={<RedirectTo to="/fraga" />} />
          <Route path="/AIsok" element={<RedirectTo to="/fraga" />} />
          <Route path="/sok" element={<RedirectTo to="/fraga" />} />
          <Route path="/fraga-ai" element={<AskAi />} />
          <Route path="/konto" element={<Konto />} />
          <Route path="/search" element={<RedirectTo to="/fraga" />} />
          <Route path="/våratjänster" element={<RedirectTo to="/" />} />
          <Route path="/kunskapscenter" element={<Kunskapscenter />} />
          <Route path="/priser" element={<Priser />} />
          <Route path="/kostnad" element={<Kostnad />} />
          <Route path="/kostnad/resultat" element={<Kostnad />} />
          <Route path="/implementationskalkylator" element={<ImplementationCalculator />} />
          <Route path="/businesscentral/kostnad" element={<RedirectTo to="/kostnad" />} />
          <Route path="/kostnadskalkylator" element={<RedirectTo to="/implementationskalkylator" />} />
          <Route path="/kunskapscenter/upphandlingsresan" element={<Navigate to="/upphandlingsguiden/" replace />} />
          <Route path="/upphandlingsguiden" element={<Upphandlingsguiden />} />
          <Route path="/kundservicesystem" element={<CrmCategoryGuide guide="kundservicesystem" />} />
          <Route path="/faltservicesystem" element={<CrmCategoryGuide guide="faltservicesystem" />} />

          <Route path="/kunskapscenter/videor" element={<VideoIndex />} />
          <Route path="/d365-inside" element={<D365Inside />} />
          <Route path="/kunskapscenter/video/:slug" element={<VideoLanding />} />
          {/* Topical hubs – explicit slugs (registered before the generic 2-segment article route) */}
          <Route path="/kunskapscenter/business-central" element={<KunskapscenterHub slug="business-central" />} />
          <Route path="/kunskapscenter/business-central-tillagg" element={<KunskapscenterHub slug="business-central-tillagg" />} />
          <Route path="/kunskapscenter/business-central-tillagg/katalog" element={<RedirectTo to="/tillagg/business-central/" />} />
          <Route path="/tillagg" element={<D365TillaggKatalog />} />
          <Route path="/tillagg/:system" element={<D365TillaggKatalog />} />
          <Route path="/kunskapscenter/dynamics-365-tillagg" element={<RedirectTo to="/tillagg/" />} />
          <Route path="/customer-engagement/tillagg" element={<RedirectTo to="/tillagg/?ce=Sales" />} />
          <Route path="/customer-engagement/tillagg/:kategori" element={<CeIsvCategoryPage />} />
          <Route path="/business-central/tillagg" element={<RedirectTo to="/tillagg/business-central/" />} />
          <Route path="/business-central/tillagg/:kategori" element={<BcIsvCategoryPage />} />

          <Route path="/kunskapscenter/finance-supply-chain" element={<KunskapscenterHub slug="finance-supply-chain" />} />
          <Route path="/kunskapscenter/sales" element={<KunskapscenterHub slug="sales" />} />
          <Route path="/kunskapscenter/customer-service" element={<KunskapscenterHub slug="customer-service" />} />
          <Route path="/kunskapscenter/copilot" element={<KunskapscenterHub slug="copilot" />} />
          <Route path="/kunskapscenter/upphandling" element={<Navigate to="/upphandlingsguiden/" replace />} />
          <Route path="/kunskapscenter/partners" element={<KunskapscenterHub slug="partners" />} />
          <Route path="/bc-ap-automation" element={<RedirectTo to="/kunskapscenter/business-central/tillagg-fakturahantering/" />} />
          <Route path="/bc-svensk-lokalisering" element={<RedirectTo to="/kunskapscenter/business-central/tillagg-svensk-lokalisering/" />} />
          <Route path="/bc-ehandel" element={<RedirectTo to="/kunskapscenter/business-central/tillagg-ehandel/" />} />
          <Route path="/bc-retail-pos" element={<RedirectTo to="/kunskapscenter/business-central/tillagg-retail-pos/" />} />
          <Route path="/bc-branschlosningar" element={<RedirectTo to="/kunskapscenter/business-central/tillagg-branschpaket/" />} />
          <Route path="/business-central-tillagg" element={<RedirectTo to="/kunskapscenter/business-central-tillagg/" />} />
          <Route path="/kunskapscenter/:productSlug/:articleSlug" element={<DeepDiveArticle />} />
          <Route path="/artiklar/:slug" element={<BlogArticle />} />
          <Route path="/webinar" element={<Webinars />} />
          <Route path="/webinar/avanmal" element={<WebinarCancel />} />
          <Route path="/webinar/:slug" element={<WebinarDetail />} />
          <Route path="/tack/webinar/:slug" element={<WebinarThanks />} />
          <Route path="/miljonfragan" element={<Miljonfragan />} />
          <Route path="/miljonfragan/:slug" element={<MiljonfragaDetail />} />
          <Route path="/tidsresan" element={<Tidsresan />} />
          <Route path="/tidsresan/:slug" element={<TidsresanDel />} />
          <Route path="/nyhetsbrev/bekrafta" element={<NewsletterTokenAction mode="confirm" />} />
          <Route path="/nyhetsbrev/avregistrera" element={<NewsletterTokenAction mode="unsubscribe" />} />
          <Route path="/events" element={<Events />} />
          <Route path="/kravspecifikation" element={<RequirementsSpec />} />
          <Route path="/kravspecifikation/paborjad" element={<RequirementsSpec />} />
          <Route path="/kravspecifikation/resultat" element={<RequirementsSpec />} />
          <Route path="/kravspecifikation-sales" element={<RequirementsSpecSales />} />
          <Route path="/kravspecifikation-sales/paborjad" element={<RequirementsSpecSales />} />
          <Route path="/kravspecifikation-sales/resultat" element={<RequirementsSpecSales />} />
          <Route path="/kravspecifikation-marketing" element={<RequirementsSpecMarketing />} />
          <Route path="/kravspecifikation-marketing/paborjad" element={<RequirementsSpecMarketing />} />
          <Route path="/kravspecifikation-marketing/resultat" element={<RequirementsSpecMarketing />} />
          <Route path="/kravspecifikation-kundservice" element={<RequirementsSpecCustomerService />} />
          <Route path="/kravspecifikation-kundservice/paborjad" element={<RequirementsSpecCustomerService />} />
          <Route path="/kravspecifikation-kundservice/resultat" element={<RequirementsSpecCustomerService />} />
          <Route path="/events/:eventId" element={<EventDetail />} />
          <Route path="/partner-events/:token" element={<PartnerEvents />} />
          {/* Hidden partner pages – not in nav, not in sitemap, noindex */}
          <Route path="/partnerstatistik" element={<PartnerStats />} />
          <Route path="/partner-statistik" element={<PartnerStats />} />
          <Route path="/partner-performance/:token" element={<PartnerPerformance />} />
          <Route path="/avtalssida" element={<PartnerAgreement />} />
          <Route path="/partner-avtal" element={<PartnerAgreement />} />
          {/* Beslutsmognad – editorial publication (kortad från /beslutsmognadsindex) */}
          <Route path="/beslutsmognad" element={<Beslutsmognadsindex />} />
          <Route path="/beslutsmognad/diagnostik" element={<BeslutsmognadDiagnostik />} />
          <Route path="/beslutsmognad/tack" element={<BeslutsmognadTack />} />
          <Route path="/beslutsmognad/resultat" element={<BeslutsmognadResultat />} />
          <Route path="/tack-nedladdning" element={<TackNedladdning />} />
          <Route path="/hamtat/:slug" element={<TackNedladdning />} />
          <Route path="/beslutsmognadsindex" element={<RedirectTo to="/beslutsmognad" />} />
          <Route path="/beslutsmognadsindex/diagnostik" element={<RedirectTo to="/beslutsmognad/diagnostik" />} />
          <Route path="/beslutsmognadsindex/tack" element={<RedirectTo to="/beslutsmognad/tack" />} />
          {/* Ägande- och intresseredovisning – transparenssida */}
          <Route path="/agande-och-intressen" element={<OwnershipAndInterests />} />
          <Route path="/friskrivning" element={<Friskrivning />} />
          <Route path="/lankar-till-d365" element={<Backlankar />} />
          <Route path="/jamfor-partners" element={<ComparePartners />} />
          <Route path="/compare/:slug" element={<IsvCompare />} />
          <Route path="/isv-profil/:token" element={<IsvProfile />} />
          <Route path="/isv-erbjudande/:vendorSlug" element={<IsvOffer />} />
          <Route path="/isv-erbjudande/:vendorSlug/:token" element={<IsvOffer />} />
          <Route path="/partnernytt" element={<Partnernytt />} />
          <Route path="/partnernytt/artikel/:id" element={<PartnerNewsDetail />} />
          {/* Återställning: byt till <Aktuellt /> (Aktuellt.tsx, den tidigare översikten). */}
          <Route path="/aktuellt" element={<Aktuellt2027 />} />
          {AKTUELLT_SLUG_RENAMES.map((r) => (
            <Route key={"aktuellt-" + r.from} path={"/aktuellt/" + r.from} element={<RedirectTo to={aktuelltSlugTarget(r)} />} />
          ))}
          <Route path="/aktuellt/:slug" element={<AktuelltArticle />} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
      </ChunkErrorBoundary>
      
      {/* Deferred non-critical components – loaded after page is idle */}
      {deferredReady && !previewTraffic && (
        <ChunkErrorBoundary fallback={null}>
        <Suspense fallback={null}>
          <CookieBanner />
          <SnitcherTracking />
          <PostHogTracking />
          <VisitorTracking />
          <AiChatBubble />
          <ExitIntentOffer />
        </Suspense>
        </ChunkErrorBoundary>
      )}
    </>
  );
};

const App = () => (
  <ThemeProvider attribute="class" defaultTheme="light" forcedTheme="light" enableSystem={false} storageKey="d365-theme-v2">
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <ChunkErrorBoundary fallback={null}>
      <Suspense fallback={null}>
        <Toaster />
        <Sonner />
      </Suspense>
      </ChunkErrorBoundary>
      <BrowserRouter>
        <ContentInviteProvider>
        <PartnerCompareProvider>
          <ShortlistProvider>
            <InquiryProvider>
              <AppShell />
              <PartnerCompareBar />
            </InquiryProvider>
          </ShortlistProvider>
        </PartnerCompareProvider>
        </ContentInviteProvider>

      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
  </ThemeProvider>
);

export default App;
