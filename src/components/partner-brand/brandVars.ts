import type { CSSProperties } from "react";
import type { BrandCopy, BrandImage, PartnerBrand, PartnerBrandColors, PartnerBrandLabels, ResolvedPartnerBrand } from "./types";

/** Textfärg per uttryck. Samma värden som i PartnerBrandHeroCompact. */
export const PB_FOREGROUND = { dark: "#ffffff", light: "#1f2a33" } as const;
/** Andel textfärg i dämpad text respektive linjer, blandad med bakgrunden. */
export const PB_SOFT_MIX = 80;
export const PB_LINE_MIX = 26;
/** Toppstrecket: primärfärg 70 %, sekundärfärg 30 %. */
export const PB_ACCENT_SPLIT = 70;
export const PB_FONT_DISPLAY = "'Sora', 'Manrope', ui-sans-serif, system-ui, sans-serif";
/** Typsnitten laddas av sidan som använder komponenterna (en stilmall i sidhuvudet). */
export const PB_FONT_HREF = "https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700&family=Sora:wght@400;500;600;700&display=swap";
export const PB_FONT_BODY = "'Manrope', ui-sans-serif, system-ui, sans-serif";

/**
 * Reservdesign för partner utan varumärkesdata: d365.se:s mörkblå inledning med logo-orange och teal.
 * Samma på alla tre sajter, så att en partner utan egna färger ser likadan ut överallt.
 */
export const PB_FALLBACK_COLORS: PartnerBrandColors = { tone: "dark", background: "#0f172a", primary: "#d64a1f", secondary: "#007c68" };

export const PB_LABELS: Record<"sv" | "en", PartnerBrandLabels> = {
  sv: {
    partnerType: "Microsoft Dynamics 365-partner", illustration: "Illustrationsbild", applications: "Dynamics 365-applikationer", verified: "Verifierad partner",
    sourcePartner: "Det här särskiljer oss, enligt partnern",
    sourceEditorial: "Rubrik, ingress och punkter är sammanställda av d365.se och inte bekräftade av partnern",
  },
  en: {
    partnerType: "Microsoft Dynamics 365 partner", illustration: "Illustration", applications: "Dynamics 365 applications", verified: "Verified partner",
    sourcePartner: "What sets us apart, according to the partner",
    sourceEditorial: "Headline, introduction and key points are compiled by d365.se and not confirmed by the partner",
  },
};

/** CSS-variablerna som bär varumärket i alla komponenter i familjen. */
export function partnerBrandVars(colors: PartnerBrandColors): CSSProperties {
  const fg = PB_FOREGROUND[colors.tone];
  return {
    "--bh-bg": colors.background, "--bh-fg": fg, "--bh-a": colors.primary, "--bh-b": colors.secondary,
    "--bh-soft": `color-mix(in srgb, ${fg} ${PB_SOFT_MIX}%, ${colors.background})`,
    "--bh-line": `color-mix(in srgb, ${fg} ${PB_LINE_MIX}%, ${colors.background})`,
  } as CSSProperties;
}

/** Toppstreckets gradient, lika i alla komponenter. */
export const partnerBrandAccent = (primary = "var(--bh-a)", secondary = "var(--bh-b)") =>
  `linear-gradient(90deg, ${primary} 0 ${PB_ACCENT_SPLIT}%, ${secondary} ${PB_ACCENT_SPLIT}% 100%)`;

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
const rgb = (hex: string): [number, number, number] | null => {
  if (!HEX.test(hex)) return null;
  const h = hex.length === 4 ? hex.slice(1).split("").map((c) => c + c).join("") : hex.slice(1);
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
};
/** Blandar två hexfärger (andel i procent av den första). För e-post, där color-mix inte fungerar. */
export function mixHex(a: string, b: string, percentOfA: number): string {
  const x = rgb(a), y = rgb(b);
  if (!x || !y) return a;
  const t = Math.min(100, Math.max(0, percentOfA)) / 100;
  return `#${x.map((v, i) => Math.round(v * t + y[i] * (1 - t)).toString(16).padStart(2, "0")).join("")}`;
}
export const isHexColor = (v: unknown): v is string => typeof v === "string" && HEX.test(v);

const clean = (c?: BrandCopy | null): BrandCopy | null => (c && (c.headline || c.intro || c.differentiators?.length) ? c : null);

/**
 * Väljer rubrik, ingress, punkter och bild för ett produktområde och ett språk, och lägger på reservdesignen.
 * Ordning: språkets produkttext, språkets partnertext, svensk produkttext, svensk partnertext.
 * Ogiltiga färger ger reservdesignen i stället för en trasig yta.
 */
export function resolvePartnerBrand(brand: PartnerBrand, opts: { product?: string; locale?: string; labels?: PartnerBrandLabels } = {}): ResolvedPartnerBrand {
  const labels = opts.labels ?? PB_LABELS[opts.locale === "en" ? "en" : "sv"];
  const loc = opts.locale ? brand.locales[opts.locale] : undefined;
  const copy = clean(opts.product ? loc?.productCopy?.[opts.product] : null) ?? clean(loc?.copy) ?? clean(opts.product ? brand.productCopy[opts.product] : null) ?? brand.copy;
  const image: BrandImage | null = (opts.product && brand.productImages[opts.product]) || brand.image;
  const valid = brand.colors && isHexColor(brand.colors.background) && isHexColor(brand.colors.primary) && isHexColor(brand.colors.secondary);
  return {
    slug: brand.slug, name: loc?.displayName ?? brand.displayName ?? brand.name,
    logoUrl: brand.logo.plainUrl ?? brand.logo.url, logoPlain: Boolean(brand.logo.plainUrl), logoOnDark: brand.logo.onDark,
    colors: valid ? brand.colors! : PB_FALLBACK_COLORS, isFallback: !valid,
    headline: copy.headline ?? null, intro: copy.intro ?? null, differentiators: (copy.differentiators ?? []).slice(0, 3),
    differentiatorsLabel: brand.sources.copy.confirmedByPartner ? labels.sourcePartner : labels.sourceEditorial,
    applications: brand.applications, image: image && image.url ? image : null,
    verified: brand.status.verified, verifiedAt: brand.status.verifiedAt, premium: brand.status.premium,
  };
}
