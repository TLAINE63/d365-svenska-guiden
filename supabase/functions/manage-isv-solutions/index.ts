import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { presentationFields } from '../_shared/isvPresentation.ts';
import { isvStats, periodFromDays } from '../_shared/isvStats.ts';
import { sessionRoleIsCurrent } from "../_shared/sessionRole.ts";
import { checkImageUpload, decodeBase64 } from "../_shared/imageUpload.ts";

const ALLOWED_ORIGINS = [
  "https://d365.se",
  "https://www.d365.se",
  "http://localhost:5173",
  "http://localhost:8080",
];

function getCorsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("origin") || "";
  const allowed = ALLOWED_ORIGINS.includes(origin)
    || origin.endsWith(".lovableproject.com")
    || origin.endsWith(".lovable.app");
  return {
    "Access-Control-Allow-Origin": allowed ? origin : ALLOWED_ORIGINS[0],
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  };
}

function base64UrlToBase64(s: string) {
  let b = s.replace(/-/g, "+").replace(/_/g, "/");
  while (b.length % 4) b += "=";
  return b;
}
function base64UrlDecode(s: string): Uint8Array {
  const bin = atob(base64UrlToBase64(s));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}
async function verifyJWT(token: string, secret: string) {
  try {
    const [h, p, sig] = token.split(".");
    if (!h || !p || !sig) return false;
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey(
      "raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]
    );
    const ok = await crypto.subtle.verify(
      "HMAC", key, base64UrlDecode(sig) as unknown as BufferSource, enc.encode(`${h}.${p}`)
    );
    if (!ok) return false;
    const payload = JSON.parse(atob(base64UrlToBase64(p)));
    if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) return false;
    if (!(await sessionRoleIsCurrent(payload))) return false;
    return typeof payload.role === "string" ? payload.role : false;
  } catch { return false; }
}

const clean = (v: unknown, max = 4000): string | null => {
  if (typeof v !== "string") return null;
  const t = v.trim();
  return t ? t.slice(0, max) : null;
};
const cleanList = (v: unknown, max = 20): string[] | null => {
  if (!Array.isArray(v)) return null;
  const list = v
    .map((x) => (typeof x === "string" ? x.trim().slice(0, 500) : ""))
    .filter(Boolean)
    .slice(0, max);
  return list.length ? list : null;
};

serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const auth = req.headers.get("authorization") || "";
    const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
    const secret = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    const role = token ? await verifyJWT(token, secret) : false;
    const url0 = new URL(req.url);
    // Redaktion (editor) hanterar ISV-katalogen fullt ut, samma behörighet som admin
    // (Thomas beslut 2026-11-05), inklusive radering och kommersiella fält.
    void url0;
    const isEditor = false;
    if (!(role === "admin" || role === "editor")) {
      return json({ error: "Unauthorized" }, 401, corsHeaders);
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const url = new URL(req.url);
    const action = url.searchParams.get("action") || "list";

    if (action === "list" && req.method === "GET") {
      const { data, error } = await supabase
        .from("isv_solution_overrides")
        .select("*");
      if (error) throw error;
      return json({ overrides: data || [] }, 200, corsHeaders);
    }

    if (action === "save" && req.method === "POST") {
      const body = await req.json();
      const solution_id = clean(body?.solution_id, 100);
      if (!solution_id) return json({ error: "solution_id krävs" }, 400, corsHeaders);

      const payload = {
        solution_id,
        short_description: clean(body?.short_description, 400),
        what: clean(body?.what),
        when_fits: clean(body?.when_fits),
        use_cases: cleanList(body?.use_cases),
        combos: cleanList(body?.combos),
        products: cleanList(body?.products, 12) || [],
        industries: cleanList(body?.industries, 25) || [],
        partner_slugs: cleanList(body?.partner_slugs, 100, 120) || [],
        vendor_name: clean(body?.vendor_name, 200),
        vendor_website: clean(body?.vendor_website, 300),
        admin_contact_name: clean(body?.admin_contact_name, 200),
        admin_contact_email: clean(body?.admin_contact_email, 200),
        admin_contact_phone: clean(body?.admin_contact_phone, 60),
        sales_contact_name: clean(body?.sales_contact_name, 200),
        sales_contact_email: clean(body?.sales_contact_email, 200),
        sales_contact_phone: clean(body?.sales_contact_phone, 60),
        updated_at: new Date().toISOString(),
      };

      const { data, error } = await supabase
        .from("isv_solution_overrides")
        .upsert(payload, { onConflict: "solution_id" })
        .select()
        .single();
      if (error) return json({ error: error.message }, 400, corsHeaders);
      return json({ override: data }, 200, corsHeaders);
    }

    if (action === "reset" && req.method === "DELETE") {
      const id = url.searchParams.get("solution_id");
      if (!id) return json({ error: "solution_id krävs" }, 400, corsHeaders);
      const { error } = await supabase
        .from("isv_solution_overrides")
        .delete()
        .eq("solution_id", id);
      if (error) return json({ error: error.message }, 400, corsHeaders);
      return json({ success: true }, 200, corsHeaders);
    }

    // ── Lösningar skapade i admin (tabellen isv_solutions) ────────────────
    if (action === "list_solutions" && req.method === "GET") {
      const { data, error } = await supabase
        .from("isv_solutions")
        .select("*")
        .order("vendor", { ascending: true })
        .order("name", { ascending: true });
      if (error) throw error;
      return json({ solutions: data || [] }, 200, corsHeaders);
    }

    if ((action === "create_solution" || action === "update_solution") && req.method === "POST") {
      const body = await req.json();
      const solution_id = clean(body?.solution_id, 100)
        ?.toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
      const name = clean(body?.name, 200);
      const vendor = clean(body?.vendor, 200);
      if (!solution_id || !name || !vendor) {
        return json({ error: "solution_id, namn och leverantör krävs" }, 400, corsHeaders);
      }

      const DELIVERY = ["native_isv", "external_saas", "integration_layer", "industry_solution"];
      const RELEVANCE = ["yes", "partial", "no"];
      const pick = (v: unknown, allowed: string[]): string | null => {
        const t = clean(v, 40);
        return t && allowed.includes(t) ? t : null;
      };

      const payload: Record<string, unknown> = {
        solution_id,
        name,
        vendor,
        vendor_slug: clean(body?.vendor_slug, 120)
          ?.toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, "") || null,
        short_description: clean(body?.short_description, 400),
        category: clean(body?.category, 100) || "Integration / iPaaS",
        subcategory: clean(body?.subcategory, 120),
        solution_kind: pick(body?.solution_kind, ["bransch", "funktion", "teknik"]),
        appsource_url: (() => { const u = clean(body?.appsource_url, 500); return u && /^https:\/\/(marketplace\.microsoft\.com|appsource\.microsoft\.com)\//i.test(u) ? u : null; })(),
        appsource_rating: (() => { const n = Number(String(body?.appsource_rating ?? "").replace(",", ".")); return String(body?.appsource_rating ?? "").trim() && Number.isFinite(n) && n >= 0 && n <= 5 ? Math.round(n * 100) / 100 : null; })(),
        appsource_rating_count: (() => { const n = parseInt(String(body?.appsource_rating_count ?? ""), 10); return Number.isFinite(n) && n >= 0 ? n : null; })(),
        delivery_model: pick(body?.delivery_model, DELIVERY) || "native_isv",
        type: clean(body?.type, 100) || "BC-native (ISV)",
        tier: clean(body?.tier, 40) || "Tier 2",
        business_central_relevance: pick(body?.business_central_relevance, RELEVANCE),
        finance_relevance: pick(body?.finance_relevance, RELEVANCE),
        supply_chain_relevance: pick(body?.supply_chain_relevance, RELEVANCE),
        sales_relevance: pick(body?.sales_relevance, RELEVANCE),
        customer_insights_relevance: pick(body?.customer_insights_relevance, RELEVANCE),
        customer_service_relevance: pick(body?.customer_service_relevance, RELEVANCE),
        field_service_relevance: pick(body?.field_service_relevance, RELEVANCE),
        contact_center_relevance: pick(body?.contact_center_relevance, RELEVANCE),
        source_status: clean(body?.source_status, 80),
        lifecycle_status: pick(body?.lifecycle_status, ["active", "end_of_sale", "legacy", "discontinued"]) || "active",
        lifecycle_note: clean(body?.lifecycle_note, 500),
        successor_solution_id: clean(body?.successor_solution_id, 100),
        best_for: clean(body?.best_for, 1000),
        considerations: clean(body?.considerations, 1000),
        source_url: clean(body?.source_url, 500),
        verified_at: clean(body?.verified_at, 40),
        editorial_tier: clean(body?.editorial_tier, 40),
        nordic_relevance: clean(body?.nordic_relevance, 40),
        publication_wave: clean(body?.publication_wave, 40),
        tags: cleanList(body?.tags, 15) || [],
        industries: cleanList(body?.industries, 15) || [],
        geo: cleanList(body?.geo, 5) || [],
        what: clean(body?.what),
        use_cases: cleanList(body?.use_cases, 20) || [],
        when_fits: clean(body?.when_fits),
        combos: cleanList(body?.combos, 20) || [],
        products: cleanList(body?.products, 12) || [],
        industry_focus: cleanList(body?.industry_focus, 25) || [],
        partner_slugs: cleanList(body?.partner_slugs, 100) || [],
        vendor_website: clean(body?.vendor_website, 300),
        is_published: body?.is_published !== false,
        sort_order: Number.isFinite(body?.sort_order) ? Number(body.sort_order) : 0,
        updated_at: new Date().toISOString(),
      };


      const { data, error } = await supabase
        .from("isv_solutions")
        .upsert(payload, { onConflict: "solution_id" })
        .select()
        .single();
      if (error) return json({ error: error.message }, 400, corsHeaders);
      return json({ solution: data }, 200, corsHeaders);
    }

    if (action === "toggle_solution" && req.method === "POST") {
      const body = await req.json();
      const id = clean(body?.solution_id, 100);
      if (!id) return json({ error: "solution_id krävs" }, 400, corsHeaders);
      const { data, error } = await supabase
        .from("isv_solutions")
        .update({ is_published: body?.is_published === true, updated_at: new Date().toISOString() })
        .eq("solution_id", id)
        .select()
        .single();
      if (error) return json({ error: error.message }, 400, corsHeaders);
      return json({ solution: data }, 200, corsHeaders);
    }

    if (action === "delete_solution" && req.method === "DELETE") {
      const id = url.searchParams.get("solution_id");
      if (!id) return json({ error: "solution_id krävs" }, 400, corsHeaders);
      const { error } = await supabase.from("isv_solutions").delete().eq("solution_id", id);
      if (error) return json({ error: error.message }, 400, corsHeaders);
      return json({ success: true }, 200, corsHeaders);
    }

    // ── Sprint 1.9: status för leverantör och produkt, satt manuellt av redaktionen ──
    // Den publika informationsstatusen härleds i databasen ur verifiering och bekräftelse.
    // Leverantör och produkt uppdateras alltid var för sig och påverkar aldrig varandra.
    const SOURCES = ["d365_research", "d365_ai_research", "vendor_submitted", "mixed"];
    const CONFIRM = ["not_confirmed", "confirmed"];
    const VERIFY = ["not_reviewed", "reviewed", "partially_verified", "verified", "verification_expired"];
    const pickV = (v: unknown, allowed: string[]) => (typeof v === "string" && allowed.includes(v) ? v : undefined);
    const dateV = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : v === null ? null : undefined);
    const boolV = (v: unknown) => (typeof v === "boolean" ? v : undefined);
    const statusFields = (body: Record<string, unknown>, sourceKey: string, premiumKey: string) => {
      const out: Record<string, unknown> = {
        [sourceKey]: pickV(body[sourceKey], SOURCES),
        confirmation_status: pickV(body.confirmation_status, CONFIRM),
        verification_status: pickV(body.verification_status, VERIFY),
        last_verified_date: dateV(body.last_verified_date),
        [premiumKey]: boolV(body[premiumKey]),
        publish_d365: boolV(body.publish_d365),
        publish_businesscentral: boolV(body.publish_businesscentral),
        publish_d365guide: boolV(body.publish_d365guide),
      };
      if (isEditor) delete out[premiumKey];
      for (const k of Object.keys(out)) if (out[k] === undefined) delete out[k];
      return out;
    };

    // Besök per produkt och tilläggsområde (endast aggregat), admin och redaktion.
    if (action === "product_stats" && req.method === "GET") {
      const period = periodFromDays(url.searchParams.get("days"));
      if (!period) return json({ error: "Ogiltigt antal dagar" }, 400, corsHeaders);
      return json(await isvStats(supabase, period.from, period.to), 200, corsHeaders);
    }

    // Aktualitet: när leverantören själv uppdaterade och när d365.se senast verifierade.
    if (action === "list_freshness" && req.method === "GET") {
      const [{ data: vendors, error: vErr }, { data: products, error: pErr }] = await Promise.all([
        supabase.from("isv_vendors").select("slug, name, information_status, last_verified_date, vendor_updated_at").order("name"),
        supabase.from("isv_solutions").select("solution_id, name, vendor, information_status, last_verified_date, vendor_updated_at").order("name"),
      ]);
      if (vErr || pErr) throw vErr || pErr;
      return json({ vendors: vendors || [], products: products || [] }, 200, corsHeaders);
    }

    if (action === "list_status" && req.method === "GET") {
      const [{ data: vendors, error: vErr }, { data: internal }, { data: products, error: pErr }] = await Promise.all([
        supabase.from("isv_vendors").select("slug, name, website, logo_url, office_scope, office_city, office_country, publication_status, profile_source, confirmation_status, verification_status, last_verified_date, vendor_updated_at, information_status, premium_vendor, extra_premium_products, gtm_model, publish_d365, publish_businesscentral, publish_d365guide").order("name"),
        supabase.from("isv_vendor_internal").select("vendor_slug, buyer_opportunity_agreement_status, contact_name, contact_email, contact_phone"),
        supabase.from("isv_solutions").select("solution_id, name, vendor, vendor_slug, logo_url, is_published, product_source, confirmation_status, verification_status, last_verified_date, vendor_updated_at, information_status, premium_product, demo_video_url, customer_cases, product_gallery, product_features, integration_evidence, partner_evidence, publish_d365, publish_businesscentral, publish_d365guide").order("vendor").order("name"),
      ]);
      if (vErr || pErr) throw vErr || pErr;
      const boa = new Map((internal || []).map((r) => [r.vendor_slug, r.buyer_opportunity_agreement_status]));
      const vc = new Map((internal || []).map((r) => [r.vendor_slug, { contact_name: r.contact_name, contact_email: r.contact_email, contact_phone: r.contact_phone }]));
      const { data: ovRows } = await supabase.from("isv_solution_overrides").select("solution_id, sales_contact_name, sales_contact_email, sales_contact_phone");
      const pc = new Map((ovRows || []).map((r) => [r.solution_id, { contact_name: r.sales_contact_name, contact_email: r.sales_contact_email, contact_phone: r.sales_contact_phone }]));
      const { data: bcRows } = await supabase.from("isv_bc_presentation").select("*");
      const bc = new Map((bcRows || []).map((r) => [r.solution_id, r]));
      const { data: events, error: statsError } = await supabase.from('funnel_events').select('event_name,metadata').in('event_name', ['isv_product_viewed', 'isv_product_selfservice_clicked']).gte('occurred_at', new Date(Date.now() - 30 * 86400000).toISOString()).limit(10000);
      if (statsError) throw statsError;
      const statistics = new Map<string, { views: number; clicks: number }>();
      for (const event of events || []) {
        const id = event.metadata?.product_id;
        if (typeof id !== 'string') continue;
        const count = statistics.get(id) || { views: 0, clicks: 0 };
        if (event.event_name === 'isv_product_viewed') count.views++; else count.clicks++;
        statistics.set(id, count);
      }
      return json({
        vendors: (vendors || []).map((v) => ({ ...v, buyer_opportunity_agreement_status: boa.get(v.slug) || "none", contact: vc.get(v.slug) || null })),
        products: (products || []).map((p) => ({ ...p, statistics: statistics.get(p.solution_id) || { views: 0, clicks: 0 }, bc_presentation: bc.get(p.solution_id) || null, contact: pc.get(p.solution_id) || null, vendor_contact: p.vendor_slug ? vc.get(p.vendor_slug) || null : null })),
      }, 200, corsHeaders);
    }

    if (action === "set_vendor_status" && req.method === "POST") {
      const body = await req.json();
      const slug = clean(body?.slug, 120);
      if (!slug) return json({ error: "slug krävs" }, 400, corsHeaders);
      const fields = statusFields(body || {}, "profile_source", "premium_vendor");
      if (body && 'extra_premium_products' in body) {
        const n = body.extra_premium_products;
        if (!Number.isInteger(n) || n < 0) return json({ error: "Antalet extra Premiumprodukter måste vara ett heltal från 0" }, 400, corsHeaders);
        fields.extra_premium_products = n;
      }
      const pub = pickV(body?.publication_status, ["draft", "submitted", "published", "hidden"]);
      if (pub) fields.publication_status = pub;
      // Försäljningsmodell: kommersiellt fält, bara admin. Tom sträng = okänt.
      if (!isEditor && body && "gtm_model" in body) {
        const g = body.gtm_model === "" || body.gtm_model === null ? null : pickV(body.gtm_model, ["direkt", "partner", "hybrid"]);
        if (g !== undefined) fields.gtm_model = g;
      }
      if (body && "office_scope" in body) {
        fields.office_scope = body.office_scope === "" || body.office_scope === null ? null : (pickV(body.office_scope, ["se", "nordic", "hq"]) ?? null);
      }
      if (body && "office_city" in body) fields.office_city = clean(body.office_city, 100);
      if (body && "office_country" in body) fields.office_country = clean(body.office_country, 100);
      if (Object.keys(fields).length) {
        const { error } = await supabase.from("isv_vendors").update({ ...fields, updated_at: new Date().toISOString() }).eq("slug", slug);
        if (error) return json({ error: error.message }, 400, corsHeaders);
      }
      const boaV = isEditor ? undefined : pickV(body?.buyer_opportunity_agreement_status, ["none", "offered", "signed", "ended"]);
      if (boaV) {
        const { error } = await supabase.from("isv_vendor_internal").upsert({ vendor_slug: slug, buyer_opportunity_agreement_status: boaV }, { onConflict: "vendor_slug" });
        if (error) return json({ error: error.message }, 400, corsHeaders);
      }
      return json({ success: true }, 200, corsHeaders);
    }

    // Kontaktuppgifter: leverantörens sparas internt; produkten ärver dem om egen säljkontakt saknas.
    if (action === "set_contact" && req.method === "POST") {
      const body = await req.json();
      const kind = body?.kind === "product" ? "product" : body?.kind === "vendor" ? "vendor" : null;
      const key = clean(body?.key, 120);
      if (!kind || !key) return json({ error: "kind och key krävs" }, 400, corsHeaders);
      const name = clean(body?.contact_name, 200);
      const email = clean(body?.contact_email, 254);
      const phone = clean(body?.contact_phone, 40);
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "Ogiltig e-postadress" }, 400, corsHeaders);
      const { error } = kind === "vendor"
        ? await supabase.from("isv_vendor_internal").upsert({ vendor_slug: key, contact_name: name, contact_email: email, contact_phone: phone }, { onConflict: "vendor_slug" })
        : await supabase.from("isv_solution_overrides").upsert({ solution_id: key, sales_contact_name: name, sales_contact_email: email, sales_contact_phone: phone }, { onConflict: "solution_id" });
      if (error) return json({ error: error.message }, 400, corsHeaders);
      return json({ success: true }, 200, corsHeaders);
    }

    // Logotyp för leverantör eller produkt. Bara PNG, JPEG och WebP (inga SVG), högst 1 MB.
    if (action === "upload_logo" && req.method === "POST") {
      const body = await req.json();
      const kind = body?.kind === "product" ? "product" : body?.kind === "vendor" ? "vendor" : null;
      const key = clean(body?.key, 120);
      if (!kind || !key) return json({ error: "kind och key krävs" }, 400, corsHeaders);
      if (body?.remove === true) {
        const { error } = kind === "vendor"
          ? await supabase.from("isv_vendors").update({ logo_url: null }).eq("slug", key)
          : await supabase.from("isv_solutions").update({ logo_url: null }).eq("solution_id", key);
        if (error) return json({ error: error.message }, 400, corsHeaders);
        return json({ success: true, logo_url: null }, 200, corsHeaders);
      }
      // Innehållet kontrolleras, inte bara den uppgivna filtypen; lagrad typ kommer från innehållet.
      const bytes = decodeBase64(body?.data);
      if (!bytes) return json({ error: "Bara PNG, JPEG eller WebP" }, 400, corsHeaders);
      const image = checkImageUpload(bytes, body?.content_type, { allow: ["png", "jpg", "webp"], maxBytes: 1024 * 1024 });
      if (!image.ok) return json({ error: image.error }, 400, corsHeaders);
      const ext = image.kind;
      // Bara befintliga leverantörer och produkter kan få en logotyp.
      const target = kind === "vendor"
        ? await supabase.from("isv_vendors").select("slug").eq("slug", key).maybeSingle()
        : await supabase.from("isv_solutions").select("solution_id").eq("solution_id", key).maybeSingle();
      if (target.error || !target.data) return json({ error: "Leverantören eller produkten finns inte" }, 404, corsHeaders);
      const safe = key.toLowerCase().replace(/[^a-z0-9-]+/g, "-");
      const path = `isv/${kind}/${safe}-${Date.now()}.${ext}`;
      const up = await supabase.storage.from("partner-logos").upload(path, bytes, { contentType: image.contentType, upsert: true });
      if (up.error) return json({ error: up.error.message }, 400, corsHeaders);
      const logo_url = supabase.storage.from("partner-logos").getPublicUrl(path).data.publicUrl;
      const { error } = kind === "vendor"
        ? await supabase.from("isv_vendors").update({ logo_url }).eq("slug", key)
        : await supabase.from("isv_solutions").update({ logo_url }).eq("solution_id", key);
      if (error) return json({ error: error.message }, 400, corsHeaders);
      return json({ success: true, logo_url }, 200, corsHeaders);
    }

    if (action === "set_product_status" && req.method === "POST") {
      const body = await req.json();
      const id = clean(body?.solution_id, 100);
      if (!id) return json({ error: "solution_id krävs" }, 400, corsHeaders);
      const fields = statusFields(body || {}, "product_source", "premium_product");
      if (typeof body?.is_published === "boolean") fields.is_published = body.is_published;
      try { Object.assign(fields, presentationFields(body, true)); } catch { return json({ error: 'Ogiltigt produktinnehåll' }, 400, corsHeaders); }
      // Demo/video och kundcase: redaktionellt innehåll, sparas bara när fälten skickas.
      if (body && "demo_video_url" in body) {
        const v = clean(body.demo_video_url, 500);
        if (v && !/^https:\/\//i.test(v)) return json({ error: "Videolänken måste börja med https://" }, 400, corsHeaders);
        fields.demo_video_url = v || null;
      }
      if (body && Array.isArray(body.customer_cases)) {
        fields.customer_cases = (body.customer_cases as unknown[]).slice(0, 3).map((c) => {
          const o = (c || {}) as Record<string, unknown>;
          const url = clean(o.url, 500);
          return { title: clean(o.title, 120), text: clean(o.text, 600), url: url && /^https:\/\//i.test(url) ? url : null };
        }).filter((c) => c.title);
      }
      if (!Object.keys(fields).length) return json({ error: "Inga fält att spara" }, 400, corsHeaders);
      const { error } = await supabase.from("isv_solutions").update({ ...fields, updated_at: new Date().toISOString() }).eq("solution_id", id);
      if (error) return json({ error: error.message }, 400, corsHeaders);
      return json({ success: true }, 200, corsHeaders);
    }

    // Sprint 2.0: egen presentation på businesscentral.se. Kärndata och status ändras aldrig här.
    if (action === "set_bc_presentation" && req.method === "POST") {
      const body = await req.json();
      const id = clean(body?.solution_id, 100);
      if (!id) return json({ error: "solution_id krävs" }, 400, corsHeaders);
      const slug = clean(body?.bc_slug, 120)?.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || null;
      const row = {
        solution_id: id,
        bc_slug: slug,
        bc_intro: clean(body?.bc_intro, 1000),
        bc_seo_title: clean(body?.bc_seo_title, 70),
        bc_seo_description: clean(body?.bc_seo_description, 160),
        bc_editorial_context: clean(body?.bc_editorial_context, 4000),
        bc_use_case: clean(body?.bc_use_case, 40),
      };
      const { error } = await supabase.from("isv_bc_presentation").upsert(row, { onConflict: "solution_id" });
      if (error) return json({ error: error.message }, 400, corsHeaders);
      return json({ success: true }, 200, corsHeaders);
    }

    return json({ error: "Unknown action" }, 400, corsHeaders);
  } catch (e) {
    console.error("manage-isv-solutions error", e);
    return json({ error: "Internal error" }, 500, corsHeaders);
  }
});

function json(body: unknown, status: number, headers: Record<string, string>) {
  return new Response(JSON.stringify(body), {
    status, headers: { ...headers, "Content-Type": "application/json" }
  });
}
