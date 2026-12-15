import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { createClient } from 'npm:@supabase/supabase-js@2';
import { z } from 'npm:zod@3.23.8';
import { verifyAdminJWT } from '../_shared/isvAuth.ts';
import { isvLevel, isvLevelFields, partnerLevel, partnerLevelFields } from '../_shared/publicationLevel.ts';
import { canReceiveIsvNewsletter, listChange, reportState, subscriptionState, REGISTER_LIST_IDS, SALES_STATUS_IDS, type ListState } from '../_shared/companyRegister.ts';

/**
 * Huvudregistret för partnerföretag och kontakter (admin och redaktör).
 * Skickar aldrig e-post. Utskickslistorna ligger kvar i sina befintliga tabeller,
 * så en persons eget nej och spärrade adresser gäller oförändrat.
 */
const text = (max: number) => z.string().trim().max(max);
const optionalUrl = z.union([z.literal(''), z.string().trim().max(300).url().refine((v) => v.startsWith('https://'), 'https')]);
const token = z.string();
const schema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('list'), token }),
  z.object({ action: z.literal('save_company'), token, id: z.string().uuid().optional(), name: text(160).min(1), is_partner: z.boolean(), is_isv: z.boolean(),
    partner_sales_status: z.enum(SALES_STATUS_IDS), isv_sales_status: z.enum(SALES_STATUS_IDS), website: optionalUrl, note: text(2000) }),
  z.object({ action: z.literal('delete_company'), token, id: z.string().uuid() }),
  z.object({ action: z.literal('set_level'), token, id: z.string().uuid(), role: z.enum(['partner', 'isv']), level: z.enum(['premium', 'basic', 'hidden']) }),
  z.object({ action: z.literal('save_contact'), token, id: z.string().uuid().optional(), company_id: z.string().uuid(), contact_name: text(120),
    email: z.union([z.literal(''), z.string().trim().toLowerCase().email().max(255)]), phone: text(40), title: text(120), linkedin: optionalUrl, note: text(1000) }),
  z.object({ action: z.literal('delete_contact'), token, id: z.string().uuid() }),
  z.object({ action: z.literal('set_list'), token, contact_id: z.string().uuid(), list: z.enum(REGISTER_LIST_IDS), on: z.boolean() }),
  z.object({ action: z.literal('history'), token, contact_id: z.string().uuid() }),
]);
const response = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
class Refusal extends Error { constructor(message: string, public status = 400) { super(message); } }

async function all(db: any, table: string, columns: string, order = 'id') {
  const out: any[] = [];
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await db.from(table).select(columns).order(order).range(offset, offset + 999);
    if (error) throw error;
    out.push(...data || []);
    if (!data || data.length < 1000) break;
  }
  return out;
}
const lower = (v: string | null | undefined) => (v || '').trim().toLowerCase();

/** Nya partners och leverantörer på sajten får en företagspost första gången registret öppnas. */
async function ensureCompanies(db: any, companies: any[], partners: any[], vendors: any[]) {
  const partnerSlugs = new Set(companies.map((c) => c.partner_slug).filter(Boolean)), vendorSlugs = new Set(companies.map((c) => c.vendor_slug).filter(Boolean));
  const rows: Record<string, unknown>[] = [];
  for (const p of partners) if (!partnerSlugs.has(p.slug)) rows.push({ name: p.name, partner_slug: p.slug, is_partner: true });
  const addedPartners = new Set(rows.map((r) => r.partner_slug));
  for (const v of vendors) {
    if (vendorSlugs.has(v.slug)) continue;
    // Leverantören är samma företag som en partner: kopplas till partnerns post i stället för en ny.
    const host = v.partner_slug ? companies.find((c) => c.partner_slug === v.partner_slug && !c.vendor_slug) : null;
    if (host) { const { error } = await db.from('register_companies').update({ vendor_slug: v.slug, is_isv: true }).eq('id', host.id); if (error) throw error; host.vendor_slug = v.slug; continue; }
    if (v.partner_slug && addedPartners.has(v.partner_slug)) { const row = rows.find((r) => r.partner_slug === v.partner_slug)!; if (!row.vendor_slug) { row.vendor_slug = v.slug; row.is_isv = true; continue; } }
    rows.push({ name: v.name, vendor_slug: v.slug, is_isv: true, website: v.website || null });
  }
  if (!rows.length) return false;
  const { error } = await db.from('register_companies').insert(rows);
  if (error) throw error;
  return true;
}

