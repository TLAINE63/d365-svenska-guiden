import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { ArrowRight, ArrowUpRight, Bookmark, BookmarkCheck, Check, GitCompareArrows, Mail, MessageCircle, Minus, Phone } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEOHead from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { usePartner, type DatabasePartner } from "@/hooks/usePartners";
import { useShortlist } from "@/contexts/ShortlistContext";
import { useInquiry } from "@/contexts/InquiryContext";
import { buildTabData, getAvailableTabs, getIndustryPitchesForTab, TAB_META, type TabKey } from "@/components/partner/PartnerProductTabs";
import InformationStatusBadge from "@/components/partner/InformationStatusBadge";
import ContactPortrait from "@/components/partner/ContactPortrait";
import ProtectedContact from "@/components/partner/ProtectedContact";
import AiProfilePublic from "@/components/partner/AiProfilePublic";
import PartnerInsideEpisodes from "@/components/partner/PartnerInsideEpisodes";
import PartnerArticlesSection from "@/components/partner/PartnerArticlesSection";
import PartnerProfileNewsSection from "@/components/PartnerProfileNewsSection";
import PartnerResoldIsvProducts from "@/components/isv/PartnerResoldIsvProducts";
import AdvisoryOffer from "@/components/advisory/AdvisoryOffer";
import { mainContact } from "@/lib/partnerContacts";
import { hasDatedVerification } from "@/lib/publicationLevel";
import { optimizedLogo } from "@/lib/optimizedLogo";
import { nowrapBrand } from "@/lib/nowrapBrand";
import { formatSwedishBand } from "@/lib/utils";
import { premiumCustomerStory, targetSegment } from "@/lib/premiumCard";
import { PARTNER_PROFILE_CTA } from "@/lib/conversionCtas";
import { editorialQuestions, firstSentence, moduleOrder, primaryNextStep, splitCasesAndReferences, type NextStep, type ProfileModule } from "@/lib/premiumProfileView";

/** Isolerad förhandsvisning av Premiumprofil 2027. Indexeras inte, finns inte i sitemap och ändrar inga publicerade profiler. */
const PILOTS = [
  { slug: "fellowmind", name: "Fellowmind", note: "Bred Microsoftpartner med flera produktområden" },
  { slug: "4ps-sweden", name: "4PS Sweden", note: "Branschspecialist inom Business\u00A0Central för bygg och entreprenad" },
  { slug: "b3-elevate", name: "B3 Elevate", note: "CRM-specialist utan registrerade kundcase" },
  { slug: "bisqo", name: "Bisqo", note: "Business\u00A0Central med standardnära och paketerad leverans" },
];
const TEST_PARTNERS = [
  { slug: "adbriq", name: "adbriq", note: "Smal nisch" },
  { slug: "columbus", name: "Columbus", note: "Internationell, flera områden" },
  { slug: "vivicta", name: "Vivicta", note: "Många applikationer och egna tillägg" },
];
const BASE = "/forhandsvisning/premiumprofil";
const WRAP = "mx-auto w-full max-w-6xl px-5 sm:px-8";
const date = (v?: string | null) => (v ? v.slice(0, 10) : null);

export default function PremiumProfilePreview() {
  const { slug } = useParams();
  // Produktväxlaren fäster direkt under sajtens meny, vars höjd skiljer sig mellan dator och mobil.
  const [navHeight, setNavHeight] = useState(64);
  useEffect(() => {
    const nav = document.querySelector("[data-site-nav]");
    if (!nav) return;
    const update = () => setNavHeight(Math.round(nav.getBoundingClientRect().height));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(nav);
    return () => observer.disconnect();
  }, []);
  return (
    <div className="min-h-screen bg-background">
      <SEOHead title="Förhandsvisning: Premiumprofil 2027" description="Intern förhandsvisning av ny partnerprofil på d365.se." canonicalPath={`${BASE}/`} noIndex />
      <Helmet><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700&family=Sora:wght@400;500;600;700&display=swap" /></Helmet>
      <Navbar />
      <main style={{ "--preview-nav": `${navHeight}px` } as CSSProperties} className="partner-profile-premium mt-16 bg-background pb-20 text-foreground lg:pb-0 max-sm:[&_li_.whitespace-nowrap]:whitespace-normal">
        {slug ? <Profile slug={slug} /> : <PreviewIndex />}
      </main>
      <Footer />
    </div>
  );
}

