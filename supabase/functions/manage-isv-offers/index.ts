import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { createClient } from 'npm:@supabase/supabase-js@2';
import { z } from 'npm:zod@3.23.8';
import { verifyAdminJWT } from '../_shared/isvAuth.ts';

/**
 * Redaktionens kampanjvy för ISV Presence (admin och redaktör). Läser befintliga ISV-register,
 * skapar en personlig erbjudandelänk per leverantör och håller kampanjens status på samma rad.
 * Skickar aldrig e-post och ändrar aldrig publicering, verifiering eller Presence-status.
 */
const httpsUrl = z.string().trim().max(300).url().refine((v) => v.startsWith('https://'), 'https');
const schema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('list'), token: z.string() }),
  z.object({ action: z.literal('mark_sent'), token: z.string(), vendor_slug: z.string().min(1).max(200), sent: z.boolean() }),
  z.object({ action: z.literal('note'), token: z.string(), vendor_slug: z.string().min(1).max(200), note: z.string().max(1000) }),
  z.object({ action: z.literal('revoke'), token: z.string(), vendor_slug: z.string().min(1).max(200) }),
  z.object({ action: z.literal('renew'), token: z.string(), vendor_slug: z.string().min(1).max(200) }),
  z.object({ action: z.literal('decline'), token: z.string(), vendor_slug: z.string().min(1).max(200), declined: z.boolean() }),
  z.object({ action: z.literal('import_contacts'), token: z.string(), rows: z.array(z.object({ company: z.string().trim().min(1).max(200), name: z.string().trim().max(120), email: z.string().trim().email().max(255) })).min(1).max(500) }),
  z.object({ action: z.literal('save_contact'), token: z.string(), vendor_slug: z.string().min(1).max(200), contact_name: z.string().trim().max(120), contact_email: z.union([z.literal(''), z.string().trim().email().max(255)]),
    // Kompletteringar är valfria: ett utelämnat fält lämnas orört.
    contact_title: z.string().trim().max(120).optional(), contact_linkedin: z.union([z.literal(''), httpsUrl.refine((v) => /^https:\/\/([a-z0-9-]+\.)?linkedin\.com\//i.test(v), 'LinkedIn-adress')]).optional(),
    website: z.union([z.literal(''), httpsUrl]).optional(), logo_candidate_url: z.union([z.literal(''), httpsUrl]).optional(), logo_source: z.string().trim().max(300).optional(), logo_status: z.enum(['saknas', 'forslag', 'godkand', 'avbojd']).optional() }),
  z.object({ action: z.literal('order_check'), token: z.string(), vendor_slug: z.string().min(1).max(200), check: z.enum(['company', 'contact']), done: z.boolean() }),
]);
const response = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
const newToken = () => { const b = crypto.getRandomValues(new Uint8Array(32)); return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return response({ error: 'Metoden stöds inte.' }, 405);
  try {
    const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'); const url = Deno.env.get('SUPABASE_URL');
    if (!key || !url) return response({ error: 'Tillfälligt otillgängligt.' }, 503);
    const parsed = schema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return response({ error: 'Ogiltig begäran.', fields: parsed.error.flatten().fieldErrors }, 400);
    const d = parsed.data;
    if (!(await verifyAdminJWT(d.token, key, ['admin', 'editor']))) return response({ error: 'Åtkomst saknas.' }, 401);
    const db = createClient(url, key);

    if (d.action === 'mark_sent') { const { error } = await db.from('isv_offers').update({ sent_at: d.sent ? new Date().toISOString() : null }).eq('vendor_slug', d.vendor_slug); if (error) throw error; return response({ ok: true }); }
    if (d.action === 'note') { const { error } = await db.from('isv_offers').update({ note: d.note.trim() || null }).eq('vendor_slug', d.vendor_slug); if (error) throw error; return response({ ok: true }); }
    if (d.action === 'revoke') { const { error } = await db.from('isv_offers').update({ revoked_at: new Date().toISOString() }).eq('vendor_slug', d.vendor_slug); if (error) throw error; return response({ ok: true }); }
    if (d.action === 'renew') { const token = newToken(); const { error } = await db.from('isv_offers').update({ token, revoked_at: null }).eq('vendor_slug', d.vendor_slug); if (error) throw error; return response({ ok: true, offer_token: token }); }
    if (d.action === 'decline') { const { error } = await db.from('isv_offers').update({ declined_at: d.declined ? new Date().toISOString() : null }).eq('vendor_slug', d.vendor_slug); if (error) throw error; return response({ ok: true }); }
    if (d.action === 'order_check') {
      // Redaktionens kontroll av en mottagen beställning. Ändrar varken verifiering eller ISV Presence; det görs i ISV-registret.
      const { data: offer } = await db.from('isv_offers').select('ordered_at').eq('vendor_slug', d.vendor_slug).maybeSingle();
      if (!offer?.ordered_at) return response({ error: 'Ingen beställning är mottagen för leverantören.' }, 400);
      const { error } = await db.from('isv_offers').update({ [d.check === 'company' ? 'company_checked_at' : 'contact_checked_at']: d.done ? new Date().toISOString() : null }).eq('vendor_slug', d.vendor_slug);
      if (error) throw error; return response({ ok: true });
    }
    if (d.action === 'import_contacts') {
      // Matchar bara på exakt företagsnamn (utan bolagsform) eller leverantörens kortnamn. Befintliga kontakter skrivs aldrig över.
      const key = (v: string) => v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\b(ab|aps|as|a\/s|oy|oyj|gmbh|ltd|inc|bv|b\.v\.|llc|group|software)\b/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
      const [{ data: vendors, error: vErr }, { data: internal, error: iErr }] = await Promise.all([db.from('isv_vendors').select('slug, name'), db.from('isv_vendor_internal').select('vendor_slug, contact_email')]);
      if (vErr || iErr) throw vErr || iErr;
      const bySlug = new Map((vendors ?? []).map((v) => [v.slug.toLowerCase(), v.slug])); const byName = new Map<string, string | null>();
      for (const v of vendors ?? []) { const k = key(v.name); if (!k) continue; byName.set(k, byName.has(k) ? null : v.slug); }
      const has = new Map((internal ?? []).map((i) => [i.vendor_slug, i.contact_email]));
      const saved: string[] = [], kept: string[] = [], unmatched: string[] = []; const seen = new Set<string>();
      for (const r of d.rows) {
        const slug = bySlug.get(r.company.toLowerCase()) ?? byName.get(key(r.company)) ?? null;
        if (!slug) { unmatched.push(r.company); continue; }
        if (seen.has(slug)) continue; seen.add(slug);
        if (has.get(slug)) { kept.push(r.company); continue; }
        const fields = { contact_name: r.name || null, contact_email: r.email.toLowerCase() };
        const { error } = has.has(slug) ? await db.from('isv_vendor_internal').update(fields).eq('vendor_slug', slug) : await db.from('isv_vendor_internal').insert({ vendor_slug: slug, ...fields });
        if (error) throw error; saved.push(r.company);
      }
      return response({ ok: true, saved, kept, unmatched });
    }
    if (d.action === 'save_contact') {
      const { data: vendor } = await db.from('isv_vendors').select('slug').eq('slug', d.vendor_slug).maybeSingle();
      if (!vendor) return response({ error: 'Leverantören finns inte.' }, 404);
      const { data: existing } = await db.from('isv_vendor_internal').select('vendor_slug').eq('vendor_slug', d.vendor_slug).maybeSingle();
      const fields: Record<string, string | null> = { contact_name: d.contact_name || null, contact_email: d.contact_email ? d.contact_email.toLowerCase() : null };
      if (d.contact_title !== undefined) fields.contact_title = d.contact_title || null;
      if (d.contact_linkedin !== undefined) fields.contact_linkedin = d.contact_linkedin || null;
      if (d.logo_candidate_url !== undefined) fields.logo_candidate_url = d.logo_candidate_url || null;
      if (d.logo_source !== undefined) fields.logo_source = d.logo_source || null;
      if (d.logo_status !== undefined) fields.logo_status = d.logo_status;
      // Webbplatsen är leverantörens officiella adress i registret; den visas publikt först när leverantören är verifierad och har ISV Presence.
      if (d.website !== undefined) { const { error: wErr } = await db.from('isv_vendors').update({ website: d.website || null }).eq('slug', d.vendor_slug); if (wErr) throw wErr; }
      const { error } = existing ? await db.from('isv_vendor_internal').update(fields).eq('vendor_slug', d.vendor_slug) : await db.from('isv_vendor_internal').insert({ vendor_slug: d.vendor_slug, ...fields });
      if (error) throw error; return response({ ok: true });
    }

    // list
    const [vendorsR, solutionsR, internalR, overridesR, invitesR, offersR] = await Promise.all([
      db.from('isv_vendors').select('slug, name, website, logo_url, premium_vendor, information_status').order('name'),
      db.from('isv_solutions').select('solution_id, name, vendor_slug, category, products, geo, short_description, premium_product, sort_order').eq('is_published', true).eq('publish_d365', true).order('sort_order').order('name'),
      db.from('isv_vendor_internal').select('vendor_slug, contact_name, contact_email, contact_title, contact_linkedin, logo_candidate_url, logo_source, logo_status'),
      db.from('isv_solution_overrides').select('solution_id, sales_contact_name, sales_contact_email, admin_contact_name, admin_contact_email, vendor_contact_name, vendor_contact_email'),
      db.from('isv_invitations').select('vendor_slug, solution_id, email, created_at').order('created_at', { ascending: false }),
      db.from('isv_offers').select('*'),
    ]);
    for (const r of [vendorsR, solutionsR, internalR, overridesR, invitesR, offersR]) if (r.error) throw r.error;
    const solutions = solutionsR.data ?? [];
    const byVendor = new Map<string, typeof solutions>();
    for (const s of solutions) { if (!s.vendor_slug) continue; const list = byVendor.get(s.vendor_slug) ?? []; list.push(s); byVendor.set(s.vendor_slug, list); }
    const offers = new Map((offersR.data ?? []).map((o) => [o.vendor_slug, o]));
    const missing = (vendorsR.data ?? []).filter((v) => byVendor.has(v.slug) && !offers.has(v.slug)).map((v) => ({ vendor_slug: v.slug, token: newToken() }));
    if (missing.length) {
      const { data: created, error } = await db.from('isv_offers').upsert(missing, { onConflict: 'vendor_slug', ignoreDuplicates: true }).select('*');
      if (error) throw error;
      for (const o of created ?? []) offers.set(o.vendor_slug, o);
      if ((created ?? []).length < missing.length) { const { data: again } = await db.from('isv_offers').select('*'); for (const o of again ?? []) offers.set(o.vendor_slug, o); }
    }
    const internal = new Map((internalR.data ?? []).map((i) => [i.vendor_slug, i]));
    const overrides = new Map((overridesR.data ?? []).map((o) => [o.solution_id, o]));
    const rows = (vendorsR.data ?? []).filter((v) => byVendor.has(v.slug)).map((v) => {
      const products = byVendor.get(v.slug)!;
      // Kontakt: leverantörens interna kontakt först, sedan produktens säljkontakt, adminkontakt, leverantörskontakt och sist senaste profileringslänk.
      let contact: { name: string | null; email: string; source: string } | null = null;
      const i = internal.get(v.slug);
      if (i?.contact_email) contact = { name: i.contact_name, email: i.contact_email, source: 'Leverantörskontakt' };
      for (const p of products) { if (contact) break; const o = overrides.get(p.solution_id); if (!o) continue;
        if (o.sales_contact_email) contact = { name: o.sales_contact_name, email: o.sales_contact_email, source: 'Säljkontakt för produkt' };
        else if (o.admin_contact_email) contact = { name: o.admin_contact_name, email: o.admin_contact_email, source: 'Adminkontakt för produkt' };
        else if (o.vendor_contact_email) contact = { name: o.vendor_contact_name, email: o.vendor_contact_email, source: 'Kontakt från profilering' }; }
      if (!contact) { const ids = new Set(products.map((p) => p.solution_id)); const inv = (invitesR.data ?? []).find((n) => n.vendor_slug === v.slug || ids.has(n.solution_id)); if (inv?.email) contact = { name: null, email: inv.email, source: 'Profileringslänk' }; }
      const o = offers.get(v.slug);
      return {
        vendor_slug: v.slug, vendor_name: v.name, website: v.website, logo_url: v.logo_url,
        presence_active: v.premium_vendor === true || products.some((p) => p.premium_product === true),
        products: products.map((p) => ({ id: p.solution_id, name: p.name, category: p.category, apps: p.products ?? [], geo: p.geo ?? [], short_description: p.short_description })),
        contact,
        verified: v.information_status === 'verified',
        details: { contact_title: i?.contact_title ?? null, contact_linkedin: i?.contact_linkedin ?? null, logo_candidate_url: i?.logo_candidate_url ?? null, logo_source: i?.logo_source ?? null, logo_status: i?.logo_status ?? 'saknas' },
        offer: o ? { token: o.token, revoked_at: o.revoked_at, sent_at: o.sent_at, note: o.note, first_viewed_at: o.first_viewed_at, last_viewed_at: o.last_viewed_at, view_count: o.view_count, pdf_downloaded_at: o.pdf_downloaded_at, order_started_at: o.order_started_at, ordered_at: o.ordered_at, order_id: o.order_id, declined_at: o.declined_at ?? null, company_checked_at: o.company_checked_at ?? null, contact_checked_at: o.contact_checked_at ?? null, confirmation_sent_at: o.confirmation_sent_at ?? null } : null,
      };
    });
    return response({ rows, vendors_without_products: (vendorsR.data ?? []).filter((v) => !byVendor.has(v.slug)).map((v) => v.name) });
  } catch {
    console.error('manage isv offers failed');
    return response({ error: 'Kampanjvyn kunde inte läsas.' }, 500);
  }
});
