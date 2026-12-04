// Nyckelskyddad klassning av sökvägar per stadium i köpresan (för CRM).
import { createClient } from "npm:@supabase/supabase-js@2";
import { exportAuthOk, exportCors } from "../_shared/demandExportAuth.ts";
import { z } from "npm:zod@3";
import { DEFAULT_STAGE_RULES, sortStageRules, type PageStageRule } from "../_shared/pageStage.ts";
import { newsMeta, scoreVisits, type SignalContext } from "../_shared/pageSignals.ts";
import { parseSignalSettings, type SignalSettings } from "../_shared/signalSettings.ts";
import type { PageTagRule } from "../_shared/pageTags.ts";

// Två format: { paths: [...] } (bara klassning, som tidigare) eller { visits: [{ path, ts }] } (klassning och signalpoäng).
// Fältet domain tas emot men används och sparas inte.
const Body = z.union([
  z.object({ visits: z.array(z.object({ path: z.string().max(500), ts: z.string().max(40).nullish() })).max(500), domain: z.string().max(200).nullish() }),
  z.object({ paths: z.array(z.string().max(500)).max(500) }),
]);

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

const client = () => createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

// Publicerade inlägg i Partnernytt (typ, partner, produktområden) och partnernas adresser. Inget annat läses.
let ctxCache: { ctx: SignalContext; t: number } | null = null;
async function loadContext(): Promise<SignalContext> {
  if (ctxCache && Date.now() - ctxCache.t < 60_000) return ctxCache.ctx;
  const db = client();
  const [news, partners, isv, tagRules] = await Promise.all([
    db.from("partner_news").select("id,partner_id,news_type,product_areas").eq("status", "published").limit(5000),
    db.from("partners").select("id,slug,applications").limit(5000),
    db.from("isv_solutions").select("id,solution_id,products").limit(5000),
    db.from("page_tag_rules").select("pattern,tags,active").eq("active", true).limit(2000),
  ]);
  const failed = news.error || partners.error || isv.error || tagRules.error;
  if (failed) throw failed;
  const ctx: SignalContext = {
    posts: new Map((news.data ?? []).map((n) => [String(n.id).toLowerCase(), newsMeta(n)])),
    partnerIdBySlug: new Map((partners.data ?? []).filter((p) => p.slug).map((p) => [String(p.slug).toLowerCase(), p.id])),
    partnerSlugById: new Map((partners.data ?? []).filter((p) => p.slug).map((p) => [p.id, p.slug])),
    tagRules: (tagRules.data ?? []) as PageTagRule[],
    partnerAreas: new Map((partners.data ?? []).map((p) => [p.id, (p.applications ?? []) as string[]])),
    isvProducts: new Map((isv.data ?? []).flatMap((s) => [s.id, s.solution_id].filter(Boolean).map((key) => [String(key).toLowerCase(), (s.products ?? []) as string[]] as [string, string[]]))),
  };
  ctxCache = { ctx, t: Date.now() };
  return ctx;
}

// Poäng, aktualitetsviktning och aktiveringsdatum som redigeras i admin. Saknas raden gäller startvärdena.
let settingsCache: { v: SignalSettings; t: number } | null = null;
async function loadSettings(): Promise<SignalSettings> {
  if (settingsCache && Date.now() - settingsCache.t < 60_000) return settingsCache.v;
  const { data, error } = await client().from("signal_settings").select("points,recency,completion_since").eq("id", "current").maybeSingle();
  if (error) console.error("classify-pages settings", error.message);
  const v = parseSignalSettings(error ? null : data);
  if (!error) settingsCache = { v, t: Date.now() };
  return v;
}

let cache: { rules: PageStageRule[]; t: number } | null = null;
async function loadRules(): Promise<PageStageRule[]> {
  if (cache && Date.now() - cache.t < 60_000) return cache.rules;
  const db = client();
  const { data, error } = await db.from("page_stage_rules").select("pattern,stage,priority,active,existing_customer_context").eq("active", true);
  if (error || !data?.length) {
    if (error) console.error("classify-pages rules", error.message);
    return cache?.rules ?? sortStageRules(DEFAULT_STAGE_RULES);
  }
  cache = { rules: sortStageRules(data as PageStageRule[]), t: Date.now() };
  return cache.rules;
}

Deno.serve(async (req) => {
  const corsHeaders = { ...exportCors(req), "Access-Control-Allow-Methods": "POST, OPTIONS" };
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" } });
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Använd POST." }, 405);
  if (!(await exportAuthOk(req))) return json({ error: "Unauthorized" }, 401);
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (limited(ip)) return json({ error: "För många anrop. Försök igen om en minut." }, 429);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: parsed.error.flatten().fieldErrors }, 400);
  try {
    // Båda formaten ger samma svar. Sökvägar utan tidpunkt räknas i den oviktade poängen men inte i den aktualitetsviktade.
    const visits = "visits" in parsed.data ? parsed.data.visits : parsed.data.paths.map((path) => ({ path, ts: null }));
    const [rules, ctx, settings] = await Promise.all([loadRules(), loadContext(), loadSettings()]);
    return json(scoreVisits(rules, visits, { ...ctx, ...settings }));
  } catch (e) {
    console.error("classify-pages", (e as Error)?.message);
    return json({ error: "Klassningen misslyckades." }, 500);
  }
});
