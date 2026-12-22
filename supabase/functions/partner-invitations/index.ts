import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { Resend } from "../_shared/branded-resend.ts";
import { computeReview, applyPartnerResponse } from "../_shared/partner-review.ts";
import { partnerInvitationAccess } from "../_shared/partnerInvitation.ts";
import { sessionRoleIsCurrent } from "../_shared/sessionRole.ts";
import { parseCc, splitCc } from "./ccRecipients.ts";
import { mergeEnglishI18n, sanitizeEnglishTexts, sanitizeNordicOffices, sanitizePublishChoice } from "../_shared/partnerNordic.ts";

const ALLOWED_ORIGINS = [
  "https://d365.se",
  "https://www.d365.se",
  "https://www.d365.se",
  "http://localhost:5173",
  "http://localhost:8080",
];

function isAllowedOrigin(origin: string): boolean {
  if (ALLOWED_ORIGINS.includes(origin)) return true;
  if (origin.endsWith(".lovableproject.com")) return true;
  if (origin.endsWith(".lovable.app")) return true;
  return false;
}

function getCorsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("origin") || "";
  const allowedOrigin = isAllowedOrigin(origin) ? origin : ALLOWED_ORIGINS[0];
  
  return {
    "Access-Control-Allow-Origin": allowedOrigin,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
    "Access-Control-Allow-Credentials": "true",
  };
}

// Renderar ett textstycke som HTML och framhäver prisrader (995/1 295/1 495 kr/mån)
// samt prisuppdateringar ("Ingångspriset är nu ... (tidigare ...)") med stor fetstil + callout box.
function renderParagraph(rawParagraph: string): string {
  const trimmed = escH(rawParagraph);
  const withBr = trimmed.replace(/\n/g, "<br>");
  const withLinks = withBr.replace(/(https?:\/\/[^\s<,]+)/g, '<a href="$1" style="color: #2563eb;">$1</a>');
  const withEmails = withLinks.replace(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g, '<a href="mailto:$1" style="color: #2563eb;">$1</a>');
  const withBold = withEmails.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

  // Prisbullet: "• N produktområde(n): X XXX kr/mån"
  if (/^•\s*\d+\s*produktomr[åa]d.*\d[\d\s]*\s*kr\s*\/\s*m[åa]n/i.test(trimmed)) {
    return `<p style="margin:6px 0;padding:12px 16px;background:#fef3c7;border-left:4px solid #f59e0b;border-radius:6px;font-size:18px;font-weight:700;color:#78350f">${withBold}</p>`;
  }
  // Prisuppdatering: "Ingångspriset är nu ... (tidigare ...)"
  if (/ing[åa]ngspris(et)?\s+är\s+nu/i.test(trimmed) && /tidigare/i.test(trimmed)) {
    const struck = withBold.replace(
      /\(tidigare\s+([^)]+)\)/i,
      '(<span style="text-decoration:line-through;color:#9ca3af;font-weight:500">tidigare $1</span>)',
    );
    return `<p style="margin:14px 0;padding:14px 16px;background:#fffbeb;border:1px solid #fcd34d;border-radius:8px;font-size:17px;font-weight:700;color:#7c2d12;line-height:1.5">${struck}</p>`;
  }
  return `<p>${withBold}</p>`;
}

/** Escapes plain email text so template/override/name content can never become markup. */
function escapeEmailText(input: string): string {
  return String(input ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] ?? c));
}

function normalizeEmailPlaceholders(body: string): string {
  return String(body || "")
    .replace(/\[\s*Länk\s+till\s+profileringsformulär\s*\]/gi, "{{INVITATION_LINK}}")
    .replace(/\[\s*Länk\s+till\s+profilering\s*\]/gi, "{{INVITATION_LINK}}")
    .replace(/\[\s*Profileringslänk\s*\]/gi, "{{INVITATION_LINK}}")
    .replace(/\[\s*PROFILERINGSLÄNK\s*\]/gi, "{{INVITATION_LINK}}")
    .replace(/\[\s*Länk\s+till\s+avtalsmallen\s*\]/gi, "{{PDF_LINK}}")
    .replace(/\[\s*Länk\s+till\s+avtalsförslaget\s*\]/gi, "{{PDF_LINK}}")
    .replace(/\[\s*Länk\s+till\s+avtalsförslag\s*\]/gi, "{{PDF_LINK}}")
    .replace(/\[\s*Länk\s+till\s+avtalssida\s*\]/gi, "{{PDF_LINK}}")
    .replace(/\[\s*Länk\s+till\s+partneravtal\s*\]/gi, "{{PDF_LINK}}")
    .replace(/\[\s*Länk\s+till\s+avtal\s*\]/gi, "{{PDF_LINK}}")
    .replace(/\[\s*Avtalslänk\s*\]/gi, "{{PDF_LINK}}");
}

/**
 * Splits an email field into a list of addresses.
 * Accepts ";" or "," as separators so admins can mail multiple
 * contacts at the same partner in one send (both visible in To:).
 */
function parseRecipients(input: string | null | undefined): string[] {
  if (!input) return [];
  return String(input)
    .split(/[;,]/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s));
}

const PUBLIC_BASE_URL = "https://www.d365.se";
const EMAIL_ASSET_VERSION = "20260519-snippets-v2";
const SITE_STATS_SNIP_URL = `${PUBLIC_BASE_URL}/email-assets/sajtstatistik-snip.png?v=${EMAIL_ASSET_VERSION}`;
const SNITCHER_SNIP_URL = `${PUBLIC_BASE_URL}/email-assets/snitcher-snip.png?v=${EMAIL_ASSET_VERSION}`;

function imageBlockHtml(title: string, src: string, alt: string): string {
  return `<div style="margin:24px 0 0">
    <div style="font-size:12px;color:#64748b;text-transform:uppercase;letter-spacing:1px;font-weight:700;margin-bottom:10px">${title}</div>
    <img src="${src}" alt="${alt}" style="display:block;width:100%;max-width:600px;height:auto;border:1px solid #e2e8f0;border-radius:10px" />
  </div>`;
}

function salesPitchSiteStatsHtml(): string {
  return imageBlockHtml("Aktuell sajtstatistik", SITE_STATS_SNIP_URL, "Aktuell sajtstatistik");
}

function salesPitchSnitcherHtml(): string {
  return imageBlockHtml("Identifierade företag", SNITCHER_SNIP_URL, "Identifierade företag");
}

// JWT verification for admin operations

// Recipients for outbound mail are bound to the partner's own domains, or the site's internal domains (previews).
const INTERNAL_MAIL_DOMAINS = new Set(["d365.se", "dynamicfactory.se"]);
const mailDomainOf = (v: string | null | undefined) => {
  if (!v) return "";
  const s = String(v).trim().toLowerCase();
  if (s.includes("@")) return s.split("@").pop() || "";
  try { return new URL(s.startsWith("http") ? s : `https://${s}`).hostname.replace(/^www\./, ""); } catch { return ""; }
};
/** Mail domains a copy of this partner's mail may go to: the site's own and the partner's own. */
async function partnerCcDomains(supabase: any, partnerId: unknown): Promise<Set<string>> {
  const domains = new Set(INTERNAL_MAIL_DOMAINS);
  if (typeof partnerId !== "string" || !partnerId) return domains;
  const { data: pRow } = await supabase.from("partners").select("email, admin_contact_email, website").eq("id", partnerId).maybeSingle();
  for (const d of [mailDomainOf(pRow?.email), mailDomainOf(pRow?.admin_contact_email), mailDomainOf(pRow?.website)]) if (d) domains.add(d);
  return domains;
}
async function boundPartnerRecipient(supabase: any, partnerId: unknown, email: unknown): Promise<{ email: string; name: string } | null> {
  const addr = String(email ?? "").trim().toLowerCase();
  if (!addr || addr.length > 254 || !/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(addr)) return null;
  const dom = mailDomainOf(addr);
  if (typeof partnerId !== "string" || !partnerId) return null;
  const { data: pRow } = await supabase.from("partners")
    .select("name, email, admin_contact_email, website").eq("id", partnerId).maybeSingle();
  if (!pRow) return null;
  const allowed = new Set([mailDomainOf(pRow.email), mailDomainOf(pRow.admin_contact_email), mailDomainOf(pRow.website)].filter(Boolean));
  if (!allowed.has(dom) && !INTERNAL_MAIL_DOMAINS.has(dom)) return null;
  return { email: addr, name: pRow.name };
}

async function verifyJWT(token: string, secret: string): Promise<{ valid: boolean; error?: string; role?: string }> {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return { valid: false, error: "Invalid token format" };

    const [encodedHeader, encodedPayload, encodedSignature] = parts;
    const dataToVerify = `${encodedHeader}.${encodedPayload}`;

    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
      "raw",
      encoder.encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"]
    );

    const signatureBytes = base64UrlDecode(encodedSignature);
    const isValid = await crypto.subtle.verify("HMAC", key, signatureBytes as unknown as BufferSource, encoder.encode(dataToVerify));

    if (!isValid) return { valid: false, error: "Invalid signature" };

    const payload = JSON.parse(atob(base64UrlToBase64(encodedPayload)));
    const now = Math.floor(Date.now() / 1000);
    if (payload.exp && payload.exp < now) return { valid: false, error: "Token expired" };
    if (!(await sessionRoleIsCurrent(payload))) return { valid: false, error: "Token expired" };
    if (payload.role !== "admin" && payload.role !== "editor") return { valid: false, error: "Insufficient permissions" };

    return { valid: true, role: payload.role };
  } catch (error) {
    console.error("JWT verification error:", error);
    return { valid: false, error: "Token verification failed" };
  }
}

function base64UrlToBase64(str: string): string {
  let base64 = str.replace(/-/g, '+').replace(/_/g, '/');
  while (base64.length % 4) base64 += '=';
  return base64;
}

function base64UrlDecode(str: string): Uint8Array {
  const base64 = base64UrlToBase64(str);
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}


const SP_LISTS: Record<string, string[]> = {
  migration: ["nav","bc_onprem","bc_other_environment","visma","monitor","pyramid","jeeves","sap_business_one","fortnox","other_erp"],
  competency: ["manufacturing","projects","service_management","retail_ecommerce","multi_company","international"],
  project_type: ["new_implementation","migration","upgrade","maintenance_support","rescue","system_consolidation","multi_company_implementation","international_rollout"],
  delivery_model: ["quickstart_package","proof_of_concept","phased_implementation","traditional_project","maintenance_partner","managed_services"],
};
const CAPABILITY_KEYS = ["power-bi", "power-platform", "copilot", "copilot-studio", "ai-agents"];
function sanitizeStructured(raw: any) {
  const r = raw && typeof raw === "object" ? raw : {};
  const out: Record<string, any> = {};
  out.capability = Array.isArray(r.capability) ? [...new Set(r.capability.filter((x: unknown) => typeof x === "string" && CAPABILITY_KEYS.includes(x as string)))] : [];
  for (const [k, allowed] of Object.entries(SP_LISTS)) {
    out[k] = Array.isArray(r[k]) ? [...new Set(r[k].filter((x: unknown) => typeof x === "string" && allowed.includes(x as string)))] : [];
  }
  out.has_industry_solution = typeof r.has_industry_solution === "boolean" ? r.has_industry_solution : null;
  out.industry_solutions = out.has_industry_solution && Array.isArray(r.industry_solutions)
    ? r.industry_solutions.slice(0, 10).map((x: any) => ({
        name: String(x?.name ?? "").trim().slice(0, 120),
        description: String(x?.description ?? "").slice(0, 800),
        industry: String(x?.industry ?? "").slice(0, 120),
      })).filter((x: any) => x.name)
    : [];
  return out;
}

// Partnerns förslag -> mastermodellen (opublicerat; redaktionen publicerar)
async function writePartnerBcProposals(supabase: any, partnerId: string, applications: string[], raw: any) {
  if (!raw || !applications?.includes("Business Central")) return;
  const sp = sanitizeStructured(raw);
  const { data: prod } = await supabase.from("product_catalog").select("id").eq("product_key", "business-central").single();
  if (!prod) return;
  const { data: prof } = await supabase.from("partner_product_profiles")
    .upsert({ partner_id: partnerId, product_id: prod.id }, { onConflict: "partner_id,product_id", ignoreDuplicates: true })
    .select("id").maybeSingle();
  let profileId = prof?.id;
  if (!profileId) {
    const { data: ex } = await supabase.from("partner_product_profiles").select("id").eq("partner_id", partnerId).eq("product_id", prod.id).single();
    profileId = ex?.id;
  }
  if (!profileId) return;
  const today = new Date().toISOString().slice(0, 10);
  // Gemensam attributmodell: product_attribute_options + partner_product_attributes
  const { data: opts } = await supabase.from("product_attribute_options")
    .select("id, dimension_key, attribute_key").eq("product_id", prod.id).eq("is_active", true);
  const optId = new Map((opts || []).map((o: any) => [`${o.dimension_key}:${o.attribute_key}`, o.id]));
  const { data: existing } = await supabase.from("partner_product_attributes")
    .select("id, product_attribute_option_id, verification_status, is_published").eq("partner_product_profile_id", profileId);
  const has = new Set((existing || []).map((e: any) => e.product_attribute_option_id));
  const wanted = new Set<string>();
  const inserts: any[] = [];
  for (const t of Object.keys(SP_LISTS)) for (const v of sp[t]) {
    const id = optId.get(`${t}:${v}`);
    if (!id) continue;
    wanted.add(id);
    if (!has.has(id)) inserts.push({ partner_product_profile_id: profileId, product_attribute_option_id: id,
      verification_status: "partner_verified", source_type: "partner", verified_by: "partner", verified_at: today, is_published: false });
  }
  // Partnern kan bara ta bort egna opublicerade förslag
  const toDelete = (existing || []).filter((e: any) => !wanted.has(e.product_attribute_option_id)
    && e.verification_status === "partner_verified" && !e.is_published).map((e: any) => e.id);
  if (toDelete.length) await supabase.from("partner_product_attributes").delete().in("id", toDelete);
  if (inserts.length) {
    const { error } = await supabase.from("partner_product_attributes").insert(inserts);
    if (error) console.error("product attributes insert:", error);
  }
  // Tvärgående förmågor -> partner_product_capabilities (opublicerat)
  const { data: capProds } = await supabase.from("product_catalog").select("id, product_key").in("product_key", CAPABILITY_KEYS);
  const capId = new Map((capProds || []).map((c: any) => [c.product_key, c.id]));
  const { data: exCaps } = await supabase.from("partner_product_capabilities")
    .select("id, capability_product_id, verification_status, is_published").eq("partner_product_profile_id", profileId);
  const hasCap = new Set((exCaps || []).map((c: any) => c.capability_product_id));
  const wantCap = new Set(sp.capability.map((k: string) => capId.get(k)).filter(Boolean));
  const capDel = (exCaps || []).filter((c: any) => !wantCap.has(c.capability_product_id)
    && c.verification_status === "partner_verified" && !c.is_published).map((c: any) => c.id);
  if (capDel.length) await supabase.from("partner_product_capabilities").delete().in("id", capDel);
  const capIns = [...wantCap].filter((id) => !hasCap.has(id)).map((id) => ({ partner_product_profile_id: profileId,
    capability_product_id: id, verification_status: "partner_verified", source_type: "partner", verified_by: "partner", verified_at: today, is_published: false }));
  if (capIns.length) {
    const { error } = await supabase.from("partner_product_capabilities").insert(capIns);
    if (error) console.error("capabilities insert:", error);
  }
  if (sp.has_industry_solution !== null) {
    await supabase.from("partner_industry_solutions").delete()
      .eq("profile_id", profileId).eq("partner_verified", true).eq("editorial_verified", false).eq("is_published", false);
    if (sp.industry_solutions.length) {
      const { error } = await supabase.from("partner_industry_solutions").insert(sp.industry_solutions.map((s: any) => ({
        profile_id: profileId, name: s.name, description: s.description || null,
        industries: s.industry ? [s.industry] : [], solution_type: "own",
        partner_verified: true, verified_at: today, is_published: false,
      })));
      if (error) console.error("industry solutions insert:", error);
    }
  }
}

