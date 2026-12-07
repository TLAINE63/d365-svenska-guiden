import type { CSSProperties, ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Bookmark, BookmarkCheck, GitCompareArrows, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { optimizedLogo } from "@/lib/optimizedLogo";
import { nowrapBrand } from "@/lib/nowrapBrand";
import { PARTNER_PROFILE_CTA } from "@/lib/conversionCtas";
import type { HeroVariant, PartnerBrandTheme } from "@/data/partnerBrandThemePrototype";

/**
 * Varumärkesanpassad inledning (Partner Brand Theme, prototyp). En komponent, tre varianter.
 * Partnern styr färger, bild och uttryck; innehåll, ordning, knappar och verifiering är d365.se:s.
 */
interface Props {
  theme: PartnerBrandTheme;
  variant: HeroVariant;
  number: string;
  name: string;
  /** Produktområde i rubriken på egna sökbara produktsidor. */
  nameSuffix?: string;
  slug: string;
  logoUrl?: string | null;
  logoOnDark?: boolean;
  positioning?: string | null;
  differentiators: string[];
  differentiatorsLabel: string;
  productAreas: { key: string; icon: string; label: string }[];
  /** d365.se:s verifieringsmärke, oförändrat. */
  badge?: ReactNode;
  saved: boolean;
  onToggleSave: () => void;
  onContact: () => void;
  onVideo?: () => void;
}

const WRAP = "mx-auto w-full max-w-6xl px-5 sm:px-8";
const GHOST = "border-[color:var(--bh-line)] bg-transparent text-[color:var(--bh-fg)] hover:bg-[color:var(--bh-hover)] hover:text-[color:var(--bh-fg)]";

export default function PartnerBrandHero({ theme, variant, number, name, nameSuffix, slug, logoUrl, logoOnDark, positioning, differentiators, differentiatorsLabel, productAreas, badge, saved, onToggleSave, onContact, onVideo }: Props) {
  const dark = theme.tone === "dark";
  const fg = dark ? "#ffffff" : "#1f2a33";
  const vars = {
    "--bh-bg": theme.background, "--bh-fg": fg, "--bh-a": theme.primary, "--bh-b": theme.secondary,
    "--bh-soft": `color-mix(in srgb, ${fg} 78%, ${theme.background})`,
    "--bh-line": `color-mix(in srgb, ${fg} 28%, ${theme.background})`,
    "--bh-hover": `color-mix(in srgb, ${fg} 12%, ${theme.background})`,
  } as CSSProperties;
  const photo = variant === "manniskor" ? theme.people : theme.image;

  return (
    <header data-brand-hero={variant} style={vars} className="relative isolate overflow-hidden bg-[var(--bh-bg)] text-[color:var(--bh-fg)]">
      {variant === "bild" && <>
        <img src={photo.url} alt="" aria-hidden className="absolute inset-0 -z-20 h-full w-full object-cover" style={{ objectPosition: photo.position }} />
        <div className="absolute inset-0 -z-10 lg:hidden" style={{ background: "color-mix(in srgb, var(--bh-bg) 86%, transparent)" }} />
        <div className="absolute inset-0 -z-10 hidden lg:block" style={{ background: "linear-gradient(90deg, var(--bh-bg) 0%, color-mix(in srgb, var(--bh-bg) 94%, transparent) 42%, color-mix(in srgb, var(--bh-bg) 50%, transparent) 70%, color-mix(in srgb, var(--bh-bg) 10%, transparent) 100%)" }} />
      </>}
      {variant === "varumarke" && <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 -z-10 hidden w-[34rem] lg:block">
        <span className="absolute -right-40 -top-32 h-[34rem] w-[34rem] rounded-full border-[4.5rem] border-[color:var(--bh-a)]" />
        <span className="absolute right-56 top-48 h-40 w-40 rounded-full bg-[var(--bh-b)]" />
      </div>}
      <span aria-hidden className="absolute inset-x-0 top-0 h-1.5" style={{ background: "linear-gradient(90deg, var(--bh-a) 0 70%, var(--bh-b) 70% 100%)" }} />

      <div className={`${WRAP} grid gap-10 pb-10 pt-12 sm:pt-16 ${variant === "manniskor" ? "lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:items-center lg:gap-14" : ""}`}>
        <div className={`min-w-0 ${variant === "manniskor" ? "" : "lg:max-w-[40rem]"}`}>
          <p className="text-sm font-semibold">{number} <span className="font-normal text-[color:var(--bh-soft)]">Vilka är partnern?</span></p>
          <div className="mt-5 flex items-center gap-4">
            {logoUrl && <span className={`flex h-16 w-24 shrink-0 items-center justify-center rounded-md p-2.5 shadow-sm ${logoOnDark ? "bg-neutral-900" : "bg-white"}`}><img src={optimizedLogo(logoUrl)} alt={`${name} logotyp`} className="max-h-full max-w-full object-contain" /></span>}
            <div className="min-w-0"><p className="text-xs text-[color:var(--bh-soft)]">{nowrapBrand("Microsoft Dynamics 365-partner")}</p><h1 className="text-3xl font-semibold leading-tight sm:text-4xl">{name}{nameSuffix && <span className="block text-lg font-medium opacity-80">{nowrapBrand(nameSuffix)}</span>}</h1></div>
          </div>
          {positioning && <p className="mt-7 text-2xl font-medium leading-snug sm:text-[2rem] sm:leading-[1.25]">{nowrapBrand(positioning)}</p>}
          <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3">
            {badge && <span className="rounded-full bg-white text-neutral-900">{badge}</span>}
            <ul className="flex flex-wrap gap-x-4 gap-y-2 text-sm" aria-label="Produktområden">{productAreas.map((a) => <li key={a.key} className="flex items-center gap-1.5"><img src={a.icon} alt="" aria-hidden className="h-4 w-4" />{nowrapBrand(a.label)}</li>)}</ul>
            {onVideo && <button type="button" onClick={onVideo} aria-label={`Spela introduktionsvideo från ${name}`} className="inline-flex items-center gap-1.5 text-sm font-semibold underline underline-offset-4"><Play className="h-4 w-4" aria-hidden />Introduktionsvideo</button>}
          </div>
          <div className="mt-8 hidden flex-wrap items-center gap-2 lg:flex">
            <Button onClick={onContact} size="lg" className="font-semibold">{PARTNER_PROFILE_CTA.primary}<ArrowRight className="h-4 w-4" /></Button>
            <Button variant="outline" size="lg" onClick={onToggleSave} aria-pressed={saved} className={GHOST}>{saved ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}{saved ? "Sparad i Min plan" : "Spara i Min plan"}</Button>
            <Button asChild variant="outline" size="lg" className={GHOST}><Link to={`/jamfor-partners/?a=${slug}`}><GitCompareArrows className="h-4 w-4" />Jämför partner</Link></Button>
          </div>
          <p className="mt-4 hidden text-sm text-[color:var(--bh-soft)] lg:block">Osäker på om {name} passar er? <a href="#radgivning" className="whitespace-nowrap font-semibold text-[color:var(--bh-fg)] underline underline-offset-4">Prata med d365.se</a></p>
        </div>
        {variant === "manniskor" && <div className="relative">
          <span aria-hidden className="absolute -bottom-3 -right-3 h-2/3 w-2/3 rounded-lg bg-[var(--bh-a)]" />
          <span aria-hidden className="absolute -left-3 -top-3 h-16 w-16 rounded-lg bg-[var(--bh-b)]" />
          <img src={photo.url} alt={photo.alt} className="relative aspect-[4/3] w-full rounded-lg object-cover" style={{ objectPosition: photo.position }} />
        </div>}
      </div>

      {differentiators.length > 0 && <div className={`${WRAP} pb-10 sm:pb-12`}>
        <div className={`border-t border-[color:var(--bh-line)] pt-5 ${variant === "manniskor" ? "" : "lg:max-w-[46rem]"}`}>
          <p className="text-xs font-semibold text-[color:var(--bh-soft)]">{differentiatorsLabel}</p>
          <ul className="mt-4 grid gap-x-8 gap-y-4 sm:grid-cols-3">{differentiators.map((d) => <li key={d} className="text-sm leading-relaxed"><span aria-hidden className="mb-2.5 block h-1 w-8 rounded-full bg-[var(--bh-a)]" />{nowrapBrand(d)}</li>)}</ul>
        </div>
      </div>}
    </header>
  );
}
