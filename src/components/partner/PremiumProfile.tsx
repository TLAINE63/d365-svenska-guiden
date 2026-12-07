import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { guardHeroCopy } from "@/lib/editorialCopyCheck";
import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { ArrowRight, ArrowUpRight, Bookmark, BookmarkCheck, Check, GitCompareArrows, Mail, MessageCircle, Minus, Phone, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { DatabasePartner } from "@/hooks/usePartners";
import { useShortlist } from "@/contexts/ShortlistContext";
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
import { hasContactRoute } from "@/lib/partnerContactRoute";
import { hasDatedVerification } from "@/lib/publicationLevel";
import { optimizedLogo } from "@/lib/optimizedLogo";
import { nowrapBrand } from "@/lib/nowrapBrand";
import { formatSwedishBand } from "@/lib/utils";
import { orderedGeography, premiumCustomerStory, targetSegment } from "@/lib/premiumCard";
import { PARTNER_PROFILE_CTA } from "@/lib/conversionCtas";
import PartnerBrandHero from "@/components/partner/PartnerBrandHero";
import PartnerBrandHeroCompact from "@/components/partner/PartnerBrandHeroCompact";
import IndustryShowcase from "@/components/partner/IndustryShowcase";
import { D365_PRODUCT_BRANDING } from "@/data/d365ProductBranding";
import { episodesForPartner } from "@/data/d365Inside";
import { PARTNER_PACKAGED_OFFERS } from "@/data/partnerPackagedOffers";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { HeroVariant, PartnerBrandTheme } from "@/data/partnerBrandThemePrototype";
import { brandName, hasAiContent, knownIndustry, deliveryPhases, distinctPoints, supportedText, genitive, profileContacts, customerEvidence, editorialQuestions, firstSentence, industryShowcase, moduleOrder, primaryNextStep, revenueSpan, splitCasesAndReferences, type NextStep, type ProfileModule } from "@/lib/premiumProfileView";

/**
 * Premiumprofil 2027: sex köparfrågor i fast ordning över partnerns publicerade uppgifter.
 * Identiteten överst är stabil; allt under produktväxlaren följer valt produktområde.
 */
const WRAP = "mx-auto w-full max-w-6xl px-5 sm:px-8";
/** Inbäddade avsnitt från andra komponenter får profilens marginaler och rubriknivå. */
const EMBED = "space-y-10 empty:hidden [&_.container]:max-w-none [&_.container]:px-0 [&_h2]:text-lg [&_h2]:font-semibold [&_section]:bg-transparent [&_section]:py-0";
const date = (v?: string | null) => (v ? v.slice(0, 10) : null);

interface Props {
  partner: DatabasePartner;
  /** Valt produktområde; faller tillbaka på partnerns första område. */
  tab: TabKey;
  onSelectTab: (tab: TabKey) => void;
  /** Produktområdet i rubriken på egna sökbara produktsidor, t.ex. "Business Central-partner". */
  headingSuffix?: string;
  onContact: () => void;
  /** Sätts bara när partnern har en introduktionsvideo. */
  onVideo?: () => void;
  /** Fler partneravsnitt sist under "Vad kan partnern hjälpa oss med?". */
  helpExtras?: ReactNode;
  /** Partnerns utökade kompetenser. I den kompakta profilen visas de under "Vad kan partnern hjälpa er med?", inte under Aktuellt. */
  competenceExtras?: ReactNode;
  /** Fler redaktionella avsnitt under "Vad bör vi tänka på?". */
  editorialExtras?: ReactNode;
  /** Endast förhandsvisningen: varumärkesanpassad inledning. Utan värde visas standardinledningen. */
  brandTheme?: PartnerBrandTheme;
  brandVariant?: HeroVariant | "kompakt";
  /** Endast förhandsvisningen: rad ovanför inledningen. */
  topSlot?: ReactNode;
}

function Section({ n, id, title, lead, tone = "plain", eyebrow, className = "", children }: { n?: string; id: string; title: string; lead?: ReactNode; tone?: "plain" | "editorial"; eyebrow?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-rubrik`} className={`scroll-mt-44 border-t border-border py-10 sm:py-14 ${tone === "editorial" ? "bg-muted" : ""} ${className}`}>
      <div className={`${WRAP} grid gap-6 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-14`}>
        <div>
          {n && <p className="mb-1 text-sm font-semibold text-accent">{n}</p>}
          {eyebrow && <p className="mb-2 text-xs font-bold uppercase tracking-[0.12em] text-accent">{eyebrow}</p>}
          <h2 id={`${id}-rubrik`} className=" text-2xl font-semibold leading-snug">{title}</h2>
          {lead && <div className="mt-3 text-sm leading-relaxed text-muted-foreground">{lead}</div>}
        </div>
        <div className="min-w-0 space-y-10">{children}</div>
      </div>
    </section>
  );
}

function Fact({ label, card, className = "", children }: { label: ReactNode; card?: boolean; className?: string; children: ReactNode }) {
  return <div className={`${card ? "rounded-lg border border-border bg-card p-4" : "border-t border-border pt-3"} ${className}`}><dt className="text-xs font-semibold text-muted-foreground">{label}</dt><dd className="mt-1 leading-relaxed">{children}</dd></div>;
}

function Module({ title, source, id, children }: { title: ReactNode; source?: ReactNode; id?: string; children: ReactNode }) {
  return <div id={id} className={id ? "scroll-mt-44" : undefined}><h3 className="text-lg font-semibold">{title}</h3>{source && <p className="mt-1 text-xs text-muted-foreground">{source}</p>}<div className="mt-4">{children}</div></div>;
}

function More({ label, text }: { label: string; text?: string | null }) {
  if (!text?.trim()) return null;
  return <details className="mt-3 text-sm"><summary className="cursor-pointer font-medium text-accent">{label}</summary><p className="mt-2 whitespace-pre-line leading-relaxed text-muted-foreground">{nowrapBrand(text.trim())}</p></details>;
}

export default function PremiumProfile({ partner, tab: requested, onSelectTab: selectTab, headingSuffix, onContact: contactPartner, onVideo, helpExtras, competenceExtras, editorialExtras, brandTheme, brandVariant, topSlot }: Props) {
  const shortlist = useShortlist();
  // Kompakt förhandsvisning: högst tre kunderfarenheter visas först.
  const [allEvidence, setAllEvidence] = useState(false);
  useEffect(() => setAllEvidence(false), [requested]);
  // Produktväxlaren fäster direkt under sajtens meny, vars höjd skiljer sig mellan dator och mobil.
  const [navHeight, setNavHeight] = useState(64);
  // Profilen börjar under hela menyn (den är högre på dator); klasserna håller platsen tills höjden är mätt.
  const [navMeasured, setNavMeasured] = useState(false);
  useEffect(() => {
    const nav = document.querySelector("[data-site-nav]");
    if (!nav) return;
    const update = () => { setNavHeight(Math.round(nav.getBoundingClientRect().height)); setNavMeasured(true); };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(nav);
    return () => observer.disconnect();
  }, []);
  const frame = (children: ReactNode) => (
    <div style={{ "--profile-nav": `${navHeight}px`, ...(navMeasured ? { marginTop: navHeight } : {}) } as CSSProperties} className="partner-profile-premium mt-16 bg-background lg:mt-[104px] pb-20 text-foreground lg:pb-0 max-sm:[&_li_.whitespace-nowrap]:whitespace-normal">
      <Helmet><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700&family=Sora:wght@400;500;600;700&display=swap" /></Helmet>
      {children}
    </div>
  );

  const tabs = getAvailableTabs(partner);
  const tab = tabs.includes(requested) ? requested : tabs[0];
  if (!tab) return frame(<div className={`${WRAP} py-16`}><h1 className="text-3xl font-semibold">{partner.name}</h1><p className="mt-3 text-muted-foreground">Partnern har inga registrerade Dynamics&nbsp;365-områden ännu.</p></div>);

  const p = partner as DatabasePartner & Record<string, any>;
  // Kompakt inledning (förhandsvisning): ingen numrering av avsnitten och omsättningen som ett spann.
  const compact = Boolean(brandTheme && brandVariant === "kompakt");
  // Förhandsvisningen skriver varumärkesnamnet ("Bisqo") i rubriker och löptext; publicerade profiler behåller det registrerade namnet.
  const display = compact ? brandTheme?.compact?.name ?? brandName(partner.name) : partner.name;
  // Utan bekräftad kontaktväg erbjuds ingen direktkontakt; knappen leder till d365.se:s rådgivning via förfrågningsdialogens spärr.
  const direct = hasContactRoute(partner.slug);
  const contactLabel = direct ? PARTNER_PROFILE_CTA.primary : "Kontakt via d365.se";
  const displays = genitive(display);
  const meta = TAB_META[tab];
  const data = buildTabData(partner, tab);
  const rawProfile = (data.deliveryProfile || {}) as Record<string, string | undefined>;
  // Förhandsvisningen: antaganden och noteringar om vad som saknas i underlaget visas aldrig som partnerns uppgifter.
  const dp = compact ? Object.fromEntries(Object.entries(rawProfile).map(([k, v]) => [k, typeof v === "string" ? supportedText(v) ?? undefined : v])) as Record<string, string | undefined> : rawProfile;
  // Toppnivåns kundlista kompletterar bara när partnern har ett enda produktområde; annars riskerar referenser hamna under fel produkt.
  const registered = data.customerExamples.length ? data.customerExamples : tabs.length === 1 ? (p.customer_examples as string[] | undefined) || [] : [];
  // Förhandsvisningen: flera kunder som registrerats på en rad ("A - B - C") visas som en kund per kort.
  const examples = compact ? registered.flatMap((e) => { const parts = e.split(/\s+[-–]\s+/).map((x) => x.trim()).filter(Boolean); return parts.length >= 3 ? parts : [e]; }) : registered;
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
    industrySolutionName: data.industryApps[0] ? `partnerns branschlösning (${data.industryApps[0].name.trim()})` : null,
    partnerText: [data.keyPoints.join(" "), data.whyChoose, dp.deliveryModel].filter(Boolean).join(" "), international, hasAiProfile: compact ? hasAiContent(p.ai_profile) : Boolean(p.ai_profile),
  });
  // Redaktionell text som inte längre stöds av partnerns registrerade uppgifter visas inte (editorialCopyCheck).
  const heroCopy = brandTheme?.compact ? guardHeroCopy(brandTheme.compact, p, { products: tabs.map((k) => TAB_META[k].short), geography: orderedGeography([...((p.geography as string[] | undefined) || []), ...tabs.flatMap((k) => buildTabData(partner, k).geography)]) }) : null;
  const ownQuestions = compact ? heroCopy?.questions ?? [] : [];
  const allQuestions = [...ownQuestions, ...questions.filter((q) => !ownQuestions.includes(q))].slice(0, 5).map((q) => (tabs.length > 1 ? q.replace("registrerade på profilen.", `registrerade för ${meta.short}.`) : q));
  const heroPoints = compact ? heroCopy?.differentiators ?? differentiators : [];
  const points = compact ? distinctPoints(data.keyPoints, heroPoints, ((p.office_cities as string[] | undefined) || []).length) : distinctPoints(data.keyPoints, [], ((p.office_cities as string[] | undefined) || []).length).slice(0, 4);
  const offerSet = compact ? PARTNER_PACKAGED_OFFERS[partner.slug] : undefined;
  const offers = offerSet && offerSet.tab === tab ? offerSet.offers : [];
  const primary = primaryNextStep({ saved, savedCount: shortlist.items.length });
  const hasResults = split.cases.length + split.references.length + implementations.length > 0;
  const evidence = customerEvidence(split);
  const hasInside = episodesForPartner(partner.slug).length > 0;

  const toggleSave = () => shortlist.toggle({ slug: partner.slug, name: partner.name, url: `/partner/${partner.slug}/`, verified });
  const span = compact ? revenueSpan(data.revenue) : null;
  let count = 0;
  const num = () => (compact ? undefined : String(++count).padStart(2, "0"));

  const steps: Record<NextStep, { title: string; text: string; action: ReactNode }> = {
    spara: { title: saved ? "Sparad i Min plan" : "Spara i Min plan", text: "Samla de partner ni vill titta närmare på. Inget skickas till partnern.", action: <Button variant={primary === "spara" ? "default" : "outline"} onClick={toggleSave} className="w-full">{saved ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}{saved ? "Ta bort ur Min plan" : "Spara i Min plan"}</Button> },
    jamfor: { title: "Jämför partner", text: `Ställ ${display} bredvid andra partner med samma uppgifter sida vid sida.`, action: <Button asChild variant={primary === "jamfor" ? "default" : "outline"} className="w-full"><Link to={`/jamfor-partners/?a=${partner.slug}`}><GitCompareArrows className="h-4 w-4" />Jämför partner</Link></Button> },
    radgivning: { title: "Boka rådgivning", text: "Kostnadsfritt samtal med d365.se om ert behov. Ingen partner deltar.", action: <Button asChild variant="outline" className="w-full"><a href="#radgivning"><MessageCircle className="h-4 w-4" />{compact ? PARTNER_PROFILE_CTA.helpChoose : "Prata med d365.se"}</a></Button> },
    kontakt: { title: direct ? "Kontakta partnern" : "Kontakt via d365.se", text: direct ? `Förfrågan går bara till ${display}, och bara om ni godkänner det i formuläret.` : `${display} har ännu ingen bekräftad mottagare för förfrågningar. d365.se hjälper er vidare.`, action: <Button variant={primary === "kontakt" ? "default" : "outline"} onClick={contactPartner} className="w-full">{contactLabel}<ArrowRight className="h-4 w-4" /></Button> },
  };

  const modules: Record<ProfileModule, ReactNode> = {
    produktbredd: tabs.length > 1 && (
      <Module key="produktbredd" title={`${display} arbetar med ${tabs.length} produktområden`} source="Partnerns egna uppgifter per område">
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
      <Module key="branschlosning" id="branschlosning" title={compact ? `${displays} egen branschlösning` : "Egen branschlösning"} source="Registrerad av partnern, publicerad i Microsoft Marketplace">
        <ul className="space-y-4">
          {data.industryApps.map((app) => (
            <li key={app.url || app.name} className="rounded-lg border border-border border-l-4 border-l-accent bg-card p-5 sm:p-6">
              <p className="text-xl font-semibold">{app.name}</p>
              {app.description && <p className="mt-1 leading-relaxed">{nowrapBrand(app.description)}</p>}
              <p className="mt-3 text-sm text-muted-foreground">{[compact ? knownIndustry(app.industry) : app.industry, app.application && nowrapBrand(`Byggd för ${app.application}`)].filter(Boolean).map((x, i) => <span key={i}>{i > 0 && " · "}{x}</span>)}</p>
              {app.url && <a href={app.url} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline underline-offset-4">Visa lösningen i Microsoft Marketplace<ArrowUpRight className="h-4 w-4" aria-hidden /></a>}
            </li>
          ))}
        </ul>
      </Module>
    ),
    erbjudande: (points.length > 0 || data.whyChoose || data.apps.length > 1) && (
      // Utan partnerns egen text visas bara applikationerna, utan rubrik eller källrad som antyder en beskrivning.
      <Module key="erbjudande" title={nowrapBrand(points.length === 0 && !data.whyChoose ? `Applikationer inom ${meta.short}` : compact ? `Det här utmärker ${display} inom ${meta.short}` : `Vad ${display} gör inom ${meta.label}`)} source={points.length === 0 && !data.whyChoose ? undefined : data.whyAiGenerated ? "Sammanställt av d365.se med AI-stöd" : "Partnerns egen beskrivning"}>
        {data.apps.length > 1 && <p className="mb-4 flex flex-wrap gap-2">{data.apps.map((a) => <span key={a} className="rounded border border-border bg-card px-2.5 py-1 text-sm">{nowrapBrand(a)}</span>)}</p>}
        {points.length > 0 && (compact
          ? <ul className={`grid gap-4 ${points.length > 1 ? "sm:grid-cols-2" : ""}`}>{points.map((k) => <li key={k} className="rounded-lg border border-border border-l-4 border-l-accent bg-card p-5 leading-relaxed">{nowrapBrand(k)}</li>)}</ul>
          : <ul className="grid gap-x-10 gap-y-3 sm:grid-cols-2">{points.map((k) => <li key={k} className="flex gap-3 leading-relaxed"><Check className="mt-1 h-4 w-4 shrink-0 text-accent" aria-hidden />{nowrapBrand(k)}</li>)}</ul>)}
        <More label={data.whyAiGenerated ? `Därför väljer kunder ${display}` : `Därför väljer kunder ${display}, enligt partnern`} text={data.whyChoose} />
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
    bransch: !compact && data.industries.length > 0 && (
      <Module key="bransch" title="Branschkompetens" source={nowrapBrand(`Fokusbranscher för ${meta.short}, enligt partnern`)}>
        <ul className="flex flex-wrap gap-2">{data.industries.map((i) => <li key={i} className="rounded border border-border bg-card px-3 py-1.5 text-sm font-medium">{i}</li>)}</ul>
        {pitches.map((x, i) => <More key={`${x.industry}-${i}`} label={`${x.industry}: så beskrivs erbjudandet`} text={x.text} />)}
      </Module>
    ),
    tillagg: <div key="tillagg" className="[&_h2]:text-lg [&_h2]:font-semibold empty:hidden"><PartnerResoldIsvProducts partnerSlug={partner.slug} partnerName={display} tab={tab} ownSolutionText={compact ? data.industryApps.map((x) => `${x.name} ${x.description || ""}`).join(" ") : undefined} /></div>,
    forvaltning: (dp.managedServices || dp.furtherDevelopment) && (
      <Module key="forvaltning" title="Support och förvaltning" source="Partnerns egna uppgifter">
        <div className="grid gap-x-10 gap-y-6 sm:grid-cols-2">
          {dp.managedServices && <div><p className="text-sm font-semibold">Efter driftstart</p><p className="mt-1 leading-relaxed text-muted-foreground">{nowrapBrand(firstSentence(dp.managedServices) || "")}</p><More label="Läs mer om förvaltningen" text={firstSentence(dp.managedServices) !== dp.managedServices.trim() ? dp.managedServices : null} /></div>}
          {dp.furtherDevelopment && <div><p className="text-sm font-semibold">När behoven förändras</p><p className="mt-1 leading-relaxed text-muted-foreground">{nowrapBrand(firstSentence(dp.furtherDevelopment) || "")}</p><More label="Läs mer om vidareutveckling" text={firstSentence(dp.furtherDevelopment) !== dp.furtherDevelopment.trim() ? dp.furtherDevelopment : null} /></div>}
        </div>
      </Module>
    ),
    ai: (compact ? hasAiContent(p.ai_profile) : p.ai_profile || dp.aiAutomation) && (
      <Module key="ai" title="AI, Copilot och agenter" source="Partnerns registrerade AI-profil">
        {dp.aiAutomation && <p className="mb-4 leading-relaxed">{nowrapBrand(firstSentence(dp.aiAutomation) || "")}</p>}
        {p.ai_profile && <AiProfilePublic profile={p.ai_profile} compact informationStatus={p.information_status} />}
      </Module>
    ),
  };

  const contacts = compact ? profileContacts(main, tabs.map((k) => ({ label: TAB_META[k].short, contact: buildTabData(partner, k).contact }))) : [];
  const phases = compact ? deliveryPhases(dp) : [];
  const bcFacts = (bcProject?.methodology || bcProject?.bc_project_weeks_min || bcProject?.bc_project_cost_band) && <dl className="grid gap-4 sm:grid-cols-3">
    {bcProject?.methodology && <Fact card label="Metodik">{bcProject.methodology}</Fact>}
    {bcProject?.bc_project_weeks_min && bcProject?.bc_project_weeks_max && <Fact card label="Typisk projektlängd">{bcProject.bc_project_weeks_min}–{bcProject.bc_project_weeks_max} veckor</Fact>}
    {bcProject?.bc_project_cost_band && <Fact card label="Typiskt projektspann (kr)">{formatSwedishBand(bcProject.bc_project_cost_band)}</Fact>}
  </dl>;

  const contactModule = contact && (contact.name || contact.email || contact.phone) && (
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
      );

  return frame(<>
    {/* 01 Vilka är partnern? Identiteten är stabil och ändras inte vid produktbyte. */}
    {topSlot}
    {brandTheme && brandVariant === "kompakt" ? <PartnerBrandHeroCompact
      theme={brandTheme} name={display} nameSuffix={headingSuffix} slug={partner.slug} logoUrl={brandTheme.compact?.logo ?? partner.logo_url} logoPlain={Boolean(brandTheme.compact?.logo)} logoOnDark={Boolean(p.logo_dark_bg)}
      headline={heroCopy ? heroCopy.headline : p.positioning_statement} intro={heroCopy?.intro}
      differentiators={heroCopy?.differentiators ?? differentiators}
      differentiatorsLabel={brandTheme.compact ? "Rubrik, ingress och punkter är sammanställda av d365.se och inte bekräftade av partnern" : p.key_differentiators_source === "partner" ? "Det här särskiljer oss, enligt partnern" : "Det här särskiljer partnern, sammanställt av d365.se ur partnerns uppgifter"}
      apps={((partner.applications as string[] | undefined) || []).length
        ? (partner.applications as string[]).map((a) => ({ key: a, icon: D365_PRODUCT_BRANDING[a]?.icon, label: a.replace(/\s*\(.*\)$/, "") }))
        : tabs.map((k) => ({ key: k, icon: TAB_META[k].icon, label: TAB_META[k].short }))}
      image={brandTheme.compact?.image ?? brandTheme.image}
      badge={verified ? <Popover><PopoverTrigger asChild><button type="button" aria-label="Verifierad partner. Visa när uppgifterna granskades" className="block rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"><span className="pointer-events-none block"><InformationStatusBadge partner={partner as { information_status?: string | null; information_verified_at?: string | null }} /></span></button></PopoverTrigger><PopoverContent align="start" className="w-72 text-sm leading-relaxed">Partnerns uppgifter granskades av d365.se <span className="whitespace-nowrap font-semibold">{date(p.information_verified_at)}</span>. Verifieringen gäller partnerns registrerade uppgifter och är ingen kvalitetscertifiering. Texter som d365.se har sammanställt omfattas inte.</PopoverContent></Popover> : undefined}
      saved={saved} onToggleSave={toggleSave} onContact={contactPartner} contactLabel={contactLabel} onVideo={onVideo}
    /> : brandTheme ? <PartnerBrandHero
      theme={brandTheme} variant={brandVariant && brandVariant !== "kompakt" ? brandVariant : brandTheme.variant} number={num() ?? ""} name={display} nameSuffix={headingSuffix} slug={partner.slug}
      logoUrl={partner.logo_url} logoOnDark={Boolean(p.logo_dark_bg)} positioning={p.positioning_statement}
      differentiators={differentiators}
      differentiatorsLabel={p.key_differentiators_source === "partner" ? "Det här särskiljer oss, enligt partnern" : "Det här särskiljer partnern, sammanställt av d365.se ur partnerns uppgifter"}
      productAreas={tabs.map((k) => ({ key: k, icon: TAB_META[k].icon, label: TAB_META[k].short }))}
      badge={verified ? <InformationStatusBadge partner={partner as { information_status?: string | null; information_verified_at?: string | null }} showDate /> : undefined}
      saved={saved} onToggleSave={toggleSave} onContact={contactPartner} onVideo={onVideo}
    /> : (
    <header className="bg-card">
      <div className={`${WRAP} grid gap-8 py-10 sm:py-14 lg:grid-cols-[minmax(0,1fr)_19rem] lg:gap-14`}>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-accent">{num()} <span className="font-normal text-muted-foreground">Vilka är partnern?</span></p>
          <div className="mt-4 flex items-center gap-4">
            {partner.logo_url && <span className={`flex h-14 w-20 shrink-0 items-center justify-center rounded-md border border-border p-2 ${p.logo_dark_bg ? "bg-foreground" : "bg-card"}`}><img src={optimizedLogo(partner.logo_url)} alt={`${display} logotyp`} className="max-h-full max-w-full object-contain" /></span>}
            <div className="min-w-0"><p className="text-xs text-muted-foreground">{nowrapBrand("Microsoft Dynamics 365-partner")}</p><h1 className="text-3xl font-semibold leading-tight sm:text-4xl">{display}{headingSuffix && <span className="block text-lg font-medium text-muted-foreground">{nowrapBrand(headingSuffix)}</span>}</h1></div>
          </div>
          {p.positioning_statement && <p className="mt-6 max-w-2xl text-xl leading-relaxed sm:text-2xl sm:leading-relaxed">{nowrapBrand(p.positioning_statement)}</p>}
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
            {verified && <InformationStatusBadge partner={partner as { information_status?: string | null; information_verified_at?: string | null }} showDate />}
            <ul className="flex flex-wrap gap-x-4 gap-y-2 text-sm" aria-label="Produktområden">{tabs.map((k) => <li key={k} className="flex items-center gap-1.5"><img src={TAB_META[k].icon} alt="" aria-hidden className="h-4 w-4" />{nowrapBrand(TAB_META[k].short)}</li>)}</ul>
            {onVideo && <button type="button" onClick={onVideo} aria-label={`Spela introduktionsvideo från ${display}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline underline-offset-4"><Play className="h-4 w-4" aria-hidden />Introduktionsvideo</button>}
          </div>
          {differentiators.length > 0 && <div className="mt-8 border-t border-border pt-5">
            <p className="text-xs font-semibold text-muted-foreground">{p.key_differentiators_source === "partner" ? "Det här särskiljer oss, enligt partnern" : "Det här särskiljer partnern, sammanställt av d365.se ur partnerns uppgifter"}</p>
            <ul className="mt-3 grid gap-x-8 gap-y-3 sm:grid-cols-3">{differentiators.map((d) => <li key={d} className="text-sm leading-relaxed">{nowrapBrand(d)}</li>)}</ul>
          </div>}
        </div>
        <aside aria-label={`Nästa steg med ${display}`} className="hidden self-start rounded-lg border border-border bg-background p-4 lg:block">
          <div className="space-y-2">
            <Button onClick={contactPartner} className="w-full font-semibold">{contactLabel}<ArrowRight className="h-4 w-4" /></Button>
            <Button variant="outline" onClick={toggleSave} className="w-full" aria-pressed={saved}>{saved ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}{saved ? "Sparad i Min plan" : "Spara i Min plan"}</Button>
            <Button asChild variant="outline" className="w-full"><Link to={`/jamfor-partners/?a=${partner.slug}`}><GitCompareArrows className="h-4 w-4" />Jämför partner</Link></Button>
          </div>
          <p className="mt-4 border-t border-border pt-3 text-sm text-muted-foreground">Osäker på om {display} passar er? <a href="#radgivning" className="whitespace-nowrap font-semibold text-foreground underline underline-offset-4">Prata med d365.se</a></p>
        </aside>
      </div>
    </header>
    )}

    {tabs.length > 1 && <div className="sticky top-[var(--profile-nav)] z-30 border-y border-border bg-background/95 backdrop-blur">
      <div className={`${WRAP} flex flex-wrap items-center gap-x-4 gap-y-2 py-3`}>
        <span className="text-sm text-muted-foreground">Visa uppgifter för</span>
        <div role="tablist" aria-label="Dynamics 365-områden" className="flex flex-wrap gap-2">
          {tabs.map((k) => <a key={k} href={`/partner/${partner.slug}/${TAB_META[k].slug}/`} role="tab" aria-selected={k === tab} onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; e.preventDefault(); selectTab(k); }} className={`inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-sm font-semibold transition-colors ${k === tab ? "border-foreground bg-foreground text-background" : "border-border bg-card hover:border-foreground"}`}><img src={TAB_META[k].icon} alt="" aria-hidden className="h-4 w-4" />{nowrapBrand(TAB_META[k].short)}</a>)}
        </div>
      </div>
    </div>}

    <Section n={num()} id="passar" title={compact ? `Passar ${display} ert företag?` : "Passar partnern vårt företag?"} lead={nowrapBrand(`Uppgifterna gäller ${meta.short} och kommer från partnern.`)}>
      <div>
        {(firstSentence(dp.typicalCustomers) || p.positioning_statement) && <p className="max-w-2xl text-lg leading-relaxed">{nowrapBrand(firstSentence(dp.typicalCustomers) || p.positioning_statement)}</p>}
        <dl className={compact ? "mt-6 grid items-start gap-4 sm:grid-cols-2 xl:grid-cols-3" : "mt-6 grid gap-x-10 gap-y-5 sm:grid-cols-2 xl:grid-cols-3"}>
          {segment && <Fact card={compact} label={compact ? "Kundstorlek" : "Typiska kunder"}>{segment.label}<span className="block text-sm text-muted-foreground">{segment.range}</span></Fact>}
          {span ? <Fact card={compact} label="Typisk kundomsättning"><span className="block text-2xl font-semibold leading-tight">{span}</span><span className="block text-xs text-muted-foreground">Enligt partnerns profiluppgifter</span></Fact> : data.revenue.length > 0 && <Fact card={compact} label="Kundernas omsättning">{data.revenue.map((r) => formatSwedishBand(r)).join(", ")}</Fact>}
          {!compact && data.industries.length > 0 && <Fact label="Branscher">{data.industries.join(", ")}</Fact>}
          {!compact && dp.typicalProjects && <Fact label="Vanliga uppdrag">{nowrapBrand(firstSentence(dp.typicalProjects, 160) || "")}</Fact>}
          {data.geography.length > 0 && <Fact card={compact} label={compact ? "Levererar i" : "Geografisk räckvidd"}>{data.geography.join(", ")}</Fact>}
          {(p.office_cities as string[] | undefined)?.length ? <Fact card={compact} label="Kontor i Sverige">{(p.office_cities as string[]).join(", ")}</Fact> : null}
          {compact && dp.typicalProjects && <Fact card label="Vanliga uppdrag" className="sm:col-span-2 xl:col-span-3">{nowrapBrand(firstSentence(dp.typicalProjects, 160) || "")}</Fact>}
        </dl>
        <More label="Partnerns beskrivning av typiska kunder" text={dp.typicalCustomers && firstSentence(dp.typicalCustomers) !== dp.typicalCustomers.trim() ? dp.typicalCustomers : null} />
        <More label="Partnerns beskrivning av typiska projekt" text={!compact || (dp.typicalProjects && firstSentence(dp.typicalProjects, 160) !== dp.typicalProjects.trim()) ? dp.typicalProjects : null} />
      </div>
    </Section>

    {/* Förhandsvisningen: fokusbranscherna för valt produktområde som egen visuell del i stället för etiketter. */}
    {compact && <IndustryShowcase items={industryShowcase(data.industries, pitches, data.industryApps)} partnerName={display} partnerSlug={partner.slug} productShort={meta.short} solutionsAnchor="#branschlosning" />}

    {compact && hasResults && <Section id="resultat" title={`${displays} kunder och referenser`} lead={nowrapBrand(`Kunder inom ${meta.short}. Kundcase har en egen berättelse hos partnern, referenser är kunder som partnern namnger.`)}>
      {evidence.length > 0 && <div>
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {(allEvidence ? evidence : evidence.slice(0, 3)).map((e) => { const told = e.url && story && story.customer === e.customer && story.source === e.url ? story : null; return (
            <li key={e.customer} className={`flex flex-col rounded-lg border border-border bg-card ${e.kind === "case" ? "border-t-4 border-t-accent p-5" : "p-4"} ${told ? "sm:col-span-2 xl:col-span-3" : ""}`}>
              <p className="text-xs font-semibold text-muted-foreground">{e.kind === "case" ? "Kundcase" : "Namngiven kundreferens"} · {nowrapBrand(meta.short)}</p>
              <p className="mt-2 text-xl font-semibold leading-snug">{e.customer}</p>
              {told && <><p className="mt-3 max-w-2xl leading-relaxed">{nowrapBrand(told.summary)}</p><p className="mt-2 text-xs text-muted-foreground">Sammanfattat av d365.se utifrån partnerns kundcase.</p></>}
              {e.url ? <a href={e.url} target="_blank" rel="noopener noreferrer" data-engagement="case" data-engagement-label={e.customer} className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-semibold text-primary underline underline-offset-4">Läs kundcaset hos {display}<ArrowUpRight className="h-4 w-4" aria-hidden /></a> : null}
            </li>); })}
        </ul>
        {evidence.some((e) => e.kind === "reference") && <p className="mt-4 text-sm text-muted-foreground">Namngivna kundreferenser är kunder som partnern anger. Be gärna om ett referenssamtal.</p>}
        <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2">
          {evidence.length > 3 && <button type="button" onClick={() => setAllEvidence((v) => !v)} aria-expanded={allEvidence} className="text-sm font-semibold text-primary underline underline-offset-4">{allEvidence ? "Visa färre" : `Visa alla ${evidence.length} kunder`}</button>}
          {split.overviewUrl && <a href={split.overviewUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline underline-offset-4">Kunder på partnerns webbplats<ArrowUpRight className="h-4 w-4" aria-hidden /></a>}
        </div>
      </div>}
      {implementations.length > 0 && <div>
        <h3 className="text-lg font-semibold">Dokumenterade meriter</h3>
        <dl className="mt-4 grid gap-4 sm:grid-cols-3">{implementations.map(([app, v]) => <Fact card key={app} label={nowrapBrand(`Införanden av ${app}, enligt partnern`)}><span className="text-2xl font-semibold leading-tight">{v}</span></Fact>)}</dl>
      </div>}
    </Section>}

    {!compact && hasResults && <Section n={num()} id="resultat" title="Vad har partnern åstadkommit?" lead={nowrapBrand(`Kundcase och referenser som partnern registrerat för ${meta.short}.`)}>
      {split.cases.length > 0 && <div>
        <h3 className="text-lg font-semibold">Kundcase</h3>
        <ul className="mt-4 grid gap-4 sm:grid-cols-2">
          {split.cases.map((c) => { const told = story && story.customer === c.customer && story.source === c.url ? story : null; return (
            <li key={c.url} className={`flex flex-col rounded-lg border border-border bg-card p-5 ${told ? "sm:col-span-2" : ""}`}>
              <p className="text-xs text-muted-foreground">{nowrapBrand(meta.short)}</p>
              <p className="mt-1 text-xl font-semibold">{c.customer}</p>
              {told && <><p className="mt-3 max-w-2xl leading-relaxed">{nowrapBrand(told.summary)}</p><p className="mt-2 text-xs text-muted-foreground">Sammanfattat av d365.se utifrån partnerns kundcase.</p></>}
              <a href={c.url} target="_blank" rel="noopener noreferrer" data-engagement="case" data-engagement-label={c.customer} className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline underline-offset-4">Läs kundcaset hos {display}<ArrowUpRight className="h-4 w-4" aria-hidden /></a>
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

    {compact ? <>
      <Section id="hjalp" title={`Vad kan ${display} hjälpa er med?`} lead={tabs.length > 1 ? nowrapBrand(`Innehållet följer valt område: ${meta.short}.`) : undefined}>
        {order.filter((m) => !["leverans", "forvaltning", "produktbredd"].includes(m)).map((m) => modules[m])}
        {competenceExtras && <div className={EMBED}>{competenceExtras}</div>}
      </Section>
      {offers.length > 0 && offerSet && <Section id="erbjudanden" eyebrow={nowrapBrand(`${display} · ${meta.short}`)} title={`Hitta rätt väg framåt med ${display}`} lead={`Paketerade erbjudanden med egen sida hos ${display}. Sammanställt av d365.se från partnerns webbplats ${offerSet.checked}, inte granskat av partnern.`}>
        <ul className={`grid gap-4 ${offers.length > 1 ? "sm:grid-cols-2" : ""}`}>
          {offers.map((o) => <li key={o.name} className="flex flex-col rounded-lg border border-border border-t-4 border-t-accent bg-card p-5 sm:p-6">
            <p className="text-xs font-semibold text-muted-foreground">Paketerat erbjudande</p>
            <h3 className="mt-1 text-xl font-semibold">{o.name}</h3>
            <p className="mt-2 leading-relaxed">{nowrapBrand(o.summary)}</p>
            <p className="mt-4 text-sm font-semibold">Passar er som</p>
            <ul className="mt-2 space-y-1.5 text-sm">{o.fits.map((x) => <li key={x} className="flex gap-2.5 leading-relaxed"><Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden />{nowrapBrand(x)}</li>)}</ul>
            <p className="mt-4 text-sm font-semibold">Ingår enligt {display}</p>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{nowrapBrand(o.includes.join(" · "))}</p>
            <a href={o.url} target="_blank" rel="noopener noreferrer" className="mt-auto inline-flex items-center gap-1.5 pt-5 text-sm font-semibold text-primary underline underline-offset-4">Läs mer om {o.name} hos {display}<ArrowUpRight className="h-4 w-4" aria-hidden /></a>
          </li>)}
        </ul>
      </Section>}
      {(phases.length > 0 || bcFacts) && <Section id="leverans" title={`Så arbetar ${display}`} lead={nowrapBrand(`Från införande till förvaltning inom ${meta.short}, enligt partnerns profiluppgifter.`)}>
        {phases.length > 0 && <ol className={`grid gap-4 ${phases.length === 3 ? "lg:grid-cols-3" : phases.length === 2 ? "sm:grid-cols-2" : ""}`}>
          {phases.map((ph, i) => <li key={ph.title} className="relative rounded-lg border border-border border-t-4 border-t-accent bg-card p-5">
            <p className="text-xs font-semibold text-muted-foreground">Steg {i + 1}</p>
            <h3 className="mt-1 text-lg font-semibold">{ph.title}</h3>
            <p className="mt-2 leading-relaxed">{nowrapBrand(ph.summary)}</p>
            <More label="Läs partnerns hela beskrivning" text={ph.full} />
          </li>)}
        </ol>}
        {bcFacts}
      </Section>}
      {contacts.length > 0 && <Section id="kontaktpersoner" title={`Kontaktpersoner hos ${display}`} lead="Uppgifterna visas först när ni klickar. Inget skickas till partnern.">
        <ul className="grid gap-4 sm:grid-cols-2">
          {contacts.map(({ contact: c, roles }) => <li key={c.name || c.email} className="flex items-center gap-4 rounded-lg border border-border bg-card p-4">
            <ContactPortrait name={c.name} photo={c.photo} className="h-20 w-20 rounded-lg text-xl" />
            <div className="min-w-0 space-y-1">
              {c.name && <p className="font-semibold leading-snug">{c.name}</p>}
              <p className="text-xs text-muted-foreground">{nowrapBrand(roles.join(" · "))}</p>
              <ul className="space-y-1 pt-1 text-sm">
                {c.email && <li className="flex items-center gap-2"><Mail className="h-4 w-4 shrink-0 text-accent" aria-hidden /><ProtectedContact kind="email" value={c.email} icon={null} /></li>}
                {c.phone && <li className="flex items-center gap-2"><Phone className="h-4 w-4 shrink-0 text-accent" aria-hidden /><ProtectedContact kind="phone" value={c.phone} icon={null} /></li>}
              </ul>
            </div>
          </li>)}
        </ul>
      </Section>}
      <Section id="aktuellt" title={`Aktuellt från ${display}`} className="has-[[data-aktuellt]:empty]:hidden" lead="Intervjuer, nyheter och artiklar som är kopplade till partnern på d365.se.">
        <div data-aktuellt className={`${EMBED} [&_p.whitespace-pre-line]:line-clamp-4 [&_a.text-lg]:line-clamp-3 [&_section[aria-labelledby=partner-inside-heading]_li]:max-w-[30rem]`}>
          {hasInside && <PartnerInsideEpisodes partnerSlug={partner.slug} partnerName={display} />}
          <PartnerProfileNewsSection partnerId={partner.id} partnerName={display} partnerSlug={partner.slug} partnerLogoUrl={partner.logo_url ?? null} variant="inline" />
          <PartnerArticlesSection partnerSlug={partner.slug} partnerName={display} />
          {helpExtras}
        </div>
      </Section>
    </> : <Section n={num()} id="hjalp" title="Vad kan partnern hjälpa oss med?" lead={tabs.length > 1 ? nowrapBrand(`Innehållet följer valt område: ${meta.short}.`) : undefined}>
      {order.map((m) => modules[m])}
      {contactModule}
      <div className={EMBED}>
        <PartnerInsideEpisodes partnerSlug={partner.slug} partnerName={display} />
        <PartnerProfileNewsSection partnerId={partner.id} partnerName={display} partnerSlug={partner.slug} partnerLogoUrl={partner.logo_url ?? null} variant="inline" />
        <PartnerArticlesSection partnerSlug={partner.slug} partnerName={display} />
        {competenceExtras}
        {helpExtras}
      </div>
    </Section>}

    <Section n={num()} id="tank-pa" tone="editorial" eyebrow={compact ? "d365.se:s redaktionella perspektiv" : undefined} title={compact ? `Är ${display} rätt partner för er?` : "Vad bör vi tänka på?"} lead={<>{!compact && <span className="block font-semibold text-foreground">d365.se:s redaktionella analys</span>}Analysen är d365.se:s egen. Den är AI-assisterad, bygger på partnerns uppgifter och publika källor och är inte granskad eller godkänd av partnern.</>}>
      {p.ai_summary && !(compact && (p.best_fit_for as string[] | undefined)?.length) && <p className="max-w-2xl text-lg leading-relaxed">{nowrapBrand(p.ai_summary)}</p>}
      {((p.best_fit_for as string[] | undefined)?.length || (p.not_a_fit as string[] | undefined)?.length) ? <div className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
        {(p.best_fit_for as string[] | undefined)?.length ? <div><h3 className="font-semibold">När {display} kan vara ett relevant alternativ</h3><ul className="mt-3 space-y-2">{(p.best_fit_for as string[]).slice(0, 5).map((x) => <li key={x} className="flex gap-3 leading-relaxed"><Check className="mt-1 h-4 w-4 shrink-0 text-accent" aria-hidden />{nowrapBrand(x)}</li>)}</ul></div> : null}
        {(p.not_a_fit as string[] | undefined)?.length ? <div><h3 className="font-semibold">Överväg andra alternativ om</h3><ul className="mt-3 space-y-2">{(p.not_a_fit as string[]).slice(0, 4).map((x) => <li key={x} className="flex gap-3 leading-relaxed"><Minus className="mt-1 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />{nowrapBrand(x)}</li>)}</ul></div> : null}
      </div> : null}
      <div>
        <h3 className="font-semibold">{compact ? "d365.se:s frågor att ställa inför beslutet" : "Frågor att ställa inför beslutet"}</h3>
        {compact && <p className="mt-1 text-sm text-muted-foreground">Redaktionellt beslutsstöd från d365.se. Frågorna kommer inte från {display}.</p>}
        <ol className="mt-3 space-y-3">{allQuestions.map((q, i) => <li key={q} className="flex gap-4 border-t border-border pt-3 leading-relaxed"><span className="font-semibold text-accent">{i + 1}</span>{nowrapBrand(q)}</li>)}</ol>
      </div>
      {editorialExtras && <div className={EMBED}>{editorialExtras}</div>}
      <p className="text-sm text-muted-foreground">
        <span className="font-semibold text-foreground">Källor och aktualitet. </span>
        {verified ? `Partnerns uppgifter granskades av d365.se ${date(p.information_verified_at)}.` : "Partnerns uppgifter är inte granskade av d365.se."}
        {date(p.updated_at) && ` Profilen uppdaterades senast ${date(p.updated_at)}.`}
        {date(p.ai_summary_generated_at) && ` d365.se:s analys är från ${date(p.ai_summary_generated_at)}.`}
        {compact && " Rubrik, ingress, särskiljande punkter och paketerade erbjudanden är sammanställda av d365.se och omfattas inte av granskningen förrän partnern har bekräftat dem. Bilder märkta Illustrationsbild är framtagna av d365.se och kommer inte från partnern."}
      </p>
      <div id="radgivning" className="scroll-mt-44">
        <AdvisoryOffer variant="inline" placement="partner_search" pageType="partner_profile" cta={compact ? PARTNER_PROFILE_CTA.helpChoose : PARTNER_PROFILE_CTA.secondaryShort} heading={`Osäker på om ${display} passar er?`} text="Gå igenom ert behov med d365.se innan ni kontaktar en partner. Samtalet är kostnadsfritt och ingen partner deltar." dialogTitle={PARTNER_PROFILE_CTA.secondary} dialogDescription={`d365.se går igenom ert behov och om ${display} är ett rimligt val. Inget skickas till ${display} eller någon annan partner utan ert godkännande.`} messageLabel="Vad är ni osäkra på? (valfritt)" submitEvent="partner_selection_help_requested" sections={[{ key: "partnerprofil", label: "Partner ni tittar på", lines: [display, `Produkt: ${meta.label}`] }]} metadata={{ partner_slug: partner.slug, product: meta.label }} nextStepBlock={false} />
      </div>
    </Section>

    <Section n={num()} id="vidare" title={compact ? "Hur vill ni gå vidare?" : "Hur går vi vidare?"} lead="Ni kan läsa alla uppgifter utan att lämna kontaktuppgifter. Välj det steg som passar där ni är.">
      <ol className={`grid gap-4 ${compact ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
        {([primary, ...(["spara", "jamfor", "radgivning", "kontakt"] as NextStep[]).filter((s) => s !== primary)]).filter((s) => !(compact && s === "radgivning")).map((s) => (
          <li key={s} className={`flex flex-col rounded-lg border bg-card p-5 ${s === primary ? "border-foreground" : "border-border"}`}>
            <h3 className="font-semibold">{steps[s].title}</h3>
            <p className="mb-4 mt-1 flex-1 text-sm leading-relaxed text-muted-foreground">{steps[s].text}</p>
            {steps[s].action}
          </li>
        ))}
      </ol>
      {compact && <p className="rounded-lg border border-border bg-card p-4 text-sm leading-relaxed">Vill ni resonera med någon innan ni bestämmer er? Thomas Laine på d365.se går igenom era partneralternativ med er, kostnadsfritt och utan att någon partner deltar. <a href="#radgivning" className="whitespace-nowrap font-semibold text-primary underline underline-offset-4">{PARTNER_PROFILE_CTA.helpChoose}</a></p>}
      {website && <p className="text-sm text-muted-foreground">Vill ni läsa mer först? <a href={website} target="_blank" rel="noopener noreferrer" className="font-semibold text-foreground underline underline-offset-4">Besök partnerns webbplats</a></p>}
    </Section>

    <div className="fixed inset-x-0 bottom-0 z-40 flex gap-2 border-t border-border bg-card p-2 lg:hidden">
      <Button onClick={contactPartner} className="flex-1 font-semibold">{contactLabel}</Button>
      <Button variant="outline" onClick={toggleSave} aria-pressed={saved} className="flex-1">{saved ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}{saved ? "Sparad" : "Spara"}</Button>
    </div>
  </>);
}