function PreviewBanner({ current }: { current?: string }) {
  return (
    <div className="border-b border-border bg-muted text-xs text-muted-foreground">
      <div className={`${WRAP} flex flex-wrap items-center gap-x-4 gap-y-1 py-2`}>
        <span className="font-semibold text-foreground">Förhandsvisning: Premiumprofil 2027</span>
        <span>Visas inte för besökare och ersätter inte den publicerade profilen.</span>
        <span className="flex flex-wrap gap-x-3 gap-y-1 sm:ml-auto">
          {[...PILOTS, ...TEST_PARTNERS].map((p) => <Link key={p.slug} to={`${BASE}/${p.slug}/`} aria-current={p.slug === current ? "page" : undefined} className={p.slug === current ? "font-semibold text-foreground" : "underline underline-offset-4"}>{p.name}</Link>)}
        </span>
      </div>
    </div>
  );
}

function PreviewIndex() {
  const list = (title: string, items: typeof PILOTS) => (
    <div>
      <h2 className="mb-3 text-lg font-semibold">{title}</h2>
      <ul className="divide-y divide-border border-y border-border">
        {items.map((p) => <li key={p.slug}><Link to={`${BASE}/${p.slug}/`} className="flex items-center justify-between gap-4 py-4 hover:text-primary"><span><span className="block font-semibold">{p.name}</span><span className="text-sm text-muted-foreground">{p.note}</span></span><ArrowRight className="h-4 w-4 shrink-0" aria-hidden /></Link></li>)}
      </ul>
    </div>
  );
  return <>
    <PreviewBanner />
    <div className={`${WRAP} max-w-3xl space-y-10 py-12`}>
      <div><h1 className="text-3xl font-semibold">Premiumprofil 2027, visuell prototyp</h1><p className="mt-3 text-muted-foreground">Samma mall för alla partner. Uppgifterna hämtas från partnernas publicerade profiler, och avsnitt utan underlag visas inte.</p></div>
      {list("Pilotpartner", PILOTS)}
      {list("Test av samma mall", TEST_PARTNERS)}
      <p className="text-sm text-muted-foreground">Kontroll av Grundprofil: <Link to="/basic/be-terna/" className="underline underline-offset-4">BE-terna</Link> använder den befintliga sidan, som är oförändrad.</p>
    </div>
  </>;
}

