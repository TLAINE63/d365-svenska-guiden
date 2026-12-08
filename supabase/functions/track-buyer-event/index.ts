// Tar emot genomförda köparaktiviteter (köpresan Del F). Sparar bara händelsetyp, verktyg och anonym session.
// Stadium, produkttaggar och sammanhang räknas ut här från den fasta adressen, aldrig från det webbläsaren skickar.
import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod@3";
import { BUYER_EVENT_TOOLS, BUYER_EVENT_TYPES, BUYER_MEASURE_TYPES, buyerEventPath, measureEventOk } from "../_shared/buyerEvents.ts";
import { activityStage } from "../_shared/pageSignals.ts";
import { existingCustomerContextForPath, sortStageRules, type PageStageRule } from "../_shared/pageStage.ts";
import { tagsForPath, type PageTagRule } from "../_shared/pageTags.ts";
import { internalMarkerOk } from "../_shared/internalMarker.ts";

function isAllowedOrigin(origin: string | null): boolean {
  if (!origin) return false;
  if (origin === "https://d365.se" || origin === "https://www.d365.se") return true;
  if (/^http:\/\/localhost:\d+$/.test(origin)) return true;
  return /^https:\/\/[a-z0-9-]+\.(lovable\.app|lovableproject\.com)$/.test(origin);
}

const BOT = /bot\b|headlesschrome|crawl|spider|slurp|lighthouse|pagespeed|phantomjs|selenium|puppeteer|python-|wget\/|node-fetch|axios\/|go-http-client|scrapy|httpclient|okhttp|java\//i;

const Body = z.object({
  event_type: z.enum([...BUYER_EVENT_TYPES, ...BUYER_MEASURE_TYPES]),
  step: z.string().regex(/^[A-Za-z0-9]{0,20}$/).optional(),
  tool: z.enum(Object.keys(BUYER_EVENT_TOOLS) as [string, ...string[]]),
  session_id: z.string().trim().min(8).max(100).regex(/^[A-Za-z0-9_-]+$/),
  // Signerad markering från en personalinloggning. Ett vanligt true godtas men ger ingen intern märkning.
  internal: z.union([z.boolean(), z.string().max(120)]).optional(),
});

Deno.serve(async (req) => {
  const origin = req.headers.get("origin");
  const corsHeaders = {
    "Access-Control-Allow-Origin": isAllowedOrigin(origin) ? origin! : "https://d365.se",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
  };
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Metoden stöds inte." }, 405);
  if (!isAllowedOrigin(origin)) return json({ error: "Inte tillåtet." }, 403);
  const ua = req.headers.get("user-agent");
  if (!ua || BOT.test(ua)) return json({ ok: true, filtered: "bot" });

  try {
    const parsed = Body.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return json({ error: parsed.error.flatten().fieldErrors }, 400);
    const { event_type, tool, session_id, internal } = parsed.data;
    const measure = (BUYER_MEASURE_TYPES as readonly string[]).includes(event_type);
    const step = measure ? parsed.data.step ?? "" : "";
    // Mäthändelser (visad skärm, genomförd fördjupning) har ingen adress: de hör till verktygets huvudsida.
    const path = measure ? (measureEventOk(event_type, tool, step) ? BUYER_EVENT_TOOLS[tool].base : null) : buyerEventPath(event_type, tool);
    // Bara händelser som har en egen fast adress för verktyget, eller en känd mäthändelse, tas emot.
    if (!path) return json({ error: { event_type: ["Händelsen stöds inte för verktyget."] } }, 400);

    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    // Adressen som plattformens sista led har satt jämförs med admins lista, samma ordning som i track-visitor.
    const rawIp = (req.headers.get("cf-connecting-ip")?.trim() || req.headers.get("x-real-ip")?.trim() || req.headers.get("x-forwarded-for")?.split(",").pop()?.trim() || "").toLowerCase();
    const ip = /^[0-9a-f:.]{3,45}$/.test(rawIp) ? rawIp : "";
    const marked = await internalMarkerOk(internal);
    const [stageRules, tagRules, ips] = await Promise.all([
      db.from("page_stage_rules").select("pattern,stage,priority,active,existing_customer_context"),
      db.from("page_tag_rules").select("pattern,tags,active"),
      ip && !marked ? db.from("internal_traffic_ips").select("ip").eq("ip", ip).limit(1) : Promise.resolve({ data: [], error: null }),
    ]);
    if (stageRules.error || tagRules.error) throw stageRules.error || tagRules.error;
    const rules = sortStageRules((stageRules.data ?? []) as PageStageRule[]);

    const { data, error } = await db.from("buyer_events").upsert({
      session_id,
      event_type,
      tool,
      step,
      stage: activityStage(rules, { path, base: BUYER_EVENT_TOOLS[tool].base }),
      product_tags: tagsForPath((tagRules.data ?? []) as PageTagRule[], path),
      existing_customer_context: existingCustomerContextForPath(rules, path) || existingCustomerContextForPath(rules, BUYER_EVENT_TOOLS[tool].base),
      is_internal: marked || (ips.data ?? []).length > 0,
    }, { onConflict: "session_id,event_type,tool,step", ignoreDuplicates: true }).select("id");
    if (error) throw error;
    return json({ ok: true, recorded: (data ?? []).length > 0 });
  } catch (e) {
    console.error("track-buyer-event", (e as Error)?.message);
    return json({ error: "Något gick fel." }, 500);
  }
});
