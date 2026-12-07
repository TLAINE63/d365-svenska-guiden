/**
 * Premiumkortets produktvisa uppgifter. Allt hämtas ur partnerns egna
 * registrerade uppgifter per produkt; inget gissas och inget påverkar ordningen.
 */

import { EMPLOYEE_BANDS, contiguousGroups, employeeRangeText } from "@/lib/segmentRange";

export type PremiumProductKey = "bc" | "fsc" | "sales" | "service" | "crm";

export const PREMIUM_PRODUCT_ORDER: PremiumProductKey[] = ["bc", "fsc", "sales", "service", "crm"];

const NB = "\u00A0";

/** Korta fliknamn; produktnamn hålls ihop på en rad. */
export const PREMIUM_PRODUCT_LABELS: Record<PremiumProductKey, string> = {
  bc: `Business${NB}Central`,
  fsc: "F&SCM",
  sales: `Sälj${NB}&${NB}Marknad`,
  service: "Kundservice",
  crm: "CRM",
};

/** Applikationsnamn som ger rätt officiell ikon per flik. */
export const PREMIUM_PRODUCT_ICON_APP: Record<PremiumProductKey, string> = {
  bc: "Business Central",
  fsc: "Finance",
  sales: "Sales",
  service: "Customer Service",
  crm: "Sales",
};

/** Vilka registrerade applikationer som redan täcks av en flik. */
const APPS_COVERED: Record<PremiumProductKey, string[]> = {
  bc: ["business central"],
  fsc: ["finance", "supply chain", "f&scm", "f&o"],
  sales: ["sales", "customer insights", "marketing"],
  service: ["customer service"],
  crm: ["sales", "customer insights", "marketing", "customer service"],
};

export function availablePremiumProducts(filters: Record<string, unknown> | null | undefined): PremiumProductKey[] {
  const present = PREMIUM_PRODUCT_ORDER.filter((k) => Boolean(filters?.[k]));
  // Den sammanslagna CRM-posten visas bara när partnern saknar egna Sälj- och Kundservice-uppgifter.
  return present.some((k) => k === "sales" || k === "service") ? present.filter((k) => k !== "crm") : present;
}

export function initialPremiumProduct(available: PremiumProductKey[], requested?: string | null): PremiumProductKey | null {
  if (!available.length) return null;
  if (requested && available.includes(requested as PremiumProductKey)) return requested as PremiumProductKey;
  if (requested === "crm") return available.find((k) => k === "sales" || k === "service") ?? available[0];
  return available[0];
}

export function extraApplications(apps: string[], available: PremiumProductKey[]): string[] {
  const covered = available.flatMap((k) => APPS_COVERED[k]);
  return apps.filter((app) => !covered.some((c) => app.toLowerCase().includes(c)));
}

// Storleksintervall (anställda) i den ordning partnern väljer dem.
const SIZE_BUCKETS: { key: string; from: number; to: number | null; tier: 0 | 1 | 2 | 3 }[] = [
  { key: "1-49", from: 1, to: 49, tier: 0 },
  { key: "50-99", from: 50, to: 99, tier: 1 },
  { key: "100-249", from: 100, to: 249, tier: 1 },
  { key: "250-999", from: 250, to: 999, tier: 2 },
  { key: "1.000-4.999", from: 1000, to: 4999, tier: 3 },
  { key: ">5.000", from: 5000, to: null, tier: 3 },
];

const TIER_SINGLE = ["Mindre företag", "Medelstora företag", "Större företag", "Enterprise"];
const TIER_FROM = ["Mindre", "Medelstora", "Större", "Enterprise"];
const TIER_TO = ["mindre företag", "medelstora företag", "större företag", "enterprise"];

export interface TargetSegment {
  /** T.ex. "Medelstora till större företag". */
  label: string;
  /** T.ex. "50–999 anställda". */
  range: string;
}

/**
 * Målgrupp i ord (mindre, medelstora, större, enterprise) utifrån valda storleksintervall.
 * Bara sammanhängande intervall slås ihop; en lucka i äldre data ger två målgrupper, aldrig ett utökat spann.
 */
