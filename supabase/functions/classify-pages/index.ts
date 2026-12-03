// Publik klassning av sökvägar per stadium i köpresan (för CRM). Returnerar aldrig annat än klassningen.
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import { classifyPaths, DEFAULT_STAGE_RULES, sortStageRules, type PageStageRule } from "../_shared/pageStage.ts";

const Body = z.object({ paths: z.array(z.string().max(500)).max(500) });

// Max 60 anrop per minut och IP. IP-adressen finns bara i minnet och sparas aldrig.
const rate = new Map<string, { n: number; t: number }>();
function limited(ip: string) {
  const now = Date.now();
  if (rate.size > 5000) for (const [k, v] of rate) if (now > v.t) rate.delete(k);
  const r = rate.get(ip);
  if (!r || now > r.t) { rate.set(ip, { n: 1, t: now + 60_000 }); return false; }
  r.n++;
  return r.n > 60;
}

let cache: { rules: PageStageRule[]; t: number } | null = null;
async function loadRules(): Promise<PageStageRule[]> {
  if (cache && Date.now() - cache.t < 60_000) return cache.rules;
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const { data, error } = await db.from("page_stage_rules").select("pattern,stage,priority,active").eq("active", true);
  if (error || !data?.length) {
    if (error) console.error("classify-pages rules", error.message);
    return cache?.rules ?? sortStageRules(DEFAULT_STAGE_RULES);
  }
  cache = { rules: sortStageRules(data as PageStageRule[]), t: Date.now() };
  return cache.rules;
}

Deno.serve(async (req) => {
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" } });
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Använd POST." }, 405);
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (limited(ip)) return json({ error: "För många anrop. Försök igen om en minut." }, 429);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: parsed.error.flatten().fieldErrors }, 400);
  try {
    return json(classifyPaths(await loadRules(), parsed.data.paths));
  } catch (e) {
    console.error("classify-pages", (e as Error)?.message);
    return json({ error: "Klassningen misslyckades." }, 500);
  }
});
