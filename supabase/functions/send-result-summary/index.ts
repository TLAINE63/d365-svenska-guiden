// Mejlar besökarens verktygsresultat (kostnadskalkyl eller behovsguide) till besökaren,
// med tre frågor att ställa till leverantörer. Thomas notifieras bara om besökaren
// uttryckligen kryssat i att d365.se får höra av sig. Inget skickas till partners.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { brandEmail } from "../_shared/email-branding.ts";
import { getCorsHeaders } from "../_shared/cors.ts";
import { cleanToolContext } from "../_shared/formContext.ts";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
const THOMAS = "thomas.laine@dynamicfactory.se";
const PDF_BUCKET = "email-documents";
const MAX_PDF_BASE64 = 2_000_000;

const QUESTIONS: Record<string, { name: string; title: string; subject: string; questions: string[] }> = {
  kostnad: {
    name: "Kostnadsuppskattning",
    title: "Er kostnadsuppskattning",
    subject: "Er kostnadsuppskattning för Dynamics 365 från d365.se",
    questions: [
      "Vilka delar av projektet är fastpris och vilka är löpande räkning, och vad händer om omfattningen växer?",
      "Hur många timmar har ni räknat för datamigrering, integrationer och utbildning, och vem gör vad hos oss?",
      "Vilka licenser behöver vi från start, och vilka kan vänta tills vi vet hur systemet används?",
    ],
  },
  underlag: {
    name: "Beslutsunderlag",
    title: "Ert beslutsunderlag",
    subject: "Ert beslutsunderlag från d365.se (PDF)",
    questions: [
      "Vilka antaganden i underlaget stämmer inte för oss, och hur påverkar det kostnad och nytta?",
      "Hur ser ert förslag ut för att komma igång i etapper, och vad kostar första steget?",
      "Vilka liknande kunder har ni hjälpt, och vilket resultat fick de efter ett år?",
    ],
  },
  behovsguide: {
    name: "Behovsguiden",
    title: "Ert resultat från behovsguiden",
    subject: "Ert resultat från behovsguiden på d365.se",
    questions: [
      "Vilka liknande kunder i vår bransch och storlek har ni infört lösningen hos, och kan vi prata med någon av dem?",
      "Vad i vårt behov täcks av standard, och vad kräver anpassningar eller tilläggslösningar?",
      "Vilka personer från ert team arbetar i projektet, och hur ser upplägget ut efter driftstart?",
    ],
  },
};

