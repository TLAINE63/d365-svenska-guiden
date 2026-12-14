import { z } from 'npm:zod@3';
import { Resend } from '../_shared/branded-resend.ts';
import { EMAIL_FROM, EMAIL_OWNER } from '../_shared/email-branding.ts';
import { computePartnerBuckets } from '../_shared/partnerMonthlyMetrics.ts';
import { visitorKey } from '../_shared/siteTraffic.ts';
import { partnerLevel } from '../_shared/publicationLevel.ts';
import { addonPath, addonSummary, allowedPartnerRecipients, appPageviews, BC_SITE, identifiedSummary, normalizeEmails, parseSitePartnerStats, reportRange, shownFigures, siteFigures, vendorPath, WRAPPED_MIN_VALUE, type SiteMonthRow } from './wrappedModel.ts';
import { BC_EXPORT_TOKEN_NAME, fetchSiteStatsCsv } from './siteStatsFetch.ts';
import { renderWrapped, type WrappedReport } from './wrappedEmail.ts';
import { WRAPPED_THEME_IDS, wrappedTheme } from './wrappedThemes.ts';
import { insightArea, marketInsight, INSIGHT_AREAS, insightArchiveBlock, isReportBot } from './marketInsightModel.ts';
import { DEFAULT_STAGE_RULES, sortStageRules, stageForPath } from '../_shared/pageStage.ts';
import { renderMarketInsight, renderMarketInsightMail } from './marketInsightReport.ts';

