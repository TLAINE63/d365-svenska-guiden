// Läser reglerna och sammanhanget som scoreVisits behöver: aktiva stadie- och taggregler, poänginställningar,
// publicerade inlägg i Partnernytt och partnernas adresser. Samma källor som classify-pages använder.
import { DEFAULT_STAGE_RULES, sortStageRules, type PageStageRule } from "./pageStage.ts";
import { newsMeta, type SignalContext } from "./pageSignals.ts";
import { parseSignalSettings } from "./signalSettings.ts";
import type { PageTagRule } from "./pageTags.ts";

// deno-lint-ignore no-explicit-any
export async function loadSignalInputs(db: any): Promise<{ rules: PageStageRule[]; ctx: SignalContext }> {
  const [stage, news, partners, isv, tagRules, settings] = await Promise.all([
    db.from("page_stage_rules").select("pattern,stage,priority,active,existing_customer_context").eq("active", true),
    db.from("partner_news").select("id,partner_id,news_type,product_areas").eq("status", "published").limit(5000),
    db.from("partners").select("id,slug,applications").limit(5000),
    db.from("isv_solutions").select("id,solution_id,products").limit(5000),
    db.from("page_tag_rules").select("pattern,tags,active").eq("active", true).limit(2000),
    db.from("signal_settings").select("points,recency,completion_since").eq("id", "current").maybeSingle(),
  ]);
  const failed = news.error || partners.error || isv.error || tagRules.error;
  if (failed) throw failed;
  const s = parseSignalSettings(settings.error ? null : settings.data);
  // deno-lint-ignore no-explicit-any
  const rows = (x: { data: any }) => (x.data ?? []) as any[];
  return {
    rules: sortStageRules(stage.error || !stage.data?.length ? DEFAULT_STAGE_RULES : (stage.data as PageStageRule[])),
    ctx: {
      posts: new Map(rows(news).map((n) => [String(n.id).toLowerCase(), newsMeta(n)])),
      partnerIdBySlug: new Map(rows(partners).filter((p) => p.slug).map((p) => [String(p.slug).toLowerCase(), p.id])),
      partnerSlugById: new Map(rows(partners).filter((p) => p.slug).map((p) => [p.id, p.slug])),
      tagRules: rows(tagRules) as PageTagRule[],
      partnerAreas: new Map(rows(partners).map((p) => [p.id, (p.applications ?? []) as string[]])),
      isvProducts: new Map(rows(isv).flatMap((x) => [x.id, x.solution_id].filter(Boolean).map((key: string) => [String(key).toLowerCase(), (x.products ?? []) as string[]] as [string, string[]]))),
      points: s.points, recency: s.recency, completionSince: s.completionSince,
    },
  };
}
