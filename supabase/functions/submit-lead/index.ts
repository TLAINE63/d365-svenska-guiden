import { publicPartnerTargets } from "../_shared/publicPartnerTargets.ts";
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { cleanToolContext, formContextFields } from "../_shared/formContext.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { Resend } from "../_shared/branded-resend.ts";
import { isFreeEmailDomain, FREE_EMAIL_ERROR_SV } from "../_shared/freeEmailDomains.ts";
import { createLeadEnrichToken } from "../_shared/lead-enrich-token.ts";

// Get allowed origins for CORS
function isAllowedOrigin(origin: string): boolean {
  if (!origin) return false;
  
  // Allow localhost for development
  if (origin.startsWith("http://localhost:")) return true;
  
  // Allow all Lovable domains (production and preview)
  if (origin.endsWith(".lovable.app")) return true;
  if (origin.endsWith(".lovableproject.com")) return true;
  
  // Allow custom domain d365.se
  if (origin === "https://d365.se" || origin === "https://www.d365.se") return true;
  
  return false;
}

function getCorsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("origin") || "";
  const allowedOrigin = isAllowedOrigin(origin) ? origin : "https://d365-svenska-guiden.lovable.app";
  
  return {
    "Access-Control-Allow-Origin": allowedOrigin,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Credentials": "true",
  };
}

// Simple rate limiting
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();
const RATE_LIMIT = 5;
const RATE_LIMIT_WINDOW = 5 * 60 * 1000; // 5 minutes

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const record = rateLimitMap.get(ip);
  
  if (!record || now > record.resetTime) {
    rateLimitMap.set(ip, { count: 1, resetTime: now + RATE_LIMIT_WINDOW });
    return false;
  }
  
  if (record.count >= RATE_LIMIT) {
    return true;
  }
  
  record.count++;
  return false;
}

// Sanitize input to prevent XSS
function sanitizeInput(input: string | undefined): string {
  if (!input) return "";
  return input
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;")
    .trim();
}

// Validate email format
function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email) && email.length <= 255;
}

