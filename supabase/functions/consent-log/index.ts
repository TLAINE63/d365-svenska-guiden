// Räknar valen i samtyckesrutan. Sparar bara ett antal per dag, sajt och textversion.
// Ingen IP, cookie eller användaragent sparas eller loggas. Begränsningen räknas bara i minnet.
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { validConsentEvent } from "../_shared/consent.ts";

const LIMIT = 10;
const WINDOW_MS = 60_000;
const hits = new Map<string, number[]>();

function limited(req: Request): boolean {
  const client = (req.headers.get("cf-connecting-ip") || req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "unknown";
  const now = Date.now();
  const recent = (hits.get(client) || []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= LIMIT) { hits.set(client, recent); return true; }
  recent.push(now);
  hits.set(client, recent);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < WINDOW_MS)) hits.delete(k);
  return false;
}

const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return reply(405, { ok: false });
  if (limited(req)) return reply(429, { ok: false });
  let body: unknown = null;
  try { body = await req.json(); } catch { /* ogiltig JSON ger 400 */ }
  const input = validConsentEvent(body);
  if (!input) return reply(400, { ok: false, error: "invalid_input" });
  try {
    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    const { error } = await db.rpc("consent_log_event", { _site: input.site, _version: input.consent_version, _event: input.event });
    if (error) throw error;
    return reply(200, { ok: true });
  } catch {
    return reply(500, { ok: false });
  }
});
