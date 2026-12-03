// Sidans stadium i köpresan. Reglerna hämtas från page_stage_rules vid bygget (scripts/generate-page-stages.mjs)
// och läses här en gång per sidladdning; logiken delas med classify-pages.
import snapshot from "@/data/pageStageRules.json";
import { DEFAULT_STAGE_RULES, sortStageRules, stageForPath, type PageStage, type PageStageRule } from "../../supabase/functions/_shared/pageStage";

export { PAGE_STAGES, ASSIGNABLE_STAGES, PAGE_STAGE_LABELS, PAGE_STAGE_NAMES, PAGE_STAGE_QUESTIONS, diffStageRules, previewStageChange, type PageStage, type PageStageRule, type StagePreview, type DraftRuleStatus } from "../../supabase/functions/_shared/pageStage";

const rules = sortStageRules((snapshot as PageStageRule[]).length ? (snapshot as PageStageRule[]) : DEFAULT_STAGE_RULES);

export function getStageForPath(path: string): PageStage {
  return stageForPath(rules, path);
}
