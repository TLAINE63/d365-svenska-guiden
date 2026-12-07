/**
 * Segmentval (antal anställda / omsättning) ska vara max 3 alternativ
 * som ligger i rad efter varandra i listan.
 * Returnerar nästa urval, eller ett felmeddelande om valet inte är tillåtet.
 */
export const toggleContiguousRange = (
  options: string[],
  current: string[],
  value: string,
): { next: string[] } | { error: string } => {
  const idx = options.indexOf(value);
  const selectedIdx = current
    .map((v) => options.indexOf(v))
    .filter((i) => i >= 0)
    .sort((a, b) => a - b);

  if (selectedIdx.includes(idx)) {
    const isEdge = idx === selectedIdx[0] || idx === selectedIdx[selectedIdx.length - 1];
    if (!isEdge) {
      return { error: "Ta bort från början eller slutet – valen måste ligga i rad." };
    }
    return { next: current.filter((v) => v !== value) };
  }

  if (selectedIdx.length >= 3) {
    return { error: "Max 3 val – ta bort ett val först." };
  }
  if (selectedIdx.length > 0) {
    const min = selectedIdx[0];
    const max = selectedIdx[selectedIdx.length - 1];
    if (idx !== min - 1 && idx !== max + 1) {
      return { error: "Valen måste ligga i rad efter varandra." };
    }
  }
  return { next: [...current, value] };
};

/** Storleksintervallen i den ordning partnern väljer dem (samma värden som i profileringslänken). */
export const EMPLOYEE_BANDS = ["1-49", "50-99", "100-249", "250-999", "1.000-4.999", ">5.000"];
export const REVENUE_BANDS = ["1-24 MSEK", "25-99 MSEK", "100-499 MSEK", "500-999 MSEK", "1.000-4.999 MSEK", ">5.000 MSEK"];

/**
 * Delar upp valda intervall i sammanhängande grupper (index i listan). Regeln är att ett val alltid
 * är en enda grupp; äldre data med luckor ger flera grupper som visas var för sig, så att
 * presentationen aldrig utökar partnerns målgrupp. Okända värden räknas inte med.
 */
export function contiguousGroups(options: string[], values: string[] | null | undefined): number[][] {
  const idx = Array.from(new Set((values || []).map((v) => options.indexOf(v)).filter((i) => i >= 0))).sort((a, b) => a - b);
  const groups: number[][] = [];
  for (const i of idx) {
    const last = groups[groups.length - 1];
    if (last && i === last[last.length - 1] + 1) last.push(i);
    else groups.push([i]);
  }
  return groups;
}

export type SegmentRangeProblem = "lucka" | "okant-varde";

/** Regelkontroll av ett val: bara kända intervall och inga luckor. Tomt val är giltigt (uppgiften saknas). */
export function segmentRangeProblem(options: string[], values: unknown): SegmentRangeProblem | null {
  if (values == null) return null;
  if (!Array.isArray(values) || values.some((v) => typeof v !== "string" || !options.includes(v))) return "okant-varde";
  return contiguousGroups(options, values as string[]).length > 1 ? "lucka" : null;
}

export interface SegmentRangeIssue { product: string; dimension: "companySize" | "revenue"; problem: SegmentRangeProblem; values: unknown }

/** Alla regelbrott i en partners produktvisa uppgifter, var för sig per produktområde och dimension. */
export function segmentRangeIssues(productFilters: unknown): SegmentRangeIssue[] {
  const out: SegmentRangeIssue[] = [];
  for (const [product, f] of Object.entries((productFilters || {}) as Record<string, Record<string, unknown> | null>)) {
    if (!f || typeof f !== "object") continue;
    for (const [dimension, options] of [["companySize", EMPLOYEE_BANDS], ["revenue", REVENUE_BANDS]] as const) {
      const problem = segmentRangeProblem(options, f[dimension]);
      if (problem) out.push({ product, dimension, problem, values: f[dimension] });
    }
  }
  return out;
}

const NBSP = "\u00A0";
const EMPLOYEE_BOUNDS: [number, number | null][] = [[1, 49], [50, 99], [100, 249], [250, 999], [1000, 4999], [5000, null]];
const num = (n: number) => n.toLocaleString("sv-SE").replace(/\s/g, NBSP);

/**
 * Antal anställda som text med exakta gränser: "50–999 anställda", "från 250 anställda",
 * "över 5 000 anställda". Luckor visas uppdelat ("1–49 och 250–999 anställda"). Tomt val ger null.
 */
export function employeeRangeText(sizes: string[] | null | undefined): string | null {
  const parts = contiguousGroups(EMPLOYEE_BANDS, sizes).map((g) => {
    const [from] = EMPLOYEE_BOUNDS[g[0]];
    const to = EMPLOYEE_BOUNDS[g[g.length - 1]][1];
    // ">5.000" ensamt betyder fler än 5 000, inte från och med.
    return to === null ? (g.length === 1 ? `över ${num(from)}` : `från ${num(from)}`) : `${num(from)}–${num(to)}`;
  });
  return parts.length ? `${parts.join(" och ")} anställda` : null;
}
