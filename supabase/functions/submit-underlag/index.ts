// Tar emot besökarens Dynamics 365-underlag: sparar, mejlar hela underlaget till ägaren och en fast bekräftelse till besökaren.
import { createClient } from "npm:@supabase/supabase-js@2";
import { cleanToolContext, formContextFields } from "../_shared/formContext.ts";
import { z } from "npm:zod@3";
import { Resend } from "../_shared/branded-resend.ts";
import { getCorsHeaders } from "../_shared/cors.ts";

const OWNER_EMAIL = "thomas.laine@dynamicfactory.se";

const Body = z.object({
  buyer_id: z.string().uuid().optional(),
  name: z.string().trim().min(2).max(100),
  company: z.string().trim().min(1).max(150),
  email: z.string().trim().email().max(255),
  phone: z.string().trim().max(40).regex(/^[0-9+()\-\s]*$/).optional().or(z.literal("")),
  consent: z.literal(true),
  underlag_text: z.string().min(1).max(20000),
  profile: z.record(z.unknown()).optional(),
  _hp: z.string().max(0).optional().or(z.literal("")),
  session_pages: z.array(z.string().max(300)).max(30).optional().nullable(),
  landing_page: z.string().max(300).optional().nullable(),
  source_page: z.string().max(300).optional().nullable(),
  consent_text_version: z.string().max(40).optional().nullable(),
  tool_context: z.array(z.unknown()).max(20).optional().nullable(),
});

const esc = (v: unknown) => String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
const oneLine = (v: string, n = 120) => v.replace(/[\r\n]/g, " ").slice(0, n);

// Intern köpsignal: visas aldrig för besökaren.
function buyingSignal(p: Record<string, any> | undefined): "låg" | "medel" | "hög" {
  if (!p) return "låg";
  let s = 0;
  const proj = p.project || {};
  if (proj.timeline === "0-6") s += 2; else if (proj.timeline === "6-12") s += 1;
  if (p.current_erp?.contract_ends === "lt12") s += 1;
  if ((p.scope?.apps || []).length >= 2) s += 1;
  if (p.assessment?.fscm_level === "relevant") s += 1;
  if (proj.budget) s += 1;
  return s >= 4 ? "hög" : s >= 2 ? "medel" : "låg";
}

// Enkel spärr per nätverksadress i funktionens minne. Adressen sparas aldrig.
const rate = new Map<string, { n: number; t: number }>();
function limited(ip: string): boolean {
  if (!ip) return false;
  const now = Date.now();
  if (rate.size > 5000) for (const [k, v] of rate) if (now > v.t) rate.delete(k);
  const r = rate.get(ip);
  if (!r || now > r.t) { rate.set(ip, { n: 1, t: now + 10 * 60_000 }); return false; }
  r.n++;
  return r.n > 5;
}
function clientIp(req: Request): string {
  const ip = req.headers.get("cf-connecting-ip")?.trim() || req.headers.get("x-real-ip")?.trim() || req.headers.get("x-forwarded-for")?.split(",").pop()?.trim() || "";
  return /^[0-9a-fA-F:.]{3,45}$/.test(ip) ? ip : "";
}

Deno.serve(async (req) => {
  const cors = getCorsHeaders(req);
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json" } });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  let raw: unknown;
  try { raw = await req.json(); } catch { return json({ error: "Ogiltig förfrågan" }, 400); }
  const parsed = Body.safeParse(raw);
  if (!parsed.success) return json({ error: "Kontrollera uppgifterna i formuläret" }, 400);
  const d = parsed.data;
  if (d._hp) return json({ ok: true });

  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const email = d.email.toLowerCase();

  // Skräpskydd i tre led, så att ingen kan stänga ute någon annan genom att skicka in dennes adress:
  // 1. Avsändaren själv: högst 5 skick per nätverksadress på 10 minuter. Bara den som skickar för mycket stoppas.
  if (limited(clientIp(req))) return json({ ok: true });
  const since = new Date(Date.now() - 10 * 60 * 1000).toISOString();
  const [recent, all] = await Promise.all([
    sb.from("underlag_submissions").select("id", { count: "exact", head: true }).eq("email", email).gte("created_at", since),
    sb.from("underlag_submissions").select("id", { count: "exact", head: true }).gte("created_at", since),
  ]);
  // 2. Hela formuläret: vid ett uppenbart massutskick avvisas nya skick öppet, så att en riktig besökare vet att försöka igen.
  if ((all.count ?? 0) >= 40) return json({ error: "Formuläret är tillfälligt överbelastat. Försök igen om en stund." }, 429);
  // 3. Adressen: efter 3 skick på 10 minuter sparas underlaget fortfarande och når d365.se, men adressen får ingen ny
  // bekräftelse. Formuläret kan alltså inte användas för att fylla någons inkorg, och inte heller för att blockera adressen.
  const repeated = (recent.count ?? 0) >= 3;

  const signal = buyingSignal(d.profile as Record<string, any> | undefined);
  const { data: row, error } = await sb.from("underlag_submissions").insert({
    buyer_id: d.buyer_id ?? null, name: d.name, company: d.company, email, phone: d.phone || null,
    consent: true, profile: d.profile ?? {}, underlag_text: d.underlag_text, buying_signal: signal,
    ...formContextFields(d as Record<string, unknown>),
    tool_context: cleanToolContext(d.tool_context),
  }).select("id").single();
  if (error) { console.error(error); return json({ error: "Kunde inte spara underlaget" }, 500); }

  let status = "skipped";
  const key = Deno.env.get("RESEND_API_KEY");
  if (key) {
    const resend = new Resend(key);
    const body = `<pre style="font-family:inherit;white-space:pre-wrap;word-break:break-word">${esc(d.underlag_text)}</pre>`;
    try {
      // Besökaren får en fast bekräftelse utan något av det inskickade innehållet: adressen är obekräftad,
      // så formuläret får aldrig kunna användas för att mejla egen text till någon annan.
      if (!repeated) await resend.emails.send({
        from: "d365.se <info@d365.se>", to: [email],
        subject: "Vi har tagit emot ert Dynamics 365-underlag",
        html: `<p>Hej,</p><p>Vi har tagit emot ert Dynamics&nbsp;365-underlag från d365.se. Underlaget finns kvar på <a href="https://d365.se/underlag/">d365.se/underlag/</a> i webbläsaren där ni skapade det.</p><p>Vi hör av oss om ni vill ha hjälp att ta det vidare. Underlaget skickas inte vidare till någon partner utan ert godkännande.</p><p>Har ni inte själva skickat in något underlag kan ni bortse från det här mejlet.</p><p>Med vänliga hälsningar,<br>d365.se</p>`,
      });
      await resend.emails.send({
        from: "d365.se <info@d365.se>", to: [OWNER_EMAIL], reply_to: email,
        subject: `Nytt underlag: ${oneLine(d.company)} (${oneLine(d.name, 80)})${repeated ? " [flera skick från samma adress]" : ""}`,
        html: `<p><strong>Namn:</strong> ${esc(d.name)}<br><strong>Företag:</strong> ${esc(d.company)}<br><strong>E-post:</strong> ${esc(email)}<br><strong>Telefon:</strong> ${esc(d.phone || "–")}<br><strong>Intern köpsignal:</strong> ${esc(signal)}</p>${body}`,
      });
      status = "sent";
    } catch (e) { console.error("email failed", e); status = "failed"; }
  }
  await sb.from("underlag_submissions").update({ email_status: status }).eq("id", row.id);
  return json({ ok: true });
});
