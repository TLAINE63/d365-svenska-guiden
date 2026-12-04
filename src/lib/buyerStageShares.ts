// Andel sidvisningar per stadium i köpresan (1–7) för partnerstatistiken.
// Bara köparstadierna räknas; sidor för partners, administration, navigation och omärkta sidor ingår inte i andelen.
import { PAGE_STAGE_NAMES, PAGE_STAGE_QUESTIONS, type PageStage } from "@/lib/pageStage";

export const BUYER_STAGE_CODES = ["1", "2", "3", "4", "5", "6", "7"] as const;
export interface StageCount { stage: string; count: number }
export interface StageShare { stage: string; name: string; question: string; count: number; percent: number }

export const isStageCounts = (r: unknown): r is StageCount[] =>
  Array.isArray(r) && r.every((x) => x && typeof x.stage === "string" && typeof x.count === "number");

/** Alla sju stadier i ordning, även de utan sidvisningar. Tom lista när underlag saknas. */
export function buyerStageShares(rows: StageCount[]): StageShare[] {
  const count = (s: string) => rows.filter((r) => r.stage === s).reduce((sum, r) => sum + Math.max(0, r.count), 0);
  const total = BUYER_STAGE_CODES.reduce((sum, s) => sum + count(s), 0);
  if (!total) return [];
  return BUYER_STAGE_CODES.map((s) => ({
    stage: s,
    name: PAGE_STAGE_NAMES[s as PageStage],
    question: PAGE_STAGE_QUESTIONS[s as PageStage] ?? "",
    count: count(s),
    percent: (count(s) / total) * 100,
  }));
}

/** Under en procent skrivs som "<1 %" så att ett litet stadium inte ser tomt ut. */
export function formatShare(percent: number): string {
  if (percent <= 0) return "0\u00A0%";
  return percent < 1 ? "<1\u00A0%" : `${Math.round(percent)}\u00A0%`;
}
