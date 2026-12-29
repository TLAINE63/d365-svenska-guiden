import PremiumDesignGallery from "@/components/partner/PremiumDesignGallery";
import { useState } from "react";
import { productionBrandTheme } from "@/data/premiumProfileRollout";
import { usePublishedPartnerDesigns } from "@/data/publishedPartnerDesigns";
import { readDesignPreview, themeFromDesign } from "@/lib/partnerDesign";
import { Link, useParams, useSearchParams } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEOHead from "@/components/SEOHead";
import PartnerRequestDialog from "@/components/PartnerRequestDialog";
import PremiumProfile from "@/components/partner/PremiumProfile";
import { getAvailableTabs, TAB_META } from "@/components/partner/PartnerProductTabs";
import type { TabKey } from "@/components/partner/types";
import { usePartner } from "@/hooks/usePartners";
import { BRAND_PREVIEW_NEXT, BRAND_PREVIEW_PARTNERS, HERO_VARIANTS, PARTNER_BRAND_THEMES, type HeroVariant } from "@/data/partnerBrandThemePrototype";

/**
 * Förhandsvisning av Partner Brand Theme (noindex, inte i sitemap, förrenderas inte).
 * Läser partnerns publicerade uppgifter och skriver ingenting. Publicerade profiler påverkas inte.
 */
const WRAP = "mx-auto w-full max-w-6xl px-5 sm:px-8";

function Overview() {
  return (
    <div className="min-h-screen bg-background">
      <SEOHead title="Förhandsvisning: varumärkesanpassad Premiumprofil" description="Intern förhandsvisning." canonicalPath="/forhandsvisning/premiumprofil/" noIndex />
      <Navbar />
      <main className={`${WRAP} mt-16 py-12 sm:py-16`}>
        <p className="text-sm font-semibold text-accent">Förhandsvisning, inte publicerad</p>
        <h1 className="mt-2 max-w-3xl text-3xl font-semibold leading-tight sm:text-4xl">Hur ser Premiumprofilen ut med partnerns egna färger och bildspråk?</h1>
        <p className="mt-4 max-w-2xl leading-relaxed text-muted-foreground">Alla profiler använder samma kompakta inledning, med partnerns färger, ett kort huvudbudskap och en egen illustrationsbild. Resten av profilen, knapparna, verifieringen och d365.se:s analys är desamma för alla.</p>
        <PremiumDesignGallery />
        <h2 className="mt-14 text-xl font-semibold">Det här behöver stämmas av</h2>
        <ul className="mt-4 max-w-2xl list-disc space-y-2 pl-5 text-sm leading-relaxed text-muted-foreground">
          <li>Huvudbudskap, ingress och de tre egenskaperna är redaktionella förslag ur partnerns uppgifter och är inte bekräftade av partnerna.</li>
          <li>Färgerna är avlästa från partnernas webbplatser.</li>
          <li>Bilderna är illustrationer framtagna av d365.se. De visar inte partnerns medarbetare eller verkliga kundprojekt och är märkta som illustrationsbild.</li>
          <li>De tidigare varianterna finns kvar i varje förhandsvisning för jämförelse.</li>
        </ul>
      </main>
      <Footer />
    </div>
  );
}

export default function PremiumBrandPreview() {
  const { slug } = useParams<{ slug?: string }>();
  const { data: partner, isLoading } = usePartner(slug);
  usePublishedPartnerDesigns();
  const [searchParams] = useSearchParams();
  const base = slug ? PARTNER_BRAND_THEMES[slug] : undefined;
  // ?utkast=1 öppnas från Redaktionen och visar utkastet som ligger i samma webbläsare.
  const draft = slug && searchParams.get("utkast") ? readDesignPreview(slug) : null;
  const theme = draft ? themeFromDesign(draft, base) : slug ? productionBrandTheme(slug) ?? base : undefined;
  const [variant, setVariant] = useState<HeroVariant | "standard" | "kompakt" | null>(null);
  const [tab, setTab] = useState<TabKey | null>(null);
  const [requestOpen, setRequestOpen] = useState(false);

  if (!slug) return <Overview />;
  if (isLoading || !partner) return (
    <div className="min-h-screen bg-background"><Navbar /><main className={`${WRAP} mt-16 py-16`}><p className="text-muted-foreground">{isLoading ? "Laddar partnerinformation..." : "Partnern finns inte bland de publicerade profilerna."}</p><p className="mt-4"><Link to="/forhandsvisning/premiumprofil/" className="font-semibold text-primary underline underline-offset-4">Till alla förhandsvisningar</Link></p></main><Footer /></div>
  );

  const tabs = getAvailableTabs(partner);
  const active = tab && tabs.includes(tab) ? tab : tabs[0];
  const chosen = variant ?? (theme?.compact ? "kompakt" : theme?.variant) ?? "standard";
  const options: { value: HeroVariant | "standard" | "kompakt"; label: string }[] = [...(theme?.compact ? [{ value: "kompakt" as const, label: "Kompakt (godkänd grund)" }] : []), ...(base && !draft && !BRAND_PREVIEW_NEXT.some((n) => n.slug === slug) ? HERO_VARIANTS : []), { value: "standard", label: "Standard" }];

  return (
    <div className="min-h-screen bg-background">
      <SEOHead title={`Förhandsvisning: ${partner.name}`} description="Intern förhandsvisning." canonicalPath={`/forhandsvisning/premiumprofil/${partner.slug}/`} noIndex />
      <Navbar />
      <main>
        <PremiumProfile
          partner={partner}
          tab={active}
          onSelectTab={setTab}
          onContact={() => setRequestOpen(true)}
          brandTheme={chosen === "standard" ? undefined : theme}
          brandVariant={chosen === "standard" ? undefined : chosen}
          topSlot={
            <div className="border-b border-border bg-muted pt-[calc(var(--profile-nav)-4rem)]">
              <div className={`${WRAP} flex flex-wrap items-center gap-x-5 gap-y-2 py-2.5 text-sm`}>
                <span className="font-semibold">{draft ? "Förhandsvisning av utkast, inte aktiverat" : "Förhandsvisning"}</span>
                {theme ? <div role="group" aria-label="Variant av inledningen" className="flex flex-wrap gap-1.5">
                  {options.map((o) => <button key={o.value} type="button" aria-pressed={chosen === o.value} onClick={() => setVariant(o.value)} className={`rounded-md border px-2.5 py-1 font-medium transition-colors ${chosen === o.value ? "border-foreground bg-foreground text-background" : "border-border bg-card hover:border-foreground"}`}>{o.label}</button>)}
                </div> : <span className="text-muted-foreground">Inget varumärkesmaterial är inlagt, så standardinledningen visas.</span>}
                {theme && chosen !== "standard" && <span className="text-muted-foreground">{chosen === "varumarke" ? "Färger avlästa från partnerns webbplats, inte bekräftade." : chosen === "kompakt" ? "Texter är förslag och bilden är en illustration, inte partnerns medarbetare eller kundprojekt." : "Exempelbild, inte partnerns eget material."}</span>}
                <Link to="/forhandsvisning/premiumprofil/" className="ml-auto font-semibold underline underline-offset-4">Alla förhandsvisningar</Link>
              </div>
            </div>
          }
        />
      </main>
      <Footer />
      <PartnerRequestDialog open={requestOpen} onOpenChange={setRequestOpen} partnerSlug={partner.slug} partnerName={partner.name} selectedProduct={active ? TAB_META[active].label : undefined} mode="contact" />
    </div>
  );
}
