import { z } from "npm:zod@3";
import { issueAdminOk, issueCors, issueDb, issueJson } from "../_shared/newsletterIssueServer.ts";
import { renderNewsletterIssue, TEST_UNSUBSCRIBE_URL } from "../_shared/newsletterIssue.ts";

// Admin-only rendering of an uploaded issue for one partner, with the same code the send uses.
const querySchema = z.object({
  issue: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
  type: z.enum(["kund", "partner"]),
  partner_slug: z.string().regex(/^[a-z0-9][a-z0-9-]{0,149}$/).optional(),
});

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: issueCors(req) });
  if (req.method !== "GET") return issueJson(req, { error: "Method not allowed" }, 405);
  if (!(await issueAdminOk(req))) return issueJson(req, { error: "Unauthorized" }, 401);
  const params = new URL(req.url).searchParams;
  const parsed = querySchema.safeParse({
    issue: params.get("issue") ?? undefined, type: params.get("type") ?? undefined, partner_slug: params.get("partner_slug") || undefined,
  });
  if (!parsed.success) return issueJson(req, { error: parsed.error.flatten().fieldErrors }, 400);
  try {
    const { data: issue, error } = await issueDb().from("newsletter_issues").select("*")
      .eq("type", parsed.data.type).eq("issue", parsed.data.issue).maybeSingle();
    if (error) throw error;
    if (!issue) return issueJson(req, { error: "Nyhetsbrevsnumret hittades inte." }, 404);
    let html: string;
    try {
      html = renderNewsletterIssue(issue, {
        firstName: null, partnerSlug: issue.type === "partner" ? parsed.data.partner_slug || null : null, unsubscribeUrl: TEST_UNSUBSCRIBE_URL,
      }).html;
    } catch (renderError) {
      return issueJson(req, { error: renderError instanceof Error ? renderError.message : "Brevet kunde inte renderas." }, 422);
    }
    // text/plain: the output is for inspection, never for display on this domain.
    return new Response(html, { headers: { ...issueCors(req), "Content-Type": "text/plain; charset=utf-8" } });
  } catch (error) {
    console.error("newsletter-preview failed", error instanceof Error ? error.message : "unknown");
    return issueJson(req, { error: "Brevet kunde inte hämtas." }, 500);
  }
});