interface LeadRequest {
  company_name: string;
  contact_name: string;
  email: string;
  phone?: string;
  company_size?: string;
  industry?: string;
  selected_product?: string;
  source_page?: string;
  source_type?: string;
  message?: string;
  assigned_partners?: string[];
  attribution_news_id?: string;
  attribution_source?: string;
  role?: string;
  session_pages?: string[];
  landing_page?: string;
  consent_text_version?: string;
  consent_partner_share?: boolean;
  consent_contact?: boolean;
  submission_id?: string;
  _hp?: string; // Honeypot field
  pdfBase64?: string; // PDF attachment for lead magnet
  pdfFilename?: string;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;


type SanitizedLead = {
  company_name: string; contact_name: string; email: string; phone: string; company_size: string;
  industry: string; selected_product: string; source_page: string; source_type: string; message: string;
  assigned_partners: string[];
};

function isPartnerBound(d: { assigned_partners: string[]; source_type: string }): boolean {
  return d.assigned_partners.length > 0 &&
    (d.source_type.startsWith("partner_") || d.source_type === "compare_partners_intro");
}

/** Skickar förfrågan till partnerna. Anropas bara efter att köparen bekräftat sin e-postadress. */
// deno-lint-ignore no-explicit-any
async function routeToPartners(supabase: any, resend: any, sanitizedData: SanitizedLead): Promise<number> {
      // --- Partner routing: send directly to the partner's contact person ---
      const ADMIN_EMAILS = ["thomas.laine@dynamicfactory.se"];
      const isPartnerRequest = true;
      let partnerEmailSentCount = 0;
      const notifiedPartnerNames: string[] = [];
      const RESPONSE_DAYS = 3;

      const productToKeys = (p: string): string[] => {
        const v = (p || "").toLowerCase();
        if (v.includes("business central")) return ["bc"];
        if (v.includes("finance") || v.includes("supply")) return ["fsc"];
        if (v.includes("crm") || v.includes("customer engagement")) return ["sales", "service", "crm"];
        if (v.includes("sales") || v.includes("marketing") || v.includes("customer insights")) return ["sales", "crm"];
        if (v.includes("service") || v.includes("contact center") || v.includes("field")) return ["service", "crm"];
        return [];
      };

      const requestLabel = (() => {
        switch (sanitizedData.source_type) {
          case "partner_contact_request": return "Kontaktförfrågan";
          case "partner_demo_request": return "Demo-/genomgångsförfrågan";
          case "partner_quote_request": return "Prisindikationsförfrågan";
          case "partner_multi_quote_request": return "Prisindikationsförfrågan";
          case "compare_partners_intro": return "Jämförelseförfrågan";
          default: return "Förfrågan";
        }
      })();

      if (isPartnerRequest) {
        try {
          const { data: partnerRows } = await supabase
            .from("partners")
            .select("slug, name, email, contactPerson, product_filters")
            .eq("is_featured", true)
            .in("slug", sanitizedData.assigned_partners.slice(0, 3));

          for (const p of partnerRows || []) {
            const keys = productToKeys(sanitizedData.selected_product);
            const pf = (p as any).product_filters || {};
            const productContact = keys
              .map((k) => pf[k])
              .find((c: any) => c && (c.contactEmail || c.contactName)) || null;

            const toName = (productContact?.contactName || (p as any).contactPerson || "").toString().trim();
            const toEmail = (productContact?.contactEmail || (p as any).email || "").toString().trim();

            if (!toEmail || !isValidEmail(toEmail)) {
              console.warn(`No valid partner email for ${p.slug}, falling back to admin only`);
              continue;
            }

            const toHeader = toName ? `${toName} <${toEmail}>` : toEmail;
            const subject = `${requestLabel} från d365.se: ${sanitizedData.company_name}${sanitizedData.selected_product ? ` – ${sanitizedData.selected_product}` : ""}`;

            const emailPayload = {
              from: "d365.se <info@d365.se>",
              to: [toHeader],
              cc: ADMIN_EMAILS,
              reply_to: sanitizedData.email,
              subject,
            };

            const sendResult = await resend.emails.send({
              ...emailPayload,
              html: `
                <div style="font-family: Arial, sans-serif; max-width: 640px; margin: 0 auto; color:#111827;">
                  <div style="background: linear-gradient(135deg, #D64A1F, #B23A17); padding: 20px; border-radius: 8px 8px 0 0;">
                    <h2 style="color: white; margin: 0; font-size: 20px;">Ny ${requestLabel.toLowerCase()} via d365.se</h2>
                  </div>
                  <div style="background:#ffffff; padding: 24px; border: 1px solid #e5e7eb; border-top:none;">
                    <p style="margin:0 0 16px 0;">Hej${toName ? ` ${sanitizeInput(toName.split(" ")[0])}` : ""},</p>
                    <p style="margin:0 0 16px 0;">
                      En besökare på <a href="https://www.d365.se" style="color:#D64A1F;">d365.se</a> har skickat en ${requestLabel.toLowerCase()} till <strong>${sanitizeInput(String(p.name ?? ""))}</strong>${sanitizedData.selected_product ? ` gällande <strong>${sanitizedData.selected_product}</strong>` : ""}.
                      d365.se är kopierad (CC/BCC) på detta mejl för uppföljning och dialogen kring förfrågan.
                      Svara direkt till kunden genom att klicka på "Svara" – då går mejlet till ${sanitizedData.email}.
                    </p>

                    <h3 style="color:#111827; border-bottom: 2px solid #D64A1F; padding-bottom: 6px; margin-top:24px; font-size:15px;">Kontaktuppgifter</h3>
                    <table style="width:100%; border-collapse:collapse; font-size:14px;">
                      <tr><td style="padding:6px 0; color:#6b7280; width:140px;">Företag:</td><td style="padding:6px 0;"><strong>${sanitizedData.company_name}</strong></td></tr>
                      <tr><td style="padding:6px 0; color:#6b7280;">Kontaktperson:</td><td style="padding:6px 0;">${sanitizedData.contact_name}</td></tr>
                      <tr><td style="padding:6px 0; color:#6b7280;">E-post:</td><td style="padding:6px 0;"><a href="mailto:${sanitizedData.email}" style="color:#D64A1F;">${sanitizedData.email}</a></td></tr>
                      <tr><td style="padding:6px 0; color:#6b7280;">Telefon:</td><td style="padding:6px 0;">${sanitizedData.phone || "—"}</td></tr>
                      ${sanitizedData.industry ? `<tr><td style="padding:6px 0; color:#6b7280;">Bransch:</td><td style="padding:6px 0;">${sanitizedData.industry}</td></tr>` : ""}
                      ${sanitizedData.selected_product ? `<tr><td style="padding:6px 0; color:#6b7280;">Produkt:</td><td style="padding:6px 0;">${sanitizedData.selected_product}</td></tr>` : ""}
                    </table>

                    ${sanitizedData.message ? `
                      <h3 style="color:#111827; border-bottom: 2px solid #D64A1F; padding-bottom: 6px; margin-top:24px; font-size:15px;">Meddelande</h3>
                      <div style="background:#faf8f6; border:1px solid #e7c5b7; padding:12px; border-radius:6px; white-space:pre-wrap; font-size:14px;">${sanitizedData.message}</div>
                    ` : ""}

                    <p style="margin-top:24px; font-size:12px; color:#6b7280;">
                      Källa: ${sanitizedData.source_page || "—"}<br>
                      Denna förfrågan är även loggad hos d365.se för uppföljning.
                    </p>
                  </div>
                </div>
              `,
            });
            partnerEmailSentCount++;
            notifiedPartnerNames.push(sanitizeInput(String((p as any).name || p.slug)));

            const providerMessageId = (sendResult as any)?.data?.id || null;
            const logMetadata = {
              source_type: sanitizedData.source_type,
              request_label: requestLabel,
              partner_slug: p.slug,
              partner_name: (p as any).name,
              selected_product: sanitizedData.selected_product || null,
              industry: sanitizedData.industry || null,
              source_page: sanitizedData.source_page || null,
              visitor_email: sanitizedData.email,
              visitor_company: sanitizedData.company_name,
              email_fields: {
                from: emailPayload.from,
                to: emailPayload.to,
                cc: emailPayload.cc,
                reply_to: emailPayload.reply_to,
              },
            };

            console.log(
              "[partner-request-email]",
              JSON.stringify({
                source_type: sanitizedData.source_type,
                partner_slug: p.slug,
                has_recipient: Boolean(toEmail),
                cc_count: ADMIN_EMAILS.length,
                // Visitor email is personal data and is never written to logs.
                has_reply_to: Boolean(sanitizedData.email),
                provider_message_id: providerMessageId,
              }),
            );

            try {
              await supabase.from("email_send_log").insert({
                message_id: providerMessageId || `partner-${p.slug}-${Date.now()}`,
                recipient_email: toEmail,
                template_name: `partner_request:${sanitizedData.source_type}`,
                subject,
                status: "sent",
                metadata: logMetadata,
              });
            } catch (logErr) {
              console.error("email_send_log insert failed (partner):", logErr);
            }
          }

        } catch (partnerEmailError) {
          console.error("Partner email routing failed:", partnerEmailError);
        }

        // --- Visitor confirmation email (all partner_* CTAs) ---
        if (partnerEmailSentCount > 0) {
          try {
            const partnersLabel = notifiedPartnerNames.length > 0
              ? notifiedPartnerNames.join(", ")
              : sanitizedData.assigned_partners.join(", ");
            const firstName = sanitizedData.contact_name.split(" ")[0] || "";
            const confirmSubject = `Bekräftelse: din ${requestLabel.toLowerCase()} till ${partnersLabel}`;

            const confirmPayload = {
              from: "d365.se <info@d365.se>",
              to: [sanitizedData.email],
              reply_to: "thomas.laine@dynamicfactory.se",
              subject: confirmSubject,
            };
            const confirmResult = await resend.emails.send({
              ...confirmPayload,
              html: `
                <div style="font-family: Arial, sans-serif; max-width: 640px; margin: 0 auto; color:#111827;">
                  <div style="background: linear-gradient(135deg, #D64A1F, #B23A17); padding: 20px; border-radius: 8px 8px 0 0;">
                    <h2 style="color: white; margin: 0; font-size: 20px;">Tack – din förfrågan är skickad</h2>
                  </div>
                  <div style="background:#ffffff; padding: 24px; border: 1px solid #e5e7eb; border-top:none;">
                    <p style="margin:0 0 16px 0;">Hej${firstName ? ` ${firstName}` : ""},</p>
                    <p style="margin:0 0 16px 0;">
                      Vi har vidarebefordrat din ${requestLabel.toLowerCase()} till <strong>${partnersLabel}</strong>.
                      Normalt hör partnern av sig inom <strong>${RESPONSE_DAYS} arbetsdagar</strong>.
                    </p>

                    <h3 style="color:#111827; border-bottom: 2px solid #D64A1F; padding-bottom: 6px; margin-top:24px; font-size:15px;">Sammanfattning</h3>
                    <table style="width:100%; border-collapse:collapse; font-size:14px;">
                      <tr><td style="padding:6px 0; color:#6b7280; width:160px;">Företag:</td><td style="padding:6px 0;"><strong>${sanitizedData.company_name}</strong></td></tr>
                      <tr><td style="padding:6px 0; color:#6b7280;">Kontaktperson:</td><td style="padding:6px 0;">${sanitizedData.contact_name}</td></tr>
                      <tr><td style="padding:6px 0; color:#6b7280;">E-post:</td><td style="padding:6px 0;">${sanitizedData.email}</td></tr>
                      ${sanitizedData.phone ? `<tr><td style="padding:6px 0; color:#6b7280;">Telefon:</td><td style="padding:6px 0;">${sanitizedData.phone}</td></tr>` : ""}
                      ${sanitizedData.selected_product ? `<tr><td style="padding:6px 0; color:#6b7280;">Produktområde:</td><td style="padding:6px 0;">${sanitizedData.selected_product}</td></tr>` : ""}
                      ${sanitizedData.industry ? `<tr><td style="padding:6px 0; color:#6b7280;">Bransch:</td><td style="padding:6px 0;">${sanitizedData.industry}</td></tr>` : ""}
                      <tr><td style="padding:6px 0; color:#6b7280;">Skickad till:</td><td style="padding:6px 0;">${partnersLabel}</td></tr>
                    </table>

                    ${sanitizedData.message ? `
                      <h3 style="color:#111827; border-bottom: 2px solid #D64A1F; padding-bottom: 6px; margin-top:24px; font-size:15px;">Ditt meddelande</h3>
                      <div style="background:#faf8f6; border:1px solid #e7c5b7; padding:12px; border-radius:6px; white-space:pre-wrap; font-size:14px;">${sanitizedData.message}</div>
                    ` : ""}

                    <div style="background:#f9fafb; border-radius:8px; padding:16px; margin-top:24px;">
                      <h4 style="color:#111827; margin:0 0 8px 0; font-size:15px;">Hör inte partnern av sig?</h4>
                      <p style="color:#4b5563; font-size:14px; margin:0;">
                        Om du inte har fått svar inom ${RESPONSE_DAYS} arbetsdagar – hör av dig till Thomas Laine på
                        <a href="mailto:thomas.laine@dynamicfactory.se" style="color:#D64A1F;">thomas.laine@dynamicfactory.se</a> så hjälper vi dig vidare,
                        antingen genom att påminna partnern eller föreslå ett bättre alternativ.
                      </p>
                    </div>

                    <p style="margin-top:24px; font-size:12px; color:#6b7280;">
                      d365.se förmedlar din förfrågan till den partner du har valt. Vi är kopierade (CC/BCC) på utskicket till partnern, så vi kan följa upp om det behövs.
                    </p>
                  </div>
                  <div style="background:#374151; padding:16px; border-radius:0 0 8px 8px; text-align:center;">
                    <a href="https://www.d365.se" style="color:#f3f4f6; text-decoration:none; font-size:13px;">www.d365.se</a>
                  </div>
                </div>
              `,
            });

            const confirmMessageId = (confirmResult as any)?.data?.id || null;
            console.log(
              "[visitor-confirmation-email]",
              JSON.stringify({
                source_type: sanitizedData.source_type,
                to: "visitor",
                reply_to: "info@d365.se",
                partners: notifiedPartnerNames,
                provider_message_id: confirmMessageId,
              }),
            );
            try {
              await supabase.from("email_send_log").insert({
                message_id: confirmMessageId || `visitor-confirm-${Date.now()}`,
                recipient_email: sanitizedData.email,
                template_name: `visitor_confirmation:${sanitizedData.source_type}`,
                subject: confirmSubject,
                status: "sent",
                metadata: {
                  source_type: sanitizedData.source_type,
                  request_label: requestLabel,
                  partners: notifiedPartnerNames,
                  assigned_partner_slugs: sanitizedData.assigned_partners,
                  selected_product: sanitizedData.selected_product || null,
                  industry: sanitizedData.industry || null,
                  source_page: sanitizedData.source_page || null,
                  email_fields: confirmPayload,
                },
              });
            } catch (logErr) {
              console.error("email_send_log insert failed (visitor confirm):", logErr);
            }

          } catch (visitorEmailError) {
            console.error("Visitor confirmation email failed:", visitorEmailError);
          }
        }
      }

      return partnerEmailSentCount;
}

async function sha256Hex(s: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

const handler = async (req: Request): Promise<Response> => {
  const corsHeaders = getCorsHeaders(req);
  
  // Handle CORS
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Rate limiting
    const clientIP = req.headers.get("x-forwarded-for") || req.headers.get("cf-connecting-ip") || "unknown";
    if (isRateLimited(clientIP)) {
      console.log("Rate limited request");
      return new Response(
        JSON.stringify({ error: "För många förfrågningar. Försök igen senare." }),
        { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const data: LeadRequest = await req.json();

    // Köparen bekräftar via engångslänk; först då skickas förfrågan till partnerna.
    if ((data as unknown as { action?: string }).action === "confirm_partner_request") {
      const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      const token = String((data as unknown as { token?: string }).token || "");
      if (!/^[a-f0-9]{64}$/.test(token)) return json({ error: "Länken är ogiltig." }, 400);
      const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
      const { data: conf } = await db.from("lead_partner_confirmations")
        .select("id, lead_id, expires_at, confirmed_at").eq("token_hash", await sha256Hex(token)).maybeSingle();
      if (!conf) return json({ error: "Länken är ogiltig." }, 400);
      if (conf.confirmed_at) return json({ success: true, already: true });
      if (new Date(conf.expires_at).getTime() < Date.now()) return json({ error: "Länken har gått ut. Skicka förfrågan igen." }, 410);
      const { data: claimed } = await db.from("lead_partner_confirmations")
        .update({ confirmed_at: new Date().toISOString() }).eq("id", conf.id).is("confirmed_at", null).select("id");
      if (!claimed?.length) return json({ success: true, already: true });
      const { data: row } = await db.from("leads").select("*").eq("id", conf.lead_id).maybeSingle();
      if (!row) return json({ error: "Förfrågan hittades inte." }, 404);
      // Partner staff asking about their own profile are never routed back to partners.
      if (row.is_partner_self) return json({ success: true, sent: 0 });
      const stored: SanitizedLead = {
        company_name: row.company_name || "", contact_name: row.contact_name || "", email: row.email || "",
        phone: row.phone || "", company_size: row.company_size || "", industry: row.industry || "",
        selected_product: row.selected_product || "", source_page: row.source_page || "",
        source_type: row.source_type || "",
        // Links are removed before partner delivery so the form cannot be used to spread spam/phishing.
        message: String(row.message || "").replace(/(https?:\/\/|www\.)\S+/gi, "[länk borttagen]").slice(0, 1000),
        assigned_partners: Array.isArray(row.assigned_partners) ? row.assigned_partners.slice(0, 3) : [],
      };
      // Durable caps so confirmed requests cannot be used to flood partners.
      const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
      const { data: recent } = await db.from("lead_partner_confirmations")
        .select("lead_id").not("confirmed_at", "is", null).gte("confirmed_at", since).neq("id", conf.id);
      const recentIds = (recent || []).map((r: { lead_id: string }) => r.lead_id);
      if (recentIds.length) {
        const { data: recentLeads } = await db.from("leads").select("email, assigned_partners").in("id", recentIds.slice(0, 500));
        const sameSender = (recentLeads || []).filter((l: any) => String(l.email || "").toLowerCase() === stored.email.toLowerCase()).length;
        if (sameSender >= 3) return json({ error: "Du har redan skickat flera förfrågningar i dag. Försök igen i morgon." }, 429);
        const perPartner = new Map<string, number>();
        for (const l of recentLeads || []) for (const sl of (Array.isArray(l.assigned_partners) ? l.assigned_partners : [])) perPartner.set(sl, (perPartner.get(sl) || 0) + 1);
        stored.assigned_partners = stored.assigned_partners.filter((sl) => (perPartner.get(sl) || 0) < 10);
      }
      const key = Deno.env.get("RESEND_API_KEY");
      if (!key || !isPartnerBound(stored)) return json({ error: "Förfrågan kan inte skickas." }, 400);
      const sent = await routeToPartners(db, new Resend(key), stored);
      return json({ success: true, sent });
    }

    // Honeypot check - if filled, silently "succeed" to fool bots
    if (data._hp) {
      console.log("Honeypot triggered - bot detected");
      return new Response(
        JSON.stringify({ success: true, id: "blocked" }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Validate required fields
    if (!data.company_name || !data.contact_name || !data.email) {
      return new Response(
        JSON.stringify({ error: "Företagsnamn, kontaktperson och e-post är obligatoriska." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Validate email
    if (!isValidEmail(data.email)) {
      return new Response(
        JSON.stringify({ error: "Ogiltig e-postadress." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Block free/personal/disposable email domains (gmail, hotmail, live, etc.)
    if (isFreeEmailDomain(data.email)) {
      console.log("Blocked free email domain submission");
      return new Response(
        JSON.stringify({ error: FREE_EMAIL_ERROR_SV }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Sanitize inputs
    const sanitizedData = {
      company_name: sanitizeInput(data.company_name).slice(0, 100),
      contact_name: sanitizeInput(data.contact_name).slice(0, 100),
      email: sanitizeInput(data.email).slice(0, 255),
      phone: sanitizeInput(data.phone).slice(0, 20),
      company_size: sanitizeInput(data.company_size).slice(0, 50),
      industry: sanitizeInput(data.industry).slice(0, 100),
      selected_product: sanitizeInput(data.selected_product).slice(0, 100),
      source_page: sanitizeInput(data.source_page).slice(0, 200),
      source_type: sanitizeInput(data.source_type).slice(0, 50) || "cta",
      message: sanitizeInput(data.message).slice(0, 1000),
      assigned_partners: Array.isArray(data.assigned_partners)
        ? data.assigned_partners
            .filter((s) => typeof s === "string")
            .map((s) => sanitizeInput(s).slice(0, 100))
            .filter(Boolean)
            .slice(0, 3)
        : [],
      attribution_news_id:
        typeof data.attribution_news_id === "string" && UUID_RE.test(data.attribution_news_id.trim())
          ? data.attribution_news_id.trim()
          : null,
      attribution_source: sanitizeInput(data.attribution_source).slice(0, 50) || null,
    };

    // Create Supabase client with service role
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const ctx = formContextFields(data as unknown as Record<string, unknown>);

    // Insert lead into database
    const { data: lead, error: insertError } = await supabase
      .from("leads")
      .insert({
        company_name: sanitizedData.company_name,
        contact_name: sanitizedData.contact_name,
        email: sanitizedData.email,
        phone: sanitizedData.phone || null,
        company_size: sanitizedData.company_size || null,
        industry: sanitizedData.industry || null,
        selected_product: sanitizedData.selected_product || null,
        source_page: sanitizedData.source_page || null,
        source_type: sanitizedData.source_type,
        message: sanitizedData.message || null,
        assigned_partners: sanitizedData.assigned_partners,
        attribution_news_id: sanitizedData.attribution_news_id,
        attribution_source: sanitizedData.attribution_source,
        role: sanitizeInput(data.role).slice(0, 80) || null,
        session_pages: ctx.session_pages,
        landing_page: ctx.landing_page,
        consent_text_version: ctx.consent_text_version,
        tool_context: cleanToolContext((data as any).tool_context),
        consent_partner_share: data.consent_partner_share === true,
        consent_contact: data.consent_contact === true,
        submission_id: typeof data.submission_id === "string" && UUID_RE.test(data.submission_id) ? data.submission_id : null,
        status: "new",
      })
      .select()
      .single();

    if (insertError) {
      console.error("Database insert error:", insertError);
      throw new Error("Kunde inte spara lead");
    }

    console.log("Lead saved successfully:", lead.id);

    // Send email notification
    const resendApiKey = Deno.env.get("RESEND_API_KEY");
    if (resendApiKey) {
      const resend = new Resend(resendApiKey);
      
      // Determine if this is a lead magnet download
      const isLeadMagnet = sanitizedData.source_type === "lead_magnet";
      
      // Send email to customer if lead magnet download
      if (isLeadMagnet) {
        try {
          const attachments = data.pdfBase64 && data.pdfFilename ? [
            {
              filename: data.pdfFilename.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 100) + ".pdf",
              content: data.pdfBase64,
            },
          ] : undefined;
          
          if (attachments) {
            console.log(`Adding PDF attachment: ${attachments[0].filename}`);
          }
          
          await resend.emails.send({
            from: "D365 Guiden <info@d365.se>",
            to: [sanitizedData.email],
            subject: "Din guide: Så väljer du rätt Dynamics 365-partner",
            html: `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <div style="background: linear-gradient(135deg, #10b981, #059669); padding: 30px; border-radius: 8px 8px 0 0; text-align: center;">
                  <h1 style="color: white; margin: 0; font-size: 24px;">
                    Tack för ditt intresse!
                  </h1>
                </div>
                
                <div style="background: #ffffff; padding: 30px; border: 1px solid #e5e7eb; border-top: none;">
                  <p style="color: #374151; font-size: 16px; line-height: 1.6;">
                    Hej!
                  </p>
                  <p style="color: #374151; font-size: 16px; line-height: 1.6;">
                    Tack för att du laddade ner vår guide <strong>"Så väljer du rätt Dynamics 365-partner"</strong>.
                  </p>
                  
                  <div style="background: #ecfdf5; border-radius: 8px; padding: 20px; margin: 24px 0; text-align: center;">
                    <p style="color: #065f46; font-size: 14px; margin: 0;">
                      📎 Guiden är bifogad i detta mail som PDF.
                    </p>
                  </div>
                  
                  <h3 style="color: #374151; font-size: 18px; margin-top: 30px;">
                    I guiden hittar du:
                  </h3>
                  <ul style="color: #4b5563; font-size: 15px; line-height: 1.8;">
                    <li>Checklista för att utvärdera Dynamics 365-partners</li>
                    <li>Viktiga frågor att ställa till potentiella partners</li>
                    <li>Tips för att säkerställa en lyckad implementation</li>
                  </ul>
                  
                  <div style="background: #f9fafb; border-radius: 8px; padding: 20px; margin-top: 30px;">
                    <h4 style="color: #374151; margin: 0 0 12px 0;">Behöver du mer hjälp?</h4>
                    <p style="color: #6b7280; font-size: 14px; margin: 0 0 16px 0;">
                      Vi hjälper dig gärna att hitta rätt partner för dina behov.
                    </p>
                    <a href="https://www.d365.se/valjdynamics365partner" 
                       style="display: inline-block; background: #10b981; color: white; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-weight: bold;">
                      Se våra partners →
                    </a>
                  </div>
                </div>
                
                <div style="background: #374151; padding: 20px; border-radius: 0 0 8px 8px; text-align: center;">
                  <p style="color: #9ca3af; font-size: 12px; margin: 0;">
                    D365 Guiden | <a href="https://www.d365.se" style="color: #10b981;">www.d365.se</a>
                  </p>
                </div>
              </div>
            `,
            attachments,
          });
          
          console.log("Customer email with PDF sent");
        } catch (customerEmailError) {
          console.error("Customer email failed:", customerEmailError);
          // Continue with admin notification even if customer email fails
        }
      }
      
      const ADMIN_EMAILS = ["thomas.laine@dynamicfactory.se"];
      const isPartnerRequest = isPartnerBound(sanitizedData);
      const partnerEmailSentCount = 0;
      // Dubbel bekräftelse: partnerna mejlas först när köparen bekräftat sin adress via engångslänk,
      // så att ingen kan skicka meddelanden till partners i någon annans namn.
      if (isPartnerRequest) {
        try {
          const token = Array.from(crypto.getRandomValues(new Uint8Array(32))).map((b) => b.toString(16).padStart(2, "0")).join("");
          const { error: tokErr } = await supabase.from("lead_partner_confirmations").insert({ lead_id: lead.id, token_hash: await sha256Hex(token) });
          if (tokErr) throw tokErr;
          const names = await publicPartnerTargets(supabase, sanitizedData.assigned_partners);
          const partnersLabel = (names || []).map((n: { name: string }) => sanitizeInput(String(n.name || ""))).filter(Boolean).join(", ") || "valda partners";
          const link = `https://d365.se/bekrafta-forfragan/?t=${token}`;
          await resend.emails.send({
            from: "d365.se <info@d365.se>",
            to: [sanitizedData.email],
            reply_to: ADMIN_EMAILS[0],
            subject: "Bekräfta er förfrågan via d365.se",
            html: `
              <h1 style="font-size:22px;margin:0 0 12px">Bekräfta er förfrågan</h1>
              <p style="margin:0 0 16px">Någon skickade en förfrågan via d365.se till <strong>${partnersLabel}</strong> med den här e-postadressen. Förfrågan skickas till partnerna först när ni bekräftar.</p>
              <p style="margin:0 0 24px"><a href="${link}" style="display:inline-block;background:#0E7C86;color:#ffffff;padding:12px 20px;border-radius:6px;text-decoration:none;font-weight:600">Bekräfta och skicka förfrågan</a></p>
              <p style="margin:0;color:#555;font-size:13px">Länken gäller i 7 dagar. Har ni inte skickat någon förfrågan kan ni bortse från mejlet, inget skickas vidare.</p>`,
          });
        } catch (confirmErr) {
          console.error("Partner request confirmation email failed:", confirmErr);
        }
      }

      // Send notification to admin (only when we did NOT already CC them via partner email)
      const shouldSendAdminEmail = !(isPartnerRequest && partnerEmailSentCount > 0);
      if (shouldSendAdminEmail)
      try {
        const hasPartnerRequest = sanitizedData.assigned_partners.length > 0;
        const partnerRequestLabel = (() => {
          if (!hasPartnerRequest) return "";
          switch (sanitizedData.source_type) {
            case "partner_contact_request":
              return "📞 Kontaktförfrågan";
            case "partner_demo_request":
              return "🎮 Demoförfrågan";
            case "partner_quote_request":
            default:
              return "📨 Offertförfrågan";
          }
        })();
        const emailSubject = isLeadMagnet
          ? `📥 Guide nedladdad: ${sanitizedData.email}`
          : hasPartnerRequest
          ? `${partnerRequestLabel} → ${sanitizedData.assigned_partners.join(", ")}: ${sanitizedData.company_name}${isPartnerRequest ? " (väntar på köparens bekräftelse)" : ""}`
          : `🎯 Ny lead: ${sanitizedData.company_name}`;
        
        await resend.emails.send({
          from: "D365 Guiden <info@d365.se>",
          to: ["thomas.laine@dynamicfactory.se"],
          reply_to: sanitizedData.email,
          subject: emailSubject,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <div style="background: linear-gradient(135deg, #10b981, #059669); padding: 20px; border-radius: 8px 8px 0 0;">
                <h2 style="color: white; margin: 0;">
                  ${isLeadMagnet ? "📥 Ny guide-nedladdning" : "🎯 Ny lead från webbplatsen"}
                </h2>
              </div>
              
              <div style="background: #f9fafb; padding: 20px; border: 1px solid #e5e7eb; border-top: none;">
                ${isLeadMagnet ? `
                  <div style="background: #ecfdf5; border-left: 4px solid #10b981; padding: 12px; margin-bottom: 20px;">
                    <strong>Nedladdad guide:</strong><br>
                    ${sanitizedData.message || "Så väljer du rätt Dynamics 365-partner"}
                  </div>
                ` : ""}
                
                <h3 style="color: #374151; border-bottom: 2px solid #10b981; padding-bottom: 8px;">
                  Kontaktuppgifter
                </h3>
                <table style="width: 100%; border-collapse: collapse;">
                  <tr>
                    <td style="padding: 8px 0; color: #6b7280; width: 120px;">E-post:</td>
                    <td style="padding: 8px 0; color: #111827;"><strong>${sanitizedData.email}</strong></td>
                  </tr>
                  ${!isLeadMagnet ? `
                    <tr>
                      <td style="padding: 8px 0; color: #6b7280;">Företag:</td>
                      <td style="padding: 8px 0; color: #111827;">${sanitizedData.company_name}</td>
                    </tr>
                    <tr>
                      <td style="padding: 8px 0; color: #6b7280;">Kontaktperson:</td>
                      <td style="padding: 8px 0; color: #111827;">${sanitizedData.contact_name}</td>
                    </tr>
                    <tr>
                      <td style="padding: 8px 0; color: #6b7280;">Telefon:</td>
                      <td style="padding: 8px 0; color: #111827;">${sanitizedData.phone || "Ej angivet"}</td>
                    </tr>
                  ` : ""}
                </table>
                
                ${!isLeadMagnet ? `
                  <h3 style="color: #374151; border-bottom: 2px solid #10b981; padding-bottom: 8px; margin-top: 24px;">
                    Kvalificeringsdata
                  </h3>
                  <table style="width: 100%; border-collapse: collapse;">
                    <tr>
                      <td style="padding: 8px 0; color: #6b7280; width: 120px;">Företagsstorlek:</td>
                      <td style="padding: 8px 0; color: #111827;">${sanitizedData.company_size || "Ej angivet"}</td>
                    </tr>
                    <tr>
                      <td style="padding: 8px 0; color: #6b7280;">Bransch:</td>
                      <td style="padding: 8px 0; color: #111827;">${sanitizedData.industry || "Ej angivet"}</td>
                    </tr>
                    <tr>
                      <td style="padding: 8px 0; color: #6b7280;">Produkt:</td>
                      <td style="padding: 8px 0; color: #111827;">${sanitizedData.selected_product || "Ej angivet"}</td>
                    </tr>
                    ${hasPartnerRequest ? `
                      <tr>
                        <td style="padding: 8px 0; color: #6b7280;">Önskad partner:</td>
                        <td style="padding: 8px 0; color: #111827;"><strong>${sanitizedData.assigned_partners.join(", ")}</strong></td>
                      </tr>
                    ` : ""}
                  </table>
                ` : ""}
                
                <h3 style="color: #374151; border-bottom: 2px solid #10b981; padding-bottom: 8px; margin-top: 24px;">
                  Källa
                </h3>
                <table style="width: 100%; border-collapse: collapse;">
                  <tr>
                    <td style="padding: 8px 0; color: #6b7280; width: 120px;">Sida:</td>
                    <td style="padding: 8px 0; color: #111827;">${sanitizedData.source_page || "Okänd"}</td>
                  </tr>
                  <tr>
                    <td style="padding: 8px 0; color: #6b7280;">Typ:</td>
                    <td style="padding: 8px 0; color: #111827;">${isLeadMagnet ? "Lead Magnet (Guide-nedladdning)" : sanitizedData.source_type}</td>
                  </tr>
                </table>
                
                ${sanitizedData.message && !isLeadMagnet ? `
                  <h3 style="color: #374151; border-bottom: 2px solid #10b981; padding-bottom: 8px; margin-top: 24px;">
                    Meddelande
                  </h3>
                  <p style="color: #374151; background: white; padding: 12px; border-radius: 4px; border: 1px solid #e5e7eb;">
                    ${sanitizedData.message}
                  </p>
                ` : ""}
              </div>
              
              <div style="background: #374151; padding: 16px; border-radius: 0 0 8px 8px; text-align: center;">
                <a href="https://www.d365.se/lead-admin" style="color: #10b981; text-decoration: none; font-weight: bold;">
                  Hantera leads i admin →
                </a>
              </div>
            </div>
          `,
        });
        
        console.log("Admin email notification sent");
      } catch (emailError) {
        console.error("Admin email notification failed:", emailError);
        // Don't fail the request if email fails
      }
    }

    let enrichToken: string | undefined;
    try {
      enrichToken = await createLeadEnrichToken(lead.id);
    } catch (tokenErr) {
      console.error("enrich token error", tokenErr);
    }

    return new Response(
      JSON.stringify({ success: true, id: lead.id, enrich_token: enrichToken }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    console.error("Error in submit-lead:", error);
    const corsHeaders = getCorsHeaders(req);
    const errorMessage = error instanceof Error ? error.message : "Ett fel uppstod";
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
};

serve(handler);
