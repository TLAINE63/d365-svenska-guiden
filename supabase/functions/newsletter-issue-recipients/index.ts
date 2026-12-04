import { z } from "npm:zod@3";
import { issueAdminOk, issueCors, issueDb, issueJson, issueLevelRecipients } from "../_shared/newsletterIssueServer.ts";
import { parseLevelChoices, selectByLevels } from "../_shared/newsletterIssue.ts";

// Admin-only: who a send with the given level choice would reach, using the same selection as newsletter-issue-send.
const querySchema = z.object({
  issue: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
  type: z.enum(["kund", "partner"]),
  levels: z.string().max(60).default("all"),
  include_sent: z.enum(["0", "1"]).default("0"),
});

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: issueCors(req) });
  if (req.method !== "GET") return issueJson(req, { error: "Method not allowed" }, 405);
  if (!(await issueAdminOk(req))) return issueJson(req, { error: "Unauthorized" }, 401);
  const params = new URL(req.url).searchParams;
  const parsed = querySchema.safeParse({
    issue: params.get("issue") ?? undefined, type: params.get("type") ?? undefined,
    levels: params.get("levels") ?? undefined, include_sent: params.get("include_sent") ?? undefined,
  });
  if (!parsed.success) return issueJson(req, { error: parsed.error.flatten().fieldErrors }, 400);
  const choices = parseLevelChoices(parsed.data.levels);
  if (!choices) return issueJson(req, { error: { levels: ["Tillåtna värden: premium, prov, grund, unsent, all."] } }, 400);
  try {
    const db = issueDb();
    const { data: issue, error } = await db.from("newsletter_issues").select("id,list,type,partner_levels,partner_names")
      .eq("type", parsed.data.type).eq("issue", parsed.data.issue).maybeSingle();
    if (error) throw error;
    if (!issue) return issueJson(req, { error: "Nyhetsbrevsnumret hittades inte." }, 404);
    const everyone = await issueLevelRecipients(db, issue);
    const { send, skipped } = selectByLevels(everyone, choices);
    // include_sent=1 also lists recipients who already have this issue, for the editor's overview.
    const rows = parsed.data.include_sent === "1" ? [...send, ...skipped] : send;
    const names = (issue.partner_names || {}) as Record<string, string>;
    return issueJson(req, rows.map((row) => ({
      email: row.email, partner_slug: row.partner_slug, partner_name: row.partner_slug ? names[row.partner_slug] || row.partner_slug : null,
      level: row.level, level_known: row.level_known, already_sent: row.already_sent, delivered: row.delivered,
    })));
  } catch (error) {
    console.error("newsletter-issue-recipients failed", error instanceof Error ? error.message : "unknown");
    return issueJson(req, { error: "Mottagarna kunde inte hämtas." }, 500);
  }
});