export function targetSegment(sizes: string[] | null | undefined): TargetSegment | null {
  const groups = contiguousGroups(EMPLOYEE_BANDS, sizes);
  const range = employeeRangeText(sizes);
  if (!groups.length || !range) return null;
  const labels = groups.map((g, i) => {
    const low = SIZE_BUCKETS[g[0]];
    const high = SIZE_BUCKETS[g[g.length - 1]];
    const text =
      low.tier === high.tier
        ? TIER_SINGLE[low.tier]
        : high.tier === 3
          ? `${TIER_SINGLE[low.tier]} till enterprise`
          : `${TIER_FROM[low.tier]} till ${TIER_TO[high.tier]}`;
    return i === 0 ? text : text.charAt(0).toLowerCase() + text.slice(1);
  });
  return { label: labels.join(" samt "), range };
}

const GEO_ORDER = ["Sverige", "Norden", "Europa", "Globalt", "Övriga världen", "Internationellt"];
const INTERNATIONAL = ["Europa", "Globalt", "Övriga världen", "Internationellt"];

export function orderedGeography(geo: string[] | null | undefined): string[] {
  const list = Array.from(new Set((geo || []).filter(Boolean)));
  return list.sort((a, b) => {
    const ia = GEO_ORDER.indexOf(a);
    const ib = GEO_ORDER.indexOf(b);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });
}

/** Internationella projekt: partnern har själv angett leverans utanför Norden. */
export function deliversInternationally(geo: string[] | null | undefined): boolean {
  return (geo || []).some((g) => INTERNATIONAL.includes(g));
}

/** En mening om vad som särskiljer partnern för produkten; aldrig en påhittad text. */
export function differentiator(keyPoints?: string | null, positioning?: string | null): string | null {
  const first = (keyPoints || "")
    .split("\n")
    .map((l) => l.replace(/^[\s•\-–*]+/, "").trim())
    .find(Boolean);
  return first || positioning?.trim() || null;
}

/** Two supporting strengths, without repeating the opening or mixing products. */
export function supportingStrengths(keyPoints?: string | null): string[] {
  return Array.from(new Set((keyPoints || "").split("\n")
    .map((line) => line.replace(/^[\s•\-–*]+/, "").trim()).filter(Boolean))).slice(1, 3);
}

// Editorial summaries checked against the linked partner cases on 2026-12-04.
// Never infer a case's scope from a customer's name or the product tab.
const FELLOWMIND_STORIES: Partial<Record<PremiumProductKey, {
  fit: string; customer: string; summary: string; source: string;
}>> = {
  bc: {
    fit: "Vill utveckla grossist-, retail- eller tjänsteverksamheten med stöd från analys till support.",
    customer: "ViaCon",
    summary: "Från olika system och arbetssätt till en gemensam grund för processer och data med Business Central och Dynamics 365 Sales, utrullad land för land.",
    source: "https://www.fellowmind.com/sv-se/cases/viacon/",
  },
  fsc: {
    fit: "Behöver knyta ihop ekonomi, produktion och logistik inom tillverkning eller distribution.",
    customer: "Swecon",
    summary: "Behovet av en stabil affärsplattform möttes med Dynamics 365 och branschlösningen Annata 365, i samarbete med Fellowmind, Microsoft och Annata.",
    source: "https://www.fellowmind.com/sv-se/cases/swecon/",
  },
  sales: {
    fit: "Vill utveckla försäljning och kundinsikter inom fastighet, tillverkning eller konsulttjänster.",
    customer: "Lejonfastigheter",
    summary: "Från utspridd information och äldre system till samlad fastighetsdata, ärenden och förvaltningsprocesser i en gemensam Dynamics 365-plattform.",
    source: "https://www.fellowmind.com/sv-se/cases/lejonfastigheter/",
  },
};

export function premiumCustomerStory(slug: string, product: PremiumProductKey | null,
  references: string[], caseLinks: string[]) {
  const story = slug === "fellowmind" && product ? FELLOWMIND_STORIES[product] : undefined;
  return story && references.includes(story.customer) && caseLinks.includes(story.source) ? story : null;
}
