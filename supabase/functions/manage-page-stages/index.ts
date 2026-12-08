// Adminvy för stadieregler: utkast, förhandsgranskning, aktivering med omräkning och versionshistorik.
// Ändringar sparas i utkastet (page_stage_rule_drafts) och gäller först när utkastet aktiveras.
import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod@3";
import { adminAuthOk, exportAuthOk, exportCors } from "../_shared/demandExportAuth.ts";
import { ASSIGNABLE_STAGES, diffStageRules, previewStageChange, type StageRuleRow } from "../_shared/pageStage.ts";
import { normalizeTags, PAGE_TAGS, previewTagChange, type PageTagRule } from "../_shared/pageTags.ts";
import { SIGNAL_POINT_KEYS } from "../_shared/pageSignals.ts";
import { parseSignalSettings } from "../_shared/signalSettings.ts";
import { guideStats, type GuideEventRow, type GuideFunnelRow } from "../_shared/guideStats.ts";

const Rule = z.object({
  id: z.string().uuid().optional(),
  pattern: z.string().trim().min(1).max(300).regex(/^\/[^\s?#]*$/, "Mönstret ska börja med / och får inte innehålla mellanslag, ? eller #."),
  stage: z.enum(ASSIGNABLE_STAGES as [string, ...string[]]),
  priority: z.number().int().min(0).max(100000),
  comment: z.string().trim().max(300).nullish(),
  active: z.boolean(),
  existing_customer_context: z.boolean().optional().default(false),
});
// Taggregel (Del E): mönstret får börja med / eller *, och alla regler som matchar en sökväg kombineras.
const TagRule = z.object({
  id: z.string().uuid().optional(),
  pattern: z.string().trim().min(2).max(300).regex(/^[/*][^\s?#]*$/, "Mönstret ska börja med / eller * och får inte innehålla mellanslag, ? eller #."),
  tags: z.array(z.enum(PAGE_TAGS)).min(1, "Välj minst en tagg.").max(PAGE_TAGS.length),
  comment: z.string().trim().max(300).nullish(),
  active: z.boolean(),
});
const Comment = z.string().trim().max(300).nullish();
const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("save"), rule: Rule }),
  z.object({ action: z.literal("delete"), id: z.string().uuid() }),
  z.object({ action: z.literal("save-tag"), rule: TagRule }),
  z.object({ action: z.literal("delete-tag"), id: z.string().uuid() }),
  z.object({ action: z.literal("preview") }),
  z.object({ action: z.literal("discard") }),
  z.object({ action: z.literal("activate"), comment: Comment }),
  z.object({ action: z.literal("restore"), version: z.number().int().min(1), comment: Comment }),
  // Valfri lista med IP-adresser som alltid räknas som intern trafik (Del C).
  z.object({ action: z.literal("add-ip"), ip: z.string().trim().regex(/^(\d{1,3}\.){3}\d{1,3}$|^[0-9a-fA-F:]{3,45}$/, "Ogiltig IP-adress."), note: z.string().trim().max(100).nullish() }),
  z.object({ action: z.literal("remove-ip"), ip: z.string().trim().max(45) }),
  // Signalpoäng och aktualitetsviktning (Del G). Gäller direkt, eftersom de inte ändrar någon sparad statistik.
  z.object({
    action: z.literal("save-signal-settings"),
    points: z.record(z.enum(SIGNAL_POINT_KEYS as [string, ...string[]]), z.number().int().min(0).max(100)),
    recency: z.array(z.object({ max_days: z.number().int().min(0).max(3650), weight: z.number().min(0).max(1) })).min(1).max(12),
    completion_since: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Ange datum som ÅÅÅÅ-MM-DD."),
  }),
  // Behovsguidens regler (instruktion 2.3 Del 3). Guiden läser dem direkt och ersätter ogiltiga värden med startvärdena.
  z.object({ action: z.literal("save-guide-rules"), rules: z.record(z.unknown()) }),
  z.object({ action: z.literal("reset-guide-rules") }),
]);
const GUIDE_RULES_KEY = "behovsguide_rules";

// Alla kolumner läses, så fält som tillkommer på reglerna följer med i jämförelsen mellan aktiv version och utkast.
const COLS = "*";

Deno.serve(async (req) => {
  const headers = { ...exportCors(req), "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Cache-Control": "no-store" };
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...headers, "Content-Type": "application/json" } });
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (!(await exportAuthOk(req))) return json({ error: "Inte behörig." }, 401);
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const loadRules = async () => {
    const [active, draft] = await Promise.all([
      db.from("page_stage_rules").select(COLS).order("priority").order("pattern"),
      db.from("page_stage_rule_drafts").select(COLS).order("priority").order("pattern"),
    ]);
    if (active.error || draft.error) throw active.error || draft.error;
    return { active: active.data as StageRuleRow[], draft: draft.data as StageRuleRow[] };
  };
  type TagRow = PageTagRule & { id: string };
  const loadTagRules = async () => {
    const [active, draft] = await Promise.all([
      db.from("page_tag_rules").select(COLS).order("pattern"),
      db.from("page_tag_rule_drafts").select(COLS).order("pattern"),
    ]);
    if (active.error || draft.error) throw active.error || draft.error;
    return { active: active.data as TagRow[], draft: draft.data as TagRow[] };
  };
  try {
    if (req.method === "POST") {
      const parsed = Body.safeParse(await req.json().catch(() => null));
      if (!parsed.success) return json({ error: "Kontrollera fälten.", fields: parsed.error.flatten() }, 400);
      const body = parsed.data;
      if (body.action === "delete") {
        const { error } = await db.from("page_stage_rule_drafts").delete().eq("id", body.id);
        if (error) throw error;
        return json({ ok: true });
      }
      if (body.action === "delete-tag") {
        const { error } = await db.from("page_tag_rule_drafts").delete().eq("id", body.id);
        if (error) throw error;
        return json({ ok: true });
      }
      if (body.action === "save-tag") {
        const { id, ...values } = body.rule;
        const row = { ...values, tags: normalizeTags(values.tags), comment: values.comment || null, updated_at: new Date().toISOString() };
        const { error } = id ? await db.from("page_tag_rule_drafts").update(row).eq("id", id) : await db.from("page_tag_rule_drafts").insert(row);
        if (error) return json({ error: error.code === "23505" ? "Det finns redan en taggregel med det mönstret i utkastet." : "Taggregeln kunde inte sparas." }, 400);
        return json({ ok: true });
      }
      if (body.action === "save-signal-settings") {
        const { error } = await db.from("signal_settings").upsert({ id: "current", points: body.points, recency: body.recency, completion_since: body.completion_since, updated_at: new Date().toISOString() });
        if (error) throw error;
        return json({ ok: true });
      }
      // Guidens regler styr den publika Behovsguiden och får bara ändras av en inloggad admin, aldrig med exportnyckeln.
      if ((body.action === "save-guide-rules" || body.action === "reset-guide-rules") && !(await adminAuthOk(req))) return json({ error: "Inte behörig." }, 403);
      if (body.action === "save-guide-rules") {
        const value = JSON.stringify(body.rules);
        if (value.length > 20000) return json({ error: "Reglerna är för stora." }, 400);
        const { error } = await db.from("site_settings").upsert({ key: GUIDE_RULES_KEY, value, updated_at: new Date().toISOString() });
        if (error) throw error;
        return json({ ok: true });
      }
      if (body.action === "reset-guide-rules") {
        const { error } = await db.from("site_settings").delete().eq("key", GUIDE_RULES_KEY);
        if (error) throw error;
        return json({ ok: true });
      }
      if (body.action === "add-ip") {
        const { error } = await db.from("internal_traffic_ips").upsert({ ip: body.ip.toLowerCase(), note: body.note || null });
        if (error) throw error;
        return json({ ok: true });
      }
      if (body.action === "remove-ip") {
        const { error } = await db.from("internal_traffic_ips").delete().eq("ip", body.ip.toLowerCase());
        if (error) throw error;
        return json({ ok: true });
      }
      if (body.action === "save") {
        const { id, ...values } = body.rule;
        const row = { ...values, comment: values.comment || null, updated_at: new Date().toISOString() };
        const { error } = id ? await db.from("page_stage_rule_drafts").update(row).eq("id", id) : await db.from("page_stage_rule_drafts").insert(row);
        if (error) return json({ error: error.code === "23505" ? "Det finns redan en regel med det mönstret i utkastet." : "Regeln kunde inte sparas." }, 400);
        return json({ ok: true });
      }
      if (body.action === "preview") {
        const [{ active, draft }, tagRules, views] = await Promise.all([loadRules(), loadTagRules(), db.rpc("page_stage_path_views", { _days: 90 })]);
        if (views.error) throw views.error;
        const pathViews = (views.data ?? []) as { path: string; views: number }[];
        return json({ ok: true, days: 90, preview: previewStageChange(active, draft, pathViews), tags: previewTagChange(tagRules.active, tagRules.draft, pathViews) });
      }
      if (body.action === "discard") {
        const { error } = await db.rpc("page_stage_reset_draft");
        if (error) throw error;
        return json({ ok: true });
      }
      if (body.action === "activate") {
        const { count, error: countError } = await db.from("page_stage_rule_drafts").select("id", { count: "exact", head: true });
        if (countError) throw countError;
        if (!count) return json({ error: "Utkastet har inga regler och kan inte aktiveras." }, 400);
      } else {
        const { data: version, error: versionError } = await db.from("page_stage_versions").select("version").eq("version", body.version).maybeSingle();
        if (versionError) throw versionError;
        if (!version) return json({ error: "Versionen finns inte." }, 400);
      }
      const { data, error } = await db.rpc("page_stage_activate", { _comment: body.comment || null, _restore_version: body.action === "restore" ? body.version : null });
      if (error) throw error;
      return json({ ok: true, ...(data as Record<string, unknown>) });
    }
    if (req.method !== "GET") return json({ error: "Metoden stöds inte." }, 405);
    // Intern trafik räknas inte med om man inte ber om det (?internal=1).
    const includeInternal = new URL(req.url).searchParams.get("internal") === "1";
    const since = new Date(Date.now() - 90 * 86400_000).toISOString();
    const guideSince = new Date(Date.now() - 90 * 86400_000).toISOString();
    const [{ active, draft }, tagRules, versions, unmarked, distribution, internalCount, internalRecent, ips, buyerEvents, signalSettings, guideRules, guideEvents, guideFunnel] = await Promise.all([
      loadRules(),
      loadTagRules(),
      db.from("page_stage_versions").select("version,created_at,comment,kind,restored_from,changed_views,rules,tag_rules").order("version", { ascending: false }).limit(50),
      db.rpc("page_stage_unmarked", { _days: 30, _include_internal: includeInternal }),
      db.rpc("page_stage_distribution", { _days: 90, _include_internal: includeInternal }),
      db.from("visitor_analytics").select("id", { count: "exact", head: true }).eq("is_internal", true).gte("visited_at", since),
      db.from("visitor_analytics").select("visited_at,page_path").eq("is_internal", true).order("visited_at", { ascending: false }).limit(15),
      db.from("internal_traffic_ips").select("ip,note,created_at").order("created_at"),
      // Genomförda aktiviteter (Del F), senaste 30 dagarna. Interna visas alltid, märkta, så att egna test går att följa.
      db.from("buyer_events").select("created_at,session_id,event_type,tool,stage,product_tags,existing_customer_context,is_internal")
        .gte("created_at", new Date(Date.now() - 30 * 86400_000).toISOString()).neq("event_type", "tool_step").order("created_at", { ascending: false }).limit(1000),
      db.from("signal_settings").select("points,recency,completion_since").eq("id", "current").maybeSingle(),
      db.from("site_settings").select("value,updated_at").eq("key", GUIDE_RULES_KEY).maybeSingle(),
      // Behovsguidens mätning: bara händelsetyp, skärmnamn och tidpunkt. Intern trafik räknas inte.
      db.from("buyer_events").select("session_id,event_type,step,created_at").eq("tool", "kom-igang").eq("is_internal", false)
        .gte("created_at", guideSince).order("created_at", { ascending: false }).limit(20000),
      db.from("funnel_events").select("session_id,event_name,occurred_at,metadata").in("event_name", ["behovsguide_result", "behovsguide_next_step"])
        .gte("occurred_at", guideSince).order("occurred_at", { ascending: false }).limit(20000),
    ]);
    const err = versions.error || unmarked.error || distribution.error || internalCount.error || internalRecent.error || ips.error || buyerEvents.error || signalSettings.error || guideRules.error || guideEvents.error || guideFunnel.error;
    if (err) throw err;
    const diff = diffStageRules(active, draft);
    // Samma jämförelse som för stadiereglerna: alla fält utom id och tidsstämplar.
    const tagDiff = diffStageRules(tagRules.active as unknown as StageRuleRow[], tagRules.draft as unknown as StageRuleRow[]);
    return json({
      rules: draft.map((r) => ({ ...r, status: diff.status[r.id] })),
      removed: diff.removed,
      draft_changes: diff.changes + tagDiff.changes,
      tag_rules: tagRules.draft.map((r) => ({ ...r, status: tagDiff.status[r.id] })),
      tag_removed: tagDiff.removed,
      active_tag_rule_count: tagRules.active.length,
      active_rule_count: active.length,
      versions: (versions.data ?? []).map(({ rules, tag_rules, ...v }) => ({ ...v, rule_count: Array.isArray(rules) ? rules.length : 0, tag_rule_count: Array.isArray(tag_rules) ? tag_rules.length : null })),
      unmarked: unmarked.data,
      distribution: distribution.data,
      include_internal: includeInternal,
      internal: { views_90: internalCount.count ?? 0, recent: internalRecent.data ?? [], ips: ips.data ?? [] },
      buyer_events: buyerEvents.data ?? [],
      signal_settings: parseSignalSettings(signalSettings.data),
      guide_rules: (() => { try { return guideRules.data?.value ? JSON.parse(guideRules.data.value) : null; } catch { return null; } })(),
      guide_rules_updated_at: guideRules.data?.updated_at ?? null,
      guide_stats: [30, 90].map((days) => guideStats((guideEvents.data ?? []) as GuideEventRow[], (guideFunnel.data ?? []) as GuideFunnelRow[], days)),
    });
  } catch (e) {
    console.error("manage-page-stages", (e as Error)?.message);
    return json({ error: "Något gick fel. Försök igen." }, 500);
  }
});
