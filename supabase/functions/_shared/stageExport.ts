// stadier.csv till CRM-paketet: sidvisningar per månad och köparstadium 1–7, samma urval som partnerstatistikens
// ruta "Var i köpresan är besökarna?" (alla besök, sparat stadium per sidvisning). Bara summor lämnar servern.
import { BUYER_STAGES, PAGE_STAGE_NAMES } from "./pageStage.ts";

export const STAGE_EXPORT_COLUMNS = ["month", "site", "stage", "stage_name", "pageviews", "share_pct"];
export type StageCountRow = { month: string; stage: string; views: number | string };
export type StageMonth = { month: string; stage: string; stage_name: string; pageviews: number; share_pct: string };

/** En rad per månad och stadium, även utan besök. Andelen är stadiets del av månadens sidvisningar i stadium 1–7, en decimal. */
export function monthlyStages(rows: StageCountRow[], months: string[]): StageMonth[] {
  const count = new Map<string, number>();
  for (const r of rows) {
    const n = Number(r.views);
    if (Number.isFinite(n) && n > 0) count.set(`${r.month}|${r.stage}`, (count.get(`${r.month}|${r.stage}`) ?? 0) + n);
  }
  return months.flatMap((month) => {
    const total = BUYER_STAGES.reduce((sum, s) => sum + (count.get(`${month}|${s}`) ?? 0), 0);
    return BUYER_STAGES.map((stage) => {
      const pageviews = count.get(`${month}|${stage}`) ?? 0;
      return { month, stage, stage_name: PAGE_STAGE_NAMES[stage], pageviews, share_pct: total ? (pageviews / total * 100).toFixed(1) : "0.0" };
    });
  });
}
