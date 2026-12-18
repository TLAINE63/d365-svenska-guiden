import { ISV_CATALOG_SCOPES } from '@/lib/isvCatalogPaths';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router';
import Partnerprogram from './pages/Partnerprogram';
import Affarsformedling from './pages/Affarsformedling';
import IsvProgram from './pages/IsvProgram';
import Webinars from './pages/Webinars';
import WebinarDetail from './pages/WebinarDetail';
import WebinarThanks from './pages/WebinarThanks';
import WebinarCancel from './pages/WebinarCancel';
import Miljonfragan from './pages/Miljonfragan';
import MiljonfragaDetail from './pages/MiljonfragaDetail';
import Tidsresan from './pages/Tidsresan';
import TidsresanDel from './pages/TidsresanDel';
import { isSeriesPublic, publishedParts } from './lib/tidsresan';
import { TIDSRESAN_OVERVIEW } from './data/tidsresanOverview';
import { MF_PUBLIC_SELECT, type PublicMiljonfraga } from './lib/miljonfragan';
import NewsletterTokenAction from './pages/NewsletterTokenAction';
import { ContentInviteProvider } from './components/ContentInviteProvider';
import type { ContentInviteData } from './lib/contentInvite';
import { WEBINAR_PUBLIC_SELECT, type PublicWebinar } from './lib/webinars';
import IsvProduct from './pages/IsvProduct';
import IsvVendor from './pages/IsvVendor';
import isvSnapshot from './data/isvPublicSnapshot.json';
import PartnerBasicProfile from './pages/PartnerBasicProfile';
import { normalizeBasicPartnerRow, type BasicPartner } from './hooks/useBasicPartners';

/** Filled by getDynamicRoutes() before prerendering so /basic/:slug renders real HTML. */
const BASIC_PARTNERS_BY_SLUG: Record<string, BasicPartner> = {};
const EVENTS_BY_ID: Record<string, PartnerEvent> = {};
const PARTNER_NEWS_BY_ID: Record<string, PartnerNewsItem> = {};
const AKTUELLT_BY_SLUG: Record<string, AktuelltArticleData> = {};
const EDITOR_ARTICLES_BY_SLUG: Record<string, EditorArticleRow> = {};
const WEBINARS_BY_SLUG: Record<string, PublicWebinar> = {};
/** Publicerade Miljonfrågor, nyast först; fylls av getDynamicRoutes(). */
const MILJONFRAGOR: PublicMiljonfraga[] = [];
const CONTENT_INVITES: ContentInviteData = { webinars: [], articles: [] };
import { Routes, Route, Navigate } from 'react-router-dom';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { HelmetProvider } from 'react-helmet-async';
import PageStageMeta from '@/components/PageStageMeta';
import { TooltipProvider } from '@/components/ui/tooltip';

// Direct page imports (no lazy loading for SSR)
import Index from './pages/Index';
import CRM from './pages/CRM';
import BusinessCentral from './pages/BusinessCentral';
import NavTillBusinessCentral from './pages/NavTillBusinessCentral';
import FinanceSupplyChain from './pages/FinanceSupplyChain';
import ERPOverview from './pages/ERPOverview';

import Copilot from './pages/Copilot';
import Agents from './pages/Agents';
import AIOverview from './pages/AIOverview';
import AiHub from './pages/AiHub';
import AiExempel from './pages/AiExempel';
import AiExempelDetalj from './pages/AiExempelDetalj';
import { AI_EXAMPLES } from './data/aiExamples';
import AIReadiness from './pages/AIReadiness';
import ContactUs from './pages/ContactUs';
import Forfragan from './pages/Forfragan';
import ValjPartner from './pages/ValjPartner';
import BuyerGuide2026 from './pages/BuyerGuide2026';
import PartnerGuidePage from './pages/PartnerGuidePage';
import GuiderIndex from './pages/GuiderIndex';
import KompetensOversikt from './pages/KompetensOversikt';
import CompetenceGuidePage from './pages/CompetenceGuidePage';
import { COMPETENCE_GUIDES } from './data/competenceGuides';

import PrivacyPolicy from './pages/PrivacyPolicy';
import NeedsAnalysis from './pages/NeedsAnalysis';
import SalesMarketingNeedsAnalysis from './pages/SalesMarketingNeedsAnalysis';
import CustomerServiceNeedsAnalysis from './pages/CustomerServiceNeedsAnalysis';
import KomIgang from './pages/KomIgang';
import Behovsguide from './pages/Behovsguide';
import Branschlosningar from './pages/Branschlosningar';
import Branscher from './pages/Branscher';
import IndustryPage from './pages/IndustryPage';
import { STANDARD_INDUSTRIES } from './data/standardIndustries';
import D365Sales from './pages/D365Sales';
import D365Marketing from './pages/D365Marketing';
import D365CustomerService from './pages/D365CustomerService';
import D365FieldService from './pages/D365FieldService';
import D365ContactCenter from './pages/D365ContactCenter';
import D365ProjectOperations from './pages/D365ProjectOperations';
import D365Commerce from './pages/D365Commerce';
import D365HumanResources from './pages/D365HumanResources';
import Events from './pages/Events';
import EventDetail from './pages/EventDetail';
import QA from './pages/QA';
import PartnerProfile from './pages/PartnerProfile';
import Kunskapscenter from './pages/Kunskapscenter';
import KunskapscenterHub from './pages/KunskapscenterHub';
import { KNOWLEDGE_HUBS } from './data/knowledgeHubs';
import RequirementsSpec from './pages/RequirementsSpec';
import RequirementsSpecSales from './pages/RequirementsSpecSales';
import RequirementsSpecMarketing from './pages/RequirementsSpecMarketing';
import RequirementsSpecCustomerService from './pages/RequirementsSpecCustomerService';
import DeepDiveArticle from './pages/DeepDiveArticle';
import BlogArticle from './pages/BlogArticle';
import SmartSearch from './pages/SmartSearch';
import ProductPartnersSverige from './pages/ProductPartnersSverige';
import PartnerMarketReport2026 from './pages/PartnerMarketReport2026';
import PartnersSitemap from './pages/PartnersSitemap';
import AllD365Partners from './pages/AllD365Partners';
import PartnersPerBransch from './pages/PartnersPerBransch';
import OmThomasLaine from './pages/OmThomasLaine';
import OmMichaelUhman from './pages/OmMichaelUhman';
import OwnershipAndInterests from './pages/OwnershipAndInterests';
import Priser from './pages/Priser';
import Kostnad from './pages/Kostnad';
import BefintligKund from './pages/BefintligKund';
import BytaPartner from './pages/BytaPartner';
import KravspecCrmGuide from './pages/KravspecCrmGuide';
import KravspecErpGuide from './pages/KravspecErpGuide';
import SecondOpinion from './pages/SecondOpinion';
import PartnersInSweden from './pages/PartnersInSweden';
import OptimeraDynamics365 from './pages/OptimeraDynamics365';
import Dynamics365VsSalesforce from './pages/Dynamics365VsSalesforce';
import SupportForvaltning from './pages/SupportForvaltning';
import BudgetPrognosPlanering from './pages/BudgetPrognosPlanering';
import VadArDynamics365 from './pages/VadArDynamics365';
import CrmCategoryGuide from './pages/CrmCategoryGuide';
import ImplementationCalculator from './pages/ImplementationCalculator';
import Upphandlingsguiden from './pages/Upphandlingsguiden';
import BcMatchningstest from './pages/BcMatchningstest';
import CrmUnderlagTest from './pages/CrmUnderlagTest';
import FscmMatchningstest from './pages/FscmMatchningstest';
import CrmMatchningstest from './pages/CrmMatchningstest';
import CrmMatchningstestResultat from './pages/CrmMatchningstestResultat';
import BcRoiCalculator from './pages/BcRoiCalculator';
import SalesRoiCalculator from './pages/SalesRoiCalculator';
import ProductRoiPage from './pages/ProductRoiPage';
import Beslutsmognadsindex from './pages/Beslutsmognadsindex';
import BusinessValuePage from './pages/BusinessValuePage';
import D365TillaggKatalog from './pages/D365TillaggKatalog';
import CeIsvCategoryPage from './pages/CeIsvCategoryPage';
import { CE_CATEGORY_PAGES } from './data/ceIsvCategoryPages';
import BcIsvCategoryPage from './pages/BcIsvCategoryPage';
import { BC_CATEGORY_PAGES } from './data/bcIsvCategoryPages';
import Partnernytt from './pages/Partnernytt';
import PartnerNewsDetail from './pages/PartnerNewsDetail';
import type { PartnerNewsItem } from './hooks/usePartnerNews';
import Aktuellt from './pages/Aktuellt2027';
import AktuelltArticle from './pages/AktuelltArticle';
import { AKTUELLT_PUBLIC_SELECT, type AktuelltArticle as AktuelltArticleData } from './lib/aktuellt';
import { EDITOR_ARTICLE_PUBLIC_SELECT, type EditorArticleRow } from './lib/editorArticle';
import type { PartnerEvent } from './pages/EventDetail';
import Friskrivning from './pages/Friskrivning';
import Backlankar from './pages/Backlankar';
import ComparePartners from './pages/ComparePartners';
import ErpComparisonsHub from './pages/ErpComparisonsHub';
import ErpComparisonPage from './pages/ErpComparisonPage';
import VideoLanding from './pages/VideoLanding';
import { PRODUCT_COMPARISONS } from './data/erpComparisons';
import { KNOWLEDGE_VIDEOS } from './data/knowledgeVideos';
import { PRODUCT_PARTNERS_SVERIGE } from './data/productPartnersSverige';
import { ALL_DEEP_DIVE_ARTICLES } from './data/bcArticles';
import { BLOG_ARTICLES } from './data/blogArticles';
import partnerRoutesData from './data/partnerRoutes.json';
import { getAvailableTabs, TAB_META } from './components/partner/PartnerProductTabs';
import { productPageSeo } from './lib/partnerProductSeo';
import { basicPartnerSeoDescription, basicPartnerSeoTitle } from './lib/partnerSeo';
import partnerDataJson from './data/partnerData.json';

