import { Resend } from "npm:resend@4.0.0";
import { z } from "npm:zod@3";
import { EMAIL_FROM, EMAIL_OWNER } from "../_shared/email-branding.ts";
import { issueAdminOk, issueCors, issueDb, issueJson, issueRecipients, personalizedRecipientCount, safeEmailError } from "../_shared/newsletterIssueServer.ts";
import { renderNewsletterIssue, subscriberUnsubscribeUrl, TEST_UNSUBSCRIBE_URL } from "../_shared/newsletterIssue.ts";
import { isAllowedNewsletterTestRecipient } from "../_shared/newsletterTestRecipient.ts";

const bodySchema = z.object({
  issue_id: z.string().uuid(),
  email: z.string().trim().toLowerCase().email().max(255),
  partner_slug: z.string().regex(/^[a-z0-9][a-z0-9-]{0,149}$/).optional().nullable(),
});

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: issueCors(req) });
  if (req.method !== "POST") return issueJson(req, { error: "Method not allowed" }, 405);
  if (!(await issueAdminOk(req))) return issueJson(req, { error: "Unauthorized" }, 401);
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return issueJson(req, { error: "Ange ett giltigt nummer och en giltig testadress." }, 400);
  const db = issueDb();
  let messageId: string | null = null;
  let subject = "Test av månadsbrev";
  try {
    const { data: issue, error } = await db.from("newsletter_issues").select("*").eq("id", parsed.data.issue_id).maybeSingle();
    if (error) throw error;
    if (!issue) return issueJson(req, { error: "Nyhetsbrevsnumret hittades inte." }, 404);
    if (issue.status === "skickas" || issue.status === "skickad") return issueJson(req, { error: "Ett påbörjat eller skickat nummer kan inte testas igen." }, 409);
    const { data: testSubscriber, error: subscriberError } = await db.from("newsletter_subscribers")
      .select("first_name,partner_slug,unsubscribe_token").eq("email", parsed.data.email).eq("list", issue.list).maybeSingle();
    if (subscriberError) throw subscriberError;
    // Test goes only to own domains, explicitly approved addresses or existing list recipients.
    if (!isAllowedNewsletterTestRecipient(parsed.data.email, EMAIL_OWNER, Boolean(testSubscriber))) {
      return issueJson(req, { error: "Testmejl kan bara skickas till en egen adress eller till en adress som redan finns på listan." }, 400);
    }
    const partnerSlug = issue.type === "partner" ? parsed.data.partner_slug || testSubscriber?.partner_slug || null : null;
    const rendered = renderNewsletterIssue(issue, {
      firstName: issue.type === "partner" ? null : testSubscriber?.first_name || null,
      partnerSlug,
      unsubscribeUrl: testSubscriber?.unsubscribe_token ? subscriberUnsubscribeUrl(testSubscriber.unsubscribe_token) : TEST_UNSUBSCRIBE_URL,
    });
    subject = `[TEST] ${rendered.subject}`;
    const resendKey = Deno.env.get("RESEND_API_KEY");
    if (!resendKey) return issueJson(req, { error: "Mejltjänsten är inte tillgänglig." }, 503);
    const provider = new Resend(resendKey);
    const { data: sent, error: sendError } = await provider.emails.send({
      from: EMAIL_FROM, to: [parsed.data.email], reply_to: EMAIL_OWNER, subject, html: rendered.html,
      headers: {
        "List-Unsubscribe": `<${testSubscriber?.unsubscribe_token ? subscriberUnsubscribeUrl(testSubscriber.unsubscribe_token) : TEST_UNSUBSCRIBE_URL}>`,
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      },
    });
    messageId = sent?.id || null;
    const logStatus = sendError ? "failed" : "sent";
    await db.from("email_send_log").insert({
      recipient_email: parsed.data.email, template_name: "newsletter_issue_test", subject, status: logStatus,
      message_id: messageId, error_message: sendError ? safeEmailError(sendError) : null,
      metadata: { issue_id: issue.id, issue: issue.issue, partner_slug: partnerSlug },
    });
    if (sendError) return issueJson(req, { error: "Testmejlet kunde inte skickas. Försök igen." }, 502);
    const recipients = await issueRecipients(db, issue.list as "kopare" | "partner");
    const { error: updateError } = await db.from("newsletter_issues").update({
      status: "testad", test_sent_at: new Date().toISOString(), recipients: recipients.length, sent_count: 0, failed_count: 0,
    }).eq("id", issue.id).in("status", ["inlast", "testad"]);
    if (updateError) throw updateError;
    return issueJson(req, { ok: true, message_id: messageId, test_unsubscribe: !testSubscriber?.unsubscribe_token, personalized_count: personalizedRecipientCount(issue, recipients) });
  } catch (error) {
    const message = safeEmailError(error);
    await db.from("email_send_log").insert({ recipient_email: parsed.data.email, template_name: "newsletter_issue_test", subject, status: "failed", message_id: messageId, error_message: message, metadata: { issue_id: parsed.data.issue_id } });
    console.error("newsletter-issue-test failed", message);
    return issueJson(req, { error: message.startsWith("Kvarvarande platshållare:") ? message : "Testmejlet kunde inte skickas." }, 500);
  }
});
