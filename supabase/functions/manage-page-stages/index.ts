// Adminvy för stadieregler: utkast, förhandsgranskning, aktivering med omräkning och versionshistorik.
// Ändringar sparas i utkastet (page_stage_rule_drafts) och gäller först när utkastet aktiveras.
import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod@3";
import { exportAuthOk, exportCors } from "../_shared/demandExportAuth.ts";
import { ASSIGNABLE_STAGES, diffStageRules, previewStageChange, type StageRuleRow } from "../_shared/pageStage.ts";

const Rule = z.object({
  id: z.string().uuid().optional(),
  pattern: z.string().trim().min(1).max(300).regex(/^\/[^\s?#]*$/, "Mönstret ska börja med / och får inte innehålla mellanslag, ? eller #."),
  stage: z.enum(ASSIGNABLE_STAGES as [string, ...string[]]),
  priority: z.number().int().min(0).max(100000),
  comment: z.string().trim().max(300).nullish(),
  active: z.boolean(),
  existing_customer_context: z.boolean().optional().default(false),
});
const Comment = z.string().trim().max(300).nullish();
const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("save"), rule: Rule }),
  z.object({ action: z.literal("delete"), id: z.string().uuid() }),
  z.object({ action: z.literal("preview") }),
  z.object({ action: z.literal("discard") }),
  z.object({ action: z.literal("activate"), comment: Comment }),
  z.object({ action: z.literal("restore"), version: z.number().int().min(1), comment: Comment }),
  // Valfri lista med IP-adresser som alltid räknas som intern trafik (Del C).
  z.object({ action: z.literal("add-ip"), ip: z.string().trim().regex(/^(\d{1,3}\.){3}\d{1,3}$|^[0-9a-fA-F:]{3,45}$/, "Ogiltig IP-adress."), note: z.string().trim().max(100).nullish() }),
  z.object({ action: z.literal("remove-ip"), ip: z.string().trim().max(45) }),
]);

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
        const [{ active, draft }, views] = await Promise.all([loadRules(), db.rpc("page_stage_path_views", { _days: 90 })]);
        if (views.error) throw views.error;
        return json({ ok: true, days: 90, preview: previewStageChange(active, draft, (views.data ?? []) as { path: string; views: number }[]) });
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
    const [{ active, draft }, versions, unmarked, distribution, internalCount, internalRecent, ips] = await Promise.all([
      loadRules(),
      db.from("page_stage_versions").select("version,created_at,comment,kind,restored_from,changed_views,rules").order("version", { ascending: false }).limit(50),
      db.rpc("page_stage_unmarked", { _days: 30, _include_internal: includeInternal }),
      db.rpc("page_stage_distribution", { _days: 90, _include_internal: includeInternal }),
      db.from("visitor_analytics").select("id", { count: "exact", head: true }).eq("is_internal", true).gte("visited_at", since),
      db.from("visitor_analytics").select("visited_at,page_path").eq("is_internal", true).order("visited_at", { ascending: false }).limit(15),
      db.from("internal_traffic_ips").select("ip,note,created_at").order("created_at"),
    ]);
    const err = versions.error || unmarked.error || distribution.error || internalCount.error || internalRecent.error || ips.error;
    if (err) throw err;
    const diff = diffStageRules(active, draft);
    return json({
      rules: draft.map((r) => ({ ...r, status: diff.status[r.id] })),
      removed: diff.removed,
      draft_changes: diff.changes,
      active_rule_count: active.length,
      versions: (versions.data ?? []).map(({ rules, ...v }) => ({ ...v, rule_count: Array.isArray(rules) ? rules.length : 0 })),
      unmarked: unmarked.data,
      distribution: distribution.data,
      include_internal: includeInternal,
      internal: { views_90: internalCount.count ?? 0, recent: internalRecent.data ?? [], ips: ips.data ?? [] },
    });
  } catch (e) {
    console.error("manage-page-stages", (e as Error)?.message);
    return json({ error: "Något gick fel. Försök igen." }, 500);
  }
});
