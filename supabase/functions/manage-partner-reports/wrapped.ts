import { z } from 'npm:zod@3';
import { Resend } from '../_shared/branded-resend.ts';
import { EMAIL_FROM, EMAIL_OWNER } from '../_shared/email-branding.ts';
import { computePartnerBuckets } from '../_shared/partnerMonthlyMetrics.ts';
import { visitorKey } from '../_shared/siteTraffic.ts';
import { allowedPartnerRecipients, appPageviews, identifiedSummary, normalizeEmails, reportRange } from './wrappedModel.ts';
import { renderWrapped, type WrappedReport } from './wrappedEmail.ts';
import { WRAPPED_THEME_IDS, wrappedTheme } from './wrappedThemes.ts';

const contact = z.object({ company_name: z.string().trim().min(1).max(160), contact_name: z.string().trim().max(120), email: z.string().trim().email().max(255).transform(v=>v.toLowerCase()), audience: z.enum(['partner','isv','microsoft','csp','other']) });
const reportInput = z.object({ kind: z.enum(['partner','total','ecosystem']), partner_slug: z.string().max(120).optional(), period: z.enum(['quarter','half','year','since','custom']), start: z.string().max(10).optional(), end: z.string().max(10).optional(), intro: z.string().trim().max(3000).default(''), theme: z.enum(WRAPPED_THEME_IDS).default('standard'), recipients: z.array(z.string().email().max(255)).max(100).default([]), request_id: z.string().uuid().optional() });
// Paginate every source. A long Wrapped must not silently stop at the API's first 1,000 rows.
async function all(db: any, table: string, columns: string, time?: string, start?: string, until?: string) {
  const out: any[] = [];
  for (let offset = 0; ; offset += 1000) {
    let q = db.from(table).select(columns).order(time || 'id', { ascending: true });
    if (time && start && until) q = q.gte(time, start).lt(time, until);
    const { data, error } = await q.range(offset, offset + 999);
    if (error) throw new Error(`Kunde inte läsa rapportunderlaget (${table}).`);
    out.push(...data || []);
    if (!data || data.length < 1000) break;
  }
  return out;
}
async function recipientContext(db: any) {
  const [partners, subscribers, saved, external, suppressed] = await Promise.all([
    all(db, 'partners', 'id,slug,name,email,contact_person,admin_contact_name,admin_contact_email,published_at,created_at'),
    all(db, 'newsletter_subscribers', 'id,email,first_name,last_name,company,partner_slug,list,status,contact_optout,audience'),
    all(db, 'report_recipients', 'id,email,contact_name,partner_slug,is_active'),
    all(db, 'wrapped_report_contacts', '*'),
    all(db, 'suppressed_emails', 'id,email'),
  ]);
  const blocked = normalizeEmails([...suppressed.map(r=>r.email), ...subscribers.filter(r=>r.contact_optout || r.status === 'avregistrerad').map(r=>r.email), ...saved.filter(r=>!r.is_active).map(r=>r.email)]);
  const deny = new Set(blocked);
  const recipients: { email: string; name: string; company: string; partner_slug: string | null; source: string; audience: string }[] = [];
  const add = (email: string | null, name: string, company: string, slug: string | null, source: string, audience: string) => {
    const parsed = z.string().email().safeParse(email?.trim().toLowerCase());
    if (!parsed.success || deny.has(parsed.data)) return;
    if (recipients.some(r=>r.email===parsed.data && r.partner_slug===slug)) return;
    recipients.push({ email:parsed.data,name:name || '',company:company || '',partner_slug:slug,source,audience });
  };
  for (const p of partners) {
    add(p.admin_contact_email,p.admin_contact_name,p.name,p.slug,'Avtalskontakt','partner');
    add(p.email,p.contact_person,p.name,p.slug,'Profilkontakt','partner');
  }
  for (const s of subscribers) if (s.status==='aktiv' && !s.contact_optout && s.list==='partner') add(s.email,[s.first_name,s.last_name].filter(Boolean).join(' '),s.company,s.partner_slug,'Partnerlistan',s.audience || 'partner');
  for (const s of saved) if (s.is_active) add(s.email,s.contact_name,partners.find(p=>p.slug===s.partner_slug)?.name,s.partner_slug,'Rapportmottagare','partner');
  return { partners:partners.map(p=>({slug:p.slug,name:p.name,published_at:p.published_at || p.created_at})), recipients, external, blocked };
}
async function build(db: any, input: z.infer<typeof reportInput>) {
  let partner: any = null;
  if (input.kind !== 'ecosystem') {
    if (!input.partner_slug) throw new Error('Välj en partner.');
    const r = await db.from('partners').select('id,slug,name,published_at,created_at').eq('slug',input.partner_slug).single();
    if (r.error || !r.data) throw new Error('Partnern hittades inte.');
    partner = r.data;
  }
  const first = await db.from('visitor_analytics').select('visited_at').order('visited_at',{ascending:true}).limit(1);
  if (first.error) throw new Error('Kunde inte läsa periodens början.');
  const now = new Date().toISOString();
  const range = reportRange(input.period,now.slice(0,10),partner?.published_at || partner?.created_at || first.data?.[0]?.visited_at,input.start,input.end);
  const since = `${range.start}T00:00:00Z`;
  const [traffic, identified, partnerData, registry, solutions] = await Promise.all([
    all(db,'visitor_analytics','id,page_path,session_id,ip_anonymized,visited_at','visited_at',since,range.until),
    all(db,'snitcher_visits','id,organisation_uuid,company_domain,company_name,company_industry,visited_urls,session_started_at','session_started_at',since,range.until),
    partner ? computePartnerBuckets(db,new Date(since),new Date(range.until),()=> 'wrapped') : Promise.resolve(null),
    db.from('partners').select('id,information_status,information_verified_at',{count:'exact'}).eq('is_featured',true),
    db.from('isv_solutions').select('id',{count:'exact',head:true}).eq('is_published',true),
  ]);
  if (registry.error || solutions.error) throw new Error('Kunde inte läsa registerantal.');
  const ids = new Set<string>();
  for (const t of traffic) { const key = visitorKey(t); if (key) ids.add(key); }
  const siteIdentified = identifiedSummary(identified);
  const ownIdentified = partner ? identifiedSummary(identified,partner.slug) : null;
  const metric = partnerData?.periods.get('wrapped')?.get(partner?.slug);
  const report: WrappedReport = {
    title: wrappedTheme(input.theme).heading && partner ? `Slutrapport från d365.se, ${partner.name}` : input.kind==='total' ? `Totalrapport, ${partner.name}` : `d365.se - WRAPPED${partner ? ', '+partner.name : ''}`,
    theme:input.theme,
    kind:input.kind,start:range.start,end:range.end,createdAt:now,partnerName:partner?.name,
    intro:input.intro || (partner && input.theme==='avslut' ? `Här kommer er sista sammanfattning från d365.se, för perioden ${range.start} till ${range.end}.` : partner ? `Här kommer er sammanfattning från d365.se för perioden ${range.start} till ${range.end}.` : `Här är en sammanfattning av aktiviteten på d365.se under perioden ${range.start} till ${range.end}.`),
    site: {pageviews:traffic.length,visitors:ids.size,identified:siteIdentified.count,partners:registry.count || 0,verified:(registry.data || []).filter((p:any)=>p.information_status==='verified' && p.information_verified_at).length,solutions:solutions.count || 0},
    ...(partner ? {partner:{profileViews:metric?.profileViews || 0,listed:metric?.listed || 0,matched:metric?.matched || 0,compared:metric?.compared || 0,saved:metric?.saved || 0,websiteClicks:metric?.websiteClicks || 0,identified:ownIdentified?.count || 0}} : {}),
    products:appPageviews(traffic),industries:ownIdentified?.industries || siteIdentified.industries,
  };
  return { report, html:renderWrapped(report) };
}
export async function handleWrapped(db: any, action: string, raw: any): Promise<unknown> {
  if (action==='wrapped_context') { const c=await recipientContext(db); const {blocked,...visible}=c; return visible; }
  if (action==='wrapped_contact_save') {
    const v=contact.parse(raw); const id=z.string().uuid().optional().parse(raw.id);
    const q = id ? db.from('wrapped_report_contacts').update({...v,updated_at:new Date().toISOString()}).eq('id',id) : db.from('wrapped_report_contacts').insert(v);
    const {data,error}=await q.select('id').single(); if(error) throw new Error(error.code==='23505' ? 'Adressen finns redan i kontaktlistan.' : 'Kontakten kunde inte sparas.');
    return {ok:true,id:data.id};
  }
  if (action==='wrapped_contact_delete') { const id=z.string().uuid().parse(raw.id); const {error}=await db.from('wrapped_report_contacts').delete().eq('id',id); if(error) throw new Error('Kontakten kunde inte tas bort.'); return {ok:true}; }
  const input=reportInput.parse(raw);
  if (action==='wrapped_preview') return await build(db,input);
  if (action==='wrapped_send_test' || action==='wrapped_send') {
    const requested=input.recipients;
    let to=[EMAIL_OWNER];
    if (action==='wrapped_send') {
      if (input.kind==='ecosystem') throw new Error('Externa Wrapped skickas från ditt eget mejlprogram eller en separat marknadsutskickstjänst.');
      const c=await recipientContext(db);
      to=allowedPartnerRecipients(requested,c.recipients.filter(r=>r.partner_slug===input.partner_slug).map(r=>r.email),c.blocked);
    }
    if (!input.request_id) throw new Error('Utskicket saknar identifierare.');
    const {report,html}=await build(db,input);
    const {data:existing,error:readError}=await db.from('email_send_log').select('status,template_name').eq('id',input.request_id).maybeSingle();
    if (readError) throw new Error('Kunde inte kontrollera tidigare utskick.');
    if(existing) return {ok:existing.status==='sent',status:existing.status,repeated:true};
    const {error:claimError}=await db.from('email_send_log').insert({id:input.request_id,recipient_email:to.join(', '),template_name:'wrapped_report',subject:report.title,status:'pending',metadata:{kind:input.kind,theme:input.theme,partner_slug:input.partner_slug || null,start:report.start,end:report.end,test:action==='wrapped_send_test'}});
    if(claimError) throw new Error('Utskicket har redan påbörjats. Kontrollera utskicksloggen.');
    const key=Deno.env.get('RESEND_API_KEY');
    if(!key) { await db.from('email_send_log').update({status:'failed',error_message:'Mail service unavailable'}).eq('id',input.request_id); throw new Error('Mejltjänsten är inte tillgänglig.'); }
    try {
      const {data,error}=await new Resend(key).emails.send({from:EMAIL_FROM,to,subject:report.title,html});
      if(error) throw new Error('Mejltjänsten kunde inte ta emot rapporten.');
      await db.from('email_send_log').update({status:'sent',message_id:data?.id || null}).eq('id',input.request_id);
      return {ok:true,status:'sent',recipients:to.length};
    } catch {
      await db.from('email_send_log').update({status:'failed',error_message:'Provider send failed; inspect delivery before retry'}).eq('id',input.request_id);
      throw new Error('Utskicket kunde inte bekräftas. Kontrollera utskicksloggen innan du försöker igen.');
    }
  }
  throw new Error('Okänd rapportåtgärd.');
}
