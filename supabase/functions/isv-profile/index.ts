// Publik (token-skyddad) självservice för ISV-leverantörer.
// Inbjudan gäller antingen en produkt (scope "solution") eller hela leverantören (scope "vendor").
// Allt som skickas in sparas som förslag i isv_submissions och granskas av redaktionen:
// inget publiceras, bekräftas eller verifieras automatiskt.
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { getCorsHeaders, json, cleanText, cleanList } from "../_shared/isvAuth.ts";
import { presentationFields } from '../_shared/isvPresentation.ts';
import { checkImageUpload, decodeBase64 } from "../_shared/imageUpload.ts";

const DELIVERY = ["native_isv", "external_saas", "integration_layer", "industry_solution"];
const GEO = ["Sverige", "Norden", "Europa", "Global"];
const PRODUCT_FIELDS =
  "solution_id, name, vendor, vendor_slug, category, short_description, what, when_fits, use_cases, combos, products, industry_focus, partner_slugs, vendor_website, delivery_model, geo, is_published, information_status, product_gallery, product_features, integration_evidence, partner_evidence, demo_video_url";

const pick = (v: unknown, allowed: string[]) => (typeof v === "string" && allowed.includes(v) ? v : null);
const url = (v: unknown) => {
  const t = cleanText(v, 300);
  return t && /^https?:\/\//i.test(t) ? t : null;
};

serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    const reqUrl = new URL(req.url);
    const token = (reqUrl.searchParams.get("token") || "").trim().slice(0, 100);
    if (!token || !/^[a-f0-9]{16,64}$/.test(token)) return json({ error: "Ogiltig länk" }, 400, corsHeaders);

    const { data: invitation } = await supabase
      .from("isv_invitations")
      .select("id, solution_id, solution_name, vendor_name, email, status, expires_at, scope, vendor_slug")
      .eq("token", token)
      .maybeSingle();

    if (!invitation) return json({ error: "Länken är ogiltig" }, 404, corsHeaders);
    if (new Date(invitation.expires_at) < new Date()) {
      return json({ error: "Länken har gått ut. Kontakta d365.se för en ny." }, 410, corsHeaders);
    }
    const isVendor = invitation.scope === "vendor" && !!invitation.vendor_slug;

    if (req.method === "GET" && reqUrl.searchParams.get("action") === "stats") {
      // Leverantörens egna siffror (endast egna produkter) bredvid katalogens totaler. Inga personuppgifter.
      let ids: string[] = [];
      let names: Record<string, string> = {};
      if (isVendor) {
        const { data } = await supabase.from("isv_solutions").select("solution_id, name").eq("vendor_slug", invitation.vendor_slug);
        (data || []).forEach((p) => { ids.push(p.solution_id); names[p.solution_id] = p.name; });
      } else if (invitation.solution_id) {
        ids = [invitation.solution_id]; names[invitation.solution_id] = invitation.solution_name;
      }
      const now = Date.now(), d30 = now - 30 * 864e5, d90 = now - 90 * 864e5;
      const rows: { page_path: string; visited_at: string; ip_anonymized: string | null }[] = [];
      for (let from = 0; from < 20000; from += 1000) {
        const { data } = await supabase.from("visitor_analytics").select("page_path, visited_at, ip_anonymized")
          .gte("visited_at", new Date(d90).toISOString())
          .or("page_path.ilike./isv/produkt/%,page_path.ilike.%tillagg%")
          .range(from, from + 999);
        if (!data?.length) break;
        rows.push(...data);
        if (data.length < 1000) break;
      }
      const idOf = (p: string) => { const m = p.match(/^\/isv\/produkt\/([^/?#]+)/i); return m ? decodeURIComponent(m[1]).toLowerCase() : null; };
      const own = new Set(ids.map((i) => i.toLowerCase()));
      const perProduct: Record<string, { views30d: number; views90d: number }> = {};
      ids.forEach((i) => (perProduct[i] = { views30d: 0, views90d: 0 }));
      const weeks: { week: string; views: number }[] = [];
      for (let w = 12; w >= 0; w--) weeks.push({ week: new Date(now - w * 7 * 864e5).toISOString().slice(0, 10), views: 0 });
      let views30 = 0, views90 = 0, siteProduct90 = 0, siteCatalog90 = 0;
      const visitors = new Set<string>(), siteVisitors = new Set<string>();
      for (const r of rows) {
        const t = new Date(r.visited_at).getTime();
        const id = idOf(r.page_path);
        if (!id) { siteCatalog90++; continue; }
        siteProduct90++;
        if (r.ip_anonymized) siteVisitors.add(r.ip_anonymized);
        if (!own.has(id)) continue;
        const key = ids.find((i) => i.toLowerCase() === id)!;
        views90++; perProduct[key].views90d++;
        if (t >= d30) { views30++; perProduct[key].views30d++; }
        if (r.ip_anonymized) visitors.add(r.ip_anonymized);
        const wi = Math.min(12, Math.max(0, 12 - Math.floor((now - t) / (7 * 864e5))));
        weeks[wi].views++;
      }
      return json({
        own: { views30d: views30, views90d: views90, visitors90d: visitors.size, productCount: ids.length },
        products: ids.map((i) => ({ id: i, name: names[i], ...perProduct[i] })).sort((a, b) => b.views90d - a.views90d),
        weeks,
        site: { productViews90d: siteProduct90, productVisitors90d: siteVisitors.size, catalogViews90d: siteCatalog90 },
      }, 200, corsHeaders);
    }

    if (req.method === "GET") {
      const { data: submissions } = await supabase
        .from("isv_submissions")
        .select("id, kind, solution_id, status, submitted_at, short_description, what, when_fits, use_cases, combos, products, industries, partner_slugs, vendor_website, contact_name, contact_email, notes, payload, confirm_information, request_publication")
        .eq("invitation_id", invitation.id)
        .order("submitted_at", { ascending: false });

      if (!isVendor) {
        // Endast leverantörens egna fält – aldrig interna admin-/säljkontakter
        const { data: override } = await supabase
          .from("isv_solution_overrides")
          .select("solution_id, short_description, what, when_fits, use_cases, combos, products, industries, partner_slugs, vendor_name, vendor_website, vendor_contact_name, vendor_contact_email, vendor_updated_at")
          .eq("solution_id", invitation.solution_id)
          .maybeSingle();
        const submission = (submissions || []).find((s) => s.kind === "solution_update") || null;
        // Produktens nuvarande bilder och video följer med, så att ett nytt inskick inte tömmer dem av misstag.
        const { data: media } = await supabase.from("isv_solutions").select("product_gallery, product_features, demo_video_url").eq("solution_id", invitation.solution_id).maybeSingle();
        return json({ invitation, override: override || null, submission, media: media || null }, 200, corsHeaders);
      }

      const [{ data: vendor }, { data: internal }, { data: products }] = await Promise.all([
        supabase.from("isv_vendors").select("slug, name, website, description, logo_url, information_status").eq("slug", invitation.vendor_slug).maybeSingle(),
        supabase.from("isv_vendor_internal").select("contact_name, contact_email").eq("vendor_slug", invitation.vendor_slug).maybeSingle(),
        supabase.from("isv_solutions").select(PRODUCT_FIELDS).eq("vendor_slug", invitation.vendor_slug).order("name"),
      ]);
      const ids = (products || []).map((p) => p.solution_id);
      const { data: overrides } = ids.length
        ? await supabase.from("isv_solution_overrides").select("solution_id, short_description, what, when_fits, use_cases, combos, products, industries, partner_slugs, vendor_website").in("solution_id", ids)
        : { data: [] };
      return json({
        invitation,
        vendor: vendor ? { ...vendor, contact_name: internal?.contact_name ?? null, contact_email: internal?.contact_email ?? null } : null,
        products: products || [],
        overrides: overrides || [],
        submissions: submissions || [],
      }, 200, corsHeaders);
    }

    if (req.method === "POST") {
      const body = await req.json();
      // Bilduppladdning (logotyp eller säljarfoto): sparas i lagringen, länken följer med inskicket.
      // Produktbild: skärmbild eller produktfoto som leverantören laddar upp. Visas först när redaktionen godkänt inskicket.
      if (body?.upload === "product_image") {
        const b64 = String(body?.data || "");
        if (b64.length > 5_600_000) return json({ error: "Bilden får vara högst 4 MB" }, 400, corsHeaders);
        const bytes = decodeBase64(b64);
        if (!bytes) return json({ error: "Ogiltig bild" }, 400, corsHeaders);
        const image = checkImageUpload(bytes, body?.content_type, { allow: ["png", "jpg", "webp"], maxBytes: 4 * 1024 * 1024 });
        if (!image.ok) return json({ error: `Produktbilden måste vara PNG, JPG eller WebP. ${image.error}` }, 400, corsHeaders);
        const path = `isv-profil/${invitation.vendor_slug || invitation.solution_id}/produktbild-${crypto.randomUUID().slice(0, 8)}.${image.kind}`;
        const { error: upErr } = await supabase.storage.from("partner-documents").upload(path, bytes, { contentType: image.contentType, upsert: false });
        if (upErr) { console.error("isv-profile upload", upErr); return json({ error: "Kunde inte ladda upp bilden" }, 400, corsHeaders); }
        const { data: pub } = supabase.storage.from("partner-documents").getPublicUrl(path);
        return json({ url: pub.publicUrl }, 200, corsHeaders);
      }
      if (body?.upload === "logo" || body?.upload === "photo") {
        if (!isVendor && body.upload !== "photo") return json({ error: "Logotyp laddas upp i leverantörsprofilen" }, 400, corsHeaders);
        const b64 = String(body?.data || "");
        if (b64.length > 2_800_000) return json({ error: "Bilden får vara högst 2 MB" }, 400, corsHeaders);
        const bytes = decodeBase64(b64);
        if (!bytes) return json({ error: "Ogiltig bild" }, 400, corsHeaders);
        // Innehållet kontrolleras, inte bara den uppgivna filtypen. SVG tillåts bara för logotyper och bara som ren vektorbild.
        const image = checkImageUpload(bytes, body?.content_type, { allow: body.upload === "photo" ? ["png", "jpg", "webp"] : ["png", "jpg", "webp", "svg"], maxBytes: 2 * 1024 * 1024 });
        if (!image.ok) return json({ error: body.upload === "photo" ? `Fotot måste vara PNG, JPG eller WebP. ${image.error}` : `Logotypen måste vara PNG, JPG, WebP eller SVG. ${image.error}` }, 400, corsHeaders);
        const ext = image.kind;
        const path = `isv-profil/${invitation.vendor_slug || invitation.solution_id}/${body.upload}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
        const { error: upErr } = await supabase.storage.from("partner-documents").upload(path, bytes, { contentType: image.contentType, upsert: false });
        if (upErr) { console.error("isv-profile upload", upErr); return json({ error: "Kunde inte ladda upp bilden" }, 400, corsHeaders); }
        const { data: pub } = supabase.storage.from("partner-documents").getPublicUrl(path);
        return json({ url: pub.publicUrl }, 200, corsHeaders);
      }
      if (cleanText(body?.company_website_hp, 200)) return json({ success: true }, 200, corsHeaders);

      const kind = isVendor ? pick(body?.kind, ["vendor_profile", "solution_update", "new_solution"]) : "solution_update";
      if (!kind) return json({ error: "Okänd typ av inskick" }, 400, corsHeaders);

      const base = {
        invitation_id: invitation.id,
        kind,
        vendor_slug: isVendor ? invitation.vendor_slug : null,
        contact_name: cleanText(body?.contact_name, 200),
        contact_email: cleanText(body?.contact_email, 200),
        notes: cleanText(body?.notes, 2000),
        confirm_information: body?.confirm_information === true,
        status: "pending",
        submitted_at: new Date().toISOString(),
      };

      let row: Record<string, unknown>;
      if (kind === "vendor_profile") {
        const payload = {
          website: url(body?.website),
          description: cleanText(body?.description, 2000),
          logo_url: url(body?.logo_url),
          contact_photo_url: url(body?.contact_photo_url),
        };
        if (!payload.description && !payload.website && !payload.logo_url && !payload.contact_photo_url && !base.confirm_information) {
          return json({ error: "Fyll i en uppgift eller bekräfta att profilen stämmer" }, 400, corsHeaders);
        }
        row = { ...base, solution_id: `vendor:${invitation.vendor_slug}`, payload };
      } else {
        let solution_id: string;
        const payload: Record<string, unknown> = {
          ...presentationFields(body, false),
          delivery_model: pick(body?.delivery_model, DELIVERY),
          geo: cleanList(body?.geo, 4, 40).filter((g) => GEO.includes(g)),
          sales_contact_name: cleanText(body?.sales_contact_name, 200),
          sales_contact_email: cleanText(body?.sales_contact_email, 200),
          sales_contact_phone: cleanText(body?.sales_contact_phone, 60),
          sales_contact_photo_url: url(body?.sales_contact_photo_url),
        };
        if (kind === "new_solution") {
          const name = cleanText(body?.name, 200);
          if (!name) return json({ error: "Ange produktens namn" }, 400, corsHeaders);
          payload.name = name;
          payload.category = cleanText(body?.category, 100);
          const slug = name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 60);
          solution_id = `${slug}-${crypto.randomUUID().slice(0, 6)}`;
        } else {
          solution_id = isVendor ? cleanText(body?.solution_id, 100) || "" : invitation.solution_id;
          if (isVendor) {
            const { data: own } = await supabase.from("isv_solutions").select("solution_id").eq("solution_id", solution_id).eq("vendor_slug", invitation.vendor_slug).maybeSingle();
            if (!own) return json({ error: "Produkten tillhör inte leverantören" }, 403, corsHeaders);
          }
        }
        row = {
          ...base,
          solution_id,
          payload,
          request_publication: body?.request_publication === true,
          short_description: cleanText(body?.short_description, 400),
          what: cleanText(body?.what, 4000),
          when_fits: cleanText(body?.when_fits, 4000),
          use_cases: cleanList(body?.use_cases, 12, 300),
          combos: cleanList(body?.combos, 12, 300),
          products: cleanList(body?.products, 12, 100),
          industries: cleanList(body?.industries, 25, 100),
          partner_slugs: cleanList(body?.partner_slugs, 100, 120),
          vendor_website: url(body?.vendor_website),
        };
        if (!row.short_description && !row.what) return json({ error: "Fyll i minst en kort beskrivning" }, 400, corsHeaders);
        if (!(row.products as string[]).length) return json({ error: "Välj minst en Dynamics 365-produkt" }, 400, corsHeaders);
      }

      const { error } = await supabase.from("isv_submissions").insert(row);
      if (error) {
        console.error("isv-profile insert", error);
        return json({ error: "Kunde inte spara inskicket" }, 400, corsHeaders);
      }
      const submittedAt = String(base.submitted_at);
      // Leverantörens egen uppdatering sparar datumet direkt (även för verifierade poster),
      // så att redaktionen ser att uppgifterna behöver kontrolleras och verifieras på nytt.
      if (kind === "vendor_profile") {
        await supabase.from("isv_vendors").update({ vendor_updated_at: submittedAt }).eq("slug", invitation.vendor_slug);
      } else if (kind === "solution_update") {
        await supabase.from("isv_solutions").update({ vendor_updated_at: submittedAt }).eq("solution_id", row.solution_id as string);
      }
      await supabase.from("isv_invitations").update({ status: "submitted", submitted_at: new Date().toISOString() }).eq("id", invitation.id);
      return json({ success: true }, 200, corsHeaders);
    }

    return json({ error: "Method not allowed" }, 405, corsHeaders);
  } catch (e) {
    console.error("isv-profile error", e);
    return json({ error: "Internal error" }, 500, corsHeaders);
  }
});
