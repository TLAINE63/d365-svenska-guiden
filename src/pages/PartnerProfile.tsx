import { useState, useEffect, useMemo } from "react";
import { useParams, useSearchParams, useNavigate, Navigate } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PartnerVideoModal from "@/components/PartnerVideoModal";
import { extractYouTubeId } from "@/lib/youtube";
import PartnerRequestDialog from "@/components/PartnerRequestDialog";
import PartnerEventsSection from "@/components/PartnerEventsSection";
import PartnerEditorialFaqSection from "@/components/partner/PartnerEditorialFaqSection";
import PartnerPublicSourcesSection from "@/components/partner/PartnerPublicSourcesSection";
import PartnerAiVisibilityCard from "@/components/PartnerAiVisibilityCard";
import ExtendedCompetenciesSection, { competencyKnowsAbout } from "@/components/partner/ExtendedCompetenciesSection";
import PremiumProfile from "@/components/partner/PremiumProfile";
import { productionBrandTheme } from "@/data/premiumProfileRollout";
import { usePublishedPartnerDesigns } from "@/data/publishedPartnerDesigns";
import { getAvailableTabs, resolveInitialTab, TAB_META } from "@/components/partner/PartnerProductTabs";
import type { TabKey } from "@/components/partner/types";
import { usePartner, DatabasePartner } from "@/hooks/usePartners";
import { productPageSeo } from "@/lib/partnerProductSeo";
import { slugToProductName, productNameToSlug, buildPartnerProductPath } from "@/lib/partnerProductSlug";
import SEOHead from "@/components/SEOHead";
import { PartnerOrganizationSchema, BreadcrumbSchema } from "@/components/StructuredData";
import { buildMetaTitle } from "@/lib/metaTitle";
import { buildMetaDescription } from "@/lib/metaDescription";
import { trackPartnerView } from "@/utils/trackPartnerView";
import { trackPartnerCardEvent, trackPartnerEvent, isReturningVisitorForPartner } from "@/utils/trackPartnerEvent";
import { trackPartnerFunnel } from "@/lib/partnerSearchFunnel";

interface PartnerProfileProps {
 initialData?: DatabasePartner | null;
}

