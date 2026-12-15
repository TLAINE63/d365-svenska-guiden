export interface IndustryMonth {
  month: string; first_seen: number; last_seen: number; content_views: number; content_visitors: number;
}
export interface IndustryStatisticsGroup {
  slug: string; companies: number; content_views: number; content_visitors: number;
  sizes: { label: string; companies: number }[];
  source_labels: { label: string; companies: number }[];
  pages: { path: string; companies: number }[]; page_count: number; months: IndustryMonth[];
}
export interface IndustryStatistics {
  synced_at: string | null; first_seen: string | null; companies: number; excluded_companies: number;
  groups: IndustryStatisticsGroup[];
}
/** Company shares always use the same sector total, including unknown sizes. */
export function companyShare(count: number, total: number): number {
  return total > 0 ? Math.round(count / total * 1000) / 10 : 0;
}
export function sizeLabel(label: string): string {
  return label.replace(/ employees$/, ' anställda').replace(/,/g, ' ');
}

/** Source bands sorted numerically, with missing sizes last. */
export function sizeOrder(label: string): number {
  const match = label.replace(/,/g, "").match(/^\d+/);
  return match ? Number(match[0]) : Number.MAX_SAFE_INTEGER;
}