// Re-export buildRedirectHtml; LEGACY_REDIRECTS is extended below with
// dynamic kunskapscenter redirects that map old hyphenated/d365-prefixed
// slugs (still referenced by Google Search Console) to the current
// canonical productSlug used in routes/sitemap.
import {
  LEGACY_REDIRECTS as STATIC_LEGACY_REDIRECTS,
  type LegacyRedirect,
} from './lib/legacy-redirects';
export { buildRedirectHtml } from './lib/legacy-redirects';

// Build a slug→partner lookup for SSR
const partnerDataBySlug: Record<string, typeof partnerDataJson[number]> = {};
partnerDataJson.forEach((p) => {
  if (p.slug) partnerDataBySlug[p.slug] = p;
});

// Map a raw partnerData.json entry to the DatabasePartner shape used by components
function mapPartnerForSSR(p: typeof partnerDataJson[number]): any {
  return {
    ...p,
    contactPerson: (p as any).contact_person,
    address: null,
    secondary_industries: (p as any).secondary_industries || [],
    geography: (p as any).geography || ['Sverige'],
    product_filters: ((p as any).product_filters as any) || {},
    industry_apps: ((p as any).industry_apps as any) || [],
    industry_pitches: ((p as any).industry_pitches as any) || [],
    invoice_email: (p as any).invoice_email || null,
    invoice_contact: (p as any).invoice_contact || null,
    org_number: (p as any).org_number || null,
    legal_name: (p as any).legal_name || null,
    contact_photo_url: (p as any).contact_photo_url || null,
    youtube_video_id: (p as any).youtube_video_id || null,
    activation_date: null,
    monthly_fee: null,
    cancellation_date: null,
    admin_notes: null,
    admin_contact_name: null,
    admin_contact_email: null,
    agreement_signed: (p as any).agreement_signed ?? false,
    related_party: (p as any).related_party ?? false,
  };
}

// Pre-build per-industry partner lists (filtered + mapped) for SSR injection.
// Only includes featured partners (matches usePartners behavior).
const partnersByIndustrySlug: Record<string, any[]> = {};
{
  const featured = partnerDataJson.filter((p: any) => p.is_featured !== false);
  for (const ind of STANDARD_INDUSTRIES) {
    const matches = featured.filter((p: any) => {
      const pf = p.product_filters || {};
      return (['bc', 'fsc', 'sales', 'service'] as const).some((k) => {
        const inds = (pf as any)[k]?.industries || [];
        return inds.includes(ind.name);
      });
    });
    partnersByIndustrySlug[ind.slug] = matches.map(mapPartnerForSSR);
  }
}
export interface PrerenderRoute {
  path: string;
  priority: string;
  changefreq: string;
  lastmod?: string; // ISO date YYYY-MM-DD
  meta?: { title: string; description: string };
  sitemap?: boolean;
}

