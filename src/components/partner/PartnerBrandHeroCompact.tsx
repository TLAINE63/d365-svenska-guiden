import type { CSSProperties, ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Bookmark, BookmarkCheck, GitCompareArrows, MessageCircle, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { optimizedLogo } from "@/lib/optimizedLogo";
import { nowrapBrand } from "@/lib/nowrapBrand";
import { PARTNER_PROFILE_CTA } from "@/lib/conversionCtas";
import type { PartnerBrandTheme } from "@/data/partnerBrandThemePrototype";

/**
 * Kompakt varumärkesanpassad inledning (designjustering version 2, prototyp).
 * Partnerns färger och bild bär en låg inledning; knappraden under är d365.se:s, ljus och gemensam för alla.
 */
interface Props {
  theme: PartnerBrandTheme;
  name: string;
  /** Produktområde i rubriken på egna sökbara produktsidor. */
  nameSuffix?: string;
  slug: string;
  logoUrl?: string | null;
  logoOnDark?: boolean;
  /** Logotyp utan egen platta: visas direkt på bakgrundsfärgen, utan ruta runt. */
  logoPlain?: boolean;
  /** Kort huvudbudskap, helst högst två rader. */
  headline?: string | null;
  intro?: string | null;
  differentiators: string[];
  differentiatorsLabel: string;
  /** Dynamics 365-applikationer partnern arbetar med. */
  apps: { key: string; icon?: string; label: string }[];
  image?: { url: string; alt: string; position?: string };
  /** d365.se:s verifieringsmärke, oförändrat. */
  badge?: ReactNode;
  saved: boolean;
  onToggleSave: () => void;
  onContact: () => void;
  /** Knapptext för kontakt; avviker bara när partnern saknar bekräftad kontaktväg. */
  contactLabel?: string;
  onVideo?: () => void;
}

const WRAP = "mx-auto w-full max-w-6xl px-5 sm:px-8";

export default function PartnerBrandHeroCompact({ theme, name, nameSuffix, slug, logoUrl, logoOnDark, logoPlain, headline, intro, differentiators, differentiatorsLabel, apps, image, badge, saved, onToggleSave, onContact, contactLabel = PARTNER_PROFILE_CTA.primary, onVideo }: Props) {
  const fg = theme.tone === "dark" ? "#ffffff" : "#1f2a33";
  const vars = {
    "--bh-bg": theme.background, "--bh-fg": fg, "--bh-a": theme.primary, "--bh-b": theme.secondary,
    "--bh-soft": `color-mix(in srgb, ${fg} 80%, ${theme.background})`,
    "--bh-line": `color-mix(in srgb, ${fg} 26%, ${theme.background})`,
  } as CSSProperties;

  return (
    <>
      <header data-brand-hero="kompakt" style={vars} className="relative isolate overflow-hidden bg-[var(--bh-bg)] text-[color:var(--bh-fg)]">
        {image && <div aria-hidden className="absolute inset-y-0 right-0 -z-10 hidden w-[42%] lg:block">
          <img src={image.url} alt="" className="h-full w-full object-cover" style={{ objectPosition: image.position }} />
          <div className="absolute inset-0" style={{ background: "linear-gradient(90deg, var(--bh-bg) 0%, color-mix(in srgb, var(--bh-bg) 55%, transparent) 24%, transparent 58%)" }} />
          <span className="absolute bottom-2 right-3 rounded bg-foreground/55 px-1.5 py-0.5 text-[11px] leading-tight text-background">Illustrationsbild</span>
        </div>}
        <span aria-hidden className="absolute inset-x-0 top-0 h-1" style={{ background: "linear-gradient(90deg, var(--bh-a) 0 70%, var(--bh-b) 70% 100%)" }} />

        <div className={`${WRAP} py-6 sm:py-7`}>
          <div className={image ? "lg:max-w-[46rem]" : "max-w-3xl"}>
            <div className="flex items-center gap-4">
              {logoUrl && logoPlain && <img src={logoUrl} alt={`${name} logotyp`} className="h-16 w-auto shrink-0 object-contain" />}
              {logoUrl && !logoPlain && <span className={`flex h-14 shrink-0 items-center justify-center rounded-md p-1.5 shadow-sm ${logoOnDark ? "bg-neutral-900" : "bg-white"}`}><img src={optimizedLogo(logoUrl, 480)} alt={`${name} logotyp`} className="h-full w-auto max-w-[6.5rem] object-contain sm:max-w-[10rem]" /></span>}
              <div className="min-w-0">
                <h1 className="text-xl font-semibold leading-tight sm:text-2xl">{name}{nameSuffix && <span className="block text-sm font-medium opacity-80">{nowrapBrand(nameSuffix)}</span>}</h1>
                <p className="text-xs text-[color:var(--bh-soft)]">{nowrapBrand("Microsoft Dynamics 365-partner")}</p>
              </div>
            </div>
            {headline && <p className="mt-4 text-2xl font-semibold leading-tight sm:text-[1.75rem] sm:leading-[1.2]">{nowrapBrand(headline)}</p>}
            {intro && <p className="mt-2 leading-relaxed text-[color:var(--bh-soft)]">{nowrapBrand(intro)}</p>}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {badge && <span className="rounded-full bg-white text-neutral-900">{badge}</span>}
              <ul className="flex flex-wrap gap-1.5" aria-label="Dynamics 365-applikationer">
                {apps.map((a) => <li key={a.key} className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[color:var(--bh-line)] px-2.5 py-1 text-xs font-medium">{a.icon && <img src={a.icon} alt="" aria-hidden className="h-3.5 w-3.5" />}{a.label}</li>)}
              </ul>
              {onVideo && <button type="button" onClick={onVideo} aria-label={`Spela introduktionsvideo från ${name}`} className="inline-flex items-center gap-1.5 text-sm font-semibold underline underline-offset-4"><Play className="h-4 w-4" aria-hidden />Introduktionsvideo</button>}
            </div>
            {differentiators.length > 0 && <>
              <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 border-t border-[color:var(--bh-line)] pt-4 xl:w-max xl:min-w-full xl:flex-nowrap xl:gap-x-5 xl:whitespace-nowrap" aria-label={differentiatorsLabel}>
                {differentiators.map((d) => <li key={d} className="flex items-center gap-2 text-sm font-medium"><span aria-hidden className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--bh-a)]" />{nowrapBrand(d)}</li>)}
              </ul>
              <p className="mt-2 text-xs text-[color:var(--bh-soft)]">{differentiatorsLabel}</p>
            </>}
          </div>
        </div>
      </header>

      {/* Gemensam ljus knapprad: samma för alla partner, oavsett varumärke. */}
      <div className="border-b border-border bg-card">
        <div className={`${WRAP} flex flex-wrap items-center gap-2 py-3`}>
          <Button onClick={onToggleSave} aria-pressed={saved} className="hidden font-semibold lg:inline-flex">{saved ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}{saved ? "Sparad i Min plan" : "Spara i Min plan"}</Button>
          <Button variant="outline" onClick={onContact} className="hidden lg:inline-flex">{contactLabel}<ArrowRight className="h-4 w-4" /></Button>
          <Button asChild variant="outline"><Link to={`/jamfor-partners/?a=${slug}`}><GitCompareArrows className="h-4 w-4" />Jämför partner</Link></Button>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 lg:ml-auto">
            <span className="hidden text-sm text-muted-foreground xl:inline">Osäker på om {name} passar er?</span>
            <Button asChild variant="outline" className="border-accent text-accent hover:bg-accent/10 hover:text-accent"><a href="#radgivning"><MessageCircle className="h-4 w-4" />{PARTNER_PROFILE_CTA.helpChoose}</a></Button>
          </div>
        </div>
      </div>
    </>
  );
}