const contact = z.object({ company_name: z.string().trim().min(1).max(160), contact_name: z.string().trim().max(120), email: z.union([z.literal(''), z.string().trim().email().max(255)]).transform(v=>v.toLowerCase() || null), phone: z.string().trim().max(40).optional().transform(v=>v || null), audience: z.enum(['partner','isv','microsoft','csp','other']) }).refine(v=>Boolean(v.contact_name || v.email));
const reportInput = z.object({ kind: z.enum(['partner','total','ecosystem','isv']), partner_slug: z.string().max(120).optional(), vendor_slug: z.string().max(160).optional(), period: z.enum(['quarter','half','year','since','custom','addons']), start: z.string().max(10).optional(), end: z.string().max(10).optional(), intro: z.string().trim().max(3000).default(''), theme: z.enum(WRAPPED_THEME_IDS).default('standard'), recipients: z.array(z.string().email().max(255)).max(100).default([]), request_id: z.string().uuid().optional() });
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
  const [partners, subscribers, saved, external, suppressed, vendors, vendorInternal, vendorContacts] = await Promise.all([
    all(db, 'partners', 'id,slug,name,email,contact_person,admin_contact_name,admin_contact_email,published_at,created_at,is_featured,hide_basic_card'),
    all(db, 'newsletter_subscribers', 'id,email,first_name,last_name,company,partner_slug,list,status,contact_optout,audience'),
    all(db, 'report_recipients', 'id,email,contact_name,partner_slug,is_active'),
    all(db, 'wrapped_report_contacts', '*'),
    all(db, 'suppressed_emails', 'id,email'),
    all(db, 'isv_vendors', 'id,slug,name'),
    all(db, 'isv_vendor_internal', 'vendor_slug,contact_name,contact_email', 'vendor_slug'),
    all(db, 'isv_vendor_contacts', 'id,vendor_slug,contact_name,contact_email'),
  ]);
  const blocked = normalizeEmails([...suppressed.map(r=>r.email), ...subscribers.filter(r=>r.contact_optout || r.status === 'avregistrerad').map(r=>r.email), ...saved.filter(r=>!r.is_active).map(r=>r.email)]);
  const deny = new Set(blocked);
  const recipients: { email: string; name: string; company: string; partner_slug: string | null; vendor_slug?: string; source: string; audience: string }[] = [];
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
  // ISV vendor contacts: listed for the mail draft only, never sent from the app.
  for (const c of [...vendorInternal, ...vendorContacts]) {
    const parsed = z.string().email().safeParse(c.contact_email?.trim().toLowerCase());
    if (!parsed.success || deny.has(parsed.data) || recipients.some(r=>r.email===parsed.data && r.vendor_slug===c.vendor_slug)) continue;
    recipients.push({ email:parsed.data,name:c.contact_name || '',company:vendors.find(v=>v.slug===c.vendor_slug)?.name || '',partner_slug:null,vendor_slug:c.vendor_slug,source:'Leverantörskontakt',audience:'isv' });
  }
  return { vendors:vendors.map(v=>({slug:v.slug,name:v.name})), partners:partners.map(p=>({slug:p.slug,name:p.name,published_at:p.published_at || p.created_at,level:partnerLevel(p)})), recipients, external, blocked };
}
const SITE_STAT_FIELDS = 'partner_slug,month,profile_views,listings,card_views,comparisons,web_clicks,imported_at';
/** Sister-site rows read in through wrapped_bc_import; one partner when a slug is given. */
async function siteRows(db: any, slug?: string): Promise<(SiteMonthRow & { imported_at: string })[]> {
  const out: any[] = [];
  for (let offset = 0; ; offset += 1000) {
    let q = db.from('partner_site_month_stats').select(SITE_STAT_FIELDS).eq('site', BC_SITE).order('partner_slug').order('month');
    if (slug) q = q.eq('partner_slug', slug);
    const { data, error } = await q.range(offset, offset + 999);
    if (error) throw new Error(`Kunde inte läsa siffrorna från ${BC_SITE}.`);
    out.push(...data || []);
    if (!data || data.length < 1000) break;
  }
  return out;
}
const overviewInput = z.object({ period: z.enum(['quarter','half','year','custom']), start: z.string().max(10).optional(), end: z.string().max(10).optional() });
/** One row per published partner with the figures Wrapped would show; read-only and never sent. */
async function overview(db: any, input: z.infer<typeof overviewInput>) {
  const range = reportRange(input.period, new Date().toISOString().slice(0,10), null, input.start, input.end);
  const [buckets, partners, site] = await Promise.all([
    computePartnerBuckets(db, new Date(`${range.start}T00:00:00Z`), new Date(range.until), () => 'wrapped'),
    db.from('partners').select('slug,name,applications').eq('is_featured', true),
    siteRows(db),
  ]);
  if (partners.error) throw new Error('Kunde inte läsa partnerregistret.');
  const metrics = buckets.periods.get('wrapped');
  const rows = (partners.data || []).map((p: any) => {
    const m = metrics?.get(p.slug);
    const d365 = { profileViews: m?.profileViews || 0, listed: m?.listed || 0, matched: m?.matched || 0 };
    const bc = siteFigures(site, p.slug, range.start, range.end);
    const shown = Object.keys(shownFigures(d365, ['profileViews','listed','matched'] as const)).length + (bc ? Object.keys(shownFigures(bc, ['profileViews','listed','cardViews'] as const)).length : 0);
    return { slug: p.slug, name: p.name, businessCentral: (p.applications || []).includes('Business Central'), d365, bc, shown };
  }).sort((a: any, b: any) => a.name.localeCompare(b.name, 'sv'));
  return { start: range.start, end: range.end, min: WRAPPED_MIN_VALUE, site: BC_SITE, importedAt: site.reduce((latest, r) => r.imported_at > latest ? r.imported_at : latest, '') || null, months: [...new Set(site.map(r => r.month))].sort(), rows };
}
async function importSiteStats(db: any, csv: string) {
  const parsed = parseSitePartnerStats(csv);
  const known = await db.from('partners').select('slug');
  if (known.error) throw new Error('Kunde inte läsa partnerregistret.');
  const slugs = new Set((known.data || []).map((p: any) => p.slug));
  const rows = parsed.filter(r => slugs.has(r.partner_slug));
  if (!rows.length) throw new Error('Ingen partner i filen finns i partnerregistret.');
  const imported_at = new Date().toISOString();
  for (let i = 0; i < rows.length; i += 500) {
    const { error } = await db.from('partner_site_month_stats').upsert(rows.slice(i, i + 500).map(r => ({ ...r, site: BC_SITE, imported_at })), { onConflict: 'site,partner_slug,month' });
    if (error) throw new Error('Siffrorna kunde inte sparas.');
  }
  const months = [...new Set(rows.map(r => r.month))].sort();
  return { ok: true, rows: rows.length, partners: new Set(rows.map(r => r.partner_slug)).size, skipped: new Set(parsed.filter(r => !slugs.has(r.partner_slug)).map(r => r.partner_slug)).size, firstMonth: months[0], lastMonth: months[months.length - 1] };
}
async function build(db: any, input: z.infer<typeof reportInput>) {
  let partner: any = null;
  if (input.kind === 'partner' || input.kind === 'total') {
    if (!input.partner_slug) throw new Error('Välj en partner.');
    const r = await db.from('partners').select('id,slug,name,published_at,created_at').eq('slug',input.partner_slug).single();
    if (r.error || !r.data) throw new Error('Partnern hittades inte.');
    partner = r.data;
  }
  let vendor: any = null;
  if (input.kind === 'isv' && input.vendor_slug) {
    const r = await db.from('isv_vendors').select('slug,name').eq('slug',input.vendor_slug).maybeSingle();
    if (r.error || !r.data) throw new Error('Leverantören hittades inte.');
    vendor = r.data;
  }
  const addons = input.kind === 'isv' ? (await all(db,'isv_solutions','id,solution_id,vendor_slug,name,products,category,is_published')).filter(s=>s.is_published) : [];
  const first = await db.from('visitor_analytics').select('visited_at').order('visited_at',{ascending:true}).limit(1);
  if (first.error) throw new Error('Kunde inte läsa periodens början.');
  const now = new Date().toISOString();
  if (input.period === 'addons' && input.kind !== 'isv') throw new Error('Perioden gäller bara ISV-Wrapped.');
  const range = reportRange(input.period,now.slice(0,10),partner?.published_at || partner?.created_at || first.data?.[0]?.visited_at,input.start,input.end);
  const since = `${range.start}T00:00:00Z`;
  const [rawTraffic, identified, partnerData, registry, solutions, events, stageRules, site] = await Promise.all([
    all(db,'visitor_analytics','id,page_path,session_id,ip_anonymized,visited_at,stage,is_internal,user_agent,geo_country_code','visited_at',since,range.until),
    all(db,'snitcher_visits','id,organisation_uuid,company_domain,company_name,company_industry,visited_urls,session_started_at','session_started_at',since,range.until),
    partner ? computePartnerBuckets(db,new Date(since),new Date(range.until),()=> 'wrapped') : Promise.resolve(null),
    db.from('partners').select('id,information_status,information_verified_at',{count:'exact'}).eq('is_featured',true),
    db.from('isv_solutions').select('id',{count:'exact',head:true}).eq('is_published',true),
    all(db,'partner_tracking_events','id,event_name,session_id,created_at','created_at',since,range.until),
    db.from('page_stage_rules').select('pattern,stage,priority,active'),
    partner ? siteRows(db, partner.slug) : Promise.resolve([]),
  ]);
  // Every traffic-derived Wrapped figure uses the same robot filter as Market Insight, retaining internal visits.
  const traffic = rawTraffic.filter((row: { user_agent?: string | null }) => !isReportBot(row));
  const rules = sortStageRules(stageRules.data?.length ? stageRules.data : DEFAULT_STAGE_RULES);
  const insight = marketInsight(traffic, events, range.start, range.end, p => stageForPath(rules, p));
  if (registry.error || solutions.error) throw new Error('Kunde inte läsa registerantal.');
  const ids = new Set<string>();
  for (const t of traffic) { const key = visitorKey(t); if (key) ids.add(key); }
  const siteIdentified = identifiedSummary(identified);
  const ownIdentified = partner ? identifiedSummary(identified,partner.slug) : null;
  const metric = partnerData?.periods.get('wrapped')?.get(partner?.slug);
  const addon = input.kind === 'isv' ? addonSummary(traffic,addons,vendor?.slug) : null;
  const addonIdentified = addon ? identifiedSummary(identified,addonPath) : null;
  const report: WrappedReport = {
    title: wrappedTheme(input.theme).heading && partner ? `Slutrapport från d365.se, ${partner.name}` : input.kind==='total' ? `Totalrapport, ${partner.name}` : input.kind==='isv' ? `d365.se - WRAPPED, ${vendor?.name || 'Tilläggslösningar'}` : `d365.se - WRAPPED${partner ? ', '+partner.name : ''}`,
    theme:input.theme, insight,
    kind:input.kind,start:range.start,end:range.end,createdAt:now,partnerName:partner?.name || vendor?.name,
    intro:input.intro || (addon ? `Tilläggslösningar på d365.se: ${range.start} till ${range.end}.` : partner && input.theme==='avslut' ? `Er sista sammanfattning: ${range.start} till ${range.end}.` : partner ? `Er sammanfattning: ${range.start} till ${range.end}.` : `d365.se i sammanfattning: ${range.start} till ${range.end}.`),
    site: {pageviews:traffic.length,visitors:ids.size,identified:siteIdentified.count,partners:registry.count || 0,verified:(registry.data || []).filter((p:any)=>p.information_status==='verified' && p.information_verified_at).length,solutions:solutions.count || 0},
    ...(partner ? {partner:{profileViews:metric?.profileViews || 0,listed:metric?.listed || 0,matched:metric?.matched || 0,compared:metric?.compared || 0,saved:metric?.saved || 0,websiteClicks:metric?.websiteClicks || 0,identified:ownIdentified?.count || 0,bc:siteFigures(site,partner.slug,range.start,range.end)}} : {}),
    ...(addon && addonIdentified ? {isv:{...addon,identified:addonIdentified.count,...(addon.own ? {own:{...addon.own,identified:identifiedSummary(identified,vendorPath(addons,vendor.slug)).count}} : {})}} : {}),
    products:appPageviews(traffic),industries:addonIdentified?.industries || ownIdentified?.industries || siteIdentified.industries,
  };
  // The full chart model stays on the server: the caller gets the rendered mail and the summary figures only.
  const { insight: _charts, ...summary } = report;
  return { report: summary, html:renderWrapped(report) };
}
const insightInput = z.object({ period: z.enum(['quarter','half','year','since','custom']), start: z.string().max(10).optional(), end: z.string().max(10).optional(), intro: z.string().trim().max(3000).default(''), theme: z.enum(WRAPPED_THEME_IDS).default('standard'), comments: z.record(z.string().regex(/^(1[0-3]|[1-9])$/), z.string().trim().max(2000)).default({}) });
const ERP_APPS = ['Business Central','Finance','Supply Chain Management','F&SCM'], CRM_APPS = ['Sales','Customer Insights (Marketing)','Customer Service','Contact Center','Field Service'];
/** D365 Market Insight: one model for the web report and the short mail. Reads only; the archive actions store the result, nothing is sent. */
async function buildInsight(db: any, input: z.infer<typeof insightInput>) {
  const first = await db.from('visitor_analytics').select('visited_at').order('visited_at',{ascending:true}).limit(1);
  if (first.error) throw new Error('Kunde inte läsa periodens början.');
  const now = new Date().toISOString();
  const range = reportRange(input.period,now.slice(0,10),first.data?.[0]?.visited_at,input.start,input.end);
  const since = `${range.start}T00:00:00Z`;
  const [traffic, events, identified, partners, solutions, stageRules] = await Promise.all([
    all(db,'visitor_analytics','id,page_path,session_id,ip_anonymized,visited_at,stage,is_internal,user_agent,geo_country_code','visited_at',since,range.until),
    all(db,'partner_tracking_events','id,event_name,session_id,created_at','created_at',since,range.until),
    all(db,'snitcher_visits','id,organisation_uuid,company_domain,company_name,company_industry,visited_urls,session_started_at','session_started_at',since,range.until),
    db.from('partners').select('id,applications,ai_profile,information_status,information_verified_at').eq('is_featured',true),
    db.from('isv_solutions').select('id',{count:'exact',head:true}).eq('is_published',true),
    db.from('page_stage_rules').select('pattern,stage,priority,active'),
  ]);
  if (partners.error || solutions.error || stageRules.error) throw new Error('Kunde inte läsa registerantal.');
  const rules = sortStageRules(stageRules.data?.length ? stageRules.data : DEFAULT_STAGE_RULES);
  const model = marketInsight(traffic, events, range.start, range.end, p => stageForPath(rules, p));
  const list = partners.data || [];
  const has = (apps: string[]) => list.filter((p: any) => (p.applications || []).some((a: string) => apps.includes(a))).length;
  const extras = {
    title: `D365 Market Insight, ${range.start} till ${range.end}`, createdAt: now, comments: input.comments, theme: input.theme,
    identified: { site: identifiedSummary(identified).count, areas: Object.fromEntries(INSIGHT_AREAS.map(a => [a.key, identifiedSummary(identified, p => insightArea(p)?.area === a.key).count])) },
    registry: { partners: list.length, verified: list.filter((p: any) => p.information_status==='verified' && p.information_verified_at).length, solutions: solutions.count || 0, byArea: [{ label: 'ERP', count: has(ERP_APPS) }, { label: 'CRM & Customer Experience', count: has(CRM_APPS) }].filter(r => r.count > 0) },
  };
  const intro = input.intro || `Här kommer de viktigaste insikterna ur D365 Market Insight för perioden ${range.start} till ${range.end}.`;
  return { title: extras.title, model, html: renderMarketInsight(model, extras), mailHtml: renderMarketInsightMail(model, extras, intro) };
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
  if (action==='wrapped_partner_overview') return await overview(db, overviewInput.parse(raw));
  if (action==='wrapped_bc_import') return await importSiteStats(db, z.string().min(1).max(2_000_000).parse(raw.csv));
  // Same parser and storage as the file upload, so both routes accept exactly the same rows.
  if (action==='wrapped_bc_sync') return await importSiteStats(db, await fetchSiteStatsCsv(Deno.env.get(BC_EXPORT_TOKEN_NAME)));
  if (action==='wrapped_insight') return await buildInsight(db, insightInput.parse(raw));
  if (action==='wrapped_insight_list') {
    const {data,error}=await db.from('market_insight_reports').select('id,title,period_start,period_end,status,summary,note,created_at,approved_at').order('created_at',{ascending:false}).limit(100);
    if(error) throw new Error('Kunde inte läsa arkivet.'); return {reports:data || []};
  }
  if (action==='wrapped_insight_save') {
    const input=insightInput.parse(raw), note=z.string().trim().max(300).default('').parse(raw.note);
    const built=await buildInsight(db,input); const d=built.model.data;
    const {data,error}=await db.from('market_insight_reports').insert({title:built.title,period:input.period,period_start:built.model.start,period_end:built.model.end,intro:input.intro,comments:input.comments,html:built.html,mail_html:built.mailHtml,note,summary:{pageviews:d.pageviews,visitors:d.visitors,internal:d.internal,bots:d.bots}}).select('id').single();
    if(error) throw new Error('Rapporten kunde inte sparas.'); return {ok:true,id:data.id};
  }
  if (action==='wrapped_insight_open' || action==='wrapped_insight_approve' || action==='wrapped_insight_delete') {
    const id=z.string().uuid().parse(raw.id);
    const {data:row,error}=await db.from('market_insight_reports').select('*').eq('id',id).maybeSingle();
    if(error || !row) throw new Error('Rapporten finns inte i arkivet.');
    if (action==='wrapped_insight_open') return {report:row};
    const blocked=insightArchiveBlock(row.status, action==='wrapped_insight_approve' ? 'approve' : 'delete'); if(blocked) throw new Error(blocked);
    const q = action==='wrapped_insight_approve' ? db.from('market_insight_reports').update({status:'approved'}).eq('id',id) : db.from('market_insight_reports').delete().eq('id',id);
    const done=await q; if(done.error) throw new Error('Ändringen kunde inte sparas.'); return {ok:true};
  }
  const input=reportInput.parse(raw);
  if (action==='wrapped_preview') return await build(db,input);
  if (action==='wrapped_send_test' || action==='wrapped_send') {
    const requested=input.recipients;
    let to=[EMAIL_OWNER];
    if (action==='wrapped_send') {
      if (input.kind==='ecosystem' || input.kind==='isv') throw new Error('Externa Wrapped skickas från ditt eget mejlprogram eller en separat marknadsutskickstjänst.');
      const c=await recipientContext(db);
      to=allowedPartnerRecipients(requested,c.recipients.filter(r=>r.partner_slug===input.partner_slug).map(r=>r.email),c.blocked);
    }
    if (!input.request_id) throw new Error('Utskicket saknar identifierare.');
    const {report,html}=await build(db,input);
    const {data:existing,error:readError}=await db.from('email_send_log').select('status,template_name').eq('id',input.request_id).maybeSingle();
    if (readError) throw new Error('Kunde inte kontrollera tidigare utskick.');
    if(existing) return {ok:existing.status==='sent',status:existing.status,repeated:true};
    const {error:claimError}=await db.from('email_send_log').insert({id:input.request_id,recipient_email:to.join(', '),template_name:'wrapped_report',subject:report.title,status:'pending',metadata:{kind:input.kind,theme:input.theme,partner_slug:input.partner_slug || null,vendor_slug:input.vendor_slug || null,start:report.start,end:report.end,test:action==='wrapped_send_test'}});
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
