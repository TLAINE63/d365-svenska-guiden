import { z } from "npm:zod@3";
import { issueAdminOk, issueCors, issueDb, issueJson, issueLevelRecipients } from "../_shared/newsletterIssueServer.ts";
import { parseLevelChoices, selectByLevels } from "../_shared/newsletterIssue.ts";
import { externalState } from "../_shared/partnerNewsletterGroups.ts";

// Admin-only: who a send with the given level choice would reach, using the same selection as newsletter-issue-send.
const querySchema = z.object({
  issue: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
  type: z.enum(["kund", "partner"]),
  levels: z.string().max(60).default("all"),
  include_sent: z.enum(["0", "1"]).default("0"),
});

// Microsoft and Microsoft CSP contacts: partner-list recipients without a partner, always mailed individually.
const externalAdd = z.object({
  audience: z.enum(["microsoft", "csp"]), email: z.string().trim().toLowerCase().email().max(255),
  first_name: z.string().trim().max(100).optional(), company: z.string().trim().max(150).optional(),
  business_contact_confirmed: z.literal(true),
});
const externalRemove = z.object({ action: z.literal("remove"), email: z.string().trim().toLowerCase().email().max(255) });

async function externalContact(req: Request, body: unknown): Promise<Response> {
  const db = issueDb();
  try {
    const removal = externalRemove.safeParse(body);
    if (removal.success) {
      // Paused by the editor (vantar), which is kept apart from the person's own unsubscribe (avregistrerad).
      const { data, error } = await db.from("newsletter_subscribers").update({ status: "vantar" })
        .eq("email", removal.data.email).eq("list", "partner").not("audience", "is", null).eq("status", "aktiv").select("id");
      if (error) throw error;
      return issueJson(req, { ok: true, removed: (data || []).length });
    }
    const parsed = externalAdd.safeParse(body);
    if (!parsed.success) return issueJson(req, { error: "Ange en giltig e-postadress och bekräfta att personen är en befintlig affärskontakt." }, 400);
    const company = parsed.data.audience === "microsoft" ? "Microsoft" : parsed.data.company || "Microsoft CSP";
    const { data: existing, error: readError } = await db.from("newsletter_subscribers")
      .select("id,partner_slug,audience,status,contact_optout,unsubscribed_at").eq("email", parsed.data.email).eq("list", "partner").maybeSingle();
    if (readError) throw readError;
    if (existing?.partner_slug) return issueJson(req, { error: "Adressen är redan kopplad till en partner och får brevet tillsammans med den." }, 409);
    const details = { audience: parsed.data.audience, company, first_name: parsed.data.first_name || null };
    if (existing) {
      const state = externalState(existing);
      if (state === "sparrad") return issueJson(req, { ok: true, active: false, existing: true });
      const { error } = await db.from("newsletter_subscribers").update({ ...details, ...(state === "pausad" ? { status: "aktiv" } : {}) }).eq("id", existing.id);
      if (error) throw error;
      return issueJson(req, { ok: true, active: true, existing: true });
    }
    const { error } = await db.from("newsletter_subscribers").insert({
      email: parsed.data.email, list: "partner", status: "aktiv", ...details, confirmed_at: new Date().toISOString(),
      consent_text_version: "existing-business-contact-2026-11", source_page: "/redaktion/nyhetsbrev/",
    });
    if (error) throw error;
    return issueJson(req, { ok: true, active: true, existing: false });
  } catch { return issueJson(req, { error: "Kontakten kunde inte sparas." }, 500); }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: issueCors(req) });
  if (!(await issueAdminOk(req))) return issueJson(req, { error: "Unauthorized" }, 401);
  if (req.method === "POST") {
    const body = await req.clone().json().catch(() => null);
    if (body && typeof body === "object" && ("audience" in body || "action" in body)) return externalContact(req, body);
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
  if (params.get("external") === "1") {
    const { data, error } = await issueDb().from("newsletter_subscribers").select("email,first_name,company,audience,status,contact_optout,unsubscribed_at")
      .eq("list", "partner").not("audience", "is", null).order("audience").order("company").order("email");
    if (error) return issueJson(req, { error: "Kontakterna kunde inte hämtas." }, 500);
    return issueJson(req, (data || []).map((row) => ({ email: row.email, first_name: row.first_name, company: row.company, audience: row.audience, state: externalState(row) })));
  }
  const parsed = querySchema.safeParse({
    issue: params.get("issue") ?? undefined, type: params.get("type") ?? undefined,
    levels: params.get("levels") ?? undefined, include_sent: params.get("include_sent") ?? undefined,
  });
  if (!parsed.success) return issueJson(req, { error: parsed.error.flatten().fieldErrors }, 400);
  const choices = parseLevelChoices(parsed.data.levels);
  if (!choices) return issueJson(req, { error: { levels: ["Tillåtna värden: premium, prov, grund, extern, unsent, all."] } }, 400);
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
      audience: row.audience || null, company: row.company || null,
      level: row.level, level_known: row.level_known, already_sent: row.already_sent, delivered: row.delivered, partner_delivered: row.partner_delivered,
    })));
  } catch (error) {
    console.error("newsletter-issue-recipients failed", error instanceof Error ? error.message : "unknown");
    return issueJson(req, { error: "Mottagarna kunde inte hämtas." }, 500);
  }
});