const rate = new Map<string, { n: number; t: number }>();
function limited(ip: string) {
  const now = Date.now();
  const r = rate.get(ip);
  if (!r || now > r.t) { rate.set(ip, { n: 1, t: now + 60_000 }); return false; }
  r.n++;
  return r.n > 3;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");

function cleanLines(lines: unknown): string[] {
  if (!Array.isArray(lines)) return [];
  return lines.filter((l): l is string => typeof l === "string")
    // Länkar tas bort: adressen är obekräftad, så mejlet får aldrig kunna bära någon annans länk i d365.se:s namn.
    .map((l) => l.replace(/(?:https?:\/\/|www\.)\S*/gi, "").replace(/\s+/g, " ").trim().slice(0, 200)).filter(Boolean).slice(0, 15);
}

async function send(payload: Record<string, unknown>) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${RESEND_API_KEY}` },
    body: JSON.stringify(brandEmail(payload as never)),
  });
  if (!res.ok) throw new Error(`send failed ${res.status}`);
}

async function sha256(s: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

const li = (items: string[]) => items.map((x) => `<li style="margin:0 0 8px">${esc(x)}</li>`).join("");

const BOOKING = "https://bookings.cloud.microsoft/bookwithme/user/027ef733216b4a968ff9253996264ec9@dynamicfactory.se/meetingtype/fvQuVhVNCUOsg-inCRUIIg2?anonymous&amp;ismsaljsauthenabled&amp;ep=mlink";
/** Sökväg på d365.se utan frågesträng, annars tom: länken tillbaka får aldrig peka någon annanstans. */
const sitePath = (p: string) => (/^\/[A-Za-z0-9\-_/]*$/.test(p) ? p : "");

function summaryHtml(cfg: { title: string; questions: string[] }, lines: string[], opts: { name?: string; sourcePage?: string; newsletter?: boolean } = {}) {
  const back = sitePath(opts.sourcePage || "");
  return `
    <h1 style="font-size:22px;margin:0 0 12px">${cfg.title}</h1>
    <p style="margin:0 0 16px">${opts.name ? `Hej ${esc(opts.name)}, här` : "Här"} är sammanställningen du bad om från d365.se.</p>
    <ul style="padding-left:20px;margin:0 0 24px">${li(lines)}</ul>
    <h2 style="font-size:18px;margin:0 0 8px">Frågor att ställa till partners</h2>
    <ol style="padding-left:20px;margin:0 0 24px">${li(cfg.questions)}</ol>
    <h2 style="font-size:18px;margin:0 0 8px">Nästa steg</h2>
    <ul style="padding-left:20px;margin:0 0 24px">
      <li style="margin:0 0 8px"><a href="https://d365.se/forfragan/?kalla=resultatmejl">Få partnerförslag</a> utifrån ert behov. Ni väljer själva vilka som får kontakta er.</li>
      <li style="margin:0 0 8px"><a href="${BOOKING}">Boka 20 minuter med Thomas Laine</a></li>
      ${back ? `<li style="margin:0 0 8px"><a href="https://d365.se${back}">Tillbaka till verktyget</a></li>` : ""}
    </ul>
    <p style="margin:0;color:#555;font-size:13px">Du får det här mejlet för att du bad om att få ditt resultat från d365.se skickat till den här adressen. Dina uppgifter har inte lämnats till någon partner. Läs mer i <a href="https://d365.se/dataskydd/">dataskyddspolicyn</a>.${opts.newsletter ? " Månadsbrevet bekräftar du i ett separat mejl, och varje brev har en länk för avregistrering." : ""} Svara på mejlet om du vill prata med Thomas Laine.</p>`;
}

/**
 * Resultatet skickas direkt till adressen besökaren anger (Thomas beslut 2026-12-03), efter uttryckligt samtycke.
 * Skydd mot missbruk: högst tre mejl per adress och dygn, tre anrop per IP och minut, och radinnehållet städas.
 * action "confirm" finns kvar för bekräftelselänkar som skickades före ändringen.
 */
Deno.serve(async (req) => {
  const cors = getCorsHeaders(req);
  const json = (b: Record<string, unknown>, status = 200) => new Response(JSON.stringify("error" in b ? { ok: false, ...b } : b), { status, headers: { ...cors, "Content-Type": "application/json" } });
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (limited(ip)) return json({ error: "För många försök. Vänta en minut." }, 429);

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ error: "Ogiltig förfrågan" }, 400); }

  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  try {
    if (body.action === "confirm") {
      const token = typeof body.token === "string" ? body.token : "";
      if (!/^[a-f0-9]{64}$/.test(token)) return json({ error: "Länken är ogiltig." }, 400);
      const { data: row } = await db.from("result_summary_requests")
        .select("id, email, tool, lines, follow_up, source_page, expires_at, confirmed_at")
        .eq("token_hash", await sha256(token)).maybeSingle();
      if (!row) return json({ error: "Länken är ogiltig." }, 400);
      if (row.confirmed_at) return json({ ok: true, already: true });
      if (new Date(row.expires_at).getTime() < Date.now()) return json({ error: "Länken har gått ut. Begär ett nytt mejl." }, 410);
      const cfg = QUESTIONS[row.tool];
      const lines = cleanLines(row.lines);
      if (!cfg || !lines.length) return json({ error: "Länken är ogiltig." }, 400);
      // Markera först så att länken bara kan användas en gång.
      const { data: claimed } = await db.from("result_summary_requests")
        .update({ confirmed_at: new Date().toISOString() }).eq("id", row.id).is("confirmed_at", null).select("id");
      if (!claimed?.length) return json({ ok: true, already: true });
      // Underlags-PDF (verktyg) lagras privat och bifogas först efter bekräftelse.
      let attachments: { filename: string; content: string }[] | undefined;
      if (row.tool === "underlag") {
        const path = `resultat/${await sha256(token)}.pdf`;
        const { data: file } = await db.storage.from(PDF_BUCKET).download(path);
        if (file) {
          const buf = new Uint8Array(await file.arrayBuffer());
          let bin = ""; for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
          attachments = [{ filename: "d365-beslutsunderlag.pdf", content: btoa(bin) }];
          await db.storage.from(PDF_BUCKET).remove([path]).catch(() => {});
        }
      }
      await send({ from: "Thomas Laine på d365.se <info@d365.se>", to: [row.email], reply_to: THOMAS, subject: cfg.subject, html: summaryHtml(cfg, lines), ...(attachments ? { attachments } : {}) });
      if (row.follow_up) {
        await send({
          from: "d365.se <info@d365.se>", to: [THOMAS], reply_to: row.email,
          subject: `Ny: ${cfg.title.toLowerCase()} mejlad, vill bli kontaktad (${row.email.split("@")[1]})`,
          html: `<p><strong>${esc(row.email)}</strong> bekräftade och fick ${esc(cfg.title.toLowerCase())} mejlat och vill att du hör av dig.</p>
            <p>Sida: ${esc(row.source_page || "okänd")}<br>Tid: ${new Date().toLocaleString("sv-SE", { timeZone: "Europe/Stockholm" })}</p>
            <ul>${li(lines)}</ul>`,
        }).catch((e) => console.error("notify failed", e));
      }
      return json({ ok: true });
    }

    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const tool = typeof body.tool === "string" ? body.tool : "";
    const followUp = body.follow_up === true;
    const sourcePage = typeof body.source_page === "string" ? body.source_page.slice(0, 200) : "";
    const lines = cleanLines(body.lines);
    const cfg = QUESTIONS[tool];

    if (!cfg) return json({ error: "Okänt verktyg" }, 400);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 255) return json({ error: "Ange en giltig e-postadress." }, 400);
    if (body.consent !== true) return json({ ok: false, error: "Godkänn att vi sparar uppgifterna för att kunna skicka resultatet." }, 400);
    if (!lines.length) return json({ error: "Inget resultat att skicka." }, 400);

    // Högst tre mejl per adress och dygn.
    const since = new Date(Date.now() - 24 * 3600_000).toISOString();
    const { count } = await db.from("result_summary_requests").select("id", { count: "exact", head: true }).eq("email", email).gte("created_at", since);
    // Same reply as a sent mail, so the response never reveals an address's mail history.
    if ((count ?? 0) >= 3) return json({ ok: true });

    const bytes = crypto.getRandomValues(new Uint8Array(32));
    const token = Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
    const clip = (v: unknown, n: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, n) : "");
    const name = clip(body.name, 100), company = clip(body.company, 200), consentText = clip(body.consent_text, 300);
    const newsletter = body.newsletter_optin === true;
    let attachments: { filename: string; content: string }[] | undefined;
    if (tool === "underlag") {
      const pdf = typeof body.pdf_base64 === "string" ? body.pdf_base64 : "";
      if (!pdf || pdf.length > MAX_PDF_BASE64 || !/^[A-Za-z0-9+/=]+$/.test(pdf)) return json({ error: "PDF-filen kunde inte tas emot." }, 400);
      if (atob(pdf.slice(0, 8)).slice(0, 5) !== "%PDF-") return json({ error: "PDF-filen kunde inte tas emot." }, 400);
      attachments = [{ filename: "d365-beslutsunderlag.pdf", content: pdf }];
    }
    const { error: insErr } = await db.from("result_summary_requests").insert({
      token_hash: await sha256(token), email, tool, lines, follow_up: followUp, source_page: sourcePage,
      confirmed_at: new Date().toISOString(), name: name || null, company: company || null, newsletter_optin: newsletter, consent_text: consentText || null,
      // Verktygens underlag (uppgivet av besökaren och härlett av guiden, åtskilda med prefix). Aldrig kontaktuppgifter.
      tool_context: cleanToolContext(body.tool_context),
    });
    if (insErr) throw insErr;

    await send({ from: "Thomas Laine på d365.se <info@d365.se>", to: [email], reply_to: THOMAS, subject: `Ditt resultat från d365.se: ${cfg.name}`, html: summaryHtml(cfg, lines, { name, sourcePage, newsletter }), ...(attachments ? { attachments } : {}) });
    await send({
      from: "d365.se <info@d365.se>", to: [THOMAS], reply_to: email,
      subject: `Resultat mejlat: ${cfg.name}${followUp ? ", vill bli kontaktad" : ""} (${email.split("@")[1]})`,
      html: `<p><strong>${esc(email)}</strong>${name ? `, ${esc(name)}` : ""}${company ? `, ${esc(company)}` : ""} fick ${esc(cfg.title.toLowerCase())} mejlat.</p>
        <p>${followUp ? "<strong>Vill att du hör av dig.</strong>" : "Har inte bett om kontakt."}${newsletter ? " Valde även månadsbrevet." : ""}</p>
        <p>Sida: ${esc(sourcePage || "okänd")}<br>Tid: ${new Date().toLocaleString("sv-SE", { timeZone: "Europe/Stockholm" })}</p>
        <ul>${li(lines)}</ul>`,
    }).catch((e) => console.error("notify failed", e));
    return json({ ok: true });
  } catch (e) {
    console.error("send-result-summary", e);
    return json({ error: "Det gick inte att skicka. Försök igen." }, 500);
  }
});
