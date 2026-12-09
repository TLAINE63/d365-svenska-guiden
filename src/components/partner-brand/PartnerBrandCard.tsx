import type { ElementType, MouseEventHandler, ReactNode } from "react";
import { nowrapBrand } from "@/lib/nowrapBrand";
import { optimizedLogo } from "@/lib/optimizedLogo";
import { PB_FONT_BODY, PB_FONT_DISPLAY, PB_LABELS, partnerBrandAccent, partnerBrandVars } from "./brandVars";
import type { PartnerBrandLabels, ResolvedPartnerBrand } from "./types";

/**
 * Kompakt partnerkort, härlett ur PartnerBrandHeroCompact: samma toppstreck, bakgrund, logotypplatta,
 * applikationstaggar och punkter. Bilden ligger överst och tonar nedåt mot bakgrunden (i inledningen tonar den åt vänster).
 * Sidfoten är sajtens egen ljusa yta, så knappar ser likadana ut för alla partner.
 */
interface Props {
  brand: ResolvedPartnerBrand;
  /** Länk till partnerns profil. Hela varumärkesytan blir en länk; sidfoten ligger utanför. */
  href?: string;
  /** Sajtens länkkomponent (react-router Link, TanStack Link). Utan den används en vanlig a-tagg. */
  linkAs?: ElementType;
  /** Egenskapen som bär adressen i linkAs: "to" för router-länkar, annars "href". */
  linkProp?: "to" | "href";
  /** Sajtens verifieringsmärke, oförändrat. */
  badge?: ReactNode;
  /** Sajtens egna knappar. */
  footer?: ReactNode;
  headingAs?: "h2" | "h3" | "h4";
  labels?: PartnerBrandLabels;
  /** Reuse the brand opening inside an existing card without nesting articles. */
  variant?: "full" | "opening";
  onProfileClick?: MouseEventHandler<HTMLAnchorElement>;
}

export default function PartnerBrandCard({ brand, href, linkAs: LinkAs = "a", linkProp = LinkAs === "a" ? "href" : "to", badge, footer, headingAs: Heading = "h3", labels = PB_LABELS.sv, variant = "full", onProfileClick }: Props) {
  const opening = variant === "opening";
  const Container = opening ? "div" : "article";
  const Surface: ElementType = href ? LinkAs : "div";
  const surfaceProps = href ? { [linkProp]: href, "aria-label": brand.name, onClick: onProfileClick } : {};
  return (
    <Container data-partner-brand={opening ? "opening" : "card"} style={{ ...partnerBrandVars(brand.colors), fontFamily: PB_FONT_BODY }} className={`relative isolate flex flex-col overflow-hidden bg-[var(--bh-bg)] text-[color:var(--bh-fg)] ${opening ? "shrink-0" : "h-full rounded-lg border border-[color:var(--bh-line)]"}`}>
      <span aria-hidden className="absolute inset-x-0 top-0 z-10 h-1" style={{ background: partnerBrandAccent() }} />
      <Surface {...surfaceProps} className="flex flex-1 flex-col text-[color:var(--bh-fg)] no-underline focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[color:var(--bh-a)]">
        {brand.image && <div aria-hidden className="relative h-32 shrink-0 sm:h-36">
          <img src={brand.image.url} alt="" loading="lazy" className="h-full w-full object-cover" style={{ objectPosition: brand.image.position }} />
          <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, transparent 42%, color-mix(in srgb, var(--bh-bg) 55%, transparent) 76%, var(--bh-bg) 100%)" }} />
          {brand.image.kind === "illustration" && <span className="partner-brand-illustration absolute right-2 top-3 rounded px-1.5 py-0.5 text-[11px] leading-tight">{labels.illustration}</span>}
        </div>}
        <div className={`flex flex-1 flex-col p-5 ${brand.image ? "pt-3" : "pt-6"}`}>
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <Heading className="text-lg font-semibold leading-tight" style={{ fontFamily: PB_FONT_DISPLAY }}>{brand.name}</Heading>
              <p className="text-xs text-[color:var(--bh-soft)]">{nowrapBrand(labels.partnerType)}</p>
            </div>
            {brand.logoUrl && brand.logoPlain && <img src={brand.logoUrl} alt="" loading="lazy" className="h-11 w-auto max-w-[6.5rem] shrink-0 object-contain" />}
            {brand.logoUrl && !brand.logoPlain && <span data-brand-logo-tone={brand.logoOnDark ? "dark" : "light"} className="partner-brand-logo flex h-11 shrink-0 items-center justify-center rounded-md p-1.5 shadow-sm"><img src={optimizedLogo(brand.logoUrl, 320)} alt="" loading="lazy" className="h-full w-auto max-w-[6.5rem] object-contain" /></span>}
          </div>
          {opening && badge && <div className="mt-3">{badge}</div>}
          {!opening && brand.headline && <p className="mt-3 text-lg font-semibold leading-snug">{nowrapBrand(brand.headline)}</p>}
          {!opening && brand.applications.length > 0 && <ul className="mt-3 flex flex-wrap gap-1.5" aria-label={labels.applications}>
            {brand.applications.map((a) => <li key={a.key} className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[color:var(--bh-line)] px-2.5 py-1 text-xs font-medium">{a.icon && <img src={a.icon} alt="" aria-hidden className="h-3.5 w-3.5" />}{a.label}</li>)}
          </ul>}
          {!opening && brand.differentiators.length > 0 && <ul className="mt-4 space-y-1.5 border-t border-[color:var(--bh-line)] pt-3" aria-label={brand.differentiatorsLabel}>
            {brand.differentiators.map((d) => <li key={d} className="flex items-start gap-2 text-sm font-medium"><span aria-hidden className="mt-[0.45rem] h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--bh-a)]" /><span>{nowrapBrand(d)}</span></li>)}
          </ul>}
        </div>
      </Surface>
      {!opening && (badge || footer) && <div className="flex flex-wrap items-center gap-2 border-t border-border bg-card px-5 py-3 text-card-foreground">
        {badge && <span className="shrink-0">{badge}</span>}
        {footer && <div className="flex flex-wrap items-center gap-2 sm:ml-auto">{footer}</div>}
      </div>}
    </Container>
  );
}