async function contactWithCompany(db: any, id: string) {
  const { data: contact, error } = await db.from('wrapped_report_contacts').select('id,email,contact_name,company_id').eq('id', id).maybeSingle();
  if (error) throw error;
  if (!contact) throw new Refusal('Kontakten hittades inte.', 404);
  const { data: company, error: cErr } = await db.from('register_companies').select('id,name,partner_slug,vendor_slug,is_isv').eq('id', contact.company_id).maybeSingle();
  if (cErr) throw cErr;
  return { contact, company };
}
async function isSuppressed(db: any, email: string) {
  const { data, error } = await db.from('suppressed_emails').select('id').ilike('email', email.replace(/[\\%_]/g, '\\$&')).limit(1);
  if (error) throw error;
  return Boolean(data?.length);
}

async function setNewsletter(db: any, list: 'partner' | 'isv', email: string, slug: string | null, company: string, name: string, on: boolean) {
  const { data: row, error } = await db.from('newsletter_subscribers').select('id,status,contact_optout').eq('email', email).eq('list', list).maybeSingle();
  if (error) throw error;
  const change = listChange(subscriptionState(row, await isSuppressed(db, email)), on);
  if (change === 'blocked') throw new Refusal('Personen har själv avregistrerat sig eller adressen är spärrad. Det går inte att ändra härifrån.', 409);
  if (change === 'add') {
    if (list === 'partner' && !slug) throw new Refusal('Företaget saknar partnerpost på sajten, så partnerbrevet har inget innehåll för det.');
    const { error: addError } = await db.rpc('newsletter_register_contact', { _email: email, _list: list, _slug: slug, _company: company, _name: name || null });
    if (addError) throw addError;
    const { data: saved } = await db.from('newsletter_subscribers').select('id').eq('email', email).eq('list', list).maybeSingle();
    if (!saved) throw new Refusal('Adressen kunde inte läggas till. Faktura- och administrationsadresser ingår inte i partnerbrevet.');
  }
  if (change === 'activate' || change === 'pause') {
    const { error: updateError } = await db.from('newsletter_subscribers').update({ status: change === 'activate' ? 'aktiv' : 'vantar' }).eq('id', row.id);
    if (updateError) throw updateError;
  }
}