async function readPartnerBc(supabase: any, partnerId: string) {
  const { data: prof } = await supabase.from("partner_product_profiles")
    .select("id, product_catalog!inner(product_key)").eq("partner_id", partnerId)
    .eq("product_catalog.product_key", "business-central").maybeSingle();
  if (!prof) return null;
  const [{ data: attrs }, { data: sols }, { data: caps }] = await Promise.all([
    supabase.from("partner_product_attributes").select("option:product_attribute_options!inner(dimension_key, attribute_key)").eq("partner_product_profile_id", prof.id),
    supabase.from("partner_industry_solutions").select("id, name, description, industries").eq("profile_id", prof.id),
    supabase.from("partner_product_capabilities").select("cap:product_catalog!inner(product_key)").eq("partner_product_profile_id", prof.id),
  ]);
  const out: Record<string, any> = { migration: [], competency: [], project_type: [], delivery_model: [] };
  out.capability = (caps || []).map((c: any) => c.cap?.product_key).filter((k: string) => CAPABILITY_KEYS.includes(k));
  for (const a of attrs || []) out[a.option?.dimension_key]?.push(a.option?.attribute_key);
  out.industry_solutions = (sols || []).map((s: any) => ({ id: s.id, name: s.name, description: s.description || "", industry: s.industries?.[0] || "" }));
  out.has_industry_solution = out.industry_solutions.length ? true : null;
  return out;
}

