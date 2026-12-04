import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";
import { getCorsHeaders } from "./cors.ts";
import { verifyAdminJWT } from "./isvAuth.ts";
import { partnerLevel, type PartnerLevel, type RecipientLevel } from "./newsletterIssue.ts";

export interface IssueRecipient {
  id: string;
  email: string;
  first_name: string | null;
  partner_slug: string | null;
  unsubscribe_token: string;
  status: string;
  contact_optout: boolean;
  audience?: string | null;
  company?: string | null;
}

export function issueCors(req: Request): Record<string, string> {
  return { ...getCorsHeaders(req), "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };
}
export function issueJson(req: Request, body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...issueCors(req), "Content-Type": "application/json; charset=utf-8" } });
}
export function issueDb(): SupabaseClient {
  return createClient(Deno.env.get("SUPABASE_URL") || "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "", { auth: { persistSession: false } });
}

/** Both the site's HMAC admin session and a Supabase Auth user with the protected admin role are accepted. */
export async function issueAdminOk(req: Request): Promise<boolean> {
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  if (!token || !serviceKey) return false;
  if (await verifyAdminJWT(token, serviceKey, ["admin"])) return true;
  try {
    const db = issueDb();
    const { data, error } = await db.auth.getUser(token);
    if (error || !data.user) return false;
    const { data: role } = await db.from("user_roles").select("role").eq("user_id", data.user.id).eq("role", "admin").maybeSingle();
    return !!role;
  } catch {
    return false;
  }
}

export async function issueRecipients(db: SupabaseClient, list: "kopare" | "partner"): Promise<IssueRecipient[]> {
  const rows: IssueRecipient[] = [];
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await db.from("newsletter_subscribers")
      .select("id,email,first_name,partner_slug,unsubscribe_token,status,contact_optout,audience,company")
      .eq("list", list).eq("status", "aktiv").eq("contact_optout", false)
      .order("id").range(offset, offset + 999);
    if (error) throw new Error("Mottagarna kunde inte hämtas.");
    rows.push(...(data || []) as IssueRecipient[]);
    if (!data || data.length < 1000) break;
  }
  return rows;
}

export interface LevelRecipient extends IssueRecipient {
  level: RecipientLevel;
  level_known: boolean;
  /** A delivery row exists for this issue (sent or failed), so the recipient is never mailed this issue again. */
  already_sent: boolean;
  delivered: boolean;
  partner_delivered: boolean;
}

/** Active recipients of an issue with the level from the package and what has already been sent for this issue. */
export async function issueLevelRecipients(
  db: SupabaseClient,
  issue: { id: string; list: string; partner_levels?: Record<string, PartnerLevel> | null },
): Promise<LevelRecipient[]> {
  const recipients = await issueRecipients(db, issue.list as "kopare" | "partner");
  const status = new Map<string, string>();
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await db.from("newsletter_deliveries").select("subscriber_id,status")
      .eq("issue_id", issue.id).order("id").range(offset, offset + 999);
    if (error) throw new Error("Utskicksloggen kunde inte hämtas.");
    for (const row of data || []) status.set(row.subscriber_id, row.status);
    if (!data || data.length < 1000) break;
  }
  const levels = issue.partner_levels || {};
  const { data: partnerDeliveries, error: partnerError } = await db.from("newsletter_partner_deliveries")
    .select("partner_slug,status").eq("issue_id", issue.id);
  if (partnerError) throw new Error("Partnerutskicken kunde inte hämtas.");
  const partnerStatus = new Map((partnerDeliveries || []).map((row) => [row.partner_slug, row.status]));
  return recipients.map((recipient) => ({
    ...recipient,
    // Microsoft and CSP contacts have no partner and are chosen as their own group, never as Grundprofil.
    level: !recipient.partner_slug && recipient.audience ? "extern" as const : partnerLevel(levels, recipient.partner_slug),
    level_known: !!recipient.partner_slug && !!levels[recipient.partner_slug],
    already_sent: status.has(recipient.id) || (!!recipient.partner_slug && partnerStatus.has(recipient.partner_slug)),
    delivered: status.get(recipient.id) === "skickad",
    partner_delivered: !!recipient.partner_slug && partnerStatus.get(recipient.partner_slug) === "skickad",
  }));
}

export function personalizedRecipientCount(issue: { list: string; partner_sections: Record<string, string> }, recipients: IssueRecipient[]): number {
  if (issue.list !== "partner") return 0;
  return recipients.filter((recipient) => !!recipient.partner_slug && !!issue.partner_sections[recipient.partner_slug]).length;
}

export function safeEmailError(error: unknown): string {
  if (error instanceof Error) return error.message.slice(0, 500);
  if (error && typeof error === "object" && "message" in error) return String((error as { message: unknown }).message).slice(0, 500);
  return "Mejlet kunde inte skickas.";
}
