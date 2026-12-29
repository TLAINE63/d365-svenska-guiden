import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { z } from "https://esm.sh/zod@3.23.8";
import { partnerInvitationAccess } from "../_shared/partnerInvitation.ts";
import { sessionRoleIsCurrent } from "../_shared/sessionRole.ts";
import { checkImageUpload } from "../_shared/imageUpload.ts";

function isAllowedOrigin(origin: string): boolean {
  if (!origin) return false;
  const allowed = [
    "https://d365.se",
    "https://www.d365.se",
    "https://d365-svenska-guiden.lovable.app",
    "http://localhost:5173",
    "http://localhost:8080",
  ];
  if (allowed.includes(origin)) return true;
  if (origin.match(/^https:\/\/[a-z0-9-]+\.lovableproject\.com$/)) return true;
  if (origin.match(/^https:\/\/[a-z0-9-]+\.lovable\.app$/)) return true;
  return false;
}

function corsHeadersFor(req: Request): Record<string, string> {
  const origin = req.headers.get("origin") || "";
  return {
    "Access-Control-Allow-Origin": isAllowedOrigin(origin) ? origin : "https://d365.se",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Credentials": "true",
  };
}

function base64UrlToBase64(str: string): string {
  let b = str.replace(/-/g, "+").replace(/_/g, "/");
  while (b.length % 4) b += "=";
  return b;
}
function base64UrlDecode(str: string): Uint8Array {
  const bin = atob(base64UrlToBase64(str));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}
async function verifyJWT(token: string, secret: string): Promise<{ valid: boolean; error?: string }> {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return { valid: false, error: "Invalid token format" };
    const [h, p, s] = parts;
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
    const ok = await crypto.subtle.verify("HMAC", key, base64UrlDecode(s) as unknown as BufferSource, enc.encode(`${h}.${p}`));
    if (!ok) return { valid: false, error: "Invalid signature" };
    const payload = JSON.parse(atob(base64UrlToBase64(p)));
    if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) return { valid: false, error: "Token expired" };
    if (!(await sessionRoleIsCurrent(payload))) return { valid: false, error: "Token expired" };
    if (payload.role !== "admin" && payload.role !== "editor") return { valid: false, error: "Insufficient permissions" };
    return { valid: true };
  } catch (e) {
    console.error("JWT verify failed", e);
    return { valid: false, error: "Token verification failed" };
  }
}

const PRODUCT_AREA_ENUM = z.enum(["business-central", "finance-scm", "crm-sales", "crm-service", "crm", "power-platform", "microsoft-ai", "ovrigt"]);

const NewsSchema = z.object({
  id: z.string().uuid().optional(),
  partner_id: z.string().uuid().nullable().optional(),
  source_org: z.enum(["partner", "microsoft"]).default("partner"),
  editorial_title: z.string().trim().min(3).max(200),
  summary: z.string().trim().min(10).max(800),
  // Redaktionell ingress. Tom sträng sparas som saknad; utelämnat fält lämnas orört vid uppdatering.
  ingress: z.string().trim().max(600).nullish().transform((v) => (v === undefined ? undefined : v || null)),
  source_url: z.string().trim().url().max(1000).optional().nullable().or(z.literal("")),
  source_type: z.enum(["linkedin", "partner_web", "blog", "press", "webinar", "event", "other"]),
  product_area: PRODUCT_AREA_ENUM.optional(),
  product_areas: z.array(PRODUCT_AREA_ENUM).min(1).max(8).optional(),
  news_type: z.enum(["kundcase", "event", "webinar", "erbjudande", "artikel", "rapport", "branschlosning", "produktnyhet", "partnernyhet", "analys"]),
  industry: z.string().trim().max(120).optional().nullable(),
  image_url: z.string().trim().url().max(1000).optional().nullable().or(z.literal("")),
  news_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  event_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable(),
  is_featured: z.boolean().default(false),
  show_on_home: z.boolean().default(false),
  show_on_partner_profile: z.boolean().default(true),
  show_on_product_page: z.boolean().default(false),
  status: z.enum(["draft", "review", "approved", "published", "unpublished", "archived"]).default("draft"),
  ingest_method: z.enum(["manual", "url", "feed"]).optional(),
  verbatim: z.boolean().optional(),

}).refine((v) => (v.product_areas && v.product_areas.length > 0) || !!v.product_area, {
  message: "Minst ett produktområde krävs",
  path: ["product_areas"],
}).refine((v) => v.source_org === "microsoft" || !!v.partner_id, {
  message: "Partner krävs för partnernyheter",
  path: ["partner_id"],
});

