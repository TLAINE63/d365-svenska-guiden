import { z } from "npm:zod@3";
import { issueAdminOk, issueCors, issueDb, issueJson, issueRecipients, personalizedRecipientCount } from "../_shared/newsletterIssueServer.ts";
import { validateNewsletterPackage } from "../_shared/newsletterIssue.ts";

const LEGACY_KEY = "partner_newsletter_legacy_confirmed";
const confirmSchema = z.object({ action: z.literal("confirm-legacy"), issue_id: z.string().uuid() });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: issueCors(req) });
  if (req.method !== "GET" && req.method !== "POST") return issueJson(req, { error: "Method not allowed" }, 405);
  if (!(await issueAdminOk(req))) return issueJson(req, { error: "Unauthorized" }, 401);
  const db = issueDb();
  try {
    if (req.method === "GET") {
      const params = new URL(req.url).searchParams;
      if (params.has("issue") || params.has("type")) {
        // One uploaded package, for checking what was stored.
        const one = z.object({ issue: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/), type: z.enum(["kund", "partner"]) })
          .safeParse({ issue: params.get("issue") ?? undefined, type: params.get("type") ?? undefined });
        if (!one.success) return issueJson(req, { error: one.error.flatten().fieldErrors }, 400);
        const { data: row, error: rowError } = await db.from("newsletter_issues").select("*").eq("type", one.data.type).eq("issue", one.data.issue).maybeSingle();
        if (rowError) throw rowError;
        if (!row) return issueJson(req, { error: "Nyhetsbrevsnumret hittades inte." }, 404);
        return issueJson(req, row);
      }
      const [{ data: issues, error }, buyers, partners, { data: legacy }] = await Promise.all([
        db.from("newsletter_issues").select("*").order("uploaded_at", { ascending: false }).limit(50),
        issueRecipients(db, "kopare"), issueRecipients(db, "partner"),
        db.from("site_settings").select("value").eq("key", LEGACY_KEY).maybeSingle(),
      ]);
      if (error) throw error;
      const enriched = (issues || []).map((issue) => {
        const recipients = issue.list === "partner" ? partners : buyers;
        return { ...issue, recipients: recipients.length, personalized_count: personalizedRecipientCount(issue, recipients) };
      });
      return issueJson(req, { issues: enriched, legacy_partner_confirmed: !!legacy?.value });
    }

    const raw = await req.json().catch(() => null);
    const confirmation = confirmSchema.safeParse(raw);
    if (confirmation.success) {
      const { data: issue, error } = await db.from("newsletter_issues").select("id,type,status").eq("id", confirmation.data.issue_id).maybeSingle();
      if (error) throw error;
      if (!issue || issue.type !== "partner" || issue.status !== "skickad") return issueJson(req, { error: "Bytet kan bekräftas först när det nya partnerbrevet har skickats." }, 409);
      const { error: settingError } = await db.from("site_settings").upsert({ key: LEGACY_KEY, value: issue.id, updated_at: new Date().toISOString() });
      if (settingError) throw settingError;
      return issueJson(req, { ok: true });
    }

    const parsed = validateNewsletterPackage(raw, "d365.se");
    if (!parsed.ok) return issueJson(req, { error: parsed.error }, 400);
    const pack = parsed.value;
    const recipients = await issueRecipients(db, pack.list as "kopare" | "partner");
    const { data: existing, error: existingError } = await db.from("newsletter_issues").select("id,status").eq("type", pack.type).eq("issue", pack.issue).maybeSingle();
    if (existingError) throw existingError;
    if (existing && (existing.status === "skickas" || existing.status === "skickad")) {
      return issueJson(req, { error: "Numret skickas eller har redan skickats och kan inte ersättas." }, 409);
    }
    const payload = {
      type: pack.type, list: pack.list, issue: pack.issue, period: pack.period, subject: pack.subject,
      preheader: pack.preheader, html: pack.html, partner_sections: pack.partner_sections,
      bc_partner: pack.bc_partner, partner_names: pack.partner_names,
      partner_badges: pack.partner_badges, lead_texts: pack.lead_texts, partner_levels: pack.partner_levels, generated_at: pack.generatedAt,
      status: "inlast", uploaded_at: new Date().toISOString(), test_sent_at: null, sent_at: null,
      recipients: recipients.length, sent_count: 0, failed_count: 0,
    };
    const query = existing
      ? db.from("newsletter_issues").update(payload).eq("id", existing.id).in("status", ["inlast", "testad"]).select("*").maybeSingle()
      : db.from("newsletter_issues").insert(payload).select("*").single();
    const { data: saved, error: saveError } = await query;
    if (saveError) throw saveError;
    if (!saved) return issueJson(req, { error: "Numrets status ändrades. Ladda om sidan och försök igen." }, 409);
    return issueJson(req, { issue: saved, issue_id: saved.id, recipients: recipients.length, personalized_count: personalizedRecipientCount(saved, recipients) });
  } catch (error) {
    console.error("newsletter-issue-upload failed", error instanceof Error ? error.message : "unknown");
    return issueJson(req, { error: "Paketet kunde inte sparas. Kontrollera filen och försök igen." }, 500);
  }
});