const PartnerProfile = ({ initialData }: PartnerProfileProps = {}) => {
 const { slug, productSlug } = useParams<{ slug: string; productSlug?: string }>();
 const [searchParams] = useSearchParams();
 const navigate = useNavigate();
 usePublishedPartnerDesigns();

 // Produkt från URL-subpath (/partner/:slug/:productSlug/) har högsta prioritet.
 const productFromPath = useMemo(
 () => slugToProductName(productSlug),
 [productSlug],
 );

 // Legacy: ?product=… → 301-liknande klient-redirect till nytt slug-format
 // så SEO konsolideras till en (1) canonical URL per partner+produkt.
 useEffect(() => {
 if (productFromPath) return; // redan på nya URL:en
 if (!slug) return;
 const legacyProduct = searchParams.get("product");
 if (!legacyProduct) return;
 const productSlugFromLegacy = productNameToSlug(legacyProduct);
 if (!productSlugFromLegacy) return;
 // Behåll övriga query-params (industry, companySize, geography, revenue)
 const rest = new URLSearchParams(searchParams);
 rest.delete("product");
 const restQs = rest.toString();
 const target =
 buildPartnerProductPath(slug, productSlugFromLegacy) +
 (restQs ? `?${restQs}` : "");
 navigate(target, { replace: true });
 }, [productFromPath, slug, searchParams, navigate]);

 // Filter context: URL subpath / URL query > sessionStorage (set by PartnerCard)
 const stashedParams = useMemo(() => {
 if (typeof window === "undefined" || !slug) return new URLSearchParams();
 const base = new URLSearchParams(searchParams.toString());
 if (productFromPath && !base.get("product")) {
 base.set("product", productFromPath);
 }
 if (base.toString()) return base;
 try {
 const stashed = sessionStorage.getItem(`partner-context:${slug}`);
 return stashed ? new URLSearchParams(stashed) : new URLSearchParams();
 } catch {
 return new URLSearchParams();
 }
 }, [slug, searchParams, productFromPath]);

  const selectedProduct = stashedParams.get("product") || undefined;
  const selectedIndustry = stashedParams.get("industry") || undefined;
  const { data: dbPartner, isLoading } = usePartner(slug);

  // Use initialData for SSR, then hydrate with live data from DB
  const partner = dbPartner ?? initialData ?? null;

  const initialTabKey = useMemo<TabKey>(() => resolveInitialTab(productFromPath, selectedProduct), [productFromPath, selectedProduct]);
  const [chosenTab, setChosenTab] = useState<TabKey>(initialTabKey);
  useEffect(() => setChosenTab(initialTabKey), [initialTabKey]);
  const tabs = useMemo(() => (partner ? getAvailableTabs(partner) : []), [partner]);
  const activeTab: TabKey | undefined = tabs.includes(chosenTab) ? chosenTab : tabs[0];
  const activeTabProduct = activeTab ? TAB_META[activeTab].label : null;

  // Produktbyte uppdaterar adressen till produktens undersida utan omladdning, som tidigare.
  const selectTab = (tab: TabKey) => {
    setChosenTab(tab);
    if (!partner || typeof window === "undefined") return;
    const newPath = buildPartnerProductPath(partner.slug, TAB_META[tab].slug);
    if (window.location.pathname !== newPath) window.history.replaceState(null, "", newPath + window.location.search);
  };

  const [videoOpen, setVideoOpen] = useState(false);
  const [requestOpen, setRequestOpen] = useState(false);

  const openRequest = () => {
    setRequestOpen(true);
    if (!slug) return;
    const partnerId = (dbPartner as DatabasePartner | undefined)?.id || null;
    // Kortspecifik handling och nivå 4 (lead): besökaren begär kontakt via profilen
    trackPartnerCardEvent("klick_stall_fraga", { slug, id: partnerId }, "verifierad", activeTabProduct || selectedProduct || null);
    trackPartnerEvent({ event: "partner_contact_request", partnerSlug: slug, partnerId, metadata: { mode: "contact" } });
  };

 // Track profile visit (one per slug per mount)
 const validSlug = (dbPartner as DatabasePartner | undefined)?.slug;
 useEffect(() => {
 // Spåra bara när partnern finns och med dess riktiga slug (aldrig URL-värdet).
 if (!slug || !validSlug || validSlug !== slug) return;
 const partnerId = (dbPartner as DatabasePartner | undefined)?.id || null;
 void trackPartnerView(slug, "profile_visit", `/partner/${slug}`, partnerId);
 // Nivå 2 – engagemang: profilbesök och återbesök
 const returning = isReturningVisitorForPartner(slug);
 trackPartnerEvent({
  event: returning ? "partner_profile_return" : "partner_profile_view",
  partnerSlug: slug,
  partnerId,
 });
 trackPartnerFunnel("partner_profile_viewed", { partner_slug: slug });
 // eslint-disable-next-line react-hooks/exhaustive-deps
 }, [slug, validSlug]);

 // Nivå 2 – engagemang: klick på kundcase och kompetensområden (delegerat)
 const handleProfileEngagementClick = (e: React.MouseEvent<HTMLDivElement>) => {
  if (!slug) return;
  const target = (e.target as HTMLElement)?.closest?.("[data-engagement]") as HTMLElement | null;
  if (!target) return;
  const kind = target.getAttribute("data-engagement");
  if (kind !== "case" && kind !== "competency") return;
  trackPartnerEvent({
   event: kind === "case" ? "partner_case_click" : "partner_competency_click",
   partnerSlug: slug,
   partnerId: (dbPartner as DatabasePartner | undefined)?.id || null,
   metadata: { label: (target.getAttribute("data-engagement-label") || target.textContent || "").slice(0, 120) },
  });
  if (kind === "case") {
   trackPartnerCardEvent(
    "klick_kundcase",
    { slug, id: (dbPartner as DatabasePartner | undefined)?.id || null },
    "verifierad",
    activeTabProduct || selectedProduct || null,
   );
  }
 };

 if (isLoading && !initialData) {
 return (
 <div className="min-h-screen bg-background">
 <Navbar />
 <main>
 <div className="container mx-auto px-4 py-10 mt-16">
 <div className="animate-pulse text-center text-muted-foreground">
 Laddar partnerinformation...
 </div>
 </div>
 </main>
 <Footer />
 </div>
 );
 }

 if (!partner) {
 // 301-liknande redirect till partnerlistan för att undvika soft-404 i Google
 return <Navigate to="/alla-d365-partners/" replace />;
 }

  // Produktens egen video går före partnerns allmänna.
  const pf = ((partner as any).product_filters || {}) as Record<string, { youtubeVideoId?: string } | undefined>;
  const videoKeys = activeTab === "crm" ? ["crm", "sales", "service"] : activeTab ? [activeTab] : [];
  const videoId = extractYouTubeId(videoKeys.map((k) => pf[k]?.youtubeVideoId).find(Boolean) || (partner as any).youtube_video_id);

 const seoApps = (partner.applications || []).slice(0, 3).join(", ");
 // Bara godkända produktadresser är egna sökbara sidor; övriga följer huvudprofilen (titel, beskrivning, canonical).
 const ownPage = productPageSeo(partner, productSlug);
 const seoTitle = buildMetaTitle(ownPage
 ? { baseTitle: ownPage.title }
 : { baseTitle: `${partner.name} – Dynamics 365-partner`, primaryKeyword: "Dynamics 365" }).value;
 const seoDescription = buildMetaDescription([
 ownPage?.description,
 partner.description,
 seoApps
 ? `${partner.name} är en Microsoft Dynamics 365-partner med fokus på ${seoApps}. Se kompetenser, referenser och kontakta dem via d365.se.`
 : undefined,
 `${partner.name} är en Microsoft Dynamics 365-partner som hjälper svenska företag med implementation, support och utveckling.`,
 ]);
 // Rubriken nämner produktområdet på egna produktsidor, så länge det området är valt.
 const pathTab = productFromPath ? resolveInitialTab(productFromPath, undefined) : undefined;
 const headingSuffix = ownPage && activeTab && activeTab === pathTab ? ownPage.title.replace(/^[^:]*:\s*/, "") : undefined;
 // Sociala tjänster visar inte SVG; använd då den gemensamma partnerbilden.
 const rasterLogo = partner.logo_url && /\.(png|jpe?g|webp)(\?|$)/i.test(partner.logo_url) ? partner.logo_url : null;

 return (
 <div className="min-h-screen bg-gradient-to-b from-background via-background to-muted/30">
 <SEOHead
 title={seoTitle}
 description={seoDescription}
 canonicalPath={buildPartnerProductPath(partner.slug, ownPage ? productSlug : undefined)}
 keywords={[partner.name, "Dynamics 365", "Microsoft partner", ...(partner.applications || [])].join(", ")}
 ogImage={rasterLogo ?? "https://d365.se/og-partner.png"}
 ogImageWidth={rasterLogo ? 0 : undefined}
 ogImageHeight={rasterLogo ? 0 : undefined}
 ogImageAlt={`${partner.name} – Microsoft Dynamics 365-partner`}
 ogType="website"
 />
 <PartnerOrganizationSchema
 name={partner.name}
 description={partner.description}
 slug={partner.slug}
 website={partner.website}
 logoUrl={partner.logo_url || undefined}
 applications={partner.applications || []}
 extraKnowsAbout={competencyKnowsAbout((partner as any)?.extended_competencies)}
 />
 <BreadcrumbSchema
 items={[
 { name: "Hem", url: "https://d365.se/" },
 { name: "Välj partner", url: "https://d365.se/valjdynamics365partner/" },
 { name: partner.name, url: `https://d365.se/partner/${partner.slug}/` },
 ...(ownPage && productFromPath ? [{ name: productFromPath, url: `https://d365.se${buildPartnerProductPath(partner.slug, productSlug)}` }] : []),
 ]}
 />


 <Navbar />
 <main onClickCapture={handleProfileEngagementClick}>
  <PremiumProfile
    partner={partner}
    tab={activeTab ?? chosenTab}
    onSelectTab={selectTab}
    headingSuffix={headingSuffix}
    onContact={openRequest}
    onVideo={videoId ? () => setVideoOpen(true) : undefined}
    brandTheme={productionBrandTheme(partner.slug)}
    brandVariant={productionBrandTheme(partner.slug) ? "kompakt" : undefined}
    competenceExtras={<div data-engagement="competency" className="empty:hidden">
      <ExtendedCompetenciesSection competencies={(partner as any)?.extended_competencies} partnerName={partner.name} withSchema={false} />
    </div>}
    helpExtras={partner.id ? <PartnerEventsSection partnerId={partner.id} partnerName={partner.name} /> : undefined}
    editorialExtras={<>
      <PartnerPublicSourcesSection partner={partner as any} />
      <PartnerEditorialFaqSection partnerSlug={partner.slug} />
    </>}
  />
  {slug && <PartnerAiVisibilityCard slug={slug} partnerName={partner.name} />}
 </main>
 <Footer />

 <PartnerRequestDialog open={requestOpen} onOpenChange={setRequestOpen} partnerSlug={partner.slug} partnerName={partner.name} selectedProduct={activeTabProduct || selectedProduct} industry={selectedIndustry} mode="contact" />
 <PartnerVideoModal videoId={videoOpen ? videoId : null} partnerName={partner.name} onClose={() => setVideoOpen(false)} />
 </div>
 );
};

export default PartnerProfile;