function Section({ n, id, title, lead, tone = "plain", children }: { n: string; id: string; title: string; lead?: ReactNode; tone?: "plain" | "editorial"; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-rubrik`} className={`scroll-mt-44 border-t border-border py-10 sm:py-14 ${tone === "editorial" ? "bg-muted" : ""}`}>
      <div className={`${WRAP} grid gap-6 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-14`}>
        <div>
          <p className="text-sm font-semibold text-accent">{n}</p>
          <h2 id={`${id}-rubrik`} className="mt-1 text-2xl font-semibold leading-snug">{title}</h2>
          {lead && <div className="mt-3 text-sm leading-relaxed text-muted-foreground">{lead}</div>}
        </div>
        <div className="min-w-0 space-y-10">{children}</div>
      </div>
    </section>
  );
}

function Fact({ label, children }: { label: ReactNode; children: ReactNode }) {
  return <div className="border-t border-border pt-3"><dt className="text-xs font-semibold text-muted-foreground">{label}</dt><dd className="mt-1 leading-relaxed">{children}</dd></div>;
}

function Module({ title, source, children }: { title: ReactNode; source?: ReactNode; children: ReactNode }) {
  return <div><h3 className="text-lg font-semibold">{title}</h3>{source && <p className="mt-1 text-xs text-muted-foreground">{source}</p>}<div className="mt-4">{children}</div></div>;
}

function More({ label, text }: { label: string; text?: string | null }) {
  if (!text?.trim()) return null;
  return <details className="mt-3 text-sm"><summary className="cursor-pointer font-medium text-accent">{label}</summary><p className="mt-2 whitespace-pre-line leading-relaxed text-muted-foreground">{nowrapBrand(text.trim())}</p></details>;
}

function Profile({ slug }: { slug: string }) {
  const { data: partner, isLoading, isError } = usePartner(slug);
  const [params, setParams] = useSearchParams();
  const shortlist = useShortlist();
  const inquiry = useInquiry();

  if (isLoading) return <><PreviewBanner current={slug} /><p className={`${WRAP} py-16 text-muted-foreground`}>Laddar partnerns uppgifter…</p></>;
  if (isError || !partner) return <><PreviewBanner current={slug} /><div className={`${WRAP} py-16`}><h1 className="text-2xl font-semibold">Ingen publicerad Premiumprofil med den adressen</h1><p className="mt-3 text-muted-foreground">Förhandsvisningen använder bara publicerade partnerprofiler. <Link to={`${BASE}/`} className="underline underline-offset-4">Till pilotpartnerna</Link></p></div></>;

  const tabs = getAvailableTabs(partner);
  const requested = params.get("produkt") as TabKey | null;
  const tab = requested && tabs.includes(requested) ? requested : tabs[0];
  if (!tab) return <><PreviewBanner current={slug} /><p className={`${WRAP} py-16 text-muted-foreground`}>Partnern har inga registrerade Dynamics&nbsp;365-områden.</p></>;

  const p = partner as DatabasePartner & Record<string, any>;
  const meta = TAB_META[tab];
  const data = buildTabData(partner, tab);
  const dp = (data.deliveryProfile || {}) as Record<string, string | undefined>;
  // Toppnivåns kundlista kompletterar bara när partnern har ett enda produktområde; annars riskerar referenser hamna under fel produkt.
  const examples = data.customerExamples.length ? data.customerExamples : tabs.length === 1 ? (p.customer_examples as string[] | undefined) || [] : [];
  const split = splitCasesAndReferences(examples, data.customerCaseLinks);
  const story = premiumCustomerStory(partner.slug, tab === "crm" ? "sales" : tab, examples, data.customerCaseLinks);
  const implementations = data.apps.map((a) => [a, p.implementations_per_app?.[a]] as const).filter(([, v]) => v);
  const segment = targetSegment(data.companySize);
  // En beskrivning per bransch; partnern kan ha registrerat flera för samma bransch.
  const pitches = getIndustryPitchesForTab(partner, tab, data.industries).filter((x, i, all) => all.findIndex((y) => y.industry === x.industry) === i);
  const main = mainContact(partner as Parameters<typeof mainContact>[0]);
  const contact = data.contact?.name ? data.contact : main;
  const website = (p.website as string | undefined) || null;
  const saved = shortlist.isSaved(partner.slug);
  const differentiators = ((p.key_differentiators as string[] | undefined) || []).slice(0, 3);
  const verified = hasDatedVerification(partner);
  const order = moduleOrder({ productAreas: tabs.length, hasIndustrySolution: data.industryApps.length > 0 });
  const bcProject = tab === "bc" ? (p.delivery_profile as Record<string, any> | null) : null;
  const international = data.geography.some((g) => ["Europa", "Globalt"].includes(g));
  const questions = editorialQuestions({
    productLabel: meta.label, productAreas: tabs.length, caseCount: split.cases.length, referenceCount: split.references.length,
    industrySolutionName: data.industryApps[0] ? `partnerns branschlösning (${data.industryApps[0].name})` : null,
    partnerText: [data.keyPoints.join(" "), data.whyChoose, dp.deliveryModel].filter(Boolean).join(" "), international, hasAiProfile: Boolean(p.ai_profile),
  });
  const primary = primaryNextStep({ saved, savedCount: shortlist.items.length });
  const hasResults = split.cases.length + split.references.length + implementations.length > 0;

  const contactPartner = () => inquiry.open({ partners: [{ slug: partner.slug, name: partner.name }], type: "partner", productArea: meta.label });
  const toggleSave = () => shortlist.toggle({ slug: partner.slug, name: partner.name, url: `/partner/${partner.slug}/`, verified });
  const selectTab = (k: TabKey) => setParams((prev) => { const next = new URLSearchParams(prev); next.set("produkt", k); return next; }, { replace: true, preventScrollReset: true });
  let count = 0;
  const num = () => String(++count).padStart(2, "0");

  const steps: Record<NextStep, { title: string; text: string; action: ReactNode }> = {
    spara: { title: saved ? "Sparad i Min plan" : "Spara i Min plan", text: "Samla de partner ni vill titta närmare på. Inget skickas till partnern.", action: <Button variant={primary === "spara" ? "default" : "outline"} onClick={toggleSave} className="w-full">{saved ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}{saved ? "Ta bort ur Min plan" : "Spara i Min plan"}</Button> },
    jamfor: { title: "Jämför partner", text: `Ställ ${partner.name} bredvid andra partner med samma uppgifter sida vid sida.`, action: <Button asChild variant={primary === "jamfor" ? "default" : "outline"} className="w-full"><Link to={`/jamfor-partners/?a=${partner.slug}`}><GitCompareArrows className="h-4 w-4" />Jämför partner</Link></Button> },
    radgivning: { title: "Boka rådgivning", text: "Kostnadsfritt samtal med d365.se om ert behov. Ingen partner deltar.", action: <Button asChild variant="outline" className="w-full"><a href="#radgivning"><MessageCircle className="h-4 w-4" />Prata med d365.se</a></Button> },
    kontakt: { title: "Kontakta partnern", text: `Förfrågan går bara till ${partner.name}, och bara om ni godkänner det i formuläret.`, action: <Button variant={primary === "kontakt" ? "default" : "outline"} onClick={contactPartner} className="w-full">{PARTNER_PROFILE_CTA.primary}<ArrowRight className="h-4 w-4" /></Button> },
  };

  const modules: Record<ProfileModule, ReactNode> = {
    produktbredd: tabs.length > 1 && (
      <Module key="produktbredd" title={`${partner.name} arbetar med ${tabs.length} produktområden`} source="Partnerns egna uppgifter per område">
        <ul className="divide-y divide-border border-y border-border">
          {tabs.map((k) => { const first = buildTabData(partner, k).keyPoints[0]; return (
            <li key={k} className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:gap-5">
              <span className="flex shrink-0 items-center gap-2 font-semibold sm:w-56"><img src={TAB_META[k].icon} alt="" aria-hidden className="h-5 w-5" />{nowrapBrand(TAB_META[k].short)}</span>
              <span className="min-w-0 flex-1 text-sm text-muted-foreground">{first ? nowrapBrand(first) : "Registrerat produktområde"}</span>
              {k === tab ? <span className="shrink-0 text-xs font-semibold text-accent">Visas nu</span> : <button type="button" onClick={() => selectTab(k)} className="shrink-0 text-left text-sm font-semibold text-primary underline underline-offset-4">Visa området</button>}
            </li>); })}
        </ul>
      </Module>
    ),
    branschlosning: data.industryApps.length > 0 && (
      <Module key="branschlosning" title="Egen branschlösning" source="Registrerad av partnern, publicerad i Microsoft Marketplace">
        <ul className="space-y-4">
          {data.industryApps.map((app) => (
            <li key={app.url || app.name} className="rounded-lg border border-border border-l-4 border-l-accent bg-card p-5 sm:p-6">
              <p className="text-xl font-semibold">{app.name}</p>
              {app.description && <p className="mt-1 leading-relaxed">{nowrapBrand(app.description)}</p>}
              <p className="mt-3 text-sm text-muted-foreground">{[app.industry, app.application && nowrapBrand(`Byggd för ${app.application}`)].filter(Boolean).map((x, i) => <span key={i}>{i > 0 && " · "}{x}</span>)}</p>
              {app.url && <a href={app.url} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline underline-offset-4">Visa lösningen i Microsoft Marketplace<ArrowUpRight className="h-4 w-4" aria-hidden /></a>}
            </li>
          ))}
        </ul>
      </Module>
    ),
    erbjudande: (data.keyPoints.length > 0 || data.whyChoose || data.apps.length > 1) && (
      <Module key="erbjudande" title={nowrapBrand(`Vad ${partner.name} gör inom ${meta.label}`)} source="Partnerns egen beskrivning">
        {data.apps.length > 1 && <p className="mb-4 flex flex-wrap gap-2">{data.apps.map((a) => <span key={a} className="rounded border border-border bg-card px-2.5 py-1 text-sm">{nowrapBrand(a)}</span>)}</p>}
        {data.keyPoints.length > 0 && <ul className="grid gap-x-10 gap-y-3 sm:grid-cols-2">{data.keyPoints.slice(0, 4).map((k) => <li key={k} className="flex gap-3 leading-relaxed"><Check className="mt-1 h-4 w-4 shrink-0 text-accent" aria-hidden />{nowrapBrand(k)}</li>)}</ul>}
        <More label={`Därför väljer kunder ${partner.name}, enligt partnern`} text={data.whyChoose} />
        {data.landingPageUrl && <a href={data.landingPageUrl} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline underline-offset-4">{nowrapBrand(`Partnerns sida om ${meta.short}`)}<ArrowUpRight className="h-4 w-4" aria-hidden /></a>}
      </Module>
    ),
    leverans: (dp.deliveryModel || bcProject?.methodology || bcProject?.bc_project_weeks_min) && (
      <Module key="leverans" title="Projekt- och leveransmodell" source="Partnerns egna uppgifter">
        {dp.deliveryModel && <p className="leading-relaxed">{nowrapBrand(firstSentence(dp.deliveryModel) || "")}</p>}
        {(bcProject?.methodology || bcProject?.bc_project_weeks_min || bcProject?.bc_project_cost_band) && <dl className="mt-4 grid gap-x-10 gap-y-4 sm:grid-cols-3">
          {bcProject?.methodology && <Fact label="Metodik">{bcProject.methodology}</Fact>}
          {bcProject?.bc_project_weeks_min && bcProject?.bc_project_weeks_max && <Fact label="Typisk projektlängd">{bcProject.bc_project_weeks_min}–{bcProject.bc_project_weeks_max} veckor</Fact>}
          {bcProject?.bc_project_cost_band && <Fact label="Typiskt projektspann (kr)">{formatSwedishBand(bcProject.bc_project_cost_band)}</Fact>}
        </dl>}
        {dp.deliveryModel && firstSentence(dp.deliveryModel) !== dp.deliveryModel.trim() && <More label="Läs partnerns hela beskrivning av samarbetet" text={dp.deliveryModel} />}
      </Module>
    ),
    bransch: data.industries.length > 0 && (
      <Module key="bransch" title="Branschkompetens" source={nowrapBrand(`Fokusbranscher för ${meta.short}, enligt partnern`)}>
        <ul className="flex flex-wrap gap-2">{data.industries.map((i) => <li key={i} className="rounded border border-border bg-card px-3 py-1.5 text-sm font-medium">{i}</li>)}</ul>
        {pitches.map((x, i) => <More key={`${x.industry}-${i}`} label={`${x.industry}: så beskrivs erbjudandet`} text={x.text} />)}
      </Module>
    ),
    tillagg: <div key="tillagg" className="[&_h2]:text-lg [&_h2]:font-semibold empty:hidden"><PartnerResoldIsvProducts partnerSlug={partner.slug} partnerName={partner.name} tab={tab} /></div>,
    forvaltning: (dp.managedServices || dp.furtherDevelopment) && (
      <Module key="forvaltning" title="Support och förvaltning" source="Partnerns egna uppgifter">
        <div className="grid gap-x-10 gap-y-6 sm:grid-cols-2">
          {dp.managedServices && <div><p className="text-sm font-semibold">Efter driftstart</p><p className="mt-1 leading-relaxed text-muted-foreground">{nowrapBrand(firstSentence(dp.managedServices) || "")}</p><More label="Läs mer om förvaltningen" text={firstSentence(dp.managedServices) !== dp.managedServices.trim() ? dp.managedServices : null} /></div>}
          {dp.furtherDevelopment && <div><p className="text-sm font-semibold">När behoven förändras</p><p className="mt-1 leading-relaxed text-muted-foreground">{nowrapBrand(firstSentence(dp.furtherDevelopment) || "")}</p><More label="Läs mer om vidareutveckling" text={firstSentence(dp.furtherDevelopment) !== dp.furtherDevelopment.trim() ? dp.furtherDevelopment : null} /></div>}
        </div>
      </Module>
    ),
    ai: (p.ai_profile || dp.aiAutomation) && (
      <Module key="ai" title="AI, Copilot och agenter" source="Partnerns registrerade AI-profil">
        {dp.aiAutomation && <p className="mb-4 leading-relaxed">{nowrapBrand(firstSentence(dp.aiAutomation) || "")}</p>}
        {p.ai_profile && <AiProfilePublic profile={p.ai_profile} compact informationStatus={p.information_status} />}
      </Module>
    ),
  };

  return <>
    <PreviewBanner current={slug} />

    {/* 01 Vilka är partnern? Identiteten är stabil och ändras inte vid produktbyte. */}
    <header className="bg-card">
      <div className={`${WRAP} grid gap-8 py-10 sm:py-14 lg:grid-cols-[minmax(0,1fr)_19rem] lg:gap-14`}>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-accent">{num()} <span className="font-normal text-muted-foreground">Vilka är partnern?</span></p>
          <div className="mt-4 flex items-center gap-4">
            {partner.logo_url && <span className={`flex h-14 w-20 shrink-0 items-center justify-center rounded-md border border-border p-2 ${p.logo_dark_bg ? "bg-foreground" : "bg-card"}`}><img src={optimizedLogo(partner.logo_url)} alt={`${partner.name} logotyp`} className="max-h-full max-w-full object-contain" /></span>}
            <div className="min-w-0"><p className="text-xs text-muted-foreground">{nowrapBrand("Microsoft Dynamics 365-partner")}</p><h1 className="text-3xl font-semibold leading-tight sm:text-4xl">{partner.name}</h1></div>
          </div>
          {p.positioning_statement && <p className="mt-6 max-w-2xl text-xl leading-relaxed sm:text-2xl sm:leading-relaxed">{nowrapBrand(p.positioning_statement)}</p>}
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
            {verified && <InformationStatusBadge partner={partner as { information_status?: string | null; information_verified_at?: string | null }} showDate />}
            <ul className="flex flex-wrap gap-x-4 gap-y-2 text-sm" aria-label="Produktområden">{tabs.map((k) => <li key={k} className="flex items-center gap-1.5"><img src={TAB_META[k].icon} alt="" aria-hidden className="h-4 w-4" />{nowrapBrand(TAB_META[k].short)}</li>)}</ul>
          </div>
          {differentiators.length > 0 && <div className="mt-8 border-t border-border pt-5">
            <p className="text-xs font-semibold text-muted-foreground">{p.key_differentiators_source === "partner" ? "Det här särskiljer oss, enligt partnern" : "Det här särskiljer partnern, sammanställt av d365.se ur partnerns uppgifter"}</p>
            <ul className="mt-3 grid gap-x-8 gap-y-3 sm:grid-cols-3">{differentiators.map((d) => <li key={d} className="text-sm leading-relaxed">{nowrapBrand(d)}</li>)}</ul>
          </div>}
        </div>
        <aside aria-label={`Nästa steg med ${partner.name}`} className="hidden self-start rounded-lg border border-border bg-background p-4 lg:block">
          <div className="space-y-2">
            <Button onClick={contactPartner} className="w-full font-semibold">{PARTNER_PROFILE_CTA.primary}<ArrowRight className="h-4 w-4" /></Button>
            <Button variant="outline" onClick={toggleSave} className="w-full" aria-pressed={saved}>{saved ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}{saved ? "Sparad i Min plan" : "Spara i Min plan"}</Button>
            <Button asChild variant="outline" className="w-full"><Link to={`/jamfor-partners/?a=${partner.slug}`}><GitCompareArrows className="h-4 w-4" />Jämför partner</Link></Button>
          </div>
          <p className="mt-4 border-t border-border pt-3 text-sm text-muted-foreground">Osäker på om {partner.name} passar er? <a href="#radgivning" className="whitespace-nowrap font-semibold text-foreground underline underline-offset-4">Prata med d365.se</a></p>
        </aside>
      </div>
    </header>

    {tabs.length > 1 && <div className="sticky top-[var(--preview-nav)] z-30 border-y border-border bg-background/95 backdrop-blur">
      <div className={`${WRAP} flex flex-wrap items-center gap-x-4 gap-y-2 py-3`}>
        <span className="text-sm text-muted-foreground">Visa uppgifter för</span>
        <div role="tablist" aria-label="Dynamics 365-områden" className="flex flex-wrap gap-2">
          {tabs.map((k) => <button key={k} type="button" role="tab" aria-selected={k === tab} onClick={() => selectTab(k)} className={`inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-sm font-semibold transition-colors ${k === tab ? "border-foreground bg-foreground text-background" : "border-border bg-card hover:border-foreground"}`}><img src={TAB_META[k].icon} alt="" aria-hidden className="h-4 w-4" />{nowrapBrand(TAB_META[k].short)}</button>)}
        </div>
      </div>
    </div>}

    <Section n={num()} id="passar" title="Passar partnern vårt företag?" lead={nowrapBrand(`Uppgifterna gäller ${meta.short} och kommer från partnern.`)}>
      <div>
        {(firstSentence(dp.typicalCustomers) || p.positioning_statement) && <p className="max-w-2xl text-lg leading-relaxed">{nowrapBrand(firstSentence(dp.typicalCustomers) || p.positioning_statement)}</p>}
        <dl className="mt-6 grid gap-x-10 gap-y-5 sm:grid-cols-2 xl:grid-cols-3">
          {segment && <Fact label="Typiska kunder">{segment.label}<span className="block text-sm text-muted-foreground">{segment.range}</span></Fact>}
          {data.revenue.length > 0 && <Fact label="Kundernas omsättning">{data.revenue.map((r) => formatSwedishBand(r)).join(", ")}</Fact>}
          {data.industries.length > 0 && <Fact label="Branscher">{data.industries.join(", ")}</Fact>}
          {dp.typicalProjects && <Fact label="Vanliga uppdrag">{nowrapBrand(firstSentence(dp.typicalProjects, 160) || "")}</Fact>}
          {data.geography.length > 0 && <Fact label="Geografisk räckvidd">{data.geography.join(", ")}</Fact>}
          {(p.office_cities as string[] | undefined)?.length ? <Fact label="Kontor i Sverige">{(p.office_cities as string[]).join(", ")}</Fact> : null}
        </dl>
        <More label="Partnerns beskrivning av typiska kunder" text={dp.typicalCustomers && firstSentence(dp.typicalCustomers) !== dp.typicalCustomers.trim() ? dp.typicalCustomers : null} />
        <More label="Partnerns beskrivning av typiska projekt" text={dp.typicalProjects} />
      </div>
    </Section>

    {hasResults && <Section n={num()} id="resultat" title="Vad har partnern åstadkommit?" lead={nowrapBrand(`Kundcase och referenser som partnern registrerat för ${meta.short}.`)}>
      {split.cases.length > 0 && <div>
        <h3 className="text-lg font-semibold">Kundcase</h3>
        <ul className="mt-4 grid gap-4 sm:grid-cols-2">
          {split.cases.map((c) => { const told = story && story.customer === c.customer && story.source === c.url ? story : null; return (
            <li key={c.url} className={`flex flex-col rounded-lg border border-border bg-card p-5 ${told ? "sm:col-span-2" : ""}`}>
              <p className="text-xs text-muted-foreground">{nowrapBrand(meta.short)}</p>
              <p className="mt-1 text-xl font-semibold">{c.customer}</p>
              {told && <><p className="mt-3 max-w-2xl leading-relaxed">{nowrapBrand(told.summary)}</p><p className="mt-2 text-xs text-muted-foreground">Sammanfattat av d365.se utifrån partnerns kundcase.</p></>}
              <a href={c.url} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline underline-offset-4">Läs kundcaset hos {partner.name}<ArrowUpRight className="h-4 w-4" aria-hidden /></a>
            </li>); })}
        </ul>
      </div>}
      {split.references.length > 0 && <div>
        <h3 className="text-lg font-semibold">Namngivna kundreferenser</h3>
        <p className="mt-1 text-xs text-muted-foreground">Kunder som partnern anger. Inget kundcase är registrerat för dem.</p>
        <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-lg">{split.references.map((r) => <li key={r}>{r}</li>)}</ul>
        {split.overviewUrl && <a href={split.overviewUrl} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline underline-offset-4">Kunder på partnerns webbplats<ArrowUpRight className="h-4 w-4" aria-hidden /></a>}
      </div>}
      {implementations.length > 0 && <dl className="grid gap-x-10 gap-y-4 sm:grid-cols-3">{implementations.map(([app, v]) => <Fact key={app} label={nowrapBrand(`Införanden av ${app}, enligt partnern`)}>{v}</Fact>)}</dl>}
    </Section>}

    <Section n={num()} id="hjalp" title="Vad kan partnern hjälpa oss med?" lead={tabs.length > 1 ? nowrapBrand(`Innehållet följer valt område: ${meta.short}.`) : undefined}>
      {order.map((m) => modules[m])}
      {contact && (contact.name || contact.email || contact.phone) && (
        <Module title={nowrapBrand(`Er kontakt för ${meta.short}`)}>
          <div className="flex items-center gap-4">
            <ContactPortrait name={contact.name} photo={contact.photo} className="h-20 w-20 rounded-lg text-xl" />
            <div className="min-w-0 space-y-1.5">
              {contact.name && <p className="font-semibold">{contact.name}</p>}
              <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm">
                {contact.email && <li className="flex items-center gap-2"><Mail className="h-4 w-4 shrink-0 text-accent" aria-hidden /><ProtectedContact kind="email" value={contact.email} icon={null} /></li>}
                {contact.phone && <li className="flex items-center gap-2"><Phone className="h-4 w-4 shrink-0 text-accent" aria-hidden /><ProtectedContact kind="phone" value={contact.phone} icon={null} /></li>}
              </ul>
            </div>
          </div>
        </Module>
      )}
      <div className="space-y-10 empty:hidden [&_.container]:max-w-none [&_.container]:px-0 [&_h2]:text-lg [&_h2]:font-semibold [&_section]:bg-transparent [&_section]:py-0">
        <PartnerInsideEpisodes partnerSlug={partner.slug} partnerName={partner.name} />
        <PartnerProfileNewsSection partnerId={partner.id} partnerName={partner.name} partnerSlug={partner.slug} partnerLogoUrl={partner.logo_url ?? null} variant="inline" />
        <PartnerArticlesSection partnerSlug={partner.slug} partnerName={partner.name} />
      </div>
    </Section>

    <Section n={num()} id="tank-pa" tone="editorial" title="Vad bör vi tänka på?" lead={<><span className="block font-semibold text-foreground">d365.se:s redaktionella analys</span>Analysen är d365.se:s egen. Den är AI-assisterad, bygger på partnerns uppgifter och publika källor och är inte granskad eller godkänd av partnern.</>}>
      {p.ai_summary && <p className="max-w-2xl text-lg leading-relaxed">{nowrapBrand(p.ai_summary)}</p>}
      {((p.best_fit_for as string[] | undefined)?.length || (p.not_a_fit as string[] | undefined)?.length) ? <div className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
        {(p.best_fit_for as string[] | undefined)?.length ? <div><h3 className="font-semibold">När {partner.name} kan vara ett relevant alternativ</h3><ul className="mt-3 space-y-2">{(p.best_fit_for as string[]).slice(0, 5).map((x) => <li key={x} className="flex gap-3 leading-relaxed"><Check className="mt-1 h-4 w-4 shrink-0 text-accent" aria-hidden />{nowrapBrand(x)}</li>)}</ul></div> : null}
        {(p.not_a_fit as string[] | undefined)?.length ? <div><h3 className="font-semibold">Överväg andra alternativ om</h3><ul className="mt-3 space-y-2">{(p.not_a_fit as string[]).slice(0, 4).map((x) => <li key={x} className="flex gap-3 leading-relaxed"><Minus className="mt-1 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />{nowrapBrand(x)}</li>)}</ul></div> : null}
      </div> : null}
      <div>
        <h3 className="font-semibold">Frågor att ställa inför beslutet</h3>
        <ol className="mt-3 space-y-3">{questions.map((q, i) => <li key={q} className="flex gap-4 border-t border-border pt-3 leading-relaxed"><span className="font-semibold text-accent">{i + 1}</span>{nowrapBrand(q)}</li>)}</ol>
      </div>
      <p className="text-sm text-muted-foreground">
        <span className="font-semibold text-foreground">Källor och aktualitet. </span>
        {verified ? `Partnerns uppgifter granskades av d365.se ${date(p.information_verified_at)}.` : "Partnerns uppgifter är inte granskade av d365.se."}
        {date(p.updated_at) && ` Profilen uppdaterades senast ${date(p.updated_at)}.`}
        {date(p.ai_summary_generated_at) && ` d365.se:s analys är från ${date(p.ai_summary_generated_at)}.`}
      </p>
      <div id="radgivning" className="scroll-mt-44">
        <AdvisoryOffer variant="inline" placement="partner_search" pageType="partner_profile" cta={PARTNER_PROFILE_CTA.secondaryShort} heading={`Osäker på om ${partner.name} passar er?`} text="Gå igenom ert behov med d365.se innan ni kontaktar en partner. Samtalet är kostnadsfritt och ingen partner deltar." dialogTitle={PARTNER_PROFILE_CTA.secondary} dialogDescription={`d365.se går igenom ert behov och om ${partner.name} är ett rimligt val. Inget skickas till ${partner.name} eller någon annan partner utan ert godkännande.`} messageLabel="Vad är ni osäkra på? (valfritt)" submitEvent="partner_selection_help_requested" sections={[{ key: "partnerprofil", label: "Partner ni tittar på", lines: [partner.name, `Produkt: ${meta.label}`] }]} metadata={{ partner_slug: partner.slug, product: meta.label, preview: true }} nextStepBlock={false} />
      </div>
    </Section>

    <Section n={num()} id="vidare" title="Hur går vi vidare?" lead="Ni kan läsa alla uppgifter utan att lämna kontaktuppgifter. Välj det steg som passar där ni är.">
      <ol className="grid gap-4 sm:grid-cols-2">
        {([primary, ...(["spara", "jamfor", "radgivning", "kontakt"] as NextStep[]).filter((s) => s !== primary)]).map((s) => (
          <li key={s} className={`flex flex-col rounded-lg border bg-card p-5 ${s === primary ? "border-foreground" : "border-border"}`}>
            <h3 className="font-semibold">{steps[s].title}</h3>
            <p className="mb-4 mt-1 flex-1 text-sm leading-relaxed text-muted-foreground">{steps[s].text}</p>
            {steps[s].action}
          </li>
        ))}
      </ol>
      {website && <p className="text-sm text-muted-foreground">Vill ni läsa mer först? <a href={website} target="_blank" rel="noopener noreferrer" className="font-semibold text-foreground underline underline-offset-4">Besök partnerns webbplats</a></p>}
    </Section>

    <div className="fixed inset-x-0 bottom-0 z-40 flex gap-2 border-t border-border bg-card p-2 lg:hidden">
      <Button onClick={contactPartner} className="flex-1 font-semibold">{PARTNER_PROFILE_CTA.primary}</Button>
      <Button variant="outline" onClick={toggleSave} aria-pressed={saved} className="flex-1">{saved ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}{saved ? "Sparad" : "Spara"}</Button>
    </div>
  </>;
}
