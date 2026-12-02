type Visit = {
  page_path: string;
  session_id: string | null;
  id?: string;
  visited_at: string;
};

// Counts visits to the comparison tool, not completed comparisons or partner impressions.
export function countPartnerComparisonSessions(rows: Visit[], since: string): number {
  const sessions = new Set<string>();
  for (const row of rows) {
    if (row.visited_at < since) continue;
    const path = row.page_path.split(/[?#]/)[0].replace(/\/+$/, "");
    if (path !== "/jamfor-partners") continue;
    sessions.add(row.session_id || row.id || `${row.visited_at}-${row.page_path}`);
  }
  return sessions.size;
}