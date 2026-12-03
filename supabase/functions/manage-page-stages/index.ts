// Adminvy för stadieregler: läsa och ändra regler, omärkta sökvägar (30 dagar) och fördelning per stadium (90 dagar).
import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod@3";
import { exportAuthOk, exportCors } from "../_shared/demandExportAuth.ts";
import { ASSIGNABLE_STAGES } from "../_shared/pageStage.ts";

const Rule = z.object({
  id: z.string().uuid().optional(),
  pattern: z.string().trim().min(1).max(300).regex(/^\/[^\s?#]*$/, "Mönstret ska börja med / och får inte innehålla mellanslag, ? eller #."),
  stage: z.enum(ASSIGNABLE_STAGES as [string, ...string[]]),
  priority: z.number().int().min(0).max(100000),
  comment: z.string().trim().max(300).nullish(),
  active: z.boolean(),
});
const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("save"), rule: Rule }),
  z.object({ action: z.literal("delete"), id: z.string().uuid() }),
]);

Deno.serve(async (req) => {
  const headers = { ...exportCors(req), "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Cache-Control": "no-store" };
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...headers, "Content-Type": "application/json" } });
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (!(await exportAuthOk(req))) return json({ error: "Inte behörig." }, 401);
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  try {
    if (req.method === "POST") {
      const parsed = Body.safeParse(await req.json().catch(() => null));
      if (!parsed.success) return json({ error: "Kontrollera fälten.", fields: parsed.error.flatten() }, 400);
      if (parsed.data.action === "delete") {
        const { error } = await db.from("page_stage_rules").delete().eq("id", parsed.data.id);
        if (error) throw error;
        return json({ ok: true });
      }
      const { id, ...values } = parsed.data.rule;
      const row = { ...values, comment: values.comment || null };
      const { error } = id ? await db.from("page_stage_rules").update(row).eq("id", id) : await db.from("page_stage_rules").insert(row);
      if (error) return json({ error: error.code === "23505" ? "Det finns redan en regel med det mönstret." : "Regeln kunde inte sparas." }, 400);
      return json({ ok: true });
    }
    if (req.method !== "GET") return json({ error: "Metoden stöds inte." }, 405);
    const [rules, unmarked, distribution] = await Promise.all([
      db.from("page_stage_rules").select("id,pattern,stage,priority,comment,active,updated_at").order("priority").order("pattern"),
      db.rpc("page_stage_unmarked", { _days: 30 }),
      db.rpc("page_stage_distribution", { _days: 90 }),
    ]);
    const err = rules.error || unmarked.error || distribution.error;
    if (err) throw err;
    return json({ rules: rules.data, unmarked: unmarked.data, distribution: distribution.data });
  } catch (e) {
    console.error("manage-page-stages", (e as Error)?.message);
    return json({ error: "Något gick fel. Försök igen." }, 500);
  }
});
