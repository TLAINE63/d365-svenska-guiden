// Anonymous logger for blocked contact attempts against Basic partners.
// STRICT: does NOT accept, log, or persist buyer identity (no email, IP, session, message text).
// Only partner_id + source_context reach the DB.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { getCorsHeaders, isAllowedOrigin } from "../_shared/cors.ts";

const BOT = /bot\b|headlesschrome|crawl|spider|slurp|lighthouse|phantomjs|selenium|puppeteer|python-|curl\/|wget\/|node-fetch|axios\/|go-http-client|scrapy|httpclient|okhttp|java\//i;

// Händelsen är anonym och kan därför inte knytas till en person. För att en enskild avsändare inte ska kunna
// blåsa upp en partners siffror räknas högst en händelse per avsändare, partner och timme, och högst 10 per minut.
// Nätverksadressen används bara i funktionens minne och sparas aldrig.
const seen = new Map<string, number>();
function allow(ip: string, partnerId: string): boolean {
  const now = Date.now();
  if (seen.size > 20000) for (const [k, t] of seen) if (now > t) seen.delete(k);
  const minute = `m:${ip}:${Math.floor(now / 60_000)}`;
  const n = (seen.get(minute) ?? 0);
  if (n >= 10) return false;
  const pair = `p:${ip}:${partnerId}`;
  if ((seen.get(pair) ?? 0) > now) return false;
  seen.set(pair, now + 3600_000);
  // Minuträknaren lagras som "antal" med egen nyckel; rensas med övriga när kartan blir stor.
  seen.set(minute, n + 1);
  return true;
}

const ALLOWED_CONTEXTS = new Set(["basic_card", "compare_mix", "list_card", "matching"]);
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

Deno.serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "method_not_allowed" }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  // Bara anrop från sajtens egna sidor i en vanlig webbläsare räknas. Svaret är detsamma, så inget avslöjas.
  const ok = () => new Response(JSON.stringify({ ok: true }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  const ua = req.headers.get("user-agent") || "";
  if (!isAllowedOrigin(req.headers.get("origin") || "") || ua.length < 20 || BOT.test(ua)) return ok();

  let body: any;
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: "invalid_json" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const partnerId = typeof body?.partner_id === "string" ? body.partner_id.trim() : "";
  const rawCtx = typeof body?.source_context === "string" ? body.source_context.trim() : "basic_card";
  const sourceContext = ALLOWED_CONTEXTS.has(rawCtx) ? rawCtx : "basic_card";

  if (!UUID_RE.test(partnerId)) {
    return new Response(JSON.stringify({ error: "invalid_partner_id" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) {
    // Fail silently – privacy is more important than accurate stats.
    return new Response(JSON.stringify({ ok: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const supabase = createClient(url, serviceKey);

  // Defensive: only log if partner is actually 'basic'. Never log for profilerad partners.
  const { data: partner } = await supabase
    .from("partners")
    .select("id, profile_level")
    .eq("id", partnerId)
    .maybeSingle();

  // Same reply either way, so the response never reveals a partner's profile level.
  if (!partner || (partner as any).profile_level !== "basic") {
    return new Response(JSON.stringify({ ok: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const ip = req.headers.get("cf-connecting-ip")?.trim() || req.headers.get("x-real-ip")?.trim() || req.headers.get("x-forwarded-for")?.split(",").pop()?.trim() || "unknown";
  if (!allow(ip, partnerId)) return ok();

  // Insert ONLY partner_id + source_context. No IP, no UA, no session, no text.
  await supabase
    .from("contact_attempt_blocked")
    .insert({ partner_id: partnerId, source_context: sourceContext });

  return new Response(JSON.stringify({ ok: true }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});