async function setMonthlyReport(db: any, email: string, slug: string | null, name: string, on: boolean) {
  if (!slug) throw new Refusal('Företaget saknar partnerpost på sajten, så det finns ingen månadsrapport att skicka.');
  const pattern = email.replace(/[\\%_]/g, '\\$&');
  if (!on) {
    // Raden tas bort i stället för att stängas av, eftersom en avstängd rapportmottagare också spärras från Wrapped.
    const { error } = await db.from('report_recipients').delete().eq('partner_slug', slug).ilike('email', pattern);
    if (error) throw error;
    return;
  }
  if (await isSuppressed(db, email)) throw new Refusal('Adressen är spärrad för utskick.', 409);
  const { data: partner, error: pErr } = await db.from('partners').select('id,is_featured,hide_basic_card').eq('slug', slug).maybeSingle();
  if (pErr) throw pErr;
  if (!partner) throw new Refusal('Partnern hittades inte.', 404);
  const kind = partnerLevel(partner) === 'premium' ? 'verified' : 'basic';
  const { data: existing, error } = await db.from('report_recipients').select('id').eq('report_kind', kind).eq('partner_slug', slug).ilike('email', pattern).maybeSingle();
  if (error) throw error;
  const result = existing
    ? await db.from('report_recipients').update({ is_active: true }).eq('id', existing.id)
    : await db.from('report_recipients').insert({ report_kind: kind, partner_slug: slug, partner_id: partner.id, email, contact_name: name || null });
  if (result.error) throw result.error;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return response({ error: 'Metoden stöds inte.' }, 405);
  try {
    const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'); const url = Deno.env.get('SUPABASE_URL');
    if (!key || !url) return response({ error: 'Tillfälligt otillgängligt.' }, 503);
    const parsed = schema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return response({ error: 'Kontrollera uppgifterna.', fields: parsed.error.flatten().fieldErrors }, 400);
    const d = parsed.data;
    if (!(await verifyAdminJWT(d.token, key, ['admin', 'editor']))) return response({ error: 'Åtkomst saknas.' }, 401);
    const db = createClient(url, key);

    if (d.action === 'save_company') {
      const fields = { is_partner: d.is_partner, is_isv: d.is_isv, partner_sales_status: d.partner_sales_status, isv_sales_status: d.isv_sales_status, website: d.website || null, note: d.note || null, updated_at: new Date().toISOString() };
      if (!d.id) { const { data, error } = await db.from('register_companies').insert({ name: d.name, ...fields }).select('id').single(); if (error) throw error; return response({ ok: true, id: data.id }); }
      const { data: current, error: readError } = await db.from('register_companies').select('partner_slug,vendor_slug').eq('id', d.id).maybeSingle();
      if (readError) throw readError;
      if (!current) throw new Refusal('Företaget hittades inte.', 404);
      // Namnet på ett företag med post på sajten följer sajten och ändras där.
      const linked = Boolean(current.partner_slug || current.vendor_slug);
      const { error } = await db.from('register_companies').update(linked ? fields : { name: d.name, ...fields }).eq('id', d.id);
      if (error) throw error;
      if (!linked) { const { error: nameError } = await db.from('wrapped_report_contacts').update({ company_name: d.name }).eq('company_id', d.id); if (nameError) throw nameError; }
      return response({ ok: true, id: d.id });
    }
    if (d.action === 'delete_company') {
      const { data: current, error } = await db.from('register_companies').select('partner_slug,vendor_slug').eq('id', d.id).maybeSingle();
      if (error) throw error;
      if (!current) throw new Refusal('Företaget hittades inte.', 404);
      if (current.partner_slug || current.vendor_slug) throw new Refusal('Företaget har en post på sajten och kan inte tas bort ur registret.');
      const { count, error: countError } = await db.from('wrapped_report_contacts').select('id', { count: 'exact', head: true }).eq('company_id', d.id);
      if (countError) throw countError;
      if (count) throw new Refusal('Ta bort eller flytta företagets kontaktpersoner först.');
      const { error: deleteError } = await db.from('register_companies').delete().eq('id', d.id);
      if (deleteError) throw deleteError;
      return response({ ok: true });
    }
    if (d.action === 'set_level') {
      const { data: company, error } = await db.from('register_companies').select('partner_slug,vendor_slug').eq('id', d.id).maybeSingle();
      if (error) throw error;
      const slug = d.role === 'partner' ? company?.partner_slug : company?.vendor_slug;
      if (!slug) throw new Refusal('Företaget saknar post på sajten för den rollen.');
      // Samma fält som nivåväljarna i Partnerprofiler och ISV-katalogen. Verifiering ändras aldrig här.
      const { error: updateError } = d.role === 'partner'
        ? await db.from('partners').update(partnerLevelFields(d.level)).eq('slug', slug)
        : await db.from('isv_vendors').update(isvLevelFields(d.level, 'vendor')).eq('slug', slug);
      if (updateError) throw updateError;
      return response({ ok: true });
    }
    if (d.action === 'save_contact') {
      if (!d.contact_name && !d.email) throw new Refusal('Ange namn eller e-post.');
      const { data: company, error } = await db.from('register_companies').select('id,name,partner_slug,vendor_slug,is_isv').eq('id', d.company_id).maybeSingle();
      if (error) throw error;
      if (!company) throw new Refusal('Företaget hittades inte.', 404);
      const fields = { company_id: company.id, company_name: company.name, partner_slug: company.partner_slug, vendor_slug: company.vendor_slug, contact_name: d.contact_name, email: d.email || null,
        phone: d.phone || null, title: d.title || null, linkedin: d.linkedin || null, note: d.note || null, updated_at: new Date().toISOString() };
      const q = d.id ? db.from('wrapped_report_contacts').update(fields).eq('id', d.id)
        : db.from('wrapped_report_contacts').insert({ ...fields, audience: company.partner_slug ? 'partner' : company.vendor_slug || company.is_isv ? 'isv' : 'other' });
      const { data, error: saveError } = await q.select('id').single();
      if (saveError) throw saveError.code === '23505' ? new Refusal('Adressen eller namnet finns redan i registret.', 409) : saveError;
      return response({ ok: true, id: data.id });
    }
    if (d.action === 'delete_contact') {
      // Tar bara bort personen ur registret. En prenumeration eller ett eget nej ligger kvar på sin lista.
      const { error } = await db.from('wrapped_report_contacts').delete().eq('id', d.id);
      if (error) throw error;
      return response({ ok: true });
    }
    if (d.action === 'set_list') {
      const { contact, company } = await contactWithCompany(db, d.contact_id);
      if (!contact.email) throw new Refusal('Kontakten saknar e-postadress.');
      if (d.list === 'partner_newsletter') await setNewsletter(db, 'partner', contact.email, company?.partner_slug ?? null, company?.name ?? '', contact.contact_name, d.on);
      else if (d.list === 'isv_newsletter') {
        if (d.on && !canReceiveIsvNewsletter(company)) throw new Refusal('Markera företaget som ISV i Huvudregistret för att lägga till kontakten i ISV-brevet.');
        await setNewsletter(db, 'isv', contact.email, company?.vendor_slug ?? null, company?.name ?? '', contact.contact_name, d.on);
      }
      else await setMonthlyReport(db, contact.email, company?.partner_slug ?? null, contact.contact_name, d.on);
      return response({ ok: true });
    }
    if (d.action === 'history') {
      const { contact } = await contactWithCompany(db, d.contact_id);
      if (!contact.email) return response({ rows: [] });
      // Vissa utskick loggar flera adresser på samma rad, därför söks adressen inuti fältet.
      const { data, error } = await db.from('email_send_log').select('id,created_at,template_name,subject,status,recipient_email')
        .ilike('recipient_email', `%${contact.email.replace(/[\\%_]/g, '\\$&')}%`).order('created_at', { ascending: false }).limit(200);
      if (error) throw error;
      const rows = (data || []).filter((r: any) => r.recipient_email.toLowerCase().split(/[,;\s]+/).includes(contact.email))
        .map((r: any) => ({ id: r.id, created_at: r.created_at, template_name: r.template_name, subject: r.subject, status: r.status }));
      return response({ rows });
    }

    // list
    const [partners, vendors] = await Promise.all([
      all(db, 'partners', 'slug,name,website,is_featured,hide_basic_card,information_status,information_verified_at,agreement_signed'),
      all(db, 'isv_vendors', 'slug,name,website,partner_slug,publish_d365,publication_status,premium_vendor,information_status,last_verified_date'),
    ]);
    let companies = await all(db, 'register_companies', '*', 'name');
    if (await ensureCompanies(db, companies, partners, vendors)) companies = await all(db, 'register_companies', '*', 'name');
    const [contacts, subscribers, reports, suppressed] = await Promise.all([
      all(db, 'wrapped_report_contacts', 'id,company_id,company_name,contact_name,email,phone,title,linkedin,note,audience', 'contact_name'),
      all(db, 'newsletter_subscribers', 'id,email,list,status,contact_optout'),
      all(db, 'report_recipients', 'id,email,partner_slug,is_active'),
      all(db, 'suppressed_emails', 'id,email'),
    ]);
    const deny = new Set(suppressed.map((r) => lower(r.email)));
    const partnerBySlug = new Map(partners.map((p) => [p.slug, p])), vendorBySlug = new Map(vendors.map((v) => [v.slug, v]));
    const slugOf = new Map(companies.map((c) => [c.id, c.partner_slug as string | null]));
    return response({
      companies: companies.map((c) => {
        const p = c.partner_slug ? partnerBySlug.get(c.partner_slug) : null, v = c.vendor_slug ? vendorBySlug.get(c.vendor_slug) : null;
        return { ...c, name: p?.name || v?.name || c.name, website: c.website || p?.website || v?.website || null,
          partner_level: p ? partnerLevel(p) : null, partner_verified: p ? p.information_status === 'verified' && Boolean(p.information_verified_at) : null, partner_verified_at: p?.information_verified_at ?? null,
          isv_level: v ? isvLevel(v, 'vendor') : null, isv_verified: v ? v.information_status === 'verified' : null, isv_verified_at: v?.last_verified_date ?? null };
      }),
      contacts: contacts.map((k) => {
        const email = lower(k.email), blocked = deny.has(email);
        const sub = (list: string) => subscribers.find((s) => s.list === list && lower(s.email) === email);
        const slug = slugOf.get(k.company_id);
        const lists: Record<string, ListState> = email ? {
          partner_newsletter: subscriptionState(sub('partner'), blocked), isv_newsletter: subscriptionState(sub('isv'), blocked),
          monthly_report: reportState(reports.filter((r) => lower(r.email) === email && r.partner_slug === slug), blocked),
        } : { partner_newsletter: 'saknas', isv_newsletter: 'saknas', monthly_report: 'saknas' };
        return { ...k, lists };
      }),
    });
  } catch (error) {
    if (error instanceof Refusal) return response({ error: error.message }, error.status);
    console.error('manage-register failed', error instanceof Error ? error.message : 'unknown');
    return response({ error: 'Det gick inte att genomföra ändringen.' }, 500);
  }
});
