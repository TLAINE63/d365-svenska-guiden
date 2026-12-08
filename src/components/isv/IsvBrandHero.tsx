import type { ReactNode } from "react";
import { nowrapBrand } from "@/lib/nowrapBrand";
import { partnerBrandAccent, partnerBrandVars } from "@/components/partner-brand/brandVars";
import { D365_PRODUCT_BRANDING } from "@/data/d365ProductBranding";
import type { IsvBrandTheme } from "@/data/isvBrandThemes";

/**
 * Varumärkesanpassad inledning för tilläggsprodukter och ISV-leverantörer med ISV Presence.
 * Härledd ur PartnerBrandHeroCompact: samma toppstreck, tonade bild och ljusa knapprad.
 * Allt innehåll är registrerade uppgifter; komponenten lägger inte till egen text om produkten.
 */
interface Props {
  theme: IsvBrandTheme;
  eyebrow: string;
  title: string;
  titleAs?: "h1" | "h2";
  /** Visas bara när logotypen får visas enligt de befintliga reglerna. */
  logo?: string;
  headline?: string | null;
  intro?: string | null;
  back?: ReactNode;
  /** d365.se:s märkning, oförändrad. */
  badges?: ReactNode;
  apps: string[];
  points?: string[];
  pointsLabel?: string;
  /** d365.se:s knappar på ljus yta. */
  actions?: ReactNode;
  /** Kontaktväg eller genvägar till höger i knappraden. */
  aside?: ReactNode;
  note?: string;
}

const WRAP = "mx-auto w-full max-w-6xl px-5 sm:px-8";

export default function IsvBrandHero({ theme, eyebrow, title, titleAs: Title = "h1", logo, headline, intro, back, badges, apps, points = [], pointsLabel, actions, aside, note }: Props) {
  const { image } = theme;
  return (
    <>
      <header id="oversikt" data-isv-brand-hero style={partnerBrandVars(theme.colors)} className="relative isolate overflow-hidden bg-[var(--bh-bg)] text-[color:var(--bh-fg)]">
        <div aria-hidden className="absolute inset-y-0 right-0 -z-10 hidden w-[44%] lg:block">
          <img src={image.url} alt="" className="h-full w-full object-cover" style={{ objectPosition: image.position }} />
          <div className="absolute inset-0" style={{ background: "linear-gradient(90deg, var(--bh-bg) 0%, color-mix(in srgb, var(--bh-bg) 60%, transparent) 26%, color-mix(in srgb, var(--bh-bg) 12%, transparent) 62%, transparent 100%)" }} />
          <span className="absolute bottom-2 right-3 rounded bg-foreground/55 px-1.5 py-0.5 text-[11px] leading-tight text-background">Illustrationsbild</span>
        </div>
        <span aria-hidden className="absolute inset-x-0 top-0 h-1" style={{ background: partnerBrandAccent() }} />

        <div className={`${WRAP} py-8 sm:py-10`}>
          <div className="lg:max-w-[42rem]">
            {back && <div className="mb-5 text-sm text-[color:var(--bh-soft)] [&_a]:inline-flex [&_a]:items-center [&_a]:gap-2 [&_a]:text-[color:var(--bh-soft)] [&_a:hover]:text-[color:var(--bh-fg)]">{back}</div>}
            <div className="flex items-center gap-4">
              {logo && <span className="flex h-14 shrink-0 items-center justify-center rounded-md bg-card p-1.5 shadow-sm"><img src={logo} alt={`${title} logotyp`} className="h-full w-auto max-w-[6.5rem] object-contain sm:max-w-[10rem]" /></span>}
              <div className="min-w-0">
                <p className="mb-1 text-xs font-medium text-[color:var(--bh-soft)]">{nowrapBrand(eyebrow)}</p>
                <Title className="break-words text-3xl font-semibold leading-tight sm:text-[2.5rem] sm:leading-[1.1]">{title}</Title>
              </div>
            </div>
            {headline && <p className="mt-5 text-xl font-semibold leading-snug sm:text-2xl">{nowrapBrand(headline)}</p>}
            {intro && <p className="mt-3 whitespace-pre-line leading-relaxed text-[color:var(--bh-soft)]">{nowrapBrand(intro)}</p>}
            <div className="mt-5 flex flex-wrap items-center gap-2">
              {badges}
              <ul className="flex flex-wrap gap-1.5" aria-label="Fungerar med">
                {apps.map((a) => <li key={a} className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[color:var(--bh-line)] px-2.5 py-1 text-xs font-medium">{D365_PRODUCT_BRANDING[a]?.icon && <img src={D365_PRODUCT_BRANDING[a].icon} alt="" aria-hidden className="h-3.5 w-3.5" />}{a}</li>)}
              </ul>
            </div>
            {points.length > 0 && <>
              <ul className="mt-5 flex flex-col gap-2 border-t border-[color:var(--bh-line)] pt-4" aria-label={pointsLabel}>
                {points.map((d) => <li key={d} className="flex items-start gap-2 text-sm font-medium"><span aria-hidden className="mt-[0.45rem] h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--bh-a)]" /><span>{nowrapBrand(d)}</span></li>)}
              </ul>
              {pointsLabel && <p className="mt-2 text-xs text-[color:var(--bh-soft)]">{pointsLabel}</p>}
            </>}
          </div>
        </div>
      </header>

      {(actions || aside) && <div className="border-b border-border bg-card">
        <div className={`${WRAP} py-3`}>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
            {aside && <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm lg:ml-auto">{aside}</div>}
          </div>
          {note && <p className="mt-2 text-xs text-muted-foreground">{note}</p>}
        </div>
      </div>}
    </>
  );
}