export const routes: PrerenderRoute[] = [
  // Intent-separation refresh 2026-05-19: bumped lastmod on the four pillar URLs
  // so Google re-crawls the updated titles/H1/meta after the cannibalization fix.
  { path: '/', priority: '1.0', changefreq: 'weekly', lastmod: '2026-05-19' },
  { path: '/valjdynamics365partner', priority: '1.0', changefreq: 'weekly' },
  { path: '/guider', priority: '0.7', changefreq: 'monthly' },
  { path: '/kompetens', priority: '0.8', changefreq: 'monthly' },
  // Kompetensguider: utkast prerenderas (noindex) men hamnar inte i sitemap.
  ...COMPETENCE_GUIDES.map((g) => ({
    path: `/kompetens/${g.slug}`,
    priority: '0.7',
    changefreq: 'monthly' as const,
    sitemap: g.status === 'published',
  })),
  { path: '/guider/valja-dynamics-365-partner', priority: '0.9', changefreq: 'monthly' },
  { path: '/guider/valja-business-central-partner', priority: '0.9', changefreq: 'monthly' },
  { path: '/guider/valja-finance-supply-chain-partner', priority: '0.9', changefreq: 'monthly' },
  { path: '/guider/valja-dynamics-365-sales-partner', priority: '0.9', changefreq: 'monthly' },
  { path: '/guider/valja-customer-service-field-service-partner', priority: '0.9', changefreq: 'monthly' },
  { path: '/erp-koparguiden-2026', priority: '0.9', changefreq: 'monthly' },
  { path: '/crm-koparguiden-2026', priority: '0.9', changefreq: 'monthly' },

  { path: '/affarssystem', priority: '0.9', changefreq: 'weekly', lastmod: '2026-06-26' },
  // /erp är konsoliderad in i /affarssystem/ (301 via LEGACY_REDIRECTS)

  { path: '/businesscentral', priority: '0.9', changefreq: 'weekly', lastmod: '2026-05-19' },
  { path: '/nav-till-business-central', priority: '0.8', changefreq: 'monthly' },
  { path: '/finance-supply-chain', priority: '0.8', changefreq: 'monthly' },
  { path: '/crm', priority: '0.9', changefreq: 'monthly' },
  // /branschlosningar är ersatt av /branscher (301-redirect i App.tsx)
  { path: '/branscher', priority: '0.8', changefreq: 'monthly' },
  ...STANDARD_INDUSTRIES.map((i) => ({
    path: `/branscher/${i.slug}`,
    priority: '0.7',
    changefreq: 'monthly' as const,
  })),
  { path: '/d365sales', priority: '0.8', changefreq: 'monthly' },
  { path: '/d365marketing', priority: '0.8', changefreq: 'monthly' },
  { path: '/d365customerservice', priority: '0.8', changefreq: 'monthly' },
  { path: '/d365fieldservice', priority: '0.8', changefreq: 'monthly' },
  { path: '/d365contactcenter', priority: '0.8', changefreq: 'monthly' },
  { path: '/d365projectoperations', priority: '0.8', changefreq: 'monthly' },
  { path: '/d365commerce', priority: '0.8', changefreq: 'monthly' },
  { path: '/d365humanresources', priority: '0.8', changefreq: 'monthly' },
  { path: '/copilot', priority: '0.8', changefreq: 'monthly' },
  { path: '/ai', priority: '0.9', changefreq: 'weekly' },
  { path: '/agents', priority: '0.9', changefreq: 'monthly' },
  { path: '/aioversikt', priority: '0.7', changefreq: 'monthly' },
  { path: '/ai/exempel', priority: '0.7', changefreq: 'monthly' },
  ...AI_EXAMPLES.map((e) => ({ path: `/ai/exempel/${e.slug}`, priority: '0.5', changefreq: 'monthly' as const })),
  { path: '/ai-readiness', priority: '0.6', changefreq: 'monthly' },
  { path: '/ERPbehovsanalys', priority: '0.8', changefreq: 'monthly' },
  { path: '/CRMbehovsanalys', priority: '0.7', changefreq: 'monthly' },
  { path: '/kundservice-behovsanalys', priority: '0.7', changefreq: 'monthly' },
  { path: '/beslutsmognad', priority: '0.7', changefreq: 'monthly' },
  { path: '/verksamhetsvardering', priority: '0.7', changefreq: 'monthly' },
  
  { path: '/events', priority: '0.8', changefreq: 'weekly' },
  { path: '/webinar', priority: '0.8', changefreq: 'weekly' },
  { path: '/miljonfragan', priority: '0.7', changefreq: 'weekly' },
  // Tidsresan: bara publicerade delar förrenderas; utkast och en tom samlingssida har ingen publik sida.
  ...(isSeriesPublic() ? [{ path: '/tidsresan', priority: '0.6', changefreq: 'monthly', meta: { title: TIDSRESAN_OVERVIEW.seoTitle, description: TIDSRESAN_OVERVIEW.seoDescription } }] : []),
  ...publishedParts().map((p) => ({ path: `/tidsresan/${p.slug}`, priority: '0.6', changefreq: 'monthly', lastmod: p.updatedAt || p.publishedAt, meta: { title: p.title, description: p.description } })),
  { path: '/webinar/avanmal', priority: '0.1', changefreq: 'yearly', sitemap: false },
  { path: '/nyhetsbrev/bekrafta', priority: '0.1', changefreq: 'yearly', sitemap: false },
  { path: '/nyhetsbrev/avregistrera', priority: '0.1', changefreq: 'yearly', sitemap: false },
  { path: '/qa', priority: '0.6', changefreq: 'monthly' },
  { path: '/kontakt', priority: '0.7', changefreq: 'monthly' },
  { path: '/forfragan', priority: '0.8', changefreq: 'monthly' },
  { path: '/om-thomas-laine', priority: '0.6', changefreq: 'yearly' },
  { path: '/om-michael-uhman', priority: '0.6', changefreq: 'yearly' },
  { path: '/agande-och-intressen', priority: '0.5', changefreq: 'yearly' },
  { path: '/priser', priority: '0.8', changefreq: 'monthly' },
  { path: '/kostnad', priority: '0.8', changefreq: 'monthly' },
  { path: '/befintlig-kund', priority: '0.8', changefreq: 'monthly' },
  { path: '/guider/byta-dynamics-partner', priority: '0.8', changefreq: 'monthly' },
  { path: '/guider/kravspecifikation-crm', priority: '0.8', changefreq: 'monthly' },
  { path: '/guider/kravspecifikation-affarssystem', priority: '0.8', changefreq: 'monthly' },
  { path: '/second-opinion', priority: '0.8', changefreq: 'monthly' },
  { path: '/dynamics-365-partners-in-sweden', priority: '0.7', changefreq: 'monthly' },
  { path: '/guider/optimera-dynamics-365', priority: '0.8', changefreq: 'monthly' },
  { path: '/guider/dynamics-365-support-forvaltning', priority: '0.8', changefreq: 'monthly' },
  { path: '/guider/budget-prognos-planering-dynamics-365', priority: '0.8', changefreq: 'monthly' },
  { path: '/vad-ar-dynamics-365', priority: '0.8', changefreq: 'monthly' },
  { path: '/implementationskalkylator', priority: '0.8', changefreq: 'monthly' },
  { path: '/dataskydd', priority: '0.3', changefreq: 'yearly', sitemap: false },
  { path: '/kom-igang', priority: '0.8', changefreq: 'monthly' },
  {
    path: '/isvprogram',
    priority: '0.6',
    changefreq: 'monthly',
    meta: {
      title: 'För ISV-leverantörer | ISV Presence på d365.se',
      description: 'Visa er Dynamics 365-tilläggslösning med logotyp, webblänk och kontaktuppgifter. ISV Presence 5 000 kr/år inkl. tre appar, introduktionspris 3 500 kr första året.',
    },
  },
  {
    path: '/partnerprogram',
    priority: '0.7',
    changefreq: 'monthly',
    meta: {
      title: 'För Dynamics 365-partners | Profilera er på d365.se',
      description:
        'd365.se kartlägger Sveriges Dynamics 365-partners. Se hur en profilerad partnerprofil stärker er synlighet när kunder jämför och väljer partner.',
    },
  },
  {
    path: '/partnerprogram/affarsformedling',
    priority: '0.6',
    changefreq: 'monthly',
    meta: {
      title: 'Affärsförmedling för Dynamics 365-partners | d365.se',
      description:
        'Kvalificerade affärsmöjligheter inom Dynamics 365 utan fast avgift. Kundmöten är kostnadsfria. Provision bara vid vunnen affär: 5 % med Grundprofil, 2,5 % med Premium.',
    },
  },
  { path: '/kunskapscenter', priority: '0.7', changefreq: 'weekly' },
  ...KNOWLEDGE_HUBS.map((hub) => ({
    path: `/kunskapscenter/${hub.slug}`,
    priority: '0.7',
    changefreq: 'weekly' as const,
    meta: { title: hub.metaTitle, description: hub.metaDescription },
  })),
  {
    path: '/d365-inside',
    priority: '0.7',
    changefreq: 'weekly' as const,
    meta: {
      title: 'd365.se INSIDE: videointervjuer med Dynamics\u00A0365-partners',
      description:
        'Thomas Laine intervjuar partners och experter i Dynamics\u00A0365-ekosystemet om vad köpare bör ha klart före projektstart och efter go-live. Se alla avsnitt.',
    },
  },
  {
    path: '/kunskapscenter/videor',
    priority: '0.7',
    changefreq: 'daily' as const,
    meta: {
      title: 'Videobibliotek: Dynamics 365 på YouTube',
      description:
        'Videobibliotek med Microsoft Dynamics 365-videor per produktområde och fråga: demo, priser, implementering, integration och nyheter.',
    },
  },
  {
    path: '/tillagg',
    priority: '0.8',
    changefreq: 'weekly' as const,
    meta: {
      title: 'Dynamics 365-tillägg: katalog över ISV-lösningar',
      description:
        'Katalog över ISV- och tilläggslösningar för Dynamics 365: Business Central, Finance & Supply Chain Management (F&O), Sales, Customer Service med flera. Sök på produkt, leverantör eller behov.',
    },
  },
  // Systemvyerna har egna rena adresser (Thomas 2026-12-10), tidigare ?produkt=.
  ...ISV_CATALOG_SCOPES.map((s) => ({
    path: `/tillagg/${s.slug}`,
    priority: '0.7',
    changefreq: 'weekly' as const,
    meta: { title: s.title, description: s.description },
  })),
  ...CE_CATEGORY_PAGES.map((p) => ({
    path: `/customer-engagement/tillagg/${p.slug}`,
    priority: '0.6',
    changefreq: 'monthly' as const,
    meta: { title: p.metaTitle, description: p.metaDescription },
  })),
  ...BC_CATEGORY_PAGES.map((p) => ({
    path: `/business-central/tillagg/${p.slug}`,
    priority: '0.6',
    changefreq: 'monthly' as const,
    meta: { title: p.metaTitle, description: p.metaDescription },
  })),
  { path: '/upphandlingsguiden', priority: '0.8', changefreq: 'monthly' },
  { path: '/kundservicesystem', priority: '0.8', changefreq: 'monthly' },
  { path: '/faltservicesystem', priority: '0.8', changefreq: 'monthly' },
  { path: '/kravspecifikation', priority: '0.7', changefreq: 'monthly' },
  { path: '/kravspecifikation-sales', priority: '0.7', changefreq: 'monthly' },
  { path: '/kravspecifikation-marketing', priority: '0.7', changefreq: 'monthly' },
  { path: '/kravspecifikation-kundservice', priority: '0.7', changefreq: 'monthly' },
  { path: '/businesscentral/roi-kalkylator', priority: '0.6', changefreq: 'monthly' },
  { path: '/finance-supply-chain-management/matchningstest', priority: '0.6', changefreq: 'monthly' },
  { path: '/businesscentral/matchningstest', priority: '0.6', changefreq: 'monthly' },
  { path: '/crm/matchningstest', priority: '0.6', changefreq: 'monthly' },
  { path: '/finance-supply-chain/roi-kalkylator', priority: '0.6', changefreq: 'monthly' },
  { path: '/d365sales/matchningstest', priority: '0.6', changefreq: 'monthly' },
  { path: '/d365sales/roi-kalkylator', priority: '0.6', changefreq: 'monthly' },
  { path: '/d365customerservice/matchningstest', priority: '0.6', changefreq: 'monthly' },
  { path: '/d365customerservice/roi-kalkylator', priority: '0.6', changefreq: 'monthly' },
  { path: '/d365marketing/matchningstest', priority: '0.6', changefreq: 'monthly' },
  { path: '/d365marketing/roi-kalkylator', priority: '0.6', changefreq: 'monthly' },
  { path: '/d365fieldservice/matchningstest', priority: '0.6', changefreq: 'monthly' },
  { path: '/d365fieldservice/roi-kalkylator', priority: '0.6', changefreq: 'monthly' },
  { path: '/d365contactcenter/matchningstest', priority: '0.6', changefreq: 'monthly' },
  { path: '/d365contactcenter/roi-kalkylator', priority: '0.6', changefreq: 'monthly' },
  { path: '/partnernytt', priority: '0.7', changefreq: 'weekly' },
  { path: '/aktuellt', priority: '0.7', changefreq: 'weekly' },
  { path: '/friskrivning', priority: '0.3', changefreq: 'yearly' },
  { path: '/lankar-till-d365', priority: '0.4', changefreq: 'monthly' },
  { path: '/jamfor-partners', priority: '0.7', changefreq: 'weekly' },
  { path: '/jamfor', priority: '0.7', changefreq: 'monthly' },
  { path: '/jamfor/dynamics-365-vs-salesforce', priority: '0.8', changefreq: 'monthly' },
  ...PRODUCT_COMPARISONS.map((c) => ({
    path: `/jamfor/${c.slug}`,
    priority: '0.6',
    changefreq: 'monthly' as const,
    meta: { title: `${c.title} | d365.se`, description: c.metaDescription },
  })),
  ...KNOWLEDGE_VIDEOS.map((v) => ({
    path: `/kunskapscenter/video/${v.slug}`,
    priority: '0.6',
    changefreq: 'monthly' as const,
  })),
  { path: '/partners-sitemap', priority: '0.6', changefreq: 'weekly' },
  { path: '/alla-d365-partners', priority: '0.6', changefreq: 'monthly' },
  { path: '/partners-per-bransch', priority: '0.7', changefreq: 'weekly' },
  { path: '/fraga', priority: '0.3', changefreq: 'monthly', sitemap: false },
  ...PRODUCT_PARTNERS_SVERIGE.map((c) => ({
    path: `/${c.slug}`,
    priority: '0.8',
    changefreq: 'weekly' as const,
    meta: { title: c.metaTitle, description: c.metaDescription },
  })),
  // Kunskapscenter-hubbar per produktområde (annars enbart klientrenderade)
  ...[
    'business-central',
    'business-central-tillagg',
    'finance-supply-chain',
    'sales',
    'customer-service',
    'copilot',
    'upphandling',
    'partners',
  ].map((slug) => ({
    path: `/kunskapscenter/${slug}`,
    priority: '0.7',
    changefreq: 'monthly' as const,
  })),
  // /fraga-ai är noindex och ska därför inte ligga i sidkartan.

  {
    path: '/rapporter/dynamics-365-partnersverige-2026',
    priority: '0.8',
    changefreq: 'monthly' as const,
    meta: {
      title: 'Svenska Dynamics 365-partnermarknaden 2026 – rapport',
      description:
        'Rapport om Dynamics 365-partners i Sverige 2026: 84 övriga partners fördelat på Business Central, F&SCM, CRM, Power Platform/AI, bransch och bolagsstorlek.',
    },
  },
  // Deep-dive article routes (generated from data)
  ...ALL_DEEP_DIVE_ARTICLES.map((a) => ({
    path: `/kunskapscenter/${a.productSlug}/${a.slug}`,
    priority: '0.6',
    changefreq: 'monthly' as const,
    meta: {
      title: `${a.title} | d365.se`,
      description: a.description,
    },
  })),
  // Blog article routes (generated from data)
  ...BLOG_ARTICLES.map((a) => ({
    path: `/artiklar/${a.slug}`,
    priority: '0.7',
    changefreq: 'monthly' as const,
    lastmod: a.publishedAt, // YYYY-MM-DD from blog data
    meta: {
      title: a.metaTitle,
      description: a.metaDescription,
    },
  })),
];

