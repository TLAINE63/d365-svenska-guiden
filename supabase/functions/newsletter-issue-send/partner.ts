import { Resend } from "npm:resend@4.0.0";
import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { EMAIL_FROM, EMAIL_OWNER } from "../_shared/email-branding.ts";
import { deliverPartnerGroups } from "../_shared/partnerNewsletterGroups.ts";
import { safeEmailError, type LevelRecipient } from "../_shared/newsletterIssueServer.ts";
import type { NewsletterIssueRow } from "../_shared/newsletterIssue.ts";

export async function runPartnerIssue(db: SupabaseClient, issue: NewsletterIssueRow, recipients: LevelRecipient[]) {
  const provider = new Resend(Deno.env.get("RESEND_API_KEY") || "");
  let messages = 0;
  await deliverPartnerGroups(issue, recipients, {
    async claim(group) {
      if (!group.partner_slug) {
        // A person without a partner (Microsoft, CSP) is claimed by the personal delivery row.
        const { data: done, error } = await db.from("newsletter_deliveries").select("id").eq("issue_id", issue.id).in("subscriber_id", group.recipients.map((row) => row.id)).limit(1);
        if (error) throw error;
        return !done?.length;
      }
      const { error } = await db.from("newsletter_partner_deliveries").insert({ issue_id: issue.id, partner_slug: group.partner_slug, error: "Utskicket påbörjades men slutstatus saknas." });
      if (error?.code === "23505") return false;
      if (error) throw error;
      return true;
    },
    async current(group) {
      const { data, error } = await db.from("newsletter_subscribers")
        .select("id,email,first_name,partner_slug,unsubscribe_token,status,contact_optout")
        .eq("list", "partner").in("id", group.recipients.map((row) => row.id));
      if (error) throw error;
      return (data || []) as LevelRecipient[];
    },
    async send(message, group) {
      if (messages > 0 && messages % 50 === 0) await new Promise((resolve) => setTimeout(resolve, 60_000));
      messages += 1;
      const current = await db.from("newsletter_subscribers").select("id,email,partner_slug,status,contact_optout")
        .eq("list", "partner").in("id", group.recipients.map((row) => row.id)).eq("status", "aktiv").eq("contact_optout", false);
      if (current.error) throw current.error;
      const rows = (current.data || []).filter((row) => row.partner_slug === group.partner_slug && message.to.includes(row.email));
      if (!rows.length) throw new Error("Prenumerationerna avregistrerades före utskicket.");
      const { error: claimError } = await db.from("newsletter_deliveries").insert(rows.map((row) => ({ issue_id: issue.id, subscriber_id: row.id, email: row.email, level: group.recipients[0]?.level === "extern" ? null : group.recipients[0]?.level || "grund", status: "misslyckad", error: "Utskicket påbörjades men slutstatus saknas." })));
      if (claimError) throw claimError;
      const { data: sent, error } = await provider.emails.send({
        from: EMAIL_FROM, to: rows.map((row) => row.email), reply_to: EMAIL_OWNER,
        subject: message.subject, html: message.html,
        ...(message.personalUnsubscribeUrl ? { headers: { "List-Unsubscribe": `<${message.personalUnsubscribeUrl}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } } : {}),
      }, { idempotencyKey: `newsletter:${issue.id}:${group.key}` });
      if (error) throw error;
      return sent?.id || null;
    },
    async finish(group, current, messageId, error) {
      const reason = error ? safeEmailError(error) : null;
      const values = { status: error ? "misslyckad" : "skickad", message_id: messageId, sent_at: error ? null : new Date().toISOString(), error: reason };
      if (group.partner_slug) {
        const { error: updateError } = await db.from("newsletter_partner_deliveries").update(values).eq("issue_id", issue.id).eq("partner_slug", group.partner_slug);
        if (updateError) throw updateError;
      }
      if (current.length) {
        const { data: logged, error: updateError } = await db.from("newsletter_deliveries").update(values).eq("issue_id", issue.id).in("subscriber_id", current.map((row) => row.id)).select("email,subscriber_id");
        if (updateError) throw updateError;
        if (logged?.length) await db.from("email_send_log").insert(logged.map((row) => ({ recipient_email: row.email, template_name: "newsletter_issue", subject: issue.subject, status: error ? "failed" : "sent", message_id: messageId, error_message: reason, metadata: { issue_id: issue.id, subscriber_id: row.subscriber_id, partner_slug: group.partner_slug, grouped: true } })));
      }
    },
  });
  const { data, error } = await db.from("newsletter_deliveries").select("status").eq("issue_id", issue.id);
  if (error) throw error;
  const { error: finishError } = await db.from("newsletter_issues").update({ status: "skickad", sent_at: new Date().toISOString(), sent_count: (data || []).filter((row) => row.status === "skickad").length, failed_count: (data || []).filter((row) => row.status !== "skickad").length }).eq("id", issue.id).eq("status", "skickas");
  if (finishError) throw finishError;
}