import type { ElementType, ReactNode } from "react";
import { nowrapBrand } from "@/lib/nowrapBrand";
import { optimizedLogo } from "@/lib/optimizedLogo";
import { PB_FONT_BODY, PB_FONT_DISPLAY, PB_LABELS, partnerBrandAccent, partnerBrandVars } from "./brandVars";
import type { PartnerBrandLabels, ResolvedPartnerBrand } from "./types";

/**
 * Partnerjämförelse, härledd ur PartnerBrandHeroCompact: varje partner får ett lågt varumärkeshuvud
 * (toppstreck, bakgrund, logotyp, namn, applikationer). Raderna under är sajtens egna och neutrala,
 * i den ordning sajten skickar in dem: komponenten sorterar eller värderar ingenting.
 */
export interface PartnerBrandCompareColumn { brand: ResolvedPartnerBrand; href?: string; /** Sajtens verifieringsmärke. */ badge?: ReactNode }
export interface PartnerBrandCompareRow { label: string; /** Ett värde per partner, i samma ordning som kolumnerna. */ values: ReactNode[] }

interface Props {
  columns: PartnerBrandCompareColumn[];
  rows: PartnerBrandCompareRow[];
  caption: string;
  linkAs?: ElementType;
  linkProp?: "to" | "href";
  labels?: PartnerBrandLabels;
  /** Visas när ett värde saknas. */
  empty?: string;
}

function Head({ column, linkAs: LinkAs = "a", linkProp, labels, as: Tag = "div", className = "" }: { column: PartnerBrandCompareColumn; linkAs?: ElementType; linkProp: "to" | "href"; labels: PartnerBrandLabels; as?: "div" | "th"; className?: string }) {
  const { brand, href } = column;
  const Name: ElementType = href ? LinkAs : "span";
  return (
    <Tag {...(Tag === "th" ? { scope: "col" } : {})} data-partner-brand="compare" style={{ ...partnerBrandVars(brand.colors), fontFamily: PB_FONT_BODY }} className={`relative isolate overflow-hidden rounded-t-lg bg-[var(--bh-bg)] px-4 pb-4 pt-5 text-left font-normal text-[color:var(--bh-fg)] ${className}`}>
      <span aria-hidden className="absolute inset-x-0 top-0 h-1" style={{ background: partnerBrandAccent() }} />
      {brand.logoUrl && brand.logoPlain && <img src={brand.logoUrl} alt="" className="h-10 w-auto object-contain" />}
      {brand.logoUrl && !brand.logoPlain && <span className={`inline-flex h-10 items-center justify-center rounded-md p-1.5 shadow-sm ${brand.logoOnDark ? "bg-neutral-900" : "bg-white"}`}><img src={optimizedLogo(brand.logoUrl, 320)} alt="" loading="lazy" className="h-full w-auto max-w-[6.5rem] object-contain" /></span>}
      <Name {...(href ? { [linkProp]: href } : {})} className="mt-2 block text-base font-semibold leading-tight text-[color:var(--bh-fg)] underline-offset-4 hover:underline" style={{ fontFamily: PB_FONT_DISPLAY, minHeight: 0 }}>{brand.name}</Name>
      <p className="mt-0.5 text-xs font-normal text-[color:var(--bh-soft)]">{nowrapBrand(labels.partnerType)}</p>
      {brand.applications.length > 0 && <ul className="mt-2 flex flex-wrap gap-1" aria-label={labels.applications}>
        {brand.applications.map((a) => <li key={a.key} className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-[color:var(--bh-line)] px-2 py-0.5 text-[11px] font-medium">{a.icon && <img src={a.icon} alt="" aria-hidden className="h-3 w-3" />}{a.label}</li>)}
      </ul>}
    </Tag>
  );
}

export default function PartnerBrandCompare({ columns, rows, caption, linkAs, linkProp = linkAs ? "to" : "href", labels = PB_LABELS.sv, empty = "Ingen uppgift" }: Props) {
  const value = (row: PartnerBrandCompareRow, i: number) => row.values[i] ?? <span className="text-muted-foreground">{empty}</span>;
  return (
    <div data-partner-brand="compare-set">
      {/* Från 768 px: tabell med en kolumn per partner. */}
      <table className="hidden w-full table-fixed border-separate border-spacing-x-3 border-spacing-y-0 text-sm md:table">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            <td className="w-[11rem]" />
            {columns.map((c) => <Head key={c.brand.slug} as="th" className="align-top" column={c} linkAs={linkAs} linkProp={linkProp} labels={labels} />)}
          </tr>
          {columns.some((c) => c.badge) && <tr>
            <td />
            {columns.map((c) => <td key={c.brand.slug} className="border-x border-border bg-card px-4 pt-3">{c.badge}</td>)}
          </tr>}
        </thead>
        <tbody>
          {rows.map((row, r) => <tr key={row.label}>
            <th scope="row" className="py-3 pr-2 text-left align-top font-semibold">{row.label}</th>
            {columns.map((c, i) => <td key={c.brand.slug} className={`border-x border-border bg-card px-4 py-3 align-top leading-relaxed text-card-foreground ${r === rows.length - 1 ? "rounded-b-lg border-b" : "border-b border-b-border/60"}`}>{value(row, i)}</td>)}
          </tr>)}
        </tbody>
      </table>
      {/* Under 768 px: en partner i taget, med samma huvud och rader. */}
      <ul className="space-y-5 md:hidden" aria-label={caption}>
        {columns.map((c, i) => <li key={c.brand.slug} className="overflow-hidden rounded-lg border border-border bg-card text-card-foreground">
          <Head column={c} linkAs={linkAs} linkProp={linkProp} labels={labels} />
          {c.badge && <div className="flex flex-wrap items-center px-4 pt-3">{c.badge}</div>}
          <dl className="divide-y divide-border px-4 text-sm">
            {rows.map((row) => <div key={row.label} className="py-3"><dt className="font-semibold">{row.label}</dt><dd className="mt-1 leading-relaxed">{value(row, i)}</dd></div>)}
          </dl>
        </li>)}
      </ul>
    </div>
  );
}
