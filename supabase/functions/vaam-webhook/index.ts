// Tar emot signerade händelser från Vaam och sparar dem i vaam_events. Skickar ingenting vidare.
// Loggar aldrig e-postadresser eller meddelandetexter.
import { createClient } from "npm:@supabase/supabase-js@2";
import { vaamRow, vaamSignatureOk } from "../_shared/vaam.ts";

const MAX_BYTES = 512 * 1024;
const reply = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response(null, { status: 405, headers: { Allow: "POST" } });

  // Råtexten verifieras innan den tolkas: omserialiserad JSON ändrar bytes och bryter kontrollen.
  const raw = await req.text();
  if (raw.length > MAX_BYTES) return reply(413, { error: "too_large" });
  const secret = Deno.env.get("VAAM_WEBHOOK_SECRET") || "";
  if (!(await vaamSignatureOk(raw, req.headers.get("x-vaam-signature"), secret, Math.floor(Date.now() / 1000)))) {
    return reply(401, { error: "invalid_signature" });
  }

  let body: unknown;
  try { body = JSON.parse(raw); } catch { return reply(400, { error: "invalid_json" }); }
  if ((body as { event?: unknown })?.event === "webhook.test") return reply(200, { ok: true });

  const row = vaamRow(body);
  if (!row) return reply(400, { error: "invalid_event" });

  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const { error } = await db.from("vaam_events").upsert(row, { onConflict: "id", ignoreDuplicates: true });
  if (error) {
    console.error("vaam-webhook: save failed", error.code);
    return reply(500, { error: "save_failed" });
  }
  return reply(200, { ok: true });
});
