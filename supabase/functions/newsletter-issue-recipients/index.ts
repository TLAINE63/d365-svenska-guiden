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
  if (!(await issueAdminOk(req))) return issueJson(req, { error: "Unauthorized" }, 401);
  if (req.method === "POST") {
    const parsed = z.object({ email: z.string().trim().toLowerCase().email().max(255), partner_slug: z.string().regex(/^[a-z0-9][a-z0-9-]{0,149}$/), first_name: z.string().trim().max(100).optional(), business_contact_confirmed: z.literal(true) }).safeParse(await req.json().catch(() => null));
    if (!parsed.success) return issueJson(req, { error: "Ange en giltig företagskontakt och bekräfta kopplingen till partnern." }, 400);
    try {
      const db = issueDb();
      const { data: partner, error } = await db.from("partners").select("slug,name").eq("slug", parsed.data.partner_slug).maybeSingle();
      if (error) throw error;
      if (!partner) return issueJson(req, { error: "Partnern hittades inte." }, 404);
      const { data: existing, error: readError } = await db.from("newsletter_subscribers").select("id,partner_slug,status,contact_optout").eq("email", parsed.data.email).eq("list", "partner").maybeSingle();
      if (readError) throw readError;
      if (existing?.partner_slug && existing.partner_slug !== partner.slug) return issueJson(req, { error: "Adressen är redan kopplad till en annan partner." }, 409);
      if (existing && !existing.partner_slug) {
        const { error: updateError } = await db.from("newsletter_subscribers").update({ partner_slug: partner.slug, company: partner.name }).eq("id", existing.id);
        if (updateError) throw updateError;
      } else if (!existing) {
        const { error: addError } = await db.rpc("newsletter_register_contact", { _email: parsed.data.email, _list: "partner", _slug: partner.slug, _company: partner.name, _name: parsed.data.first_name || null });
        if (addError) throw addError;
      }
      const { data: saved, error: savedError } = await db.from("newsletter_subscribers").select("status,contact_optout").eq("email", parsed.data.email).eq("list", "partner").maybeSingle();
      if (savedError) throw savedError;
      if (!saved) return issueJson(req, { error: "Adressen kunde inte läggas till. Faktura- och administrationsadresser ingår inte i partnerbrevet." }, 400);
      return issueJson(req, { ok: true, active: saved.status === "aktiv" && !saved.contact_optout, existing: !!existing });
    } catch { return issueJson(req, { error: "Mottagaren kunde inte sparas." }, 500); }
  }
  if (req.method !== "GET") return issueJson(req, { error: "Method not allowed" }, 405);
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
      level: row.level, level_known: row.level_known, already_sent: row.already_sent, delivered: row.delivered, partner_delivered: row.partner_delivered,
    })));
  } catch (error) {
    console.error("newsletter-issue-recipients failed", error instanceof Error ? error.message : "unknown");
    return issueJson(req, { error: "Mottagarna kunde inte hämtas." }, 500);
  }
});
