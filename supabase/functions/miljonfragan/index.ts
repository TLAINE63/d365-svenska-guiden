// Miljonfrågan: publik röstning. Lagrar bara valt alternativ och två envägsnycklar
// (webbläsarens slumpade röstnyckel och nätverksdel per fråga och dygn), aldrig IP-adress eller personuppgifter.
// Taket per nätverk kontrolleras i databasen (miljonfraga_votes_validate), så att det håller vid samtidiga röster.
import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod@3";
import { getCorsHeaders } from "../_shared/cors.ts";
import { getClientIp } from "../_shared/ai-quota.ts";
import { MF_CHOICES, mfNetworkKey } from "../_shared/miljonfragan.ts";

const bodySchema = z.object({
  action: z.enum(["vote", "results"]),
  question_id: z.string().uuid(),
  voter: z.string().regex(/^[A-Za-z0-9-]{16,64}$/),
  choice: z.enum(MF_CHOICES).optional(),
});

async function keyed(text: string): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", encoder.encode(Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(`miljonfragan:${text}`));
  return Array.from(new Uint8Array(signature)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req) => {
  const cors = getCorsHeaders(req);
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
    status, headers: { ...cors, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  let input: z.infer<typeof bodySchema>;
  try {
    const parsed = bodySchema.safeParse(await req.json());
    if (!parsed.success) return json({ error: "Ogiltig förfrågan." }, 400);
    input = parsed.data;
  } catch {
    return json({ error: "Ogiltig förfrågan." }, 400);
  }
  if (input.action === "vote" && !input.choice) return json({ error: "Välj ett alternativ." }, 400);

  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  try {
    const { data: question, error } = await db.from("miljonfragor_public").select("id, voting_open").eq("id", input.question_id).maybeSingle();
    if (error) return json({ error: "Kunde inte läsa frågan." }, 500);
    if (!question) return json({ error: "Frågan finns inte." }, 404);

    const voterHash = await keyed(`${question.id}:${input.voter}`);

    if (input.action === "vote") {
      if (!question.voting_open) return json({ error: "Omröstningen är avslutad." }, 409);
      const { data: existing } = await db.from("miljonfraga_votes").select("id").eq("question_id", question.id).eq("voter_hash", voterHash).maybeSingle();
      if (!existing) {
        // Nätverksdel (inte hela adressen) och dagens datum: nyckeln kan inte kopplas till en person eller följas över dygn.
        const network = mfNetworkKey(getClientIp(req));
        const netHash = network ? await keyed(`${question.id}:net:${new Date().toISOString().slice(0, 10)}:${network}`) : null;
        const { error: insertError } = await db.from("miljonfraga_votes").insert({ question_id: question.id, choice: input.choice, voter_hash: voterHash, net_hash: netHash });
        // 23505: samma webbläsare hann rösta i ett annat fönster; den första rösten gäller.
        if (insertError && /MF_NETLIMIT/.test(insertError.message)) {
          return json({ error: "Det har kommit många röster från ert nätverk i dag. Försök igen i morgon." }, 429);
        }
        if (insertError && insertError.code !== "23505") {
          return json({ error: /MF_CLOSED/.test(insertError.message) ? "Omröstningen är avslutad." : "Rösten kunde inte sparas." }, /MF_CLOSED/.test(insertError.message) ? 409 : 500);
        }
      }
    }

    const { data: own } = await db.from("miljonfraga_votes").select("choice").eq("question_id", question.id).eq("voter_hash", voterHash).maybeSingle();
    // Fördelningen lämnas bara ut till den som har röstat, eller när omröstningen är avslutad.
    if (!own && question.voting_open) return json({ voted: false, open: true });

    const { data: rows, error: countError } = await db.rpc("miljonfraga_vote_counts", { _question: question.id });
    if (countError) return json({ error: "Kunde inte läsa resultatet." }, 500);
    const counts: Record<string, number> = { A: 0, B: 0, C: 0, D: 0 };
    for (const row of rows || []) counts[row.choice] = Number(row.votes) || 0;
    return json({ voted: Boolean(own), choice: own?.choice || null, open: question.voting_open, counts });
  } catch {
    return json({ error: "Förfrågan kunde inte genomföras." }, 500);
  }
});
