import { Resend } from "npm:resend@4.0.0";
import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod@3";
import { EMAIL_FROM, EMAIL_OWNER } from "../_shared/email-branding.ts";
import { issueAdminOk, issueCors, issueDb, issueJson, issueLevelRecipients, safeEmailError, type LevelRecipient } from "../_shared/newsletterIssueServer.ts";
import { findPlaceholderProblem, parseLevelChoices, renderNewsletterIssue, selectByLevels, subscriberUnsubscribeUrl, type LevelChoice, type NewsletterIssueRow } from "../_shared/newsletterIssue.ts";
import { partnerMailGroups } from "../_shared/partnerNewsletterGroups.ts";
import { runPartnerIssue } from "./partner.ts";

const bodySchema = z.object({ issue_id: z.string().uuid(), levels: z.array(z.string().max(20)).min(1).max(6).optional() });
const BATCH_SIZE = 50;

async function recordDelivery(db: SupabaseClient, deliveryId: string, values: Record<string, unknown>) {
  const { error } = await db.from("newsletter_deliveries").update(values).eq("id", deliveryId);
  if (error) throw error;
}

async function runIssue(db: SupabaseClient, issue: NewsletterIssueRow, recipients: LevelRecipient[]) {
  if (issue.type === "partner") return runPartnerIssue(db, issue, recipients);
  const provider = new Resend(Deno.env.get("RESEND_API_KEY") || "");
  const { data: previous, error: previousError } = await db.from("newsletter_deliveries").select("subscriber_id").eq("issue_id", issue.id);
  if (previousError) throw previousError;
  const completed = new Set((previous || []).map((row) => row.subscriber_id));
  let processed = 0;
  for (const intended of recipients) {
    if (completed.has(intended.id)) continue;
    if (processed > 0 && processed % BATCH_SIZE === 0) await new Promise((resolve) => setTimeout(resolve, 60_000));
    processed += 1;

    // Claim before contacting the provider. A crash can cause a failed row, never a duplicate email.
    const { data: delivery, error: claimError } = await db.from("newsletter_deliveries").insert({
      issue_id: issue.id, subscriber_id: intended.id, email: intended.email,
      level: null,
      status: "misslyckad", error: "Utskicket påbörjades men slutstatus saknas.",
    }).select("id").maybeSingle();
    if (claimError) {
      if (claimError.code === "23505") continue;
      throw claimError;
    }
    if (!delivery) continue;

    let messageId: string | null = null;
    let subject = issue.subject;
    try {
      const { data: current, error: currentError } = await db.from("newsletter_subscribers")
        .select("id,email,first_name,partner_slug,unsubscribe_token,status,contact_optout")
        .eq("id", intended.id).eq("list", issue.list).maybeSingle();
      if (currentError) throw currentError;
      if (!current || current.status !== "aktiv" || current.contact_optout) {
        const reason = "Prenumerationen avregistrerades före utskicket.";
        await recordDelivery(db, delivery.id, { status: "misslyckad", error: reason });
        await db.from("email_send_log").insert({ recipient_email: intended.email, template_name: "newsletter_issue", subject, status: "failed", error_message: reason, metadata: { issue_id: issue.id, subscriber_id: intended.id } });
        continue;
      }
      const unsubscribe = subscriberUnsubscribeUrl(current.unsubscribe_token);
      const rendered = renderNewsletterIssue(issue, { firstName: current.first_name, partnerSlug: current.partner_slug, unsubscribeUrl: unsubscribe });
      subject = rendered.subject;
      const { data: sent, error: sendError } = await provider.emails.send({
        from: EMAIL_FROM, to: [current.email], reply_to: EMAIL_OWNER, subject, html: rendered.html,
        headers: { "List-Unsubscribe": `<${unsubscribe}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
      });
      messageId = sent?.id || null;
      const reason = sendError ? safeEmailError(sendError) : null;
      await recordDelivery(db, delivery.id, {
        status: sendError ? "misslyckad" : "skickad", error: reason,
        sent_at: sendError ? null : new Date().toISOString(), message_id: messageId,
      });
      await db.from("email_send_log").insert({
        recipient_email: current.email, template_name: "newsletter_issue", subject,
        status: sendError ? "failed" : "sent", message_id: messageId, error_message: reason,
        metadata: { issue_id: issue.id, subscriber_id: current.id, issue: issue.issue },
      });
    } catch (error) {
      const reason = safeEmailError(error);
      await recordDelivery(db, delivery.id, { status: "misslyckad", error: reason });
      await db.from("email_send_log").insert({ recipient_email: intended.email, template_name: "newsletter_issue", subject, status: "failed", message_id: messageId, error_message: reason, metadata: { issue_id: issue.id, subscriber_id: intended.id } });
    }
  }
  const { data: deliveries, error: countError } = await db.from("newsletter_deliveries").select("status").eq("issue_id", issue.id);
  if (countError) throw countError;
  const sentCount = (deliveries || []).filter((row) => row.status === "skickad").length;
  const failedCount = (deliveries || []).filter((row) => row.status !== "skickad").length;
  const { error: finishError } = await db.from("newsletter_issues").update({
    status: "skickad", sent_at: new Date().toISOString(), sent_count: sentCount, failed_count: failedCount,
  }).eq("id", issue.id).eq("status", "skickas");
  if (finishError) throw finishError;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: issueCors(req) });
  if (req.method !== "POST") return issueJson(req, { error: "Method not allowed" }, 405);
  if (!(await issueAdminOk(req))) return issueJson(req, { error: "Unauthorized" }, 401);
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return issueJson(req, { error: "Ogiltigt nyhetsbrevsnummer." }, 400);
  const db = issueDb();
  try {
    const { data: issue, error } = await db.from("newsletter_issues").select("*").eq("id", parsed.data.issue_id).maybeSingle();
    if (error) throw error;
    if (!issue) return issueJson(req, { error: "Nyhetsbrevsnumret hittades inte." }, 404);
    // A partner issue can be sent in several steps (Premium first); every other issue is sent once.
    const resend = issue.type === "partner" && issue.status === "skickad";
    if (issue.status !== "testad" && !resend) return issueJson(req, { error: issue.status === "inlast" ? "Skicka ett godkänt testmejl innan utskicket." : "Numret skickas eller har redan skickats." }, 409);
    const choices: LevelChoice[] | null = issue.type === "partner" ? parseLevelChoices(parsed.data.levels ?? ["all"]) : ["all"];
    if (!choices) return issueJson(req, { error: "Ogiltigt val av mottagare." }, 400);
    const everyone = await issueLevelRecipients(db, issue);
    const { send: recipients, skipped } = selectByLevels(everyone, choices);
    if (!recipients.length) return issueJson(req, { ok: true, status: issue.status, recipients: 0, skipped: skipped.length });
    // Render for every recipient first: one leftover placeholder stops the whole send before anything is mailed.
    const problem = findPlaceholderProblem(issue as NewsletterIssueRow, recipients);
    if (problem) {
      return issueJson(req, { error: `Utskicket stoppades innan något skickades. Mottagaren ${problem.email} skulle få ett brev med kvarvarande platshållare: ${problem.placeholders}. Rätta paketet i Claude CRM och ladda upp det igen.` }, 409);
    }
    const { data: locked, error: lockError } = await db.from("newsletter_issues").update({ status: "skickas", recipients: everyone.length })
      .eq("id", issue.id).eq("status", issue.status).select("*").maybeSingle();
    if (lockError) throw lockError;
    if (!locked) return issueJson(req, { error: "Numrets status ändrades. Ladda om sidan." }, 409);
    const task = runIssue(db, locked as NewsletterIssueRow, recipients).catch(async (runError) => {
      console.error("newsletter-issue-send background failed", safeEmailError(runError));
      await db.from("newsletter_issues").update({ status: issue.status }).eq("id", issue.id).eq("status", "skickas");
    });
    const runtime = (globalThis as unknown as { EdgeRuntime?: { waitUntil: (promise: Promise<unknown>) => void } }).EdgeRuntime;
    if (runtime?.waitUntil) runtime.waitUntil(task);
    else await task;
    return issueJson(req, { ok: true, status: "skickas", recipients: recipients.length, emails: issue.type === "partner" ? partnerMailGroups(recipients).length : recipients.length, skipped: skipped.length }, 202);
  } catch (error) {
    console.error("newsletter-issue-send failed", safeEmailError(error));
    return issueJson(req, { error: "Utskicket kunde inte startas." }, 500);
  }
});