serve(async (req: Request): Promise<Response> => {
  const corsHeaders = getCorsHeaders(req);
  
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const url = new URL(req.url);
    const action = url.searchParams.get("action");

    // Partnergranskning via profileringslänkens token (Partner Review Queue)
    if ((action === "get-review" || action === "submit-review") && req.method === "POST") {
      const h = { "Content-Type": "application/json", "Cache-Control": "no-store", ...corsHeaders };
      const body = await req.json().catch(() => ({}));
      const tok = typeof body?.token === "string" ? body.token : "";
      const { data: inv } = tok ? await supabase.from("partner_invitations").select("partner_id, status, expires_at").eq("token", tok).maybeSingle() : { data: null };
      if (partnerInvitationAccess(inv, { pendingOnlyExpiry: true }) !== "ok") {
        return new Response(JSON.stringify({ error: "Ogiltig länk" }), { status: 403, headers: h });
      }
      try {
        // Produktområde (bc | fsc | sales | service), default bc
        const product = ["bc", "fsc", "sales", "service"].includes(body?.product) ? body.product : "bc";
        if (action === "submit-review") {
          const result = await applyPartnerResponse(supabase, inv.partner_id, {
            confirm: body.confirm, remove: body.remove, add: body.add, add_solutions: body.add_solutions,
          }, product);
          // Partnerns egen uppdatering: datum sparas, Sammanställd blir Bekräftad, Verifierad behålls.
          await supabase.rpc("partner_mark_self_update", { _partner_id: inv.partner_id });
          return new Response(JSON.stringify(result), { headers: h });
        }
        const r = await computeReview(supabase, inv.partner_id, product);
        return new Response(JSON.stringify({
          has_app: r.partner.has_app, has_bc: r.partner.has_bc, product_key: r.product_key, product_label: r.product_label,
          profile_label: r.profile_label, items: r.items, missing: r.missing, options: r.options, counts: r.counts, auto_publish: r.auto_publish,
          changes: r.changes.map((c: any) => ({ id: c.id, dimension_key: c.dimension_key, value_label: c.value_label,
            change_type: c.change_type, status: c.status, editor_note: c.status === "clarification" ? c.editor_note : null })),
        }), { headers: h });
      } catch (e) {
        console.error("partner review:", e);
        return new Response(JSON.stringify({ error: "Kunde inte hantera granskningen" }), { status: 400, headers: h });
      }
    }

    // Public actions (no auth required)
    if (action === "get-invitation") {
      const token = url.searchParams.get("token");
      const invitationHeaders = {
        "Content-Type": "application/json",
        "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
        "Pragma": "no-cache",
        "Expires": "0",
        ...corsHeaders,
      };

      if (!token) {
        return new Response(
          JSON.stringify({ error: "Token krävs" }),
          { status: 400, headers: invitationHeaders }
        );
      }

      const { data: invitation, error } = await supabase
        .from("partner_invitations")
        .select("*")
        .eq("token", token)
        .single();

      if (error || !invitation) {
        return new Response(
          JSON.stringify({ error: "Inbjudan hittades inte" }),
          { status: 404, headers: invitationHeaders }
        );
      }

      // Check if expired (only for pending invitations - approved ones stay open forever)
      if (partnerInvitationAccess(invitation, { pendingOnlyExpiry: true, requirePartner: false }) !== "ok") {
        return new Response(
          JSON.stringify({ error: "Inbjudan har gått ut" }),
          { status: 410, headers: invitationHeaders }
        );
      }

      // Invitations are always open for re-editing - no status check blocking access
      // Partners can update their profile at any time using the same link

      // If this is for an existing partner, fetch their current data
      // For re-edits (submitted/approved), always fetch current partner data
      let existingData = null;
      if (invitation.partner_id) {
        const { data: partner } = await supabase
          .from("partners")
          .select(`
            id, slug, name, description, logo_url, logo_dark_bg,
            website, email, phone, contact_person, address,
            applications, industries, secondary_industries,
            geography, product_filters, industry_apps,
            is_featured, information_status, information_verified_at, office_cities, map_url, customer_examples,
            industry_pitches,
            positioning_statement, delivery_profile, team_size_sweden,
            implementations_done, implementations_per_app, team_size_per_app, not_a_fit, key_differentiators, key_differentiators_source, ai_profile, product_profiles,
            extended_competencies, extended_competency_input,
            publish_d365guide, nordic_offices, content_i18n,
            created_at, updated_at
          `)
          .eq("id", invitation.partner_id)
          .single();
        existingData = partner ? { ...partner, structured_profile: await readPartnerBc(supabase, partner.id) } : partner;
      } else if (invitation.status === "submitted" || invitation.status === "approved") {
        // For new partners that were already submitted, fetch from the latest submission
        const { data: latestSubmission } = await supabase
          .from("partner_submissions")
          .select("*")
          .eq("invitation_id", invitation.id)
          .order("submitted_at", { ascending: false })
          .limit(1)
          .single();
        if (latestSubmission) {
          existingData = latestSubmission;
        }
      }

      return new Response(
        JSON.stringify({ invitation, existingData }),
        { status: 200, headers: invitationHeaders }
      );
    }

    // Partner's own exposure stats, authorised only by the partner's profile link token.
    if (action === "get-partner-stats" && req.method === "GET") {
      const h = { "Content-Type": "application/json", "Cache-Control": "no-store", ...corsHeaders };
      const token = url.searchParams.get("token") || "";
      if (!token || token.length > 200) {
        return new Response(JSON.stringify({ error: "Token krävs" }), { status: 400, headers: h });
      }
      const { data: inv } = await supabase
        .from("partner_invitations").select("partner_id, status, expires_at").eq("token", token).maybeSingle();
      if (partnerInvitationAccess(inv, { pendingOnlyExpiry: true }) !== "ok") {
        return new Response(JSON.stringify({ error: "Ingen partnerprofil kopplad" }), { status: 404, headers: h });
      }
      const { data: partner } = await supabase
        .from("partners").select("slug, name, product_filters").eq("id", inv.partner_id).maybeSingle();
      if (!partner?.slug) {
        return new Response(JSON.stringify({ error: "Partner saknas" }), { status: 404, headers: h });
      }
      const now = Date.now();
      const since90 = new Date(now - 90 * 86400000).toISOString();
      const since30 = new Date(now - 30 * 86400000).toISOString();
      const fetchAll = async (q: () => any) => {
        const rows: any[] = [];
        for (let from = 0; from < 20000; from += 1000) {
          const { data } = await q().range(from, from + 999);
          if (!data?.length) break;
          rows.push(...data);
          if (data.length < 1000) break;
        }
        return rows;
      };
      const views = await fetchAll(() => supabase.from("partner_profile_views")
        .select("view_type, viewed_at").eq("partner_slug", partner.slug).gte("viewed_at", since90));
      const clicks = partner.name ? await fetchAll(() => supabase.from("partner_clicks")
        .select("clicked_at").eq("partner_name", partner.name).gte("clicked_at", since90)) : [];
      const exposures = await fetchAll(() => supabase.from("partner_filter_exposures")
        .select("viewed_at").eq("partner_slug", partner.slug).gte("viewed_at", since90));
      const ex30 = exposures.filter((e) => e.viewed_at >= since30).length;
      const weeks: { week: string; profileVisits: number; cardClicks: number; websiteClicks: number }[] = [];
      for (let i = 12; i >= 0; i--) {
        const d = new Date(now - i * 7 * 86400000);
        weeks.push({ week: d.toISOString().slice(0, 10), profileVisits: 0, cardClicks: 0, websiteClicks: 0 });
      }
      const bucket = (iso: string) => {
        const idx = 12 - Math.floor((now - new Date(iso).getTime()) / (7 * 86400000));
        return weeks[Math.max(0, Math.min(12, idx))];
      };
      let pv30 = 0, pv90 = 0, cc30 = 0, cc90 = 0, wc30 = 0;
      for (const v of views) {
        const recent = v.viewed_at >= since30;
        if (v.view_type === "profile_visit") { pv90++; if (recent) pv30++; bucket(v.viewed_at).profileVisits++; }
        else if (v.view_type === "card_click") { cc90++; if (recent) cc30++; bucket(v.viewed_at).cardClicks++; }
      }
      for (const c of clicks) { if (c.clicked_at >= since30) wc30++; bucket(c.clicked_at).websiteClicks++; }

      // Business Central-specific stats, only for partners with a BC profile.
      const isBcPartner = !!(partner.product_filters && (partner.product_filters as any).bc);
      let bc: any = null;
      if (isBcPartner) {
        const isBcProduct = (p: unknown) => {
          const v = String(p || "").toLowerCase();
          return v === "bc" || v.includes("business central");
        };
        const bcExposuresAll = await fetchAll(() => supabase.from("partner_filter_exposures")
          .select("partner_slug, filter_context, viewed_at").gte("viewed_at", since90));
        const bcExposures = bcExposuresAll.filter((e) => isBcProduct(e.filter_context?.product));
        const ownBcExposures = bcExposures.filter((e) => e.partner_slug === partner.slug);
        const bcVisitsAll = await fetchAll(() => supabase.from("partner_profile_views")
          .select("partner_slug, page_source, viewed_at")
          .eq("view_type", "card_click").gte("viewed_at", since90));
        const isBcSource = (s: unknown) => String(s || "").toLowerCase().includes("business-central")
          || String(s || "").toLowerCase().includes("businesscentral");
        const bcVisits = bcVisitsAll.filter((v) => isBcSource(v.page_source));
        const ownBcVisits = bcVisits.filter((v) => v.partner_slug === partner.slug);
        const bcPageViews = await fetchAll(() => supabase.from("visitor_analytics")
          .select("page_path, session_id, visited_at").gte("visited_at", since90));
        const bcPages = bcPageViews.filter((v) => {
          const p = String(v.page_path || "").toLowerCase();
          return p.includes("business-central") || p.includes("businesscentral") || p.includes("nav-till-business-central");
        });
        const bcUnique = new Set(bcPages.map((v) => v.session_id).filter(Boolean)).size;
        const in30 = (iso: string) => iso >= since30;
        bc = {
          ownExposures30d: ownBcExposures.filter((e) => in30(e.viewed_at)).length,
          ownExposures90d: ownBcExposures.length,
          ownVisits30d: ownBcVisits.filter((v) => in30(v.viewed_at)).length,
          ownVisits90d: ownBcVisits.length,
          siteExposures90d: bcExposures.length,
          siteCardClicks90d: bcVisits.length,
          sitePageViews90d: bcPages.length,
          siteUniqueVisitors90d: bcUnique,
        };
      }

      return new Response(JSON.stringify({
        partnerName: partner.name,
        own: {
          profileVisits30d: pv30, profileVisits90d: pv90,
          cardClicks30d: cc30, cardClicks90d: cc90,
          websiteClicks30d: wc30, websiteClicks90d: clicks.length,
          exposures30d: ex30, exposures90d: exposures.length,
        },
        weeks,
        bc,
      }), { status: 200, headers: h });
    }

    if (action === "submit") {
      const body = await req.json();
      const { token, submissionData } = body;

      if (!token || !submissionData) {
        return new Response(
          JSON.stringify({ error: "Token och formulärdata krävs" }),
          { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }

      // Verify invitation exists and is valid
      const { data: invitation, error: invError } = await supabase
        .from("partner_invitations")
        .select("*")
        .eq("token", token)
        .single();

      if (invError || !invitation) {
        return new Response(
          JSON.stringify({ error: "Inbjudan hittades inte" }),
          { status: 404, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }

      // Only check expiry for pending invitations - approved ones stay open forever
      if (partnerInvitationAccess(invitation, { pendingOnlyExpiry: true, requirePartner: false }) !== "ok") {
        return new Response(
          JSON.stringify({ error: "Inbjudan har gått ut" }),
          { status: 410, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }

      // Allow re-submissions for open invitations (no status blocking)

      const AREAS = ["power_platform", "copilot_ai", "copilot_studio_agents"];
      // Partnern kryssar även i strukturerade signaler per område (`<area>__signals`).
      const COMPETENCY_INPUT_KEYS = [...AREAS, ...AREAS.map((a) => `${a}__signals`)];
      const competencyInput: Record<string, string> = {};
      const rawCompetencyInput = submissionData.extended_competency_input;
      if (rawCompetencyInput && typeof rawCompetencyInput === "object") {
        for (const key of COMPETENCY_INPUT_KEYS) {
          const v = (rawCompetencyInput as Record<string, unknown>)[key];
          if (typeof v === "string" && v.trim()) competencyInput[key] = v.trim().slice(0, 800);
        }
      }

      // Create submission
      const { error: subError } = await supabase
        .from("partner_submissions")
        .insert({
          invitation_id: invitation.id,
          partner_id: invitation.partner_id,
          name: submissionData.name,
          description: submissionData.description,
          website: submissionData.website,
          logo_url: submissionData.logo_url,
          contact_person: submissionData.contact_person,
          contact_photo_url: submissionData.contact_photo_url,
          email: submissionData.email,
          phone: submissionData.phone,
          address: submissionData.address,
          applications: submissionData.applications || [],
          industries: submissionData.industries || [],
          secondary_industries: submissionData.secondary_industries || [],
          geography: submissionData.geography || [],
          product_filters: stripRankingFields(submissionData.product_filters),
          industry_apps: submissionData.industry_apps || [],
          office_cities: submissionData.office_cities || [],
          notes: submissionData.notes,
          positioning_statement: submissionData.positioning_statement || null,
          delivery_profile: submissionData.delivery_profile || {},
          team_size_sweden: submissionData.team_size_sweden || null,
          implementations_done: submissionData.implementations_done || null,
          not_a_fit: submissionData.not_a_fit || [],
          key_differentiators: submissionData.key_differentiators || [],
          key_differentiators_source: (submissionData.key_differentiators || []).length ? "partner" : "d365",
          ai_profile: submissionData.ai_profile || {},
          product_profiles: submissionData.product_profiles || {},
          implementations_per_app: submissionData.implementations_per_app || {},
        team_size_per_app: submissionData.team_size_per_app || {},
          team_size_per_app: submissionData.team_size_per_app || {},
          extended_competency_input: competencyInput,
        });

      // Handle events if provided
      if (submissionData.events && Array.isArray(submissionData.events)) {
        const partnerId = invitation.partner_id;
        
        for (const event of submissionData.events) {
          if (event._deleted && event.id) {
            // Delete existing event – must belong to this partner
            await supabase
              .from("partner_events")
              .delete()
              .eq("id", event.id)
              .eq("partner_id", partnerId);
          } else if (event.id) {
            // Update existing event – must belong to this partner; use explicit allowlist
            // to prevent partners from setting admin-only fields (status, admin_notes,
            // reviewed_at, reviewed_by, recording_url, recording_available, etc.).
            const eventData = {
              title: event.title,
              description: event.description,
              event_date: event.event_date,
              event_time: event.event_time,
              end_time: event.end_time,
              is_online: event.is_online,
              location: event.location,
              event_link: event.event_link,
              registration_link: event.registration_link,
              registration_deadline: event.registration_deadline,
              image_url: event.image_url,
              updated_at: new Date().toISOString(),
            };
            await supabase
              .from("partner_events")
              .update(eventData)
              .eq("id", event.id)
              .eq("partner_id", partnerId);
          } else if (event.title && event.event_date) {
            // Create new event – explicit allowlist; force pending status server-side
            const eventData = {
              title: event.title,
              description: event.description,
              event_date: event.event_date,
              event_time: event.event_time,
              end_time: event.end_time,
              is_online: event.is_online,
              location: event.location,
              event_link: event.event_link,
              registration_link: event.registration_link,
              registration_deadline: event.registration_deadline,
              image_url: event.image_url,
              partner_id: partnerId,
              invitation_token: token,
              status: "pending",
            };
            await supabase
              .from("partner_events")
              .insert(eventData);
          }
        }
      }

      if (subError) {
        console.error("Submission error:", subError);
        return new Response(
          JSON.stringify({ error: "Kunde inte spara formulärdata" }),
          { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }

      // Auto-apply partner data immediately (no approval step)
      const partnerData: Record<string, unknown> = {
        name: submissionData.name,
        description: submissionData.description,
        website: submissionData.website,
        logo_url: submissionData.logo_url,
        contact_person: submissionData.contact_person,
        contact_photo_url: submissionData.contact_photo_url,
        email: submissionData.email,
        phone: submissionData.phone,
        address: submissionData.address,
        applications: submissionData.applications || [],
        industries: submissionData.industries || [],
        secondary_industries: submissionData.secondary_industries || [],
        geography: submissionData.geography || [],
        product_filters: stripRankingFields(submissionData.product_filters),
        industry_apps: submissionData.industry_apps || [],
        office_cities: submissionData.office_cities || [],
        industry_pitches: submissionData.industry_pitches || [],
        ai_profile: submissionData.ai_profile || {},
        product_profiles: submissionData.product_profiles || {},
        implementations_per_app: submissionData.implementations_per_app || {},
        positioning_statement: submissionData.positioning_statement ?? null,
        delivery_profile: submissionData.delivery_profile || {},
        team_size_sweden: submissionData.team_size_sweden ?? null,
        implementations_done: submissionData.implementations_done ?? null,
        not_a_fit: submissionData.not_a_fit || [],
        key_differentiators: submissionData.key_differentiators || [],
        key_differentiators_source: (submissionData.key_differentiators || []).length ? "partner" : "d365",
        extended_competency_input: competencyInput,
        updated_at: new Date().toISOString(),
      };

      let partnerId = invitation.partner_id;

      // Nordic presence is written only when the form sent it, so an older open form never clears it.
      if ("publish_d365guide" in submissionData) partnerData.publish_d365guide = sanitizePublishChoice(submissionData.publish_d365guide);
      if ("nordic_offices" in submissionData) partnerData.nordic_offices = sanitizeNordicOffices(submissionData.nordic_offices);
      if ("english_texts" in submissionData) {
        let storedI18n: unknown = {};
        if (partnerId) {
          const { data: current } = await supabase.from("partners").select("content_i18n").eq("id", partnerId).maybeSingle();
          storedI18n = current?.content_i18n ?? {};
        }
        partnerData.content_i18n = mergeEnglishI18n(storedI18n, sanitizeEnglishTexts(submissionData.english_texts));
      }

      if (partnerId) {
        // Update existing partner
        const { error: updateError } = await supabase
          .from("partners")
          .update(partnerData)
          .eq("id", partnerId);

        if (updateError) {
          console.error("Auto-update partner error:", updateError);
          // Don't fail the submission, just log the error
        } else {
          await supabase.rpc("partner_mark_self_update", { _partner_id: partnerId });
        }
      } else {
        // Create new partner
        const slug = submissionData.name.toLowerCase().replace(/[^a-z0-9åäöü]+/g, "-").replace(/-+$/, "");
        const { data: newPartner, error: createError } = await supabase
          .from("partners")
          .insert({ ...partnerData, slug, is_featured: false })
          .select()
          .single();

        if (createError) {
          console.error("Auto-create partner error:", createError);
        } else {
          partnerId = newPartner.id;
          // Link invitation to the new partner
          await supabase
            .from("partner_invitations")
            .update({ partner_id: partnerId })
            .eq("id", invitation.id);
        }
      }

      if (partnerId) {
        try { await writePartnerBcProposals(supabase, partnerId, submissionData.applications || [], submissionData.structured_profile); }
        catch (e) { console.error("bc proposals:", e); }
      }

      // Update invitation status to approved (auto-approved)
      await supabase
        .from("partner_invitations")
        .update({ 
          status: "approved", 
          submitted_at: new Date().toISOString(),
          reviewed_at: new Date().toISOString(),
          reviewed_by: "auto"
        })
        .eq("id", invitation.id);

      console.log("Partner submission auto-applied for:", submissionData.name, "(partner_id:", partnerId, ")");

      // Send notification email to admin
      const resendApiKey = Deno.env.get("RESEND_API_KEY");
      if (resendApiKey) {
        try {
          const resend = new Resend(resendApiKey);
          const isUpdate = !!invitation.partner_id;
          const adminUrl = "https://www.d365.se/admin";
          
          await resend.emails.send({
            from: "D365 Guiden <info@d365.se>",
            to: ["thomas.laine@dynamicfactory.se"],
            subject: `Partner ${isUpdate ? "uppdaterad" : "skapad"}: ${String(submissionData.name ?? "").replace(/[\r\n]/g, " ").slice(0, 150)}`,
            html: `
              <!DOCTYPE html>
              <html>
              <head>
                <meta charset="utf-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
              </head>
              <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
                <div style="text-align: center; margin-bottom: 30px;">
                  <h1 style="color: #1e40af; margin: 0;">D365.se</h1>
                  <p style="color: #6b7280; margin: 5px 0 0 0;">Admin-notifikation</p>
                </div>
                
                <h2 style="color: #059669;">Partnerprofil ${isUpdate ? "uppdaterad" : "skapad"}!</h2>
                <p>${escH(submissionData.name)} har ${isUpdate ? "uppdaterat sin profil" : "skapat en ny profil"} via sin inbjudningslänk. Ändringarna är redan publicerade.</p>
                
                <div style="background-color: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
                  <p style="margin: 0 0 10px 0;"><strong>Partner:</strong> ${escH(submissionData.name)}</p>
                  <p style="margin: 0 0 10px 0;"><strong>Kontaktperson:</strong> ${escH(submissionData.contact_person || 'Ej angivet')}</p>
                  <p style="margin: 0 0 10px 0;"><strong>E-post:</strong> ${escH(submissionData.email || invitation.email)}</p>
                  <p style="margin: 0 0 10px 0;"><strong>Webbplats:</strong> ${escH(submissionData.website)}</p>
                  <p style="margin: 0;"><strong>Produkter:</strong> ${escH((submissionData.applications || []).join(', ') || 'Ej angivet')}</p>
                </div>
                
                <div style="text-align: center; margin: 30px 0;">
                  <a href="${adminUrl}" style="display: inline-block; background-color: #059669; color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px;">Visa i Admin</a>
                </div>
                
                <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;">
                
                <p style="color: #6b7280; font-size: 12px; text-align: center;">
                  Detta är en automatisk notifikation från D365.se
                </p>
              </body>
              </html>
            `,
          });
          
          console.log("Admin notification email sent for:", submissionData.name);
        } catch (emailError) {
          console.error("Failed to send admin notification email:", emailError);
        }
      }

      return new Response(
        JSON.stringify({ success: true, message: "Tack! Din profil har uppdaterats." }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Public: read whitelisted site_settings keys (no auth)
    if (action === "get-public-setting" && req.method === "GET") {
      const key = url.searchParams.get("key") || "";
      const PUBLIC_KEYS = new Set(["featured_article_slug"]);
      if (!PUBLIC_KEYS.has(key)) {
        return new Response(
          JSON.stringify({ error: "Okänd inställning" }),
          { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }
      const { data: setting } = await supabase
        .from("site_settings")
        .select("value, updated_at")
        .eq("key", key)
        .maybeSingle();
      return new Response(
        JSON.stringify({ value: setting?.value ?? null, updated_at: setting?.updated_at ?? null }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const authHeader = req.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(
        JSON.stringify({ error: "Autentisering krävs" }),
        { status: 401, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const jwtToken = authHeader.replace("Bearer ", "");
    const JWT_SECRET = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!JWT_SECRET) {
      return new Response(
        JSON.stringify({ error: "Serverfel" }),
        { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const verification = await verifyJWT(jwtToken, JWT_SECRET);
    if (!verification.valid) {
      return new Response(
        JSON.stringify({ error: verification.error === "Token expired" ? "Sessionen har gått ut" : "Ogiltig session" }),
        { status: 401, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Admin: Get or create a permanent self-service link for a published partner
    // Re-uses an existing approved invitation token, or creates a new one with far-future expiry.
    if (action === "get-permanent-link" && req.method === "POST") {
      const body = await req.json();
      const { partner_id } = body;

      if (!partner_id) {
        return new Response(
          JSON.stringify({ error: "partner_id krävs" }),
          { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }

      // Look up partner
      const { data: partner, error: partnerErr } = await supabase
        .from("partners")
        .select("id, name, admin_contact_email, email")
        .eq("id", partner_id)
        .maybeSingle();

      if (partnerErr || !partner) {
        return new Response(
          JSON.stringify({ error: "Partnern hittades inte" }),
          { status: 404, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }

      // Try to find an existing invitation tied to this partner (prefer approved/submitted)
      const { data: existing } = await supabase
        .from("partner_invitations")
        .select("id, token, status, expires_at")
        .eq("partner_id", partner_id)
        .order("created_at", { ascending: false })
        .limit(1);

      const farFuture = new Date(Date.now() + 100 * 365 * 86400000).toISOString();

      let token: string;
      if (existing && existing.length > 0) {
        const inv = existing[0];
        token = inv.token;
        // Mark as approved + extend expiry to far future
        await supabase
          .from("partner_invitations")
          .update({ status: "approved", expires_at: farFuture })
          .eq("id", inv.id);
      } else {
        // Create a fresh approved invitation linked to this partner
        const inviteEmail = partner.admin_contact_email || partner.email || "noreply@d365.se";
        const { data: created, error: createErr } = await supabase
          .from("partner_invitations")
          .insert({
            email: inviteEmail,
            partner_name: partner.name,
            partner_id: partner_id,
            status: "approved",
            expires_at: farFuture,
          })
          .select("token")
          .single();

        if (createErr || !created) {
          console.error("Failed to create permanent invitation:", createErr);
          return new Response(
            JSON.stringify({ error: "Kunde inte skapa länk" }),
            { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
          );
        }
        token = created.token;
      }

      return new Response(
        JSON.stringify({ token }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Admin: Create invitation
    if (action === "create" && req.method === "POST") {
      const body = await req.json();
      const { email, partner_name, partner_id, send_email } = body;

      if (!email || !partner_name) {
        return new Response(
          JSON.stringify({ error: "E-post och partnernamn krävs" }),
          { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }
      // Bound the recipient: exactly one valid address, tied to the partner's own domain when a partner is given.
      const recipients = parseRecipients(String(email));
      if (recipients.length !== 1 || String(email).length > 254) {
        return new Response(
          JSON.stringify({ error: "Ange exakt en giltig e-postadress" }),
          { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }
      if (partner_id) {
        if (!(await boundPartnerRecipient(supabase, partner_id, recipients[0]))) {
          return new Response(
            JSON.stringify({ error: "Mottagaren måste ha partnerns egen e-postdomän" }),
            { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
          );
        }
      } else if (send_email && verification.role !== "admin" && !INTERNAL_MAIL_DOMAINS.has(mailDomainOf(recipients[0]))) {
        return new Response(
          JSON.stringify({ error: "Bara admin kan mejla en helt ny partner. Kopiera länken i stället." }),
          { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }
      // Remove existing pending invitations for the same partner
      if (partner_id) {
        await supabase
          .from("partner_invitations")
          .delete()
          .eq("partner_id", partner_id)
          .eq("status", "pending");
        console.log("Removed existing pending invitations for partner:", partner_id);
      }

      const { data: invitation, error } = await supabase
        .from("partner_invitations")
        .insert({
          email,
          partner_name,
          partner_id: partner_id || null,
        })
        .select()
        .single();

      if (error) {
        console.error("Create invitation error:", error);
        return new Response(
          JSON.stringify({ error: "Kunde inte skapa inbjudan" }),
          { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }

      console.log("Invitation created for:", partner_name);
      const invitationLink = `${PUBLIC_BASE_URL}/partner-update/${invitation.token}`;

      // Send email if requested
      let emailSent = false;
      let emailError = null;
      
      if (send_email) {
        const resendApiKey = Deno.env.get("RESEND_API_KEY");
        if (resendApiKey) {
          try {
            const resend = new Resend(resendApiKey);
            
            // New invitations always use the welcome template
            const isNewPartner = true;
            const templateKey = "invitation_welcome_email_body";
            
            // Fetch email template from database
            let emailBody = "";
            const { data: setting } = await supabase
              .from("site_settings")
              .select("value")
              .eq("key", templateKey)
              .single();
            
            if (setting?.value) {
              emailBody = setting.value;
            } else if (isNewPartner) {
              emailBody = `Hej,

Välkommen till D365.se – Sveriges köparsidiga guide för Microsoft Dynamics 365!

Vi hjälper svenska företag att hitta rätt Dynamics 365-partner, och vi vill gärna ha med er. Genom att skapa en partnerprofil på D365.se blir ni synliga för potentiella kunder som aktivt söker efter just den kompetens ni erbjuder.

Nedan följer en kort guide för hur ni bäst profilerar er verksamhet.


📋 SÅ HÄR FYLLER NI I ER PROFIL

1. Välj era Dynamics 365-applikationer
Ange vilka produkter ni implementerar och supportar, t.ex. Business Central, Sales, Customer Service, Field Service, Marketing (Customer Insights), Contact Center eller Project Operations. Detta är det viktigaste steget – era applikationsval styr hur ni matchas med potentiella kunder.

💡 Tips: Välj bara de produkter ni verkligen har kompetens och erfarenhet inom. Kvalitet slår kvantitet.

2. Definiera era branscher
Kunder filtrerar ofta på bransch, så detta är avgörande för er synlighet. Ni kan välja max 3 primära branscher per produktområde.

Primära branscher (max 3 per produkt): De branscher där ni har djupast erfarenhet, referenskunder och specialistkunskap. Dessa viktas högst i vår matchning.
Sekundära branscher: Branscher ni kan hantera men där ni inte har samma djup. Dessa ger bredare synlighet utan att urvattna era kärnkompetenser.

💡 Tips: Eftersom ni har max 3 primära branscher per produkt, välj de där ni verkligen utmärker er. Partners som fokuserar hamnar högre i matchningen.

3. Ange geografisk närvaro
Fyll i vilka städer ni har kontor och var ni är verksamma. Många kunder söker partners med lokal närvaro.

4. Skriv en säljande företagsbeskrivning
Er beskrivning syns direkt på partnerprofilen. Beskriv kort:
- Vad som gör er unika som Dynamics 365-partner
- Vilken typ av kunder ni är bäst lämpade för
- Eventuella specialiseringar, branschlösningar eller tilläggsmoduler

💡 Tips: Undvik generiska texter. Var specifika om vad som skiljer er från andra partners.

5. Beskriv er AI-kompetens
D365.se erbjuder en AI Business Impact Assessment där potentiella kunder kan utvärdera sin AI-mognad och matchas med partners som har rätt AI-kompetens. Er AI-profil påverkar direkt hur ni rankas i matchningen när kunder anger högt AI-intresse.

Ni kan ange:
- AI-kapabiliteter per produkt (t.ex. Copilot, Copilot Studio, Azure AI Foundry, AI-agenter)
- Antal genomförda AI-projekt
- En kort beskrivning av ett AI-case ni genomfört
- Vilken affärseffekt AI-implementationen gav kunden

💡 Tips: Partners med dokumenterad AI-kompetens premieras i matchningen. Även om ni bara har erfarenhet av Microsofts standard-AI (Copilot) är det värdefullt att ange det – det skiljer er från partners utan registrerad AI-kompetens.

6. Lägg till events
Ni kan marknadsföra era webinarier, workshops och demos direkt i profilformuläret. Events som fokuserar på Dynamics 365, AI, Copilot, agenter, BI eller Power Platform publiceras på D365.se efter godkännande. Ange titel, datum, tid och en länk till er anmälningssida.

💡 Tips: Events ökar er synlighet och visar potentiella kunder att ni är aktiva i ekosystemet.

7. Ladda upp er logotyp
En professionell logotyp ökar trovärdigheten avsevärt. Använd gärna en högupplöst version i PNG- eller JPG-format.

8. Ange kontaktuppgifter
Se till att potentiella kunder enkelt kan nå er. Ange kontaktperson, e-post och telefonnummer.


🔄 NI KAN ALLTID UPPDATERA

Er profil kan uppdateras när som helst via samma länk. Vi rekommenderar att ni ser över er profil minst en gång per kvartal för att hålla informationen aktuell.


{{INVITATION_LINK}}


Har du frågor? Svara gärna på detta mail eller kontakta oss på info@d365.se.

Vi ser fram emot att ha er som partner på D365.se!

Allt Gott!
Thomas Laine
Senior Rådgivare inom Microsoft CRM- och Affärssystem
D365.se`;
            } else {
              emailBody = "Hej,\n\nDu har blivit inbjuden att uppdatera din partnerprofil på D365.se.\n\n{{INVITATION_LINK}}\n\nAllt Gott!\nThomas Laine";
            }
            
            // Replace placeholder with actual link
            const invitationButton = `<div style="text-align: center; margin: 30px 0;">
                    <a href="${invitationLink}" style="display: inline-block; background-color: #2563eb; color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px;">Uppdatera partnerprofil</a>
                  </div>
                  <p style="color: #6b7280; font-size: 14px;">Om knappen inte fungerar, kopiera och klistra in denna länk i din webbläsare:</p>
                  <p style="color: #2563eb; font-size: 14px; word-break: break-all;">${invitationLink}</p>`;
            
            // Convert plain text to HTML paragraphs, handling the invitation link placeholder
            const htmlBody = normalizeEmailPlaceholders(emailBody)
              .split("{{INVITATION_LINK}}")
              .map(part => {
                return part
                  .split("\n\n")
                  .map(paragraph => {
                    const trimmed = paragraph.trim();
                    if (!trimmed) return "";
                    // Template text is plain text: escape first, then convert line breaks to <br>
                    const withBr = escapeEmailText(trimmed).replace(/\n/g, "<br>");
                    // Auto-link URLs
                    const withLinks = withBr.replace(
                      /(https?:\/\/[^\s<,]+)/g,
                      '<a href="$1" style="color: #2563eb;">$1</a>'
                    );
                    // Auto-link email addresses
                    const withEmails = withLinks.replace(
                      /([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g,
                      '<a href="mailto:$1" style="color: #2563eb;">$1</a>'
                    );
                    return `<p>${withEmails}</p>`;
                  })
                  .filter(Boolean)
                  .join("\n");
              })
              .join(invitationButton);
            
            const fullHtml = `<!DOCTYPE html>
                <html>
                <head>
                  <meta charset="utf-8">
                  <meta name="viewport" content="width=device-width, initial-scale=1.0">
                </head>
                <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
                  ${htmlBody}
                </body>
                </html>`;
            
            const emailSubject = isNewPartner 
              ? "Välkommen till D365.se – Vilken Dynamics 365-partner passar kunden bäst?"
              : "Vem är kundens mest lämpade Dynamics 365-partner?";
            
            const emailResponse = await resend.emails.send({
              from: "D365 Guiden <info@d365.se>",
              to: recipients,
              bcc: ["thomas.laine@dynamicfactory.se"],
              subject: emailSubject,
              html: fullHtml,
            });
            
            console.log("Invitation email sent");
            emailSent = true;
            await supabase.from("email_send_log").insert({
              recipient_email: email,
              template_name: "partner_welcome",
              subject: emailSubject,
              status: "sent",
              metadata: { partner_name: partner_name },
            });
          } catch (sendError: any) {
            console.error("Email send error:", sendError);
            emailError = sendError.message;
            const logTemplateName = "partner_welcome";
            await supabase.from("email_send_log").insert({
              recipient_email: email,
              template_name: logTemplateName,
              status: "failed",
              error_message: sendError.message,
              metadata: { partner_name: partner_name },
            });
          }
        } else {
          emailError = "RESEND_API_KEY ej konfigurerad";
          console.error("RESEND_API_KEY not configured");
        }
      }

      return new Response(
        JSON.stringify({ 
          success: true, 
          invitation,
          link: invitationLink,
          emailSent,
          emailError
        }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Admin: Get email template
    if (action === "get-email-template" && req.method === "GET") {
      const templateKey = url.searchParams.get("template_key") || "invitation_email_body";
      const { data: setting } = await supabase
        .from("site_settings")
        .select("value, updated_at")
        .eq("key", templateKey)
        .single();

      return new Response(
        JSON.stringify({ template: setting?.value || "", updated_at: setting?.updated_at }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Admin: Update email template
    if (action === "update-email-template" && req.method === "POST") {
      const body = await req.json();
      const { template, template_key } = body;
      const key = template_key || "invitation_email_body";

      if (typeof template !== "string") {
        return new Response(
          JSON.stringify({ error: "Malltext krävs" }),
          { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }

      const { error } = await supabase
        .from("site_settings")
        .upsert({ key, value: template, updated_at: new Date().toISOString() });

      if (error) {
        return new Response(
          JSON.stringify({ error: "Kunde inte spara mall" }),
          { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }

      return new Response(
        JSON.stringify({ success: true }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Admin: List invitations and submissions
    if (action === "list" && req.method === "GET") {
      const { data: invitations, error: invError } = await supabase
        .from("partner_invitations")
        .select("id, partner_id, partner_name, email, status, token, expires_at, created_at, submitted_at, reviewed_at, reviewed_by")
        .order("created_at", { ascending: false })
        .limit(500);

      const { data: submissions, error: subError } = await supabase
        .from("partner_submissions")
        .select("id, invitation_id, partner_id, name, email, website, contact_person, submitted_at")
        .order("submitted_at", { ascending: false })
        .limit(500);

      if (invError || subError) {
        console.error("List error:", invError, subError);
        return new Response(
          JSON.stringify({ error: "Kunde inte hämta data" }),
          { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }

      // Manually join partner_name/email from invitations onto submissions
      const invMap = new Map((invitations || []).map((i: any) => [i.id, { partner_name: i.partner_name, email: i.email }]));
      const enrichedSubmissions = (submissions || []).map((s: any) => ({
        ...s,
        partner_invitations: invMap.get(s.invitation_id) || null,
      }));

      return new Response(
        JSON.stringify({ invitations, submissions: enrichedSubmissions }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Admin: list sales-pitch email send log entries (with placeholder/fallback metadata)
    if (action === "list-sales-pitch-log" && req.method === "GET") {
      const limit = Math.min(parseInt(url.searchParams.get("limit") || "100", 10) || 100, 500);
      const { data: logs, error: logErr } = await supabase
        .from("email_send_log")
        .select("id, recipient_email, subject, status, error_message, metadata, created_at, template_name")
        .eq("template_name", "partner_sales_pitch")
        .order("created_at", { ascending: false })
        .limit(limit);

      if (logErr) {
        console.error("List sales-pitch log error:", logErr);
        return new Response(
          JSON.stringify({ error: "Kunde inte hämta logg" }),
          { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }

      const total = logs?.length || 0;
      const siteStatsFallback = (logs || []).filter((l: any) => l.metadata?.site_stats?.source === "server-fallback").length;
      const snitcherFallback = (logs || []).filter((l: any) => l.metadata?.snitcher_companies?.source === "server-fallback").length;
      const suffixAppended = (logs || []).filter((l: any) => l.metadata?.suffix_appended).length;

      return new Response(
        JSON.stringify({
          logs: logs || [],
          summary: { total, siteStatsFallback, snitcherFallback, suffixAppended },
        }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Admin: Approve submission
    if (action === "approve" && req.method === "POST") {
      if (verification.role !== "admin") {
        return new Response(
          JSON.stringify({ error: "Endast admin får godkänna partneransökningar" }),
          { status: 403, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }
      const body = await req.json();
      const { submission_id } = body;

      if (!submission_id) {
        return new Response(
          JSON.stringify({ error: "Submission ID krävs" }),
          { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }

      // Get submission
      const { data: submission, error: getError } = await supabase
        .from("partner_submissions")
        .select("*, partner_invitations(*)")
        .eq("id", submission_id)
        .single();

      if (getError || !submission) {
        return new Response(
          JSON.stringify({ error: "Inskickning hittades inte" }),
          { status: 404, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }

      // Update or create partner
      const partnerData = {
        name: submission.name,
        description: submission.description,
        website: submission.website,
        logo_url: submission.logo_url,
        contact_person: submission.contact_person,
        email: submission.email,
        phone: submission.phone,
        address: submission.address,
        applications: submission.applications,
        industries: submission.industries,
        secondary_industries: submission.secondary_industries,
        geography: submission.geography,
        product_filters: stripRankingFields(submission.product_filters),
        industry_apps: submission.industry_apps || [],
        office_cities: submission.office_cities || [],
        updated_at: new Date().toISOString(),
      };

      let partnerId = submission.partner_id;

      if (partnerId) {
        // Update existing partner
        const { error: updateError } = await supabase
          .from("partners")
          .update(partnerData)
          .eq("id", partnerId);

        if (updateError) {
          console.error("Update partner error:", updateError);
          return new Response(
            JSON.stringify({ error: "Kunde inte uppdatera partner" }),
            { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
          );
        }
      } else {
        // Create new partner
        const slug = submission.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-+$/, "");
        const { data: newPartner, error: createError } = await supabase
          .from("partners")
          .insert({ ...partnerData, slug, is_featured: false })
          .select()
          .single();

        if (createError) {
          console.error("Create partner error:", createError);
          return new Response(
            JSON.stringify({ error: "Kunde inte skapa partner" }),
            { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
          );
        }
        partnerId = newPartner.id;
      }

      // Update invitation status
      await supabase
        .from("partner_invitations")
        .update({ 
          status: "approved", 
          reviewed_at: new Date().toISOString(),
          reviewed_by: "admin"
        })
        .eq("id", submission.invitation_id);

      console.log("Submission approved for:", submission.name);

      return new Response(
        JSON.stringify({ success: true, partner_id: partnerId }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Admin: Delete invitation(s) - supports single id or bulk ids
    if (action === "delete" && req.method === "DELETE") {
      const invitationId = url.searchParams.get("id");
      const idsParam = url.searchParams.get("ids");
      
      const idsToDelete: string[] = [];
      if (idsParam) {
        idsToDelete.push(...idsParam.split(",").filter(Boolean));
      } else if (invitationId) {
        idsToDelete.push(invitationId);
      }

      if (idsToDelete.length === 0) {
        return new Response(
          JSON.stringify({ error: "ID krävs" }),
          { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }

      const { error } = await supabase
        .from("partner_invitations")
        .delete()
        .in("id", idsToDelete);

      if (error) {
        return new Response(
          JSON.stringify({ error: "Kunde inte radera inbjudan" }),
          { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }

      return new Response(
        JSON.stringify({ success: true, deleted: idsToDelete.length }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Admin: Send reminders to selected pending invitations
    if (action === "send-reminders" && req.method === "POST") {
      const body = await req.json().catch(() => ({}));
      const invitationIds: string[] | undefined = body.invitation_ids;

      // Get pending invitations (not expired), optionally filtered by IDs
      let query = supabase
        .from("partner_invitations")
        .select("*")
        .eq("status", "pending")
        .gte("expires_at", new Date().toISOString());

      if (invitationIds && invitationIds.length > 0) {
        query = query.in("id", invitationIds);
      }

      const { data: pendingInvitations, error: pendErr } = await query;

      if (pendErr) {
        return new Response(
          JSON.stringify({ error: "Kunde inte hämta inbjudningar" }),
          { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }

      if (!pendingInvitations || pendingInvitations.length === 0) {
        return new Response(
          JSON.stringify({ success: true, sent: 0, message: "Inga väntande inbjudningar att påminna." }),
          { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }

      const resendApiKey = Deno.env.get("RESEND_API_KEY");
      if (!resendApiKey) {
        return new Response(
          JSON.stringify({ error: "RESEND_API_KEY ej konfigurerad" }),
          { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }

      const resend = new Resend(resendApiKey);

      // Fetch email template
      let emailBody = "";
      const { data: setting } = await supabase
        .from("site_settings")
        .select("value")
        .eq("key", "invitation_email_body")
        .single();
      
      if (setting?.value) {
        emailBody = setting.value;
      } else {
        emailBody = "Hej,\n\nDu har blivit inbjuden att uppdatera din partnerprofil på D365.se.\n\n{{INVITATION_LINK}}\n\nAllt Gott!\nThomas Laine";
      }

      const baseUrl = "https://www.d365.se";
      let sent = 0;
      let failed = 0;
      const errors: string[] = [];

      for (const inv of pendingInvitations) {
        // Only remind recipients bound to the partner's own domain or internal addresses
        const invRecipients = parseRecipients(inv.email);
        const recipientOk = invRecipients.length > 0 && (await Promise.all(invRecipients.map(async (r: string) =>
          inv.partner_id
            ? !!(await boundPartnerRecipient(supabase, inv.partner_id, r))
            : INTERNAL_MAIL_DOMAINS.has(mailDomainOf(r))
        ))).every(Boolean);
        if (!recipientOk) {
          failed++;
          errors.push(`${inv.partner_name || inv.id}: mottagaren är inte kopplad till partnern`);
          continue;
        }
        try {
          const invitationLink = `${baseUrl}/partner-update/${inv.token}`;

          const invitationButton = `<div style="text-align: center; margin: 30px 0;">
                    <a href="${invitationLink}" style="display: inline-block; background-color: #2563eb; color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px;">Uppdatera partnerprofil</a>
                  </div>
                  <p style="color: #6b7280; font-size: 14px;">Om knappen inte fungerar, kopiera och klistra in denna länk i din webbläsare:</p>
                  <p style="color: #2563eb; font-size: 14px; word-break: break-all;">${invitationLink}</p>`;

          const htmlBody = normalizeEmailPlaceholders(emailBody)
            .split("{{INVITATION_LINK}}")
            .map(part => {
              return part
                .split("\n\n")
                .map(paragraph => {
                  const trimmed = paragraph.trim();
                  if (!trimmed) return "";
                  const withBr = trimmed.replace(/\n/g, "<br>");
                  const withLinks = withBr.replace(
                    /(https?:\/\/[^\s<,]+)/g,
                    '<a href="$1" style="color: #2563eb;">$1</a>'
                  );
                  const withEmails = withLinks.replace(
                    /([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g,
                    '<a href="mailto:$1" style="color: #2563eb;">$1</a>'
                  );
                  return `<p>${withEmails}</p>`;
                })
                .filter(Boolean)
                .join("\n");
            })
            .join(invitationButton);

          const fullHtml = `<!DOCTYPE html>
              <html>
              <head>
                <meta charset="utf-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
              </head>
              <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
                ${htmlBody}
              </body>
              </html>`;

          await resend.emails.send({
            from: "D365 Guiden <info@d365.se>",
            to: parseRecipients(inv.email),
            bcc: ["thomas.laine@dynamicfactory.se"],
            subject: `Påminnelse: Vilken Dynamics 365-partner passar kunden bäst?`,
            html: fullHtml,
          });

          sent++;
          console.log("Reminder sent for:", inv.partner_name);
          await supabase.from("email_send_log").insert({
            recipient_email: inv.email,
            template_name: "partner_reminder",
            subject: "Påminnelse: Vilken Dynamics 365-partner passar kunden bäst?",
            status: "sent",
            metadata: { partner_name: inv.partner_name },
          });
        } catch (sendErr: any) {
          failed++;
          errors.push(`${inv.partner_name} (${inv.email}): ${sendErr.message}`);
          console.error("Reminder send error:", sendErr);
          await supabase.from("email_send_log").insert({
            recipient_email: inv.email,
            template_name: "partner_reminder",
            subject: "Påminnelse: Vilken Dynamics 365-partner passar kunden bäst?",
            status: "failed",
            error_message: sendErr.message,
            metadata: { partner_name: inv.partner_name },
          });
        }
      }

      return new Response(
        JSON.stringify({ 
          success: true, 
          sent, 
          failed, 
          total: pendingInvitations.length,
          errors: errors.length > 0 ? errors : undefined,
          message: `Påminnelse skickad till ${sent} av ${pendingInvitations.length} partners.${failed > 0 ? ` ${failed} misslyckades.` : ''}`
        }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Admin: Start a new update round
    if (action === "start-update-round" && req.method === "POST") {
      const body = await req.json().catch(() => ({}));
      const label = body.label || "";
      const roundDate = new Date().toISOString();

      const { error } = await supabase
        .from("site_settings")
        .upsert({ 
          key: "profile_update_round_date", 
          value: JSON.stringify({ date: roundDate, label }), 
          updated_at: roundDate 
        });

      if (error) {
        return new Response(
          JSON.stringify({ error: "Kunde inte starta uppdateringsrunda" }),
          { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }

      return new Response(
        JSON.stringify({ success: true, date: roundDate, label }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Admin: Get current update round
    if (action === "get-update-round" && req.method === "GET") {
      const { data: setting } = await supabase
        .from("site_settings")
        .select("value, updated_at")
        .eq("key", "profile_update_round_date")
        .single();

      return new Response(
        JSON.stringify({ round: setting?.value ? JSON.parse(setting.value) : null }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Admin: Bulk create invitations for multiple partners
    if (action === "bulk-create" && req.method === "POST") {
      const body = await req.json();
      const { partners: partnerList, send_email, subject: overrideSubject, body: overrideBody } = body;

      if (!partnerList || !Array.isArray(partnerList) || partnerList.length === 0) {
        return new Response(
          JSON.stringify({ error: "Partnerlista krävs" }),
          { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }

      if (partnerList.length > 300
        || (typeof overrideSubject === "string" && overrideSubject.length > 200)
        || (typeof overrideBody === "string" && overrideBody.length > 10000)) {
        return new Response(
          JSON.stringify({ error: "För stort utskick" }),
          { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }
      // Bound recipients: only existing partners, exactly one address each, on the partner's own domain.
      const requestedIds = [...new Set(partnerList.map((p: { id: string }) => String(p?.id || "")).filter(Boolean))];
      const { data: partnerRows } = await supabase.from("partners")
        .select("id, name, email, admin_contact_email, website").in("id", requestedIds);
      const rowById = new Map((partnerRows || []).map((r: { id: string }) => [r.id, r]));
      const bulkDomainOf = (v: string | null | undefined) => {
        if (!v) return "";
        const s = String(v).trim().toLowerCase();
        if (s.includes("@")) return s.split("@").pop() || "";
        try { return new URL(s.startsWith("http") ? s : `https://${s}`).hostname.replace(/^www\./, ""); } catch { return ""; }
      };
      const validList: { id: string; name: string; email: string }[] = [];
      for (const p of partnerList as { id: string; email: string }[]) {
        // deno-lint-ignore no-explicit-any
        const row: any = rowById.get(String(p?.id || ""));
        if (!row) continue;
        const rec = parseRecipients(String(p?.email || ""));
        if (rec.length !== 1 || String(p.email).length > 254) continue;
        const allowed = new Set([bulkDomainOf(row.email), bulkDomainOf(row.admin_contact_email), bulkDomainOf(row.website)].filter(Boolean));
        if (!allowed.has(bulkDomainOf(rec[0]))) continue;
        if (validList.some((v) => v.id === row.id)) continue;
        validList.push({ id: row.id, name: row.name, email: rec[0] });
      }
      if (validList.length === 0) {
        return new Response(
          JSON.stringify({ error: "Inga giltiga mottagare med partnerns egen e-postdomän" }),
          { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }

      // Remove existing pending invitations for these partners
      const partnerIds = validList.map((p) => p.id);
      if (partnerIds.length > 0) {
        await supabase
          .from("partner_invitations")
          .delete()
          .in("partner_id", partnerIds)
          .eq("status", "pending");
        console.log("Removed existing pending invitations for", partnerIds.length, "partners");
      }

      // Create invitations for all partners
      const invitations = validList.map((p) => ({
        email: p.email,
        partner_name: p.name,
        partner_id: p.id,
      }));

      const { data: createdInvitations, error: insertError } = await supabase
        .from("partner_invitations")
        .insert(invitations)
        .select();

      if (insertError) {
        console.error("Bulk create error:", insertError);
        return new Response(
          JSON.stringify({ error: "Kunde inte skapa inbjudningar" }),
          { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }

      let sent = 0;
      let failed = 0;
      const errors: string[] = [];

      if (send_email && createdInvitations) {
        const resendApiKey = Deno.env.get("RESEND_API_KEY");
        if (resendApiKey) {
          const resend = new Resend(resendApiKey);
          const baseUrl = "https://www.d365.se";

          // Resolve template body (override > saved > default)
          let emailBody = "";
          if (typeof overrideBody === "string" && overrideBody.trim().length > 0) {
            emailBody = overrideBody;
          } else {
            const { data: setting } = await supabase
              .from("site_settings")
              .select("value")
              .eq("key", "invitation_email_body")
              .single();
            emailBody = setting?.value || "Hej,\n\nDu har blivit inbjuden att uppdatera din partnerprofil på D365.se.\n\n{{INVITATION_LINK}}\n\nAllt Gott!\nThomas Laine";
          }
          const bulkSubject = (typeof overrideSubject === "string" && overrideSubject.trim().length > 0)
            ? overrideSubject
            : "Vem är kundens mest lämpade Dynamics 365-partner?";

          for (const inv of createdInvitations) {
            try {
              const invitationLink = `${baseUrl}/partner-update/${inv.token}`;
              const invitationButton = `<div style="text-align: center; margin: 30px 0;">
                <a href="${invitationLink}" style="display: inline-block; background-color: #2563eb; color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px;">Uppdatera partnerprofil</a>
              </div>
              <p style="color: #6b7280; font-size: 14px;">Om knappen inte fungerar, kopiera och klistra in denna länk i din webbläsare:</p>
              <p style="color: #2563eb; font-size: 14px; word-break: break-all;">${invitationLink}</p>`;

              const personalizedBody = normalizeEmailPlaceholders(emailBody).replace(/\{\{NAME\}\}/g, inv.partner_name || "");
              const personalizedSubject = bulkSubject.replace(/\{\{NAME\}\}/g, inv.partner_name || "");

              const htmlBody = personalizedBody
                .split("{{INVITATION_LINK}}")
                .map((part: string) => {
                  return part
                    .split("\n\n")
                    .map((paragraph: string) => {
                      const trimmed = escH(paragraph.trim());
                      if (!trimmed) return "";
                      const withBr = trimmed.replace(/\n/g, "<br>");
                      const withLinks = withBr.replace(/(https?:\/\/[^\s<,]+)/g, '<a href="$1" style="color: #2563eb;">$1</a>');
                      const withEmails = withLinks.replace(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g, '<a href="mailto:$1" style="color: #2563eb;">$1</a>');
                      return `<p>${withEmails}</p>`;
                    })
                    .filter(Boolean)
                    .join("\n");
                })
                .join(invitationButton);

              const fullHtml = `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head><body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">${htmlBody}</body></html>`;

              await resend.emails.send({
                from: "D365 Guiden <info@d365.se>",
                to: parseRecipients(inv.email),
                bcc: ["thomas.laine@dynamicfactory.se"],
                subject: personalizedSubject,
                html: fullHtml,
              });
              sent++;
              console.log("Bulk invitation sent for:", inv.partner_name);
              await supabase.from("email_send_log").insert({
                recipient_email: inv.email,
                template_name: "partner_bulk_invitation",
                subject: personalizedSubject,
                status: "sent",
                metadata: { partner_name: inv.partner_name },
              });
            } catch (sendErr: any) {
              failed++;
              errors.push(`${inv.partner_name} (${inv.email}): ${sendErr.message}`);
              console.error("Bulk send error:", sendErr);
              await supabase.from("email_send_log").insert({
                recipient_email: inv.email,
                template_name: "partner_bulk_invitation",
                subject: bulkSubject,
                status: "failed",
                error_message: sendErr.message,
                metadata: { partner_name: inv.partner_name },
              });
            }
          }
        }
      }

      return new Response(
        JSON.stringify({ 
          success: true, 
          created: createdInvitations?.length || 0,
          sent,
          failed,
          errors: errors.length > 0 ? errors : undefined,
          message: send_email 
            ? `${createdInvitations?.length} inbjudningar skapade, ${sent} e-post skickade.${failed > 0 ? ` ${failed} misslyckades.` : ''}`
            : `${createdInvitations?.length} inbjudningar skapade (utan e-post).`
        }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Admin: Send agreement email to selected partners
    if (action === "send-agreement" && req.method === "POST") {
      const body = await req.json();
      const { partners: partnerList, deadline, start_date, subject: customSubject, email_body: customBody, cc } = body;

      if (!partnerList || !Array.isArray(partnerList) || partnerList.length === 0) {
        return new Response(
          JSON.stringify({ error: "Partnerlista krävs" }),
          { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }

      const resendApiKey = Deno.env.get("RESEND_API_KEY");
      if (!resendApiKey) {
        return new Response(
          JSON.stringify({ error: "RESEND_API_KEY ej konfigurerad" }),
          { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }

      const resend = new Resend(resendApiKey);
      let pdfUrl = `${supabaseUrl}/storage/v1/object/public/partner-documents/public/D365_Partner_Agreement_2026.pdf`;
      try {
        const { data: agrSetting } = await supabase
          .from("site_settings").select("value")
          .eq("key", "partner_agreement_page_config").maybeSingle();
        if (agrSetting?.value) {
          const parsed = JSON.parse(agrSetting.value);
          if (parsed?.pdfUrl && typeof parsed.pdfUrl === "string" && parsed.pdfUrl.trim()) {
            pdfUrl = parsed.pdfUrl.trim();
          }
        }
      } catch (_e) { /* keep fallback */ }

      const deadlineStr = deadline || "2026-04-30";
      const startDateStr = start_date || "2026-05-01";
      const emailSubject = customSubject || "Fortsätt vara synliga på d365.se från 1 maj";

      // Use custom body from request, or fetch from site_settings, or use default
      let emailBody = "";
      if (customBody) {
        emailBody = customBody;
      } else {
        const { data: setting } = await supabase
          .from("site_settings")
          .select("value")
          .eq("key", "agreement_email_body")
          .single();
        emailBody = setting?.value || "Hej,\n\nVi vill gärna att ni fortsätter som partner på d365.se.\n\n{{PDF_LINK}}\n\nVänliga hälsningar\nThomas Laine & Michael Uhman";
      }

      // Build CC list
      const ccRequested = parseCc(cc);
      if (!ccRequested) {
        return new Response(
          JSON.stringify({ error: "Kopiemottagarna är ogiltiga. Ange högst fem giltiga e-postadresser." }),
          { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }

      let sent = 0;
      let failed = 0;
      const errors: string[] = [];

      for (const partner of partnerList) {
        try {
          const bound = await boundPartnerRecipient(supabase, partner?.id, partner?.email);
          if (!bound) {
            errors.push(`${String(partner?.name ?? "").slice(0, 100)}: Mottagaren måste ha partnerns egen e-postdomän`);
            failed++;
            continue;
          }
          const email = bound.email;
          // Copies only reach the site's own addresses or this partner's own domain.
          const { allowed: ccList, skipped: ccSkipped } = splitCc(ccRequested, await partnerCcDomains(supabase, partner?.id));
          if (ccSkipped.length) errors.push(`${bound.name}: kopia skickades inte till ${ccSkipped.join(", ")} (adressen tillhör varken d365.se eller partnern)`);
          partner.name = bound.name;

          // Replace placeholders (also normalize legacy Swedish literals)
          let bodyText = normalizeEmailPlaceholders(emailBody)
            .replace(/\{\{DEADLINE\}\}/g, deadlineStr)
            .replace(/\{\{START_DATE\}\}/g, startDateStr);


          // Resolve a unique profiling link for this partner (reuse existing invitation or create one)
          let invitationLink = PUBLIC_BASE_URL;
          if (/\{\{INVITATION_LINK\}\}/.test(bodyText)) {
            let inviteQuery = supabase.from("partner_invitations").select("token").eq("email", email).order("created_at", { ascending: false }).limit(1);
            if (partner.id) {
              inviteQuery = supabase.from("partner_invitations").select("token").eq("partner_id", partner.id).order("created_at", { ascending: false }).limit(1);
            }
            const { data: existingInv } = await inviteQuery;
            if (existingInv && existingInv.length > 0) {
              invitationLink = `${PUBLIC_BASE_URL}/partner-update/${existingInv[0].token}`;
            } else {
              const { data: newInv } = await supabase
                .from("partner_invitations")
                .insert({ email, partner_name: partner.name, partner_id: partner.id || null })
                .select().single();
              if (newInv) invitationLink = `${PUBLIC_BASE_URL}/partner-update/${newInv.token}`;
            }
          }

          const invitationButton = `<div style="text-align: center; margin: 30px 0;">
            <a href="${invitationLink}" style="display: inline-block; background-color: #2563eb; color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px;">Skapa/uppdatera er partnerprofil</a>
          </div>
          <p style="color: #6b7280; font-size: 14px;">Om knappen inte fungerar, kopiera länken:</p>
          <p style="color: #2563eb; font-size: 14px; word-break: break-all;">${invitationLink}</p>`;

          // Build PDF link button
          const pdfButton = `<div style="text-align: center; margin: 20px 0;">
            <a href="${pdfUrl}" style="display: inline-block; background-color: #1e40af; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 15px;">📄 Ladda ner partneravtal (PDF)</a>
          </div>`;

          // Convert plain text to HTML, handle both placeholders
          const htmlBody = bodyText
            .split("{{INVITATION_LINK}}")
            .map((segment: string) => {
              return segment
                .split("{{PDF_LINK}}")
                .map((part: string) => {
                  return part
                    .split("\n\n")
                    .map((paragraph: string) => {
                      const trimmed = paragraph.trim();
                      if (!trimmed) return "";
                      const withBr = trimmed.replace(/\n/g, "<br>");
                      const withLinks = withBr.replace(
                        /(https?:\/\/[^\s<,]+)/g,
                        '<a href="$1" style="color: #2563eb;">$1</a>'
                      );
                      const withEmails = withLinks.replace(
                        /([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g,
                        '<a href="mailto:$1" style="color: #2563eb;">$1</a>'
                      );
                      const withBold = withEmails.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
                      return `<p>${withBold}</p>`;
                    })
                    .filter(Boolean)
                    .join("\n");
                })
                .join(pdfButton);
            })
            .join(invitationButton);


          const fullHtml = `<!DOCTYPE html>
            <html>
            <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
            <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
              <div style="text-align: center; margin-bottom: 30px;">
                <h1 style="color: #1e40af; margin: 0;">D365.se</h1>
                <p style="color: #6b7280; margin: 5px 0 0 0;">Partneravtal</p>
              </div>
              ${htmlBody}
            </body>
            </html>`;

          const emailOptions: any = {
            from: "D365 Guiden <info@d365.se>",
            to: parseRecipients(email),
            subject: emailSubject,
            html: fullHtml,
          };
          if (ccList.length > 0) {
            emailOptions.cc = ccList;
          }

          await resend.emails.send(emailOptions);

          sent++;
          console.log("Agreement email sent for:", partner.name);
          await supabase.from("email_send_log").insert({
            recipient_email: email,
            template_name: "partner_agreement",
            subject: emailSubject,
            status: "sent",
            metadata: { partner_name: partner.name, deadline: deadlineStr, start_date: startDateStr, cc: ccList },
          });

          // Update partner activation_date if provided
          if (partner.id && startDateStr) {
            await supabase
              .from("partners")
              .update({ activation_date: startDateStr })
              .eq("id", partner.id);
          }
        } catch (sendErr: any) {
          failed++;
          errors.push(`${partner.name} (${partner.email}): ${sendErr.message}`);
          console.error("Agreement send error:", sendErr);
          await supabase.from("email_send_log").insert({
            recipient_email: partner.email,
            template_name: "partner_agreement",
            subject: emailSubject,
            status: "failed",
            error_message: sendErr.message,
            metadata: { partner_name: partner.name },
          });
        }
      }

      return new Response(
        JSON.stringify({
          success: true,
          sent,
          failed,
          total: partnerList.length,
          errors: errors.length > 0 ? errors : undefined,
          message: `Partneravtal skickat till ${sent} av ${partnerList.length} partners.${failed > 0 ? ` ${failed} misslyckades.` : ''}`,
        }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Admin: Send sales pitch email to prospective partners
    // Admin: Send prospect agreement email (non-published partners with invitations)
    if (action === "send-prospect-agreement" && req.method === "POST") {
      const body = await req.json();
      const { partners: partnerList, subject: customSubject, email_body: customBody, cc } = body;

      if (!partnerList || !Array.isArray(partnerList) || partnerList.length === 0) {
        return new Response(
          JSON.stringify({ error: "Partnerlista krävs" }),
          { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }

      const resendApiKey = Deno.env.get("RESEND_API_KEY");
      if (!resendApiKey) {
        return new Response(
          JSON.stringify({ error: "RESEND_API_KEY ej konfigurerad" }),
          { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }

      const resend = new Resend(resendApiKey);
      const baseUrl = PUBLIC_BASE_URL;
      let pdfUrl = `${supabaseUrl}/storage/v1/object/public/partner-documents/public/D365_Partner_Agreement_2026.pdf`;
      try {
        const { data: agrSetting } = await supabase
          .from("site_settings").select("value")
          .eq("key", "partner_agreement_page_config").maybeSingle();
        if (agrSetting?.value) {
          const parsed = JSON.parse(agrSetting.value);
          if (parsed?.pdfUrl && typeof parsed.pdfUrl === "string" && parsed.pdfUrl.trim()) {
            pdfUrl = parsed.pdfUrl.trim();
          }
        }
      } catch (_e) { /* keep fallback */ }

      const emailSubject = customSubject || "Bli synlig på d365.se – Sveriges köparsidiga guide till Dynamics 365";
      const emailBody = customBody || "Hej,\n\nVi vill gärna ha med er som partner på d365.se.\n\n{{INVITATION_LINK}}\n\n{{PDF_LINK}}\n\nVänliga hälsningar\nThomas Laine & Michael Uhman";
      const ccRequested = parseCc(cc);
      if (!ccRequested) {
        return new Response(
          JSON.stringify({ error: "Kopiemottagarna är ogiltiga. Ange högst fem giltiga e-postadresser." }),
          { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }

      let sent = 0;
      let failed = 0;
      const errors: string[] = [];

      for (const partner of partnerList) {
        try {
          const bound = await boundPartnerRecipient(supabase, partner?.id, partner?.email);
          if (!bound) {
            errors.push(`${String(partner?.name ?? "").slice(0, 100)}: Mottagaren måste ha partnerns egen e-postdomän`);
            failed++;
            continue;
          }
          const email = bound.email;
          // Copies only reach the site's own addresses or this partner's own domain.
          const { allowed: ccList, skipped: ccSkipped } = splitCc(ccRequested, await partnerCcDomains(supabase, partner?.id));
          if (ccSkipped.length) errors.push(`${bound.name}: kopia skickades inte till ${ccSkipped.join(", ")} (adressen tillhör varken d365.se eller partnern)`);
          partner.name = bound.name;

          // Find or create invitation for this partner
          let invitationLink = baseUrl;
          
          // Check for existing invitation
          let query = supabase.from("partner_invitations").select("token").eq("email", email).order("created_at", { ascending: false }).limit(1);
          if (partner.id) {
            query = supabase.from("partner_invitations").select("token").eq("partner_id", partner.id).order("created_at", { ascending: false }).limit(1);
          }
          const { data: existingInv } = await query;
          
          if (existingInv && existingInv.length > 0) {
            invitationLink = `${baseUrl}/partner-update/${existingInv[0].token}`;
          } else {
            // Create new invitation
            const { data: newInv } = await supabase
              .from("partner_invitations")
              .insert({
                email,
                partner_name: partner.name,
                partner_id: partner.id || null,
              })
              .select()
              .single();
            if (newInv) {
              invitationLink = `${baseUrl}/partner-update/${newInv.token}`;
            }
          }

          // Build invitation link button
          const invitationButton = `<div style="text-align: center; margin: 30px 0;">
            <a href="${invitationLink}" style="display: inline-block; background-color: #2563eb; color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px;">Skapa/uppdatera er partnerprofil</a>
          </div>
          <p style="color: #6b7280; font-size: 14px;">Om knappen inte fungerar, kopiera och klistra in denna länk:</p>
          <p style="color: #2563eb; font-size: 14px; word-break: break-all;">${invitationLink}</p>`;

          // Build PDF link button
          const pdfButton = `<div style="text-align: center; margin: 20px 0;">
            <a href="${pdfUrl}" style="display: inline-block; background-color: #1e40af; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 15px;">📄 Ladda ner partneravtal (PDF)</a>
          </div>`;

          // Convert plain text to HTML, handle both placeholders (normalize legacy literals)
          let bodyText = normalizeEmailPlaceholders(emailBody);
          

          
          const htmlBody = bodyText
            .split("{{INVITATION_LINK}}")
            .map((segment: string) => {
              return segment
                .split("{{PDF_LINK}}")
                .map((part: string) => {
                  return part
                    .split("\n\n")
                    .map((paragraph: string) => {
                      const trimmed = paragraph.trim();
                      if (!trimmed) return "";
                      const withBr = trimmed.replace(/\n/g, "<br>");
                      const withLinks = withBr.replace(/(https?:\/\/[^\s<,]+)/g, '<a href="$1" style="color: #2563eb;">$1</a>');
                      const withEmails = withLinks.replace(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g, '<a href="mailto:$1" style="color: #2563eb;">$1</a>');
                      const withBold = withEmails.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
                      return `<p>${withBold}</p>`;
                    })
                    .filter(Boolean)
                    .join("\n");
                })
                .join(pdfButton);
            })
            .join(invitationButton);

          const fullHtml = `<!DOCTYPE html>
            <html>
            <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
            <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
              <div style="text-align: center; margin-bottom: 30px;">
                <h1 style="color: #1e40af; margin: 0;">D365.se</h1>
                <p style="color: #6b7280; margin: 5px 0 0 0;">Partnerprofilering</p>
              </div>
              ${htmlBody}
            </body>
            </html>`;

          const emailOptions: any = {
            from: "D365 Guiden <info@d365.se>",
            to: parseRecipients(email),
            subject: emailSubject,
            html: fullHtml,
          };
          if (ccList.length > 0) {
            emailOptions.cc = ccList;
          }

          await resend.emails.send(emailOptions);

          sent++;
          console.log("Prospect agreement email sent for:", partner.name);
          await supabase.from("email_send_log").insert({
            recipient_email: email,
            template_name: "partner_prospect_agreement",
            subject: emailSubject,
            status: "sent",
            metadata: { partner_name: partner.name, cc: ccList },
          });
        } catch (sendErr: any) {
          failed++;
          errors.push(`${partner.name} (${partner.email}): ${sendErr.message}`);
          console.error("Prospect agreement send error:", sendErr);
          await supabase.from("email_send_log").insert({
            recipient_email: partner.email,
            template_name: "partner_prospect_agreement",
            subject: emailSubject,
            status: "failed",
            error_message: sendErr.message,
            metadata: { partner_name: partner.name },
          });
        }
      }

      return new Response(
        JSON.stringify({
          success: true,
          sent,
          failed,
          total: partnerList.length,
          errors: errors.length > 0 ? errors : undefined,
          message: `Prospektmail skickat till ${sent} av ${partnerList.length} partners.${failed > 0 ? ` ${failed} misslyckades.` : ''}`,
        }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Admin: Send cold pitch email to a single free-form recipient (no partner record needed)
    if (action === "send-cold-pitch" && req.method === "POST") {
      const body = await req.json();
      const { email, company_name, subject: customSubject, email_body: customBody, cc } = body;

      if (verification.role !== "admin") {
        return new Response(
          JSON.stringify({ error: "Endast admin får skicka fria utskick" }),
          { status: 403, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }
      const toList = parseRecipients(typeof email === "string" ? email : "");
      const rawCc: string[] = Array.isArray(cc) ? cc.map(String) : (typeof cc === "string" ? [cc] : []);
      const ccParsed = rawCc.flatMap((c) => parseRecipients(c));
      if (toList.length !== 1 || ccParsed.length > 3 || rawCc.join("").length > 500
          || (typeof customSubject === "string" && customSubject.length > 200)
          || (typeof customBody === "string" && customBody.length > 10000)) {
        return new Response(
          JSON.stringify({ error: "En mottagare, högst tre kopior och rimlig textlängd krävs" }),
          { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }
      const sinceDay = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      const { count: sentToday } = await supabase.from("email_send_log")
        .select("id", { count: "exact", head: true })
        .eq("template_name", "partner_cold_pitch").gte("created_at", sinceDay);
      if ((sentToday ?? 0) >= 30) {
        return new Response(
          JSON.stringify({ error: "Dagsgränsen för fria utskick är nådd" }),
          { status: 429, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }

      if (!email || typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return new Response(
          JSON.stringify({ error: "Giltig e-postadress krävs" }),
          { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }

      const resendApiKey = Deno.env.get("RESEND_API_KEY");
      if (!resendApiKey) {
        return new Response(
          JSON.stringify({ error: "RESEND_API_KEY ej konfigurerad" }),
          { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }

      const resend = new Resend(resendApiKey);
      const pdfUrl = `${supabaseUrl}/storage/v1/object/public/partner-documents/public/D365_Partner_Agreement_2026.pdf`;
      const emailSubject = customSubject || "d365.se växer – vill ni också finnas med?";
      const emailBody = customBody || "";
      const ccList: string[] = Array.isArray(cc) ? cc : (cc ? [cc] : []);

      try {
        const pdfButton = `<div style="text-align: center; margin: 20px 0;">
          <a href="${pdfUrl}" style="display: inline-block; background-color: #1e40af; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 15px;">📄 Ladda ner partneravtal (PDF)</a>
        </div>`;

        const htmlBody = normalizeEmailPlaceholders(emailBody)
          .split("{{PDF_LINK}}")
          .map((part: string) => {
            return part
              .split("\n\n")
              .map((paragraph: string) => {
                const trimmed = paragraph.trim();
                if (!trimmed) return "";
                return renderParagraph(trimmed);
              })
              .filter(Boolean)
              .join("\n");
          })
          .join(pdfButton);

        const fullHtml = `<!DOCTYPE html>
          <html>
          <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
          <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="text-align: center; margin-bottom: 30px;">
              <h1 style="color: #1e40af; margin: 0;">D365.se</h1>
              <p style="color: #6b7280; margin: 5px 0 0 0;">Partnerprofilering</p>
            </div>
            ${htmlBody}
          </body>
          </html>`;

        const emailOptions: any = {
          from: "D365 Guiden <info@d365.se>",
          to: toList,
          subject: emailSubject,
          html: fullHtml,
        };
        if (ccList.length > 0) emailOptions.cc = ccList;

        await resend.emails.send(emailOptions);

        await supabase.from("email_send_log").insert({
          recipient_email: email,
          template_name: "partner_cold_pitch",
          subject: emailSubject,
          status: "sent",
          metadata: { company_name: company_name || null, cc: ccList },
        });

        return new Response(
          JSON.stringify({ success: true, message: `Införsäljningsmail skickat till ${email}.` }),
          { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      } catch (sendErr: any) {
        console.error("Cold pitch send error:", sendErr);
        await supabase.from("email_send_log").insert({
          recipient_email: email,
          template_name: "partner_cold_pitch",
          subject: emailSubject,
          status: "failed",
          error_message: sendErr.message,
          metadata: { company_name: company_name || null },
        });
        return new Response(
          JSON.stringify({ error: sendErr.message || "Kunde inte skicka mail" }),
          { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }
    }

    // Admin: Send "profile refresh" email – creates a fresh 90-day invitation per
    // partner and sends an editable email with subject/body overrides.
    if (action === "send-profile-refresh" && req.method === "POST") {
      const body = await req.json();
      const { partners: partnerList, subject: overrideSubject, body: overrideBody } = body;

      if (!partnerList || !Array.isArray(partnerList) || partnerList.length === 0) {
        return new Response(
          JSON.stringify({ error: "Partnerlista krävs" }),
          { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }

      const resendApiKey = Deno.env.get("RESEND_API_KEY");
      if (!resendApiKey) {
        return new Response(
          JSON.stringify({ error: "RESEND_API_KEY ej konfigurerad" }),
          { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }

      const resend = new Resend(resendApiKey);
      const baseUrl = PUBLIC_BASE_URL;

      // Resolve template body (override > saved > default)
      let emailBody = "";
      if (typeof overrideBody === "string" && overrideBody.trim().length > 0) {
        emailBody = overrideBody;
      } else {
        const { data: bodySetting } = await supabase
          .from("site_settings")
          .select("value")
          .eq("key", "profile_refresh_email_body")
          .single();
        emailBody = bodySetting?.value || "";
      }

      // Resolve subject (override > saved > default)
      let emailSubject = "";
      if (typeof overrideSubject === "string" && overrideSubject.trim().length > 0) {
        emailSubject = overrideSubject;
      } else {
        const { data: subjectSetting } = await supabase
          .from("site_settings")
          .select("value")
          .eq("key", "profile_refresh_email_subject")
          .single();
        emailSubject = subjectSetting?.value || "VIKTIGT! Uppdatera er partnerprofil på d365.se";
      }

      const farFuture = new Date("2099-12-31T23:59:59.000Z").toISOString();

      let sent = 0;
      let failed = 0;
      const errors: string[] = [];

      for (const partner of partnerList) {
        try {
          const bound = await boundPartnerRecipient(supabase, partner?.id, partner?.email);
          if (!bound) {
            errors.push(`${String(partner?.name ?? "").slice(0, 100)}: Mottagaren måste ha partnerns egen e-postdomän`);
            failed++;
            continue;
          }
          const email = bound.email;
          partner.name = bound.name;

          // Create a fresh invitation valid indefinitely (tills vidare)
          const { data: invitation, error: invErr } = await supabase
            .from("partner_invitations")
            .insert({
              email,
              partner_name: partner.name,
              partner_id: partner.id || null,
              status: "approved",
              expires_at: farFuture,
            })
            .select()
            .single();

          if (invErr || !invitation) {
            throw new Error(invErr?.message || "Kunde inte skapa profileringslänk");
          }

          const invitationLink = `${baseUrl}/partner-update/${invitation.token}`;
          const contactName = partner.contact_name || partner.name || "";

          const personalizedBody = normalizeEmailPlaceholders(emailBody)
            .replace(/\{\{NAME\}\}/g, contactName)
            .replace(/\[PROFILERINGSLÄNK\]/g, "{{INVITATION_LINK}}");
          const personalizedSubject = emailSubject.replace(/\{\{NAME\}\}/g, contactName);

          const invitationButton = `<div style="text-align: center; margin: 30px 0;">
            <a href="${invitationLink}" style="display: inline-block; background-color: #2563eb; color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px;">Uppdatera er partnerprofil</a>
          </div>
          <p style="color: #6b7280; font-size: 14px;">Om knappen inte fungerar, kopiera och klistra in denna länk i din webbläsare:</p>
          <p style="color: #2563eb; font-size: 14px; word-break: break-all;">${invitationLink}</p>
          <p style="color: #9ca3af; font-size: 12px; margin-top: 8px;">Länken är giltig hela 2026.</p>`;

          const htmlBody = personalizedBody
            .split("{{INVITATION_LINK}}")
            .map((part: string) => {
              return part
                .split("\n\n")
                .map((paragraph: string) => {
                  const trimmed = paragraph.trim();
                  if (!trimmed) return "";
                  // Body and {{NAME}} are plain text; escape before adding our own markup.
                  const withBr = escapeEmailText(trimmed).replace(/\n/g, "<br>");
                  const withLinks = withBr.replace(/(https?:\/\/[^\s<,]+)/g, '<a href="$1" style="color: #2563eb;">$1</a>');
                  const withEmails = withLinks.replace(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g, '<a href="mailto:$1" style="color: #2563eb;">$1</a>');
                  return `<p>${withEmails}</p>`;
                })
                .filter(Boolean)
                .join("\n");
            })
            .join(invitationButton);

          const fullHtml = `<!DOCTYPE html>
            <html>
            <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
            <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
              <div style="text-align: center; margin-bottom: 30px;">
                <h1 style="color: #1e40af; margin: 0;">D365.se</h1>
              </div>
              ${htmlBody}
            </body>
            </html>`;

          await resend.emails.send({
            from: "Thomas Laine <info@d365.se>",
            to: parseRecipients(email),
            replyTo: "thomas.laine@dynamicfactory.se",
            bcc: ["thomas.laine@dynamicfactory.se"],
            subject: personalizedSubject,
            html: fullHtml,
          });

          sent++;
          console.log("Profile refresh email sent for:", partner.name);
          await supabase.from("email_send_log").insert({
            recipient_email: email,
            template_name: "partner_profile_refresh",
            subject: personalizedSubject,
            status: "sent",
            metadata: { partner_name: partner.name, invitation_token: invitation.token, expires_at: farFuture },
          });
        } catch (sendErr: any) {
          failed++;
          errors.push(`${partner.name} (${partner.email}): ${sendErr.message}`);
          console.error("Profile refresh send error:", sendErr);
          await supabase.from("email_send_log").insert({
            recipient_email: partner.email,
            template_name: "partner_profile_refresh",
            subject: emailSubject,
            status: "failed",
            error_message: sendErr.message,
            metadata: { partner_name: partner.name },
          });
        }
      }

      return new Response(
        JSON.stringify({
          success: true,
          sent,
          failed,
          total: partnerList.length,
          errors: errors.length > 0 ? errors : undefined,
          message: `Profileringslänkmail skickat till ${sent} av ${partnerList.length} partners.${failed > 0 ? ` ${failed} misslyckades.` : ''}`,
        }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    if (action === "send-sales-pitch" && req.method === "POST") {
      const body = await req.json();
      // Only admins may send sales pitches; caller-supplied HTML fragments are never trusted.
      if (verification.role !== "admin") {
        return new Response(
          JSON.stringify({ error: "Endast admin kan skicka säljmejl" }),
          { status: 403, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }
      const { partners: partnerList, subject: overrideSubject, body: overrideBody } = body;
      const previewSuffixHtml: string | undefined = undefined;
      const siteStatsHtml: unknown = undefined;
      const snitcherCompaniesHtml: unknown = undefined;
      if ((overrideSubject !== undefined && (typeof overrideSubject !== "string" || overrideSubject.length > 200)) ||
          (overrideBody !== undefined && (typeof overrideBody !== "string" || overrideBody.length > 10000))) {
        return new Response(
          JSON.stringify({ error: "Ämne eller meddelande är för långt" }),
          { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }

      if (!partnerList || !Array.isArray(partnerList) || partnerList.length === 0 || partnerList.length > 300) {
        return new Response(
          JSON.stringify({ error: "Partnerlista krävs" }),
          { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }

      const resendApiKey = Deno.env.get("RESEND_API_KEY");
      if (!resendApiKey) {
        return new Response(
          JSON.stringify({ error: "RESEND_API_KEY ej konfigurerad" }),
          { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }

      const resend = new Resend(resendApiKey);
      const baseUrl = PUBLIC_BASE_URL;
      const clientSiteStatsValid = typeof siteStatsHtml === "string" && siteStatsHtml.includes("sajtstatistik-snip.png");
      const clientSnitcherValid = typeof snitcherCompaniesHtml === "string" && snitcherCompaniesHtml.includes("snitcher-snip.png");
      const resolvedSiteStatsHtml = clientSiteStatsValid ? siteStatsHtml : salesPitchSiteStatsHtml();
      const resolvedSnitcherCompaniesHtml = clientSnitcherValid ? snitcherCompaniesHtml : salesPitchSnitcherHtml();
      const siteStatsSource = clientSiteStatsValid ? "client" : "server-fallback";
      const snitcherSource = clientSnitcherValid ? "client" : "server-fallback";
      const extractImgSrc = (html: string): string | null => {
        const m = html.match(/<img[^>]+src="([^"]+)"/i);
        return m ? m[1] : null;
      };
      const siteStatsImgUrl = extractImgSrc(resolvedSiteStatsHtml);
      const snitcherImgUrl = extractImgSrc(resolvedSnitcherCompaniesHtml);


      // Resolve template body (override > saved > default)
      let emailBody = "";
      if (typeof overrideBody === "string" && overrideBody.trim().length > 0) {
        emailBody = overrideBody;
      } else {
        const { data: bodySetting } = await supabase
          .from("site_settings")
          .select("value")
          .eq("key", "sales_pitch_email_body")
          .single();
        emailBody = bodySetting?.value || `Hej {{NAME}},

Jag vill presentera d365.se – en köparsidig köpguide för företag som utvärderar Microsoft Dynamics 365.

{{INVITATION_LINK}}

Med vänlig hälsning,

Thomas Laine & Michael Uhman
d365.se`;
      }

      // Resolve subject (override > saved > default)
      let emailSubject = "";
      if (typeof overrideSubject === "string" && overrideSubject.trim().length > 0) {
        emailSubject = overrideSubject;
      } else {
        const { data: subjectSetting } = await supabase
          .from("site_settings")
          .select("value")
          .eq("key", "sales_pitch_email_subject")
          .single();
        emailSubject = subjectSetting?.value || "Prova d365.se kostnadsfritt – kvalificerade D365-leads direkt till er";
      }

      // Resolve agreement PDF url (from site_settings > partner_agreement_page_config)
      let agreementPdfUrl = `${supabaseUrl}/storage/v1/object/public/partner-documents/public/D365_Partner_Agreement_2026.pdf`;
      try {
        const { data: agrSetting } = await supabase
          .from("site_settings")
          .select("value")
          .eq("key", "partner_agreement_page_config")
          .maybeSingle();
        if (agrSetting?.value) {
          const parsed = JSON.parse(agrSetting.value);
          if (parsed?.pdfUrl && typeof parsed.pdfUrl === "string" && parsed.pdfUrl.trim()) {
            agreementPdfUrl = parsed.pdfUrl.trim();
          }
        }
      } catch (_e) { /* keep fallback */ }

      let sent = 0;
      let failed = 0;
      const errors: string[] = [];



      for (const partner of partnerList) {
        try {
          const bound = await boundPartnerRecipient(supabase, partner?.id, partner?.email);
          if (!bound) {
            errors.push(`${String(partner?.name ?? "").slice(0, 100)}: Mottagaren måste ha partnerns egen e-postdomän`);
            failed++;
            continue;
          }
          const email = bound.email;
          partner.name = bound.name;

          // Create invitation for this partner
          if (partner.id) {
            await supabase
              .from("partner_invitations")
              .delete()
              .eq("partner_id", partner.id)
              .eq("status", "pending");
          }

          const { data: invitation } = await supabase
            .from("partner_invitations")
            .insert({
              email,
              partner_name: partner.name,
              partner_id: partner.id || null,
            })
            .select()
            .single();

          const invitationLink = invitation 
            ? `${baseUrl}/partner-update/${invitation.token}`
            : `${baseUrl}`;

          const contactName = partner.contact_name || partner.name;

          const personalizedBody = normalizeEmailPlaceholders(emailBody).replace(/\{\{NAME\}\}/g, contactName);
          const personalizedSubject = emailSubject.replace(/\{\{NAME\}\}/g, contactName);

          const invitationButton = `<div style="text-align: center; margin: 30px 0;">
            <a href="${invitationLink}" style="display: inline-block; background-color: #2563eb; color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px;">Skapa er partnerprofil</a>
          </div>
          <p style="color: #6b7280; font-size: 14px;">Om knappen inte fungerar, kopiera och klistra in denna länk i din webbläsare:</p>
          <p style="color: #2563eb; font-size: 14px; word-break: break-all;">${invitationLink}</p>`;

          const pdfButton = `<div style="text-align: center; margin: 20px 0;">
            <a href="${agreementPdfUrl}" style="display: inline-block; background-color: #1e40af; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 15px;">📄 Ladda ner partneravtal (PDF)</a>
          </div>`;

          let htmlBody = personalizedBody
            .split("{{INVITATION_LINK}}")
            .map((segment: string) => {
              return segment
                .split("{{PDF_LINK}}")
                .map((part: string) => {
                  return part
                    .split("\n\n")
                    .map((paragraph: string) => {
                      const trimmed = paragraph.trim();
                      if (!trimmed) return "";
                      return renderParagraph(trimmed);
                    })
                    .filter(Boolean)
                    .join("\n");
                })
                .join(pdfButton);
            })
            .join(invitationButton);


          // Inject inline block placeholders (replace the rendered <p>{{...}}</p>)
          const hasSiteStatsPlaceholder = /\{\{SITE_STATS\}\}/.test(personalizedBody);
          const hasSnitcherPlaceholder = /\{\{SNITCHER_COMPANIES\}\}/.test(personalizedBody);
          htmlBody = htmlBody
            .replace(/<p>\s*\{\{SITE_STATS\}\}\s*<\/p>/g, resolvedSiteStatsHtml)
            .replace(/\{\{SITE_STATS\}\}/g, resolvedSiteStatsHtml)
            .replace(/<p>\s*\{\{SNITCHER_COMPANIES\}\}\s*<\/p>/g, resolvedSnitcherCompaniesHtml)
            .replace(/\{\{SNITCHER_COMPANIES\}\}/g, resolvedSnitcherCompaniesHtml);

          // Fallback: if no inline placeholders, keep legacy behaviour (append at the end)
          const suffix = (!hasSiteStatsPlaceholder && !hasSnitcherPlaceholder)
            ? (previewSuffixHtml || `${resolvedSiteStatsHtml}${resolvedSnitcherCompaniesHtml}`)
            : "";

          const fullHtml = `<!DOCTYPE html>
            <html>
            <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
            <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
              <div style="text-align: center; margin-bottom: 30px;">
                <h1 style="color: #1e40af; margin: 0;">D365.se</h1>
              </div>
              ${htmlBody}
              ${suffix}
            </body>
            </html>`;

          await resend.emails.send({
            from: "D365 Guiden <info@d365.se>",
            to: parseRecipients(email),
            bcc: ["thomas.laine@dynamicfactory.se"],
            subject: personalizedSubject,
            html: fullHtml,
          });

          sent++;
          console.log("Sales pitch email sent for:", partner.name);
          await supabase.from("email_send_log").insert({
            recipient_email: email,
            template_name: "partner_sales_pitch",
            subject: personalizedSubject,
            status: "sent",
            metadata: {
              partner_name: partner.name,
              partner_id: partner.id || null,
              site_stats: {
                source: siteStatsSource,
                placeholder_in_body: hasSiteStatsPlaceholder,
                img_url: siteStatsImgUrl,
              },
              snitcher_companies: {
                source: snitcherSource,
                placeholder_in_body: hasSnitcherPlaceholder,
                img_url: snitcherImgUrl,
              },
              suffix_appended: !hasSiteStatsPlaceholder && !hasSnitcherPlaceholder,
            },
          });
        } catch (sendErr: any) {
          failed++;
          errors.push(`${partner.name} (${partner.email}): ${sendErr.message}`);
          console.error("Sales pitch send error:", sendErr);
          await supabase.from("email_send_log").insert({
            recipient_email: partner.email,
            template_name: "partner_sales_pitch",
            subject: emailSubject,
            status: "failed",
            error_message: sendErr.message,
            metadata: {
              partner_name: partner.name,
              partner_id: partner.id || null,
              site_stats: { source: siteStatsSource, img_url: siteStatsImgUrl },
              snitcher_companies: { source: snitcherSource, img_url: snitcherImgUrl },
            },
          });
        }
      }

      return new Response(
        JSON.stringify({
          success: true,
          sent,
          failed,
          total: partnerList.length,
          errors: errors.length > 0 ? errors : undefined,
          message: `Införsäljningsmail skickat till ${sent} av ${partnerList.length} partners.${failed > 0 ? ` ${failed} misslyckades.` : ''}`,
        }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    if (action === "send-custom-email" && req.method === "POST") {
      const body = await req.json();
      const { partners: partnerList, subject: emailSubject, body: emailBody } = body;

      if (!partnerList || !Array.isArray(partnerList) || partnerList.length === 0) {
        return new Response(
          JSON.stringify({ error: "Partnerlista krävs" }),
          { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }
      if (!emailSubject || typeof emailSubject !== "string" || !emailSubject.trim()) {
        return new Response(
          JSON.stringify({ error: "Ämne krävs" }),
          { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }
      if (!emailBody || typeof emailBody !== "string" || !emailBody.trim()) {
        return new Response(
          JSON.stringify({ error: "Meddelandetext krävs" }),
          { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }

      const resendApiKey = Deno.env.get("RESEND_API_KEY");
      if (!resendApiKey) {
        return new Response(
          JSON.stringify({ error: "RESEND_API_KEY ej konfigurerad" }),
          { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }

      const resend = new Resend(resendApiKey);

      let sent = 0;
      let failed = 0;
      const errors: string[] = [];

      for (const partner of partnerList) {
        try {
          const bound = await boundPartnerRecipient(supabase, partner?.id, partner?.email);
          if (!bound) {
            errors.push(`${String(partner?.name ?? "").slice(0, 100)}: Mottagaren måste ha partnerns egen e-postdomän`);
            failed++;
            continue;
          }
          const email = bound.email;
          partner.name = bound.name;

          const contactName = partner.contact_name || partner.name || "";
          const personalizedSubject = emailSubject
            .replace(/\{\{NAME\}\}/g, contactName)
            .replace(/\{\{PARTNER_NAME\}\}/g, partner.name || "");
          const personalizedBody = emailBody
            .replace(/\{\{NAME\}\}/g, contactName)
            .replace(/\{\{PARTNER_NAME\}\}/g, partner.name || "");

          const htmlBody = personalizedBody
            .split("\n\n")
            .map((paragraph: string) => {
              const trimmed = paragraph.trim();
              if (!trimmed) return "";
              return renderParagraph(trimmed);
            })
            .filter(Boolean)
            .join("\n");

          const fullHtml = `<!DOCTYPE html>
            <html>
            <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
            <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
              <div style="text-align: center; margin-bottom: 30px;">
                <h1 style="color: #1e40af; margin: 0;">D365.se</h1>
              </div>
              ${htmlBody}
            </body>
            </html>`;

          await resend.emails.send({
            from: "Thomas Laine <info@d365.se>",
            to: parseRecipients(email),
            replyTo: "thomas.laine@dynamicfactory.se",
            bcc: ["thomas.laine@dynamicfactory.se"],
            subject: personalizedSubject,
            html: fullHtml,
          });

          sent++;
          await supabase.from("email_send_log").insert({
            recipient_email: email,
            template_name: "partner_custom_email",
            subject: personalizedSubject,
            status: "sent",
            metadata: { partner_name: partner.name, partner_id: partner.id || null },
          });
        } catch (sendErr: any) {
          failed++;
          errors.push(`${partner.name} (${partner.email}): ${sendErr.message}`);
          await supabase.from("email_send_log").insert({
            recipient_email: partner.email,
            template_name: "partner_custom_email",
            subject: emailSubject,
            status: "failed",
            error_message: sendErr.message,
            metadata: { partner_name: partner.name, partner_id: partner.id || null },
          });
        }
      }

      return new Response(
        JSON.stringify({
          success: true,
          sent,
          failed,
          total: partnerList.length,
          errors: errors.length > 0 ? errors : undefined,
          message: `Meddelande skickat till ${sent} av ${partnerList.length} partners.${failed > 0 ? ` ${failed} misslyckades.` : ''}`,
        }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    return new Response(
      JSON.stringify({ error: "Ogiltig åtgärd" }),
      { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );

  } catch (error) {
    console.error("Error in partner-invitations:", error);
    return new Response(
      JSON.stringify({ error: "Ett fel uppstod" }),
      { status: 500, headers: { "Content-Type": "application/json", ...getCorsHeaders(req) } }
    );
  }
});

// Partners får aldrig sätta egna rankningsvärden via profileringslänken.
function stripRankingFields(input: unknown): Record<string, unknown> {
  if (!input || typeof input !== "object" || Array.isArray(input)) return {};
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input as Record<string, unknown>)) {
    if (key === "ranking" || key === "rank" || key === "priority") continue;
    if (value && typeof value === "object" && !Array.isArray(value)) {
      const inner: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
        if (k === "ranking" || k === "rank" || k === "priority") continue;
        inner[k] = v;
      }
      out[key] = inner;
    } else out[key] = value;
  }
  return out;
}

function escH(v: unknown): string {
  return String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