function normalizeAreas<T extends { product_area?: string; product_areas?: string[] }>(data: T): T & { product_area: string; product_areas: string[] } {
  const areas = (data.product_areas && data.product_areas.length > 0)
    ? Array.from(new Set(data.product_areas))
    : (data.product_area ? [data.product_area] : []);
  return { ...data, product_areas: areas, product_area: areas[0] } as T & { product_area: string; product_areas: string[] };
}

const EVENT_TYPES = ["event", "webinar"];

/**
 * Speglar en publicerad Partnernytt-post av typen event/webinar till partner_events
 * så att den syns i eventkalendern. Dedupliceras via admin_notes-markören.
 */
// deno-lint-ignore no-explicit-any
async function syncEventFromNews(supabase: any, newsId: string) {
  const { data: news } = await supabase
    .from("partner_news")
    .select("id, partner_id, editorial_title, summary, source_url, image_url, news_date, event_date, news_type, status")
    .eq("id", newsId)
    .maybeSingle();
  if (!news) return;

  const marker = `auto:partnernytt:${news.id}`;
  const { data: existing } = await supabase
    .from("partner_events")
    .select("id, status")
    .eq("admin_notes", marker)
    .maybeSingle();

  const shouldPublish = news.status === "published" && EVENT_TYPES.includes(news.news_type);

  if (!shouldPublish) {
    if (existing && existing.status === "approved") {
      await supabase.from("partner_events").update({ status: "pending" }).eq("id", existing.id);
    }
    return;
  }

  const payload = {
    partner_id: news.partner_id,
    title: news.editorial_title,
    description: news.summary,
    event_date: news.event_date || news.news_date,
    is_online: news.news_type === "webinar",
    event_link: news.source_url || null,
    registration_link: news.source_url || null,
    image_url: news.image_url || null,
    status: "approved",
    admin_notes: marker,
    updated_at: new Date().toISOString(),
  };

  if (existing) {
    await supabase.from("partner_events").update(payload).eq("id", existing.id);
  } else {
    await supabase.from("partner_events").insert(payload);
  }
}