// ─── Dynamic legacy kunskapscenter redirects ───────────────────────────────
// Google Search Console still tries to crawl old kunskapscenter URLs that
// used hyphenated / d365-prefixed product slugs. The canonical slugs in the
// current routes/sitemap are e.g. `businesscentral`, `d365sales`,
// `d365customerservice`. Emit a static 301-equivalent HTML page at each
// legacy path so soft-404s in GSC get consolidated to the live URL.
const LEGACY_PRODUCT_SLUG_MAP: Record<string, string> = {
  'business-central': 'businesscentral',
  'finance-supply-chain': 'financesupplychain',
  'd365-sales': 'd365sales',
  'd365-marketing': 'd365marketing',
  'd365-customer-service': 'd365customerservice',
  'd365-field-service': 'd365fieldservice',
  'd365-contact-center': 'd365contactcenter',
};

// Hubs whose old hyphenated path should land on something sensible. Where no
// matching kunskapscenter-hub exists, point at the product landing page so
// the user (and Google) still find relevant content.
const LEGACY_HUB_REDIRECTS: LegacyRedirect[] = [
  { from: '/kunskapscenter/d365-sales',            to: '/kunskapscenter/sales',            intendedStatus: 301 },
  { from: '/kunskapscenter/d365-customer-service', to: '/kunskapscenter/customer-service', intendedStatus: 301 },
  { from: '/kunskapscenter/d365-marketing',        to: '/d365marketing',                   intendedStatus: 301 },
  { from: '/kunskapscenter/d365-field-service',    to: '/d365fieldservice',                intendedStatus: 301 },
  { from: '/kunskapscenter/d365-contact-center',   to: '/d365contactcenter',               intendedStatus: 301 },
  // /kunskapscenter/business-central/ and /finance-supply-chain/ are valid
  // hub paths (slugs match KNOWLEDGE_HUBS) – don't redirect those.
];

const DYNAMIC_ARTICLE_REDIRECTS: LegacyRedirect[] = [];
{
  const seen = new Set<string>();
  // Build reverse lookup: canonical productSlug → legacy hyphenated slug.
  const reverseMap: Record<string, string> = {};
  for (const [legacy, canonical] of Object.entries(LEGACY_PRODUCT_SLUG_MAP)) {
    reverseMap[canonical] = legacy;
  }
  for (const a of ALL_DEEP_DIVE_ARTICLES) {
    const legacyProduct = reverseMap[a.productSlug];
    if (!legacyProduct) continue;
    const from = `/kunskapscenter/${legacyProduct}/${a.slug}`;
    const to = `/kunskapscenter/${a.productSlug}/${a.slug}`;
    if (from === to || seen.has(from)) continue;
    seen.add(from);
    DYNAMIC_ARTICLE_REDIRECTS.push({ from, to, intendedStatus: 301 });
  }
}

export const LEGACY_REDIRECTS: LegacyRedirect[] = [
  ...STATIC_LEGACY_REDIRECTS,
  ...LEGACY_HUB_REDIRECTS,
  ...DYNAMIC_ARTICLE_REDIRECTS,
];