serve(async (req) => {
  const cors = corsHeadersFor(req);
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });

  try {
    const body = await req.json();
    const { action, token } = body ?? {};

    // ---- Partneråtgärder via profileringslänk (inbjudningstoken, ej admin-JWT) ----
    if (typeof action === "string" && action.startsWith("invitation-")) {
      const svc = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
      const invToken = typeof body?.inviteToken === "string" ? body.inviteToken : "";
      if (!invToken) {
        return new Response(JSON.stringify({ error: "Token krävs" }), { status: 400, headers: { "Content-Type": "application/json", ...cors } });
      }
      const { data: invitation, error: invError } = await svc
        .from("partner_invitations")
        .select("partner_id, expires_at, status")
        .eq("token", invToken)
        .maybeSingle();

      if (invError || !invitation || !invitation.partner_id) {
        return new Response(JSON.stringify({ error: "Ogiltig länk eller partner ej kopplad" }), { status: 403, headers: { "Content-Type": "application/json", ...cors } });
      }
      if (partnerInvitationAccess(invitation) !== "ok") {
        return new Response(JSON.stringify({ error: "Inbjudan har gått ut" }), { status: 403, headers: { "Content-Type": "application/json", ...cors } });
      }
      const partnerId = invitation.partner_id as string;

      if (action === "invitation-list-news") {
        const { data, error } = await svc
          .from("partner_news")
          .select("id, editorial_title, summary, source_url, source_type, news_type, product_areas, industry, image_url, news_date, event_date, status, created_at")
          .eq("partner_id", partnerId)
          .order("news_date", { ascending: false })
          .limit(50);
        if (error) throw error;
        return new Response(JSON.stringify({ news: data || [] }), { status: 200, headers: { "Content-Type": "application/json", ...cors } });
      }

      if (action === "invitation-save-news") {
        const InvNewsSchema = z.object({
          id: z.string().uuid().optional(),
          editorial_title: z.string().trim().min(3).max(200),
          summary: z.string().trim().min(10).max(800),
          source_url: z.string().trim().url().max(1000),
          source_type: z.enum(["linkedin", "partner_web", "blog", "press", "webinar", "event", "other"]).default("partner_web"),
          product_areas: z.array(PRODUCT_AREA_ENUM).min(1).max(8),
          news_type: z.enum(["kundcase", "event", "webinar", "erbjudande", "artikel", "rapport", "branschlosning", "produktnyhet", "partnernyhet", "analys"]),
          industry: z.string().trim().max(120).optional().nullable(),
          image_url: z.string().trim().url().max(1000).optional().nullable().or(z.literal("")),
          news_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
          event_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable(),
        });
        const parsed = InvNewsSchema.safeParse(body?.news ?? {});
        if (!parsed.success) {
          return new Response(JSON.stringify({ error: "Kontrollera fälten", details: parsed.error.flatten().fieldErrors }), { status: 400, headers: { "Content-Type": "application/json", ...cors } });
        }
        const n = parsed.data;
        const payload = {
          partner_id: partnerId,
          editorial_title: n.editorial_title,
          summary: n.summary,
          source_url: n.source_url,
          source_type: n.source_type,
          product_area: n.product_areas[0],
          product_areas: Array.from(new Set(n.product_areas)),
          news_type: n.news_type,
          industry: n.industry || null,
          image_url: n.image_url || null,
          news_date: n.news_date,
          event_date: n.event_date || null,
          status: "review",
          ingest_method: "manual",
          show_on_partner_profile: true,
          updated_at: new Date().toISOString(),
        };

        if (n.id) {
          // Partnern får bara ändra egna, ännu ej publicerade inlägg
          const { data: existing } = await svc
            .from("partner_news")
            .select("id, status, partner_id")
            .eq("id", n.id)
            .maybeSingle();
          if (!existing || existing.partner_id !== partnerId) {
            return new Response(JSON.stringify({ error: "Inlägget hittades inte" }), { status: 404, headers: { "Content-Type": "application/json", ...cors } });
          }
          if (existing.status === "published") {
            return new Response(JSON.stringify({ error: "Publicerade inlägg ändras av redaktionen" }), { status: 403, headers: { "Content-Type": "application/json", ...cors } });
          }
          const { error } = await svc.from("partner_news").update(payload).eq("id", n.id);
          if (error) throw error;
          return new Response(JSON.stringify({ success: true, id: n.id }), { status: 200, headers: { "Content-Type": "application/json", ...cors } });
        }

        const { data, error } = await svc.from("partner_news").insert(payload).select("id").single();
        if (error) throw error;
        return new Response(JSON.stringify({ success: true, id: data?.id }), { status: 200, headers: { "Content-Type": "application/json", ...cors } });
      }

      if (action === "invitation-delete-news") {
        const id = z.string().uuid().parse(body?.id);
        const { data: existing } = await svc
          .from("partner_news")
          .select("id, status, partner_id")
          .eq("id", id)
          .maybeSingle();
        if (!existing || existing.partner_id !== partnerId) {
          return new Response(JSON.stringify({ error: "Inlägget hittades inte" }), { status: 404, headers: { "Content-Type": "application/json", ...cors } });
        }
        if (existing.status === "published") {
          return new Response(JSON.stringify({ error: "Publicerade inlägg tas bort av redaktionen" }), { status: 403, headers: { "Content-Type": "application/json", ...cors } });
        }
        const { error } = await svc.from("partner_news").delete().eq("id", id);
        if (error) throw error;
        return new Response(JSON.stringify({ success: true }), { status: 200, headers: { "Content-Type": "application/json", ...cors } });
      }

      if (action === "invitation-upload-image") {
        const UploadSchema = z.object({
          file_base64: z.string().min(10),
          content_type: z.enum(["image/jpeg", "image/png", "image/webp", "image/gif"]),
        });
        const parsed = UploadSchema.safeParse(body);
        if (!parsed.success) {
          return new Response(JSON.stringify({ error: "Ogiltig bild" }), { status: 400, headers: { "Content-Type": "application/json", ...cors } });
        }
        const b64 = parsed.data.file_base64.replace(/^data:[^;]+;base64,/, "");
        const bin = atob(b64);
        if (bin.length > 5 * 1024 * 1024) {
          return new Response(JSON.stringify({ error: "Bilden är för stor (max 5 MB)" }), { status: 400, headers: { "Content-Type": "application/json", ...cors } });
        }
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        // Filens innehåll måste vara den bildtyp som anges; den uppgivna typen litas inte på.
        const starts = (...sig: number[]) => sig.every((v, k) => bytes[k] === v);
        const ascii = (from: number, text: string) => [...text].every((ch, k) => bytes[from + k] === ch.charCodeAt(0));
        const sniffed = starts(0xff, 0xd8, 0xff) ? "image/jpeg"
          : starts(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a) ? "image/png"
          : ascii(0, "RIFF") && ascii(8, "WEBP") ? "image/webp"
          : ascii(0, "GIF87a") || ascii(0, "GIF89a") ? "image/gif"
          : null;
        if (sniffed !== parsed.data.content_type) {
          return new Response(JSON.stringify({ error: "Ogiltig bild" }), { status: 400, headers: { "Content-Type": "application/json", ...cors } });
        }
        const ext = parsed.data.content_type === "image/jpeg" ? "jpg"
          : parsed.data.content_type === "image/png" ? "png"
          : parsed.data.content_type === "image/webp" ? "webp"
          : "gif";
        const key = `news/${crypto.randomUUID()}.${ext}`;
        const { error: upErr } = await svc.storage.from("partner-news-images").upload(key, bytes, {
          contentType: parsed.data.content_type,
          upsert: false,
        });
        if (upErr) throw upErr;
        const { data: signed, error: signErr } = await svc.storage.from("partner-news-images").createSignedUrl(key, 60 * 60 * 24 * 365 * 10);
        if (signErr) throw signErr;
        return new Response(JSON.stringify({ success: true, image_url: signed.signedUrl }), { status: 200, headers: { "Content-Type": "application/json", ...cors } });
      }

      return new Response(JSON.stringify({ error: "Okänd åtgärd" }), { status: 400, headers: { "Content-Type": "application/json", ...cors } });
    }

    const jwtSecret = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!jwtSecret) {
      return new Response(JSON.stringify({ error: "Serverfel: autentisering ej konfigurerad" }), { status: 500, headers: { "Content-Type": "application/json", ...cors } });
    }
    const v = await verifyJWT(token || "", jwtSecret);
    if (!v.valid) {
      return new Response(JSON.stringify({ error: v.error === "Token expired" ? "Sessionen har gått ut. Logga in igen." : "Ogiltig session" }), { status: 401, headers: { "Content-Type": "application/json", ...cors } });
    }

    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    switch (action) {
      case "list": {
        const { data, error } = await supabase
          .from("partner_news")
          .select("*, partners(id, name, slug, logo_url)")
          .order("news_date", { ascending: false })
          .order("created_at", { ascending: false });
        if (error) throw error;
        return new Response(JSON.stringify({ success: true, items: data }), { status: 200, headers: { "Content-Type": "application/json", ...cors } });
      }
      case "create": {
        const parsed = NewsSchema.safeParse(body.news);
        if (!parsed.success) return new Response(JSON.stringify({ error: "Valideringsfel", details: parsed.error.flatten().fieldErrors }), { status: 400, headers: { "Content-Type": "application/json", ...cors } });
        const norm = normalizeAreas(parsed.data);
        const item = { ...norm, partner_id: norm.source_org === "microsoft" ? null : norm.partner_id, source_url: norm.source_url || null, image_url: norm.image_url || null, industry: norm.industry || null };
        if (item.status === "published" && !("published_at" in item)) {
          (item as Record<string, unknown>).published_at = new Date().toISOString();
        }
        const { data, error } = await supabase.from("partner_news").insert(item).select("*").maybeSingle();
        if (error) throw error;
        if (data?.id) await syncEventFromNews(supabase, data.id);
        return new Response(JSON.stringify({ success: true, item: data }), { status: 200, headers: { "Content-Type": "application/json", ...cors } });
      }
      case "update": {
        const parsed = NewsSchema.safeParse(body.news);
        if (!parsed.success || !parsed.data.id) return new Response(JSON.stringify({ error: "Valideringsfel", details: parsed.error?.flatten().fieldErrors }), { status: 400, headers: { "Content-Type": "application/json", ...cors } });
        const norm = normalizeAreas(parsed.data);
        const { id, ...rest } = norm;
        const patch: Record<string, unknown> = { ...rest, partner_id: rest.source_org === "microsoft" ? null : rest.partner_id, source_url: rest.source_url || null, image_url: rest.image_url || null, industry: rest.industry || null };
        if (rest.status === "published") {
          const { data: existing } = await supabase.from("partner_news").select("published_at").eq("id", id).maybeSingle();
          if (!existing?.published_at) patch.published_at = new Date().toISOString();
        }
        const { data, error } = await supabase.from("partner_news").update(patch).eq("id", id).select("*").maybeSingle();
        if (error) throw error;
        await syncEventFromNews(supabase, id);
        return new Response(JSON.stringify({ success: true, item: data }), { status: 200, headers: { "Content-Type": "application/json", ...cors } });
      }
      // Granskningslista för nya rubriker och ingresser (instruktion 1.3 C.5). Inget ändras i
      // Partnernytt förrän ett förslag godkänns; partnerns egen text (summary) rörs aldrig.
      case "list-rewrites": {
        const { data: rows, error } = await supabase
          .from("editorial_rewrites")
          .select("id, source_id, old_title, proposed_title, proposed_ingress, needs_review, note, status, decided_at")
          .eq("source_table", "partner_news")
          .order("needs_review", { ascending: true })
          .order("created_at", { ascending: true });
        if (error) throw error;
        const ids = (rows ?? []).map((r: { source_id: string }) => r.source_id);
        const { data: news } = ids.length
          ? await supabase.from("partner_news").select("id, editorial_title, ingress, news_type, status, source_url, partners(name)").in("id", ids)
          : { data: [] };
        const byId = new Map((news ?? []).map((n: { id: string }) => [n.id, n]));
        const items = (rows ?? []).map((r: { source_id: string }) => ({ ...r, news: byId.get(r.source_id) ?? null }));
        return new Response(JSON.stringify({ success: true, items }), { status: 200, headers: { "Content-Type": "application/json", ...cors } });
      }
      case "decide-rewrite": {
        const parsed = z.object({
          id: z.string().uuid(),
          decision: z.enum(["godkand", "avvisad", "forslag"]),
          title: z.string().trim().min(5).max(200).optional(),
          ingress: z.string().trim().max(600).optional(),
        }).safeParse(body);
        if (!parsed.success) return new Response(JSON.stringify({ error: "Valideringsfel", details: parsed.error.flatten().fieldErrors }), { status: 400, headers: { "Content-Type": "application/json", ...cors } });
        const { id, decision, title, ingress } = parsed.data;
        const { data: row, error: rowError } = await supabase.from("editorial_rewrites").select("*").eq("id", id).eq("source_table", "partner_news").maybeSingle();
        if (rowError) throw rowError;
        if (!row) return new Response(JSON.stringify({ error: "Förslaget finns inte" }), { status: 404, headers: { "Content-Type": "application/json", ...cors } });
        const finalTitle = title ?? row.proposed_title;
        const finalIngress = ingress ?? row.proposed_ingress ?? "";
        if (decision === "godkand") {
          const { error } = await supabase.from("partner_news").update({ editorial_title: finalTitle, ingress: finalIngress || null }).eq("id", row.source_id);
          if (error) throw error;
          await syncEventFromNews(supabase, row.source_id);
        }
        const { error: upError } = await supabase.from("editorial_rewrites").update({
          status: decision,
          proposed_title: finalTitle,
          proposed_ingress: finalIngress || null,
          decided_at: decision === "forslag" ? null : new Date().toISOString(),
        }).eq("id", id);
        if (upError) throw upError;
        return new Response(JSON.stringify({ success: true }), { status: 200, headers: { "Content-Type": "application/json", ...cors } });
      }
      case "set-status": {
        const id = z.string().uuid().parse(body.id);
        const status = z.enum(["draft","review","approved","published","unpublished","archived"]).parse(body.status);
        const patch: Record<string, unknown> = { status };
        if (status === "published") {
          const { data: existing } = await supabase.from("partner_news").select("published_at").eq("id", id).maybeSingle();
          if (!existing?.published_at) patch.published_at = new Date().toISOString();
        }
        const { data, error } = await supabase.from("partner_news").update(patch).eq("id", id).select("*").maybeSingle();
        if (error) throw error;
        await syncEventFromNews(supabase, id);
        return new Response(JSON.stringify({ success: true, item: data }), { status: 200, headers: { "Content-Type": "application/json", ...cors } });
      }
      case "bulk-set-status": {
        const ids = z.array(z.string().uuid()).min(1).max(200).parse(body.ids);
        const status = z.enum(["draft","review","approved","published","unpublished","archived"]).parse(body.status);
        const patch: Record<string, unknown> = { status };
        if (status === "published") patch.published_at = new Date().toISOString();
        // Bevara ursprungligt publiceringsdatum för poster som redan varit publicerade
        const { data: existing } = await supabase
          .from("partner_news")
          .select("id, published_at")
          .in("id", ids);
        const alreadyPublished = (existing ?? []).filter((r: { published_at: string | null }) => r.published_at).map((r: { id: string }) => r.id);
        const fresh = ids.filter((id) => !alreadyPublished.includes(id));
        if (fresh.length > 0) {
          const { error } = await supabase.from("partner_news").update(patch).in("id", fresh);
          if (error) throw error;
        }
        if (alreadyPublished.length > 0) {
          const { error } = await supabase.from("partner_news").update({ status }).in("id", alreadyPublished);
          if (error) throw error;
        }
        for (const id of ids) await syncEventFromNews(supabase, id);
        return new Response(JSON.stringify({ success: true, updated: ids.length }), { status: 200, headers: { "Content-Type": "application/json", ...cors } });
      }
      case "delete": {

        const id = z.string().uuid().parse(body.id);
        await supabase.from("partner_events").delete().eq("admin_notes", `auto:partnernytt:${id}`);
        const { data: gone } = await supabase.from("partner_news").select("image_url").eq("id", id).maybeSingle();
        const { error } = await supabase.from("partner_news").delete().eq("id", id);
        if (error) throw error;
        // Ta bort den uppladdade bilden när ingen annan nyhet använder den, så att bildlänken slutar fungera.
        const key = String(gone?.image_url || "").match(/\/object\/sign\/partner-news-images\/(news\/[A-Za-z0-9._-]+)\?/)?.[1];
        if (key) {
          const { count } = await supabase.from("partner_news").select("id", { count: "exact", head: true }).like("image_url", `%/partner-news-images/${key}?%`);
          const { count: inEvents } = await supabase.from("partner_events").select("id", { count: "exact", head: true }).like("image_url", `%/partner-news-images/${key}?%`);
          if (!count && !inEvents) {
            const { error: rmErr } = await supabase.storage.from("partner-news-images").remove([key]);
            if (rmErr) console.error("remove news image", rmErr);
          }
        }
        return new Response(JSON.stringify({ success: true }), { status: 200, headers: { "Content-Type": "application/json", ...cors } });
      }
      case "upload-image": {
        const UploadSchema = z.object({
          file_base64: z.string().min(10),
          content_type: z.enum(["image/jpeg", "image/png", "image/webp", "image/gif"]),
          filename: z.string().trim().max(120).optional(),
        });
        const parsed = UploadSchema.safeParse(body);
        if (!parsed.success) {
          return new Response(JSON.stringify({ error: "Ogiltig bild", details: parsed.error.flatten().fieldErrors }), { status: 400, headers: { "Content-Type": "application/json", ...cors } });
        }
        const b64 = parsed.data.file_base64.replace(/^data:[^;]+;base64,/, "");
        const bin = atob(b64);
        // 5 MB limit
        if (bin.length > 5 * 1024 * 1024) {
          return new Response(JSON.stringify({ error: "Bilden är för stor (max 5 MB)" }), { status: 400, headers: { "Content-Type": "application/json", ...cors } });
        }
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        // Filens innehåll måste vara den bildtyp som anges; den uppgivna typen litas inte på.
        const image = checkImageUpload(bytes, parsed.data.content_type, { allow: ["png", "jpg", "webp", "gif"], maxBytes: 5 * 1024 * 1024 });
        if (!image.ok) {
          return new Response(JSON.stringify({ error: "Ogiltig bild" }), { status: 400, headers: { "Content-Type": "application/json", ...cors } });
        }
        const ext = parsed.data.content_type === "image/jpeg" ? "jpg"
          : parsed.data.content_type === "image/png" ? "png"
          : parsed.data.content_type === "image/webp" ? "webp"
          : "gif";
        const key = `news/${crypto.randomUUID()}.${ext}`;
        const { error: upErr } = await supabase.storage.from("partner-news-images").upload(key, bytes, {
          contentType: parsed.data.content_type,
          upsert: false,
        });
        if (upErr) throw upErr;
        // 10 years signed URL
        const { data: signed, error: signErr } = await supabase.storage.from("partner-news-images").createSignedUrl(key, 60 * 60 * 24 * 365 * 10);
        if (signErr) throw signErr;
        return new Response(JSON.stringify({ success: true, image_url: signed.signedUrl, path: key }), { status: 200, headers: { "Content-Type": "application/json", ...cors } });
      }
      case "import-image-url": {
        const url = z.string().url().max(2000).parse(body.url);
        const u = new URL(url);
        const host = u.hostname.toLowerCase();
        if (u.protocol !== "https:" || host === "localhost" || /^(\d+\.){3}\d+$/.test(host) || host.includes(":") || host.endsWith(".local") || host.endsWith(".internal")) {
          return new Response(JSON.stringify({ error: "Ogiltig bildadress" }), { status: 400, headers: { "Content-Type": "application/json", ...cors } });
        }
        // Bara partnerns egna webbplatser (registrerade i partnerregistret), d365.se och några
        // vanliga bild-CDN:er får hämtas, så funktionen kan inte användas mot godtyckliga sajter.
        const { data: sites } = await supabase.from("partners").select("website").not("website", "is", null);
        const allowedHosts = new Set<string>(["d365.se", "dynamicfactory.se"]);
        for (const r of sites || []) {
          try {
            const raw = String((r as { website: string }).website || "").trim();
            if (!raw) continue;
            const h = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`).hostname.toLowerCase().replace(/^www\./, "");
            if (h.includes(".")) allowedHosts.add(h);
          } catch { /* ignore */ }
        }
        const isAllowedImageHost = (raw: string) => {
          let h = "";
          try { h = new URL(raw).hostname.toLowerCase().replace(/^www\./, ""); } catch { return false; }
          if (IMAGE_CDN_SUFFIXES.some((c) => h === c || h.endsWith(`.${c}`))) return true;
          for (const a of allowedHosts) if (h === a || h.endsWith(`.${a}`)) return true;
          return false;
        };
        if (!isAllowedImageHost(url)) {
          return new Response(JSON.stringify({ error: "Bilden måste ligga på partnerns egen webbplats. Ladda annars upp den som fil." }), { status: 400, headers: { "Content-Type": "application/json", ...cors } });
        }
        const ctrl = new AbortController();
        const t = setTimeout(() => ctrl.abort(), 10000);
        let resp: Response;
        try {
          let current = url;
          let hops = 0;
          while (true) {
            if (!isAllowedImageHost(current) || !(await isPublicHttpsUrl(current))) {
              return new Response(JSON.stringify({ error: "Ogiltig bildadress" }), { status: 400, headers: { "Content-Type": "application/json", ...cors } });
            }
            resp = await fetch(current, { signal: ctrl.signal, redirect: "manual", headers: { "User-Agent": "Mozilla/5.0 (d365.se image import)", Accept: "image/*" } });
            const loc = resp.headers.get("location");
            if (resp.status >= 300 && resp.status < 400 && loc && hops < 3) {
              current = new URL(loc, current).toString();
              hops++;
              continue;
            }
            break;
          }
        } finally { clearTimeout(t); }
        const ct = (resp.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
        const allowed: Record<string, string> = { "image/jpeg": "jpg", "image/jpg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif" };
        if (!resp.ok || !allowed[ct]) {
          return new Response(JSON.stringify({ error: "Kunde inte hämta bilden" }), { status: 400, headers: { "Content-Type": "application/json", ...cors } });
        }
        const buf = new Uint8Array(await resp.arrayBuffer());
        if (buf.length > 5 * 1024 * 1024) {
          return new Response(JSON.stringify({ error: "Bilden är för stor (max 5 MB)" }), { status: 400, headers: { "Content-Type": "application/json", ...cors } });
        }
        const contentType = ct === "image/jpg" ? "image/jpeg" : ct;
        const key = `news/${crypto.randomUUID()}.${allowed[ct]}`;
        const { error: upErr } = await supabase.storage.from("partner-news-images").upload(key, buf, { contentType, upsert: false });
        if (upErr) throw upErr;
        const { data: signed, error: signErr } = await supabase.storage.from("partner-news-images").createSignedUrl(key, 60 * 60 * 24 * 365 * 10);
        if (signErr) throw signErr;
        return new Response(JSON.stringify({ success: true, image_url: signed.signedUrl, path: key }), { status: 200, headers: { "Content-Type": "application/json", ...cors } });
      }
      default:
        return new Response(JSON.stringify({ error: "Okänd åtgärd" }), { status: 400, headers: { "Content-Type": "application/json", ...cors } });
    }
  } catch (err) {
    console.error("manage-partner-news error", err);
    return new Response(JSON.stringify({ error: (err as Error).message || "Serverfel" }), { status: 500, headers: { "Content-Type": "application/json", ...cors } });
  }
});

function isPrivateIp(ip: string): boolean {
  const v = ip.toLowerCase();
  if (v.includes(":")) {
    return v === "::1" || v === "::" || v.startsWith("fc") || v.startsWith("fd") || v.startsWith("fe80") || v.startsWith("::ffff:");
  }
  const p = v.split(".").map(Number);
  if (p.length !== 4 || p.some((n) => isNaN(n))) return true;
  const [a, b] = p;
  return a === 0 || a === 10 || a === 127 || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || a >= 224;
}

/** Vanliga bild-CDN:er som partners webbplatser lägger sina bilder på. */
const IMAGE_CDN_SUFFIXES = [
  "hubspotusercontent-eu1.net", "hubspotusercontent-na1.net", "hubspotusercontent.com", "hubspot.net",
  "wp.com", "website-files.com", "squarespace-cdn.com", "wixstatic.com", "ctfassets.net", "cdn.sanity.io",
  "cloudinary.com", "imgix.net", "licdn.com", "azureedge.net", "blob.core.windows.net", "sitecorecontenthub.cloud",
];

async function isPublicHttpsUrl(raw: string): Promise<boolean> {
  let u: URL;
  try { u = new URL(raw); } catch { return false; }
  const host = u.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (u.protocol !== "https:" || (u.port && u.port !== "443")) return false;
  if (host === "localhost" || host.endsWith(".local") || host.endsWith(".internal") || host.includes(":") || /^(\d+\.){3}\d+$/.test(host)) return false;
  try {
    const ips: string[] = [];
    try { ips.push(...(await Deno.resolveDns(host, "A"))); } catch { /* none */ }
    try { ips.push(...(await Deno.resolveDns(host, "AAAA"))); } catch { /* none */ }
    if (ips.length === 0) return false;
    return ips.every((ip) => !isPrivateIp(ip));
  } catch {
    return false;
  }
}