export function render(url: string) {
  const basicMatch = url.match(/^\/basic\/([^/?#]+)/);
  const basicSlug = basicMatch ? basicMatch[1].replace(/\/$/, '') : null;
  const basicInitialData = basicSlug ? BASIC_PARTNERS_BY_SLUG[basicSlug] || null : null;

  const eventMatch = url.match(/^\/events\/([^/?#]+)/);
  const eventId = eventMatch ? eventMatch[1].replace(/\/$/, '') : null;
  const eventInitialData = eventId ? EVENTS_BY_ID[eventId] || null : null;

  const partnerNewsMatch = url.match(/^\/partnernytt\/artikel\/([^/?#]+)/);
  const partnerNewsId = partnerNewsMatch ? partnerNewsMatch[1].replace(/\/$/, '') : null;
  const partnerNewsInitialData = partnerNewsId ? PARTNER_NEWS_BY_ID[partnerNewsId] || null : null;

  const aktuelltMatch = url.match(/^\/aktuellt\/([^/?#]+)/);
  const aktuelltSlug = aktuelltMatch ? aktuelltMatch[1].replace(/\/$/, '') : null;
  const aktuelltInitialData = aktuelltSlug ? AKTUELLT_BY_SLUG[aktuelltSlug] || null : null;

  const articleMatch = url.match(/^\/artiklar\/([^/?#]+)/);
  const articleSlug = articleMatch ? articleMatch[1].replace(/\/$/, '') : null;
  const editorArticleInitialData = articleSlug ? EDITOR_ARTICLES_BY_SLUG[articleSlug] || null : null;

  const webinarMatch = url.match(/^\/(?:webinar|tack\/webinar)\/([^/?#]+)/);
  const webinarSlug = webinarMatch ? webinarMatch[1].replace(/\/$/, '') : null;
  const webinarInitialData = webinarSlug ? WEBINARS_BY_SLUG[webinarSlug] || null : null;
  const webinarListInitialData = Object.values(WEBINARS_BY_SLUG);

  const miljonfragaMatch = url.match(/^\/miljonfragan\/([^/?#]+)/);
  const miljonfragaSlug = miljonfragaMatch ? miljonfragaMatch[1].replace(/\/$/, '') : null;
  const miljonfragaInitialData = miljonfragaSlug ? MILJONFRAGOR.find((q) => q.slug === miljonfragaSlug) || null : null;

  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, enabled: false },
    },
  });

  // Aktuellt-översikten: flödets två huvudkällor finns redan inlästa vid bygget och läggs in så korten ingår i levererad HTML.
  if (/^\/aktuellt\/?(?:[?#]|$)/.test(url)) {
    queryClient.setQueryData(["aktuellt-public", {}], Object.values(AKTUELLT_BY_SLUG));
    queryClient.setQueryData(["partner-news-public", {}], Object.values(PARTNER_NEWS_BY_ID));
  }

  // The homepage uses the same published article registry and query as the article page.
  if (/^\/(?:[?#]|$)/.test(url)) {
    const slug = "dynamics-365-ai-agenter-2027";
    queryClient.setQueryData(["editor-article", slug], EDITOR_ARTICLES_BY_SLUG[slug] || null);
  }

  const helmetContext: { helmet?: any } = {};

  // Extract partner slug from URL for SSR data injection
  const partnerMatch = url.match(/^\/partner\/([^/?#]+)/);
  const partnerSlug = partnerMatch ? partnerMatch[1].replace(/\/$/, '') : null;
  const partnerInitialData = partnerSlug ? partnerDataBySlug[partnerSlug] || null : null;

  // Extract industry slug for SSR partner-list injection on /branscher/:slug
  const industryMatch = url.match(/^\/branscher\/([^/?#]+)/);
  const industrySlug = industryMatch ? industryMatch[1].replace(/\/$/, '') : null;
  const industryInitialPartners = industrySlug
    ? partnersByIndustrySlug[industrySlug] || null
    : null;

  // Map DB fields to the shape PartnerProfile expects (DatabasePartner)
  const mappedPartnerData = partnerInitialData ? {
    ...partnerInitialData,
    contactPerson: partnerInitialData.contact_person,
    address: null as string | null,
    secondary_industries: partnerInitialData.secondary_industries || [],
    geography: partnerInitialData.geography || ['Sverige'],
    product_filters: (partnerInitialData.product_filters as any) || {},
    industry_apps: (partnerInitialData.industry_apps as any) || [],
    invoice_email: (partnerInitialData as any).invoice_email || null,
    invoice_contact: (partnerInitialData as any).invoice_contact || null,
    org_number: (partnerInitialData as any).org_number || null,
    legal_name: (partnerInitialData as any).legal_name || null,
    contact_photo_url: (partnerInitialData as any).contact_photo_url || null,
    youtube_video_id: (partnerInitialData as any).youtube_video_id || null,
    activation_date: null as string | null,
    monthly_fee: null as number | null,
    cancellation_date: null as string | null,
    admin_notes: null as string | null,
    admin_contact_name: null as string | null,
    admin_contact_email: null as string | null,
  } : null;

  const html = renderToString(
    <HelmetProvider context={helmetContext}>
      <QueryClientProvider client={queryClient}>
        <ContentInviteProvider initialData={CONTENT_INVITES}>
        <TooltipProvider>
          <StaticRouter location={url}>
            <PageStageMeta />
            <Routes>
              <Route path="/" element={<Index initialQuestions={MILJONFRAGOR} />} />
              <Route path="/crm" element={<CRM />} />
              <Route path="/businesscentral" element={<BusinessCentral />} />
              <Route path="/nav-till-business-central" element={<NavTillBusinessCentral />} />
              <Route path="/business-central" element={<Navigate to="/businesscentral" replace />} />
              <Route path="/finance-supply-chain" element={<FinanceSupplyChain />} />
              <Route path="/erp" element={<Navigate to="/affarssystem/" replace />} />
              <Route path="/dynamics-365-sales-partners-sverige" element={<Navigate to="/dynamics-365-crm-partners-sverige/" replace />} />
              <Route path="/dynamics-365-marketing-partners-sverige" element={<Navigate to="/dynamics-365-crm-partners-sverige/" replace />} />
              <Route path="/dynamics-365-customer-service-partners-sverige" element={<Navigate to="/dynamics-365-crm-partners-sverige/" replace />} />
              <Route path="/dynamics-365-field-service-partners-sverige" element={<Navigate to="/dynamics-365-crm-partners-sverige/" replace />} />
              <Route path="/dynamics-365-contact-center-partners-sverige" element={<Navigate to="/dynamics-365-crm-partners-sverige/" replace />} />
              <Route path="/affarssystem" element={<ERPOverview />} />
              
              <Route path="/copilot" element={<Copilot />} />
              <Route path="/agents" element={<Agents />} />
              <Route path="/aioversikt" element={<AIOverview />} />
              <Route path="/ai" element={<AiHub />} />
              <Route path="/ai/exempel" element={<AiExempel />} />
              <Route path="/ai/exempel/:slug" element={<AiExempelDetalj />} />
              <Route path="/ai-oversikt" element={<Navigate to="/aioversikt" replace />} />
              <Route path="/ai-readiness" element={<AIReadiness />} />
              <Route path="/kontakt" element={<ContactUs />} />
              <Route path="/forfragan" element={<Forfragan />} />
              <Route path="/valjdynamics365partner" element={<ValjPartner />} />
              <Route path="/guider" element={<GuiderIndex />} />
              <Route path="/kompetens" element={<KompetensOversikt />} />
              <Route path="/kompetens/:slug" element={<CompetenceGuidePage />} />
              <Route path="/guider/valja-dynamics-365-partner" element={<PartnerGuidePage guideKey="hub" />} />
              <Route path="/guider/valja-business-central-partner" element={<PartnerGuidePage guideKey="bc" />} />
              <Route path="/guider/valja-finance-supply-chain-partner" element={<PartnerGuidePage guideKey="fscm" />} />
              <Route path="/guider/valja-dynamics-365-sales-partner" element={<PartnerGuidePage guideKey="sales" />} />
              <Route path="/guider/valja-customer-service-field-service-partner" element={<PartnerGuidePage guideKey="service" />} />
              <Route path="/erp-koparguiden-2026" element={<BuyerGuide2026 variant="erp" />} />
              <Route path="/crm-koparguiden-2026" element={<BuyerGuide2026 variant="crm" />} />

              <Route path="/valj-partner" element={<Navigate to="/valjdynamics365partner" replace />} />
              <Route path="/fraga" element={<SmartSearch />} />
              <Route path="/AI-sok" element={<Navigate to="/fraga" replace />} />
              <Route path="/AIsok" element={<Navigate to="/fraga" replace />} />
              <Route path="/sok" element={<Navigate to="/fraga" replace />} />
              <Route path="/dataskydd" element={<PrivacyPolicy />} />
              <Route path="/ERPbehovsanalys" element={<NeedsAnalysis />} />
              <Route path="/behovsanalys" element={<Navigate to="/ERPbehovsanalys" replace />} />
              <Route path="/kom-igang" element={<Behovsguide />} />
              <Route path="/kom-igang/snabbguide" element={<KomIgang />} />
              <Route path="/partnerprogram" element={<Partnerprogram />} />
              <Route path="/partnerprogram/affarsformedling" element={<Affarsformedling />} />
              <Route path="/isvprogram" element={<IsvProgram />} />
              <Route path="/isv/produkt/:id" element={<IsvProduct />} />
              <Route path="/isv/leverantor/:slug" element={<IsvVendor />} />
              <Route path="/basic/:slug" element={<PartnerBasicProfile initialData={basicInitialData} />} />
              <Route path="/CRMbehovsanalys" element={<SalesMarketingNeedsAnalysis />} />
              <Route path="/salj-marknad-behovsanalys" element={<Navigate to="/CRMbehovsanalys" replace />} />
              <Route path="/kundservice-behovsanalys" element={<CustomerServiceNeedsAnalysis />} />
              <Route path="/branschlosningar" element={<Navigate to="/branscher" replace />} />
              <Route path="/branschlosningar/*" element={<Navigate to="/branscher" replace />} />
              <Route path="/branscher" element={<Branscher />} />
              <Route path="/branscher/:slug" element={<IndustryPage initialPartners={industryInitialPartners} />} />
              <Route path="/d365sales" element={<D365Sales />} />
              <Route path="/d365-sales" element={<Navigate to="/d365sales" replace />} />
              <Route path="/d365marketing" element={<D365Marketing />} />
              <Route path="/d365-marketing" element={<Navigate to="/d365marketing" replace />} />
              <Route path="/d365customerservice" element={<D365CustomerService />} />
              <Route path="/d365-customer-service" element={<Navigate to="/d365customerservice" replace />} />
              <Route path="/d365fieldservice" element={<D365FieldService />} />
              <Route path="/d365-field-service" element={<Navigate to="/d365fieldservice" replace />} />
              <Route path="/d365contactcenter" element={<D365ContactCenter />} />
              <Route path="/d365-contact-center" element={<Navigate to="/d365contactcenter" replace />} />
              <Route path="/customer-service" element={<Navigate to="/d365customerservice" replace />} />
              <Route path="/field-service" element={<Navigate to="/d365fieldservice" replace />} />
              <Route path="/customer-insights" element={<Navigate to="/d365marketing" replace />} />
              <Route path="/ai-mognadsanalys" element={<Navigate to="/ai-readiness" replace />} />
              <Route path="/ai-mognad" element={<Navigate to="/ai-readiness" replace />} />
              <Route path="/dynamics365-sales" element={<Navigate to="/d365sales" replace />} />
              <Route path="/dynamics365-customer-service" element={<Navigate to="/d365customerservice" replace />} />
              <Route path="/dynamics365-customer-insights" element={<Navigate to="/d365marketing" replace />} />
              <Route path="/dynamics365-contact-center" element={<Navigate to="/d365contactcenter" replace />} />
              <Route path="/dynamics365-field-service" element={<Navigate to="/d365fieldservice" replace />} />
              <Route path="/kravspecifikation-customer-service" element={<Navigate to="/kravspecifikation-kundservice" replace />} />
              <Route path="/d365projectoperations" element={<D365ProjectOperations />} />
              <Route path="/d365commerce" element={<D365Commerce />} />
              <Route path="/d365humanresources" element={<D365HumanResources />} />
              <Route path="/events" element={<Events />} />
              <Route path="/webinar" element={<Webinars initialWebinars={webinarListInitialData} />} />
              <Route path="/webinar/avanmal" element={<WebinarCancel />} />
              <Route path="/webinar/:slug" element={<WebinarDetail initialWebinar={webinarInitialData} />} />
              <Route path="/tack/webinar/:slug" element={<WebinarThanks initialWebinar={webinarInitialData} />} />
              <Route path="/miljonfragan" element={<Miljonfragan initialQuestions={MILJONFRAGOR} />} />
              <Route path="/miljonfragan/:slug" element={<MiljonfragaDetail initialQuestion={miljonfragaInitialData} initialQuestions={MILJONFRAGOR} />} />
              <Route path="/tidsresan" element={<Tidsresan />} />
              <Route path="/tidsresan/:slug" element={<TidsresanDel />} />
              <Route path="/nyhetsbrev/bekrafta" element={<NewsletterTokenAction mode="confirm" />} />
              <Route path="/nyhetsbrev/avregistrera" element={<NewsletterTokenAction mode="unsubscribe" />} />
              <Route path="/events/:eventId" element={<EventDetail initialData={eventInitialData} />} />
              <Route path="/qa" element={<QA />} />
              <Route path="/kunskapscenter/fragor-och-svar" element={<Navigate to="/qa/" replace />} />
              <Route path="/kunskapscenter" element={<Kunskapscenter />} />
              <Route path="/priser" element={<Priser />} />
              <Route path="/kostnad" element={<Kostnad />} />
              <Route path="/befintlig-kund" element={<BefintligKund />} />
              <Route path="/guider/byta-dynamics-partner" element={<BytaPartner />} />
              <Route path="/guider/kravspecifikation-crm" element={<KravspecCrmGuide />} />
              <Route path="/guider/kravspecifikation-affarssystem" element={<KravspecErpGuide />} />
              <Route path="/second-opinion" element={<SecondOpinion />} />
              <Route path="/dynamics-365-partners-in-sweden" element={<PartnersInSweden />} />
              <Route path="/guider/optimera-dynamics-365" element={<OptimeraDynamics365 />} />
              <Route path="/dynamicskonsult" element={<Navigate to="/valjdynamics365partner/" replace />} />
              <Route path="/guider/dynamics-365-support-forvaltning" element={<SupportForvaltning />} />
              <Route path="/guider/budget-prognos-planering-dynamics-365" element={<BudgetPrognosPlanering />} />
              <Route path="/vad-ar-dynamics-365" element={<VadArDynamics365 />} />
              <Route path="/byta-partner" element={<Navigate to="/guider/byta-dynamics-partner/" replace />} />
              <Route path="/implementationskalkylator" element={<ImplementationCalculator />} />
              <Route path="/kunskapscenter/upphandlingsresan" element={<Navigate to="/upphandlingsguiden/" replace />} />
              <Route path="/upphandlingsguiden" element={<Upphandlingsguiden />} />
              <Route path="/kundservicesystem" element={<CrmCategoryGuide guide="kundservicesystem" />} />
              <Route path="/faltservicesystem" element={<CrmCategoryGuide guide="faltservicesystem" />} />
              <Route path="/om-thomas-laine" element={<OmThomasLaine />} />
              <Route path="/om-michael-uhman" element={<OmMichaelUhman />} />
              <Route path="/agande-och-intressen" element={<OwnershipAndInterests />} />
              {KNOWLEDGE_HUBS.map((hub) => (
                <Route
                  key={hub.slug}
                  path={`/kunskapscenter/${hub.slug}`}
                  element={<KunskapscenterHub slug={hub.slug} />}
                />
              ))}
              <Route path="/kunskapscenter/:productSlug/:articleSlug" element={<DeepDiveArticle />} />
              <Route path="/artiklar/:slug" element={<BlogArticle initialEditorArticle={editorArticleInitialData} />} />
              <Route path="/kravspecifikation" element={<RequirementsSpec />} />
              <Route path="/kravspecifikation-sales" element={<RequirementsSpecSales />} />
              <Route path="/kravspecifikation-marketing" element={<RequirementsSpecMarketing />} />
              <Route path="/kravspecifikation-kundservice" element={<RequirementsSpecCustomerService />} />
              <Route path="/partner/:slug" element={<PartnerProfile initialData={mappedPartnerData as any} />} />
              <Route path="/partner/:slug/:productSlug" element={<PartnerProfile initialData={mappedPartnerData as any} />} />
              <Route path="/businesscentral/matchningstest" element={<BcMatchningstest />} />
              <Route path="/businesscentral/roi-kalkylator" element={<BcRoiCalculator />} />
              <Route path="/finance-supply-chain-management/matchningstest" element={<FscmMatchningstest />} />
              <Route path="/crm/matchningstest" element={<CrmUnderlagTest />} />
              <Route path="/finance-supply-chain/roi-kalkylator" element={<ProductRoiPage productKey="finance-scm" />} />
              <Route path="/d365sales/matchningstest" element={<CrmMatchningstest productKey="sales" />} />
              <Route path="/d365sales/matchningstest/resultat" element={<CrmMatchningstestResultat productKey="sales" />} />
              <Route path="/d365sales/roi-kalkylator" element={<SalesRoiCalculator />} />
              <Route path="/d365customerservice/matchningstest" element={<CrmMatchningstest productKey="customer-service" />} />
              <Route path="/d365customerservice/matchningstest/resultat" element={<CrmMatchningstestResultat productKey="customer-service" />} />
              <Route path="/d365customerservice/roi-kalkylator" element={<ProductRoiPage productKey="customer-service" />} />
              <Route path="/d365marketing/matchningstest" element={<CrmMatchningstest productKey="marketing" />} />
              <Route path="/d365marketing/matchningstest/resultat" element={<CrmMatchningstestResultat productKey="marketing" />} />
              <Route path="/d365marketing/roi-kalkylator" element={<ProductRoiPage productKey="customer-insights" />} />
              <Route path="/d365fieldservice/matchningstest" element={<CrmMatchningstest productKey="field-service" />} />
              <Route path="/d365fieldservice/matchningstest/resultat" element={<CrmMatchningstestResultat productKey="field-service" />} />
              <Route path="/d365fieldservice/roi-kalkylator" element={<ProductRoiPage productKey="field-service" />} />
              <Route path="/d365contactcenter/matchningstest" element={<CrmMatchningstest productKey="contact-center" />} />
              <Route path="/d365contactcenter/matchningstest/resultat" element={<CrmMatchningstestResultat productKey="contact-center" />} />
              <Route path="/d365contactcenter/roi-kalkylator" element={<ProductRoiPage productKey="contact-center" />} />
              <Route path="/beslutsmognad" element={<Beslutsmognadsindex />} />
              <Route path="/verksamhetsvardering" element={<BusinessValuePage />} />
              <Route path="/tillagg" element={<D365TillaggKatalog />} />
              <Route path="/tillagg/:system" element={<D365TillaggKatalog />} />
              <Route path="/customer-engagement/tillagg/:kategori" element={<CeIsvCategoryPage />} />
              <Route path="/business-central/tillagg/:kategori" element={<BcIsvCategoryPage />} />
              <Route path="/partnernytt" element={<Partnernytt />} />
              <Route path="/partnernytt/artikel/:id" element={<PartnerNewsDetail initialData={partnerNewsInitialData} />} />
              <Route path="/aktuellt" element={<Aktuellt />} />
              <Route path="/aktuellt/:slug" element={<AktuelltArticle initialData={aktuelltInitialData} />} />
              <Route path="/friskrivning" element={<Friskrivning />} />
              <Route path="/lankar-till-d365" element={<Backlankar />} />
              <Route path="/jamfor-partners" element={<ComparePartners />} />
              <Route path="/jamfor" element={<ErpComparisonsHub />} />
              <Route path="/jamfor/dynamics-365-vs-salesforce" element={<Dynamics365VsSalesforce />} />
              <Route path="/jamfor/:slug" element={<ErpComparisonPage />} />
              <Route path="/kunskapscenter/video/:slug" element={<VideoLanding />} />
              <Route path="/partners-sitemap" element={<PartnersSitemap />} />
              <Route path="/alla-d365-partners" element={<AllD365Partners />} />
              <Route path="/partners-per-bransch" element={<PartnersPerBransch />} />
              {PRODUCT_PARTNERS_SVERIGE.map((c) => (
                <Route
                  key={c.slug}
                  path={`/${c.slug}`}
                  element={<ProductPartnersSverige configSlug={c.slug} />}
                />
              ))}
              <Route
                path="/rapporter/dynamics-365-partnersverige-2026"
                element={<PartnerMarketReport2026 />}
              />

            </Routes>
          </StaticRouter>
        </TooltipProvider>
        </ContentInviteProvider>
      </QueryClientProvider>
    </HelmetProvider>
  );

  const helmet = helmetContext.helmet;

  return {
    html,
    head: {
      title: helmet?.title?.toString() || '',
      meta: helmet?.meta?.toString() || '',
      link: helmet?.link?.toString() || '',
      script: helmet?.script?.toString() || '',
      htmlAttributes: helmet?.htmlAttributes?.toString() || '',
    },
  };
}

/**
 * Build dynamic routes (partners + events) for sitemap and prerendering.
 * Partners come from local JSON; events fetched live from Supabase REST.
 */
export async function getDynamicRoutes(): Promise<PrerenderRoute[]> {
  const partnerRoutes: PrerenderRoute[] = partnerRoutesData
    .filter((p) => p.slug && p.name)
    .map((p) => ({
      path: `/partner/${p.slug}`,
      priority: '0.7',
      changefreq: 'weekly' as const,
      meta: {
        title: `${p.name} – Dynamics 365-partner | d365.se`,
        description:
          p.description?.slice(0, 155) ||
          `${p.name} är en Microsoft Dynamics 365-partner i Sverige. Läs mer om deras kompetenser och branschfokus.`,
      },
    }));

  // Produktadresser: alla förrenderas så att ingen svarar med startsidans innehåll.
  // Bara de godkända (partnerProductPages.json) är egna sökbara sidor i sajtkartan; övriga pekar på huvudprofilen.
  const partnerProductRoutes: PrerenderRoute[] = partnerRoutesData
    .filter((p) => p.slug && p.name && partnerDataBySlug[p.slug])
    .flatMap((p) => getAvailableTabs(mapPartnerForSSR(partnerDataBySlug[p.slug])).map((tab) => {
      const productSlug = TAB_META[tab].slug;
      const own = productPageSeo(partnerDataBySlug[p.slug], productSlug);
      return {
        path: `/partner/${p.slug}/${productSlug}`,
        priority: '0.6',
        changefreq: 'monthly' as const,
        sitemap: Boolean(own),
        meta: own
          ? { title: `${own.title} | d365.se`, description: own.description }
          : { title: `${p.name} – Dynamics 365-partner | d365.se`, description: p.description?.slice(0, 155) || `${p.name} är en Microsoft Dynamics 365-partner i Sverige.` },
      };
    }));
  partnerRoutes.push(...partnerProductRoutes);

  console.log(`  📦 Found ${partnerRoutes.length} partner routes from local JSON (${partnerProductRoutes.length} product addresses)`);

  // ── Basic partners: fetched live from Supabase (observed data only) ──
  const basicPartnerRoutes: PrerenderRoute[] = [];
  try {
    const supaUrl = process.env.VITE_SUPABASE_URL;
    const supaKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
    if (supaUrl && supaKey) {
      const url = `${supaUrl}/rest/v1/partners_basic_public?select=*&order=name.asc`;
      const res = await fetch(url, {
        headers: { apikey: supaKey, Authorization: `Bearer ${supaKey}` },
      });
      if (res.ok) {
        const rows = (await res.json()) as Array<{
          slug: string;
          name: string;
          extended_content: string | null;
          updated_at: string | null;
        }>;
        for (const r of rows) {
          if (!r.slug || !r.name) continue;
          BASIC_PARTNERS_BY_SLUG[r.slug] = normalizeBasicPartnerRow(r);
          const desc = (r.extended_content || '')
            .replace(/\s+/g, ' ')
            .trim()
            .slice(0, 155);
          basicPartnerRoutes.push({
            path: `/basic/${r.slug}`,
            priority: '0.4',
            changefreq: 'monthly',
            lastmod: (r.updated_at || '').slice(0, 10) || undefined,
            meta: {
              title: `${basicPartnerSeoTitle(r.name)} | d365.se`,
              description: basicPartnerSeoDescription(r.name) || desc,
            },
          });
        }
        console.log(`  📦 Found ${basicPartnerRoutes.length} basic partner routes from Supabase`);
      }
    }
  } catch (err: any) {
    console.warn(`  ⚠️  Basic partners fetch error: ${err.message}`);
  }

  // ── Events: fetch published/upcoming events from Supabase REST ──────
  const eventRoutes: PrerenderRoute[] = [];
  const webinarRoutes: PrerenderRoute[] = [];
  const miljonfragaRoutes: PrerenderRoute[] = [];
  const articleRoutes: PrerenderRoute[] = [];
  const partnerNewsRoutes: PrerenderRoute[] = [];
  const aktuelltRoutes: PrerenderRoute[] = [];
  try {
    const supaUrl = process.env.VITE_SUPABASE_URL;
    const supaKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
    if (supaUrl && supaKey) {
      const today = new Date().toISOString().split('T')[0];
      const publicPartners = new Map(
        partnerDataJson.map((partner) => [partner.id, partner]),
      );
      const url = `${supaUrl}/rest/v1/partner_events_public?select=id,partner_id,title,description,event_date,event_time,end_time,is_online,location,event_link,registration_link,registration_deadline,image_url,recording_url,recording_available,status,updated_at&event_date=gte.${today}&order=event_date.asc`;
      const res = await fetch(url, {
        headers: { apikey: supaKey, Authorization: `Bearer ${supaKey}` },
      });
      if (res.ok) {
        const events = (await res.json()) as Array<{
          id: string;
          partner_id: string | null;
          title: string;
          description: string | null;
          event_date: string;
          event_time: string | null;
          end_time: string | null;
          is_online: boolean;
          location: string | null;
          event_link: string | null;
          registration_link: string | null;
          registration_deadline: string | null;
          image_url: string | null;
          recording_url: string | null;
          recording_available: boolean;
          status: string;
          updated_at: string;
        }>;
        for (const ev of events) {
          const partner = ev.partner_id ? publicPartners.get(ev.partner_id) : undefined;
          EVENTS_BY_ID[ev.id] = {
            ...ev,
            partners: partner
              ? {
                  id: partner.id,
                  name: partner.name,
                  slug: partner.slug,
                  logo_url: partner.logo_url ?? null,
                  logo_dark_bg: partner.logo_dark_bg ?? false,
                  description: partner.description ?? null,
                }
              : null,
          };
          eventRoutes.push({
            path: `/events/${ev.id}`,
            priority: '0.6',
            changefreq: 'weekly',
            lastmod: (ev.updated_at || ev.event_date || '').slice(0, 10) || undefined,
            meta: {
              title: `${ev.title} | Event – d365.se`,
              description:
                (ev.description || '').slice(0, 155) ||
                `${ev.title} – Microsoft Dynamics 365-event. Läs mer och anmäl dig på d365.se.`,
            },
          });
        }
        console.log(`  📦 Found ${eventRoutes.length} event routes from Supabase`);
      } else {
        console.warn(`  ⚠️  Events fetch failed: ${res.status}`);
      }

      // ── Webinar och temainbjudningar: publika vyer utan deltagarlänkar ──
      const webinarUrl = `${supaUrl}/rest/v1/webinars_public?select=${WEBINAR_PUBLIC_SELECT}&order=starts_at.asc`;
      const webinarRes = await fetch(webinarUrl, { headers: { apikey: supaKey, Authorization: `Bearer ${supaKey}` } });
      if (webinarRes.ok) {
        const rows = (await webinarRes.json()) as PublicWebinar[];
        CONTENT_INVITES.webinars = rows;
        for (const webinar of rows) {
          WEBINARS_BY_SLUG[webinar.slug] = webinar;
          webinarRoutes.push({
            path: `/webinar/${webinar.slug}`,
            priority: '0.7',
            changefreq: 'weekly',
            lastmod: (webinar.updated_at || webinar.created_at || '').slice(0, 10) || undefined,
            meta: { title: `${webinar.title} | Webinar`, description: webinar.description.slice(0, 155) },
          });
          webinarRoutes.push({ path: `/tack/webinar/${webinar.slug}`, priority: '0.1', changefreq: 'yearly', sitemap: false });
        }
        console.log(`  📦 Found ${rows.length} webinar routes from Supabase`);
      } else {
        console.warn(`  ⚠️  Webinars fetch failed: ${webinarRes.status}`);
      }

      // ── Miljonfrågan: bara publicerade frågor (vyn döljer utkast och opublicerade kommentarer) ──
      const mfRes = await fetch(`${supaUrl}/rest/v1/miljonfragor_public?select=${MF_PUBLIC_SELECT}&order=published_at.desc,number.desc`, { headers: { apikey: supaKey, Authorization: `Bearer ${supaKey}` } });
      if (mfRes.ok) {
        const rows = (await mfRes.json()) as PublicMiljonfraga[];
        MILJONFRAGOR.length = 0;
        MILJONFRAGOR.push(...rows);
        for (const q of rows) {
          miljonfragaRoutes.push({
            path: `/miljonfragan/${q.slug}`,
            priority: '0.6',
            changefreq: 'weekly',
            lastmod: (q.updated_at || q.published_at || '').slice(0, 10) || undefined,
            meta: { title: q.seo_title || `${q.question} | Miljonfrågan`, description: (q.seo_description || `Miljonfråga ${q.number} från d365.se: ${q.question}`).slice(0, 155) },
          });
        }
        console.log(`  📦 Found ${rows.length} Miljonfrågan routes from Supabase`);
      } else {
        console.warn(`  ⚠️  Miljonfrågan fetch failed: ${mfRes.status}`);
      }

      const inviteUrl = `${supaUrl}/rest/v1/knowledge_articles?select=id,title,description,url,slug,theme,published_at,created_at&is_published=eq.true&theme=not.is.null&order=published_at.desc`;
      const inviteRes = await fetch(inviteUrl, { headers: { apikey: supaKey, Authorization: `Bearer ${supaKey}` } });
      if (inviteRes.ok) {
        CONTENT_INVITES.articles = (await inviteRes.json()) as ContentInviteData['articles'];
      }

      // ── Partnernytt: published articles with complete share metadata ──
      const pnUrl = `${supaUrl}/rest/v1/partner_news?select=id,partner_id,source_org,editorial_title,summary,source_url,source_type,product_area,product_areas,news_type,industry,image_url,news_date,event_date,is_featured,show_on_home,show_on_partner_profile,show_on_product_page,status,published_at,created_at,updated_at&status=eq.published&order=news_date.desc`;
      const pnRes = await fetch(pnUrl, {
        headers: { apikey: supaKey, Authorization: `Bearer ${supaKey}` },
      });
      if (pnRes.ok) {
        const newsItems = (await pnRes.json()) as PartnerNewsItem[];
        for (const item of newsItems) {
          const partner = item.partner_id ? publicPartners.get(item.partner_id) : undefined;
          const hydratedItem: PartnerNewsItem = {
            ...item,
            partner: partner
              ? { id: partner.id, name: partner.name, slug: partner.slug, logo_url: partner.logo_url ?? null }
              : null,
          };
          PARTNER_NEWS_BY_ID[item.id] = hydratedItem;
          partnerNewsRoutes.push({
            path: `/partnernytt/artikel/${item.id}`,
            priority: '0.6',
            changefreq: 'monthly',
            lastmod: (item.updated_at || item.published_at || item.news_date || '').slice(0, 10) || undefined,
            meta: {
              title: `${item.editorial_title}${partner?.name ? ` | ${partner.name}` : ''} | Partnernytt`,
              description: item.summary.slice(0, 155),
            },
          });
        }
        console.log(`  📦 Found ${partnerNewsRoutes.length} Partnernytt routes from Supabase`);
      } else {
        console.warn(`  ⚠️  Partnernytt fetch failed: ${pnRes.status}`);
      }

      // ── Aktuellt: d365.se:s publicerade analyser med egen delningsmetadata ──
      const akUrl = `${supaUrl}/rest/v1/knowledge_articles?select=${AKTUELLT_PUBLIC_SELECT}&content_type=eq.aktuellt&is_published=eq.true&order=published_at.desc`;
      const akRes = await fetch(akUrl, { headers: { apikey: supaKey, Authorization: `Bearer ${supaKey}` } });
      if (akRes.ok) {
        const rows = (await akRes.json()) as AktuelltArticleData[];
        for (const a of rows) {
          if (!a.slug) continue;
          AKTUELLT_BY_SLUG[a.slug] = a;
          aktuelltRoutes.push({
            path: `/aktuellt/${a.slug}`,
            priority: '0.6',
            changefreq: 'monthly',
            lastmod: (a.fact_checked_at || a.updated_at || a.published_at || '').slice(0, 10) || undefined,
            meta: {
              title: `${a.title} | Aktuellt | d365.se`,
              description: (a.description || a.title).slice(0, 155),
            },
          });
        }
        console.log(`  📦 Found ${aktuelltRoutes.length} Aktuellt routes from Supabase`);
      } else {
        console.warn(`  ⚠️  Aktuellt fetch failed: ${akRes.status}`);
      }

      // ── Word-artiklar från redaktionen: hela texten förgenereras på /artiklar/<adress>/ ──
      const eaUrl = `${supaUrl}/rest/v1/knowledge_articles?select=${EDITOR_ARTICLE_PUBLIC_SELECT}&is_published=eq.true&content_type=eq.artikel&body_html=not.is.null&order=published_at.desc`;
      const eaRes = await fetch(eaUrl, { headers: { apikey: supaKey, Authorization: `Bearer ${supaKey}` } });
      if (eaRes.ok) {
        const rows = (await eaRes.json()) as EditorArticleRow[];
        for (const a of rows) {
          if (!a.slug || !a.body_html) continue;
          EDITOR_ARTICLES_BY_SLUG[a.slug] = a;
          articleRoutes.push({
            path: `/artiklar/${a.slug}`,
            priority: '0.7',
            changefreq: 'monthly',
            lastmod: (a.updated_at || a.published_at || '').slice(0, 10) || undefined,
            meta: {
              title: `${a.meta_title || a.title} | d365.se`,
              description: (a.meta_description || a.description || a.title).slice(0, 155),
            },
          });
        }
        console.log(`  📦 Found ${Object.keys(EDITOR_ARTICLES_BY_SLUG).length} Word article routes from Supabase`);
      } else {
        console.warn(`  ⚠️  Word articles fetch failed: ${eaRes.status}`);
      }

      // ── Knowledge articles: published, internal urls only (Word-artiklar hanteras ovan) ──
      const kaUrl = `${supaUrl}/rest/v1/knowledge_articles?select=title,description,url,updated_at,published_at&is_published=eq.true&content_type=neq.aktuellt&body_html=is.null&url=like.%2F%25`;
      const kaRes = await fetch(kaUrl, {
        headers: { apikey: supaKey, Authorization: `Bearer ${supaKey}` },
      });
      if (kaRes.ok) {
        const articles = (await kaRes.json()) as Array<{
          title: string;
          description: string | null;
          url: string;
          updated_at: string;
          published_at: string | null;
        }>;
        for (const a of articles) {
          if (!a.url || !a.url.startsWith('/')) continue;
          articleRoutes.push({
            path: a.url,
            priority: '0.7',
            changefreq: 'monthly',
            lastmod: (a.updated_at || a.published_at || '').slice(0, 10) || undefined,
            meta: {
              title: `${a.title} | d365.se`,
              description:
                (a.description || '').slice(0, 155) ||
                `${a.title} – Läs mer i Kunskapscentret på d365.se.`,
            },
          });
        }
        console.log(`  📦 Found ${articleRoutes.length} knowledge article routes from Supabase`);
      } else {
        console.warn(`  ⚠️  Knowledge articles fetch failed: ${kaRes.status}`);
      }
    } else {
      console.warn('  ⚠️  Skipping dynamic routes: missing VITE_SUPABASE_URL/KEY');
    }
  } catch (err: any) {
    console.warn(`  ⚠️  Dynamic routes fetch error: ${err.message}`);
  }

  const isvRoutes: PrerenderRoute[] = isvSnapshot.products.filter(s => !['power-bi', 'fabric'].includes(s.solution_id)).map(s => ({ path: `/isv/produkt/${s.solution_id}`, priority: '0.6', changefreq: 'monthly', lastmod: s.updated_at?.slice(0, 10), meta: { title: `${s.name} | Funktioner och användning`, description: s.short_description || s.what || s.name } }));
  // Företagsprofiler finns bara för leverantörer med aktiv ISV Presence och minst en publicerad produkt.
  const isvVendorRoutes: PrerenderRoute[] = (isvSnapshot.vendors as { slug: string; name: string; description?: string | null; premium_vendor?: boolean | null }[])
    .filter(v => v.premium_vendor === true && isvSnapshot.products.some(p => (p as { vendor_slug?: string | null }).vendor_slug === v.slug))
    .map(v => ({ path: `/isv/leverantor/${v.slug}`, priority: '0.6', changefreq: 'monthly', meta: { title: `${v.name} | Tilläggslösningar för Dynamics 365`, description: (v.description || `${v.name} levererar tilläggslösningar för Dynamics 365.`).replace(/\s+/g, ' ').trim() } }));
  return [...partnerRoutes, ...basicPartnerRoutes, ...eventRoutes, ...webinarRoutes, ...miljonfragaRoutes, ...articleRoutes, ...partnerNewsRoutes, ...aktuelltRoutes, ...isvRoutes, ...isvVendorRoutes];
}
