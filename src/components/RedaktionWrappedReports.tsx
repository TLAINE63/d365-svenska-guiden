import { useEffect, useMemo, useRef, useState } from 'react';
import { FunctionsHttpError } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Eye, Send, Mail, Download, Plus, Pencil, Trash2, Loader2, Building2, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { registerRecipients, wrappedContactSchema, emailDraft, downloadReport } from '@/lib/wrappedReports';
import type { WrappedReport } from '../../supabase/functions/manage-partner-reports/wrappedEmail';
import RedaktionMarketInsight from '@/components/RedaktionMarketInsight';
import RedaktionWrappedOverview from '@/components/RedaktionWrappedOverview';
import WrappedRecipientFilter from './WrappedRecipientFilter';
import { DRAFT_MAX_RECIPIENTS, recipientGroup, type RecipientGroup } from '@/lib/wrappedReports';
import { WRAPPED_THEMES, suggestedTheme, wrappedTheme } from '../../supabase/functions/manage-partner-reports/wrappedThemes';

type Kind = 'partner' | 'total' | 'ecosystem' | 'isv' | 'insight' | 'overview';
type Recipient = { email: string; name: string; company: string; partner_slug: string | null; vendor_slug?: string; source: string; audience: string; group?: RecipientGroup };
type Contact = { id: string; company_name: string; contact_name: string; email: string | null; phone?: string | null; partner_slug?: string | null; vendor_slug?: string | null; audience: 'partner' | 'isv' | 'microsoft' | 'csp' | 'other' };
type Context = { vendors: { name: string; slug: string }[]; partners: { name: string; slug: string; published_at: string; level?: string }[]; recipients: Recipient[]; external: Contact[] };
const emptyContact = { company_name:'', contact_name:'', email:'', phone:'', audience:'other' as Contact['audience'] };
const audiences = { partner:'Potentiell partner', isv:'ISV', microsoft:'Microsoft', csp:'CSP', other:'Annat företag' };
const selectClass = 'h-10 w-full rounded-md border border-input bg-background px-3 text-sm';

export default function RedaktionWrappedReports({token,onSessionExpired}:{token:string|null;onSessionExpired?:()=>void}) {
  const [context,setContext]=useState<Context>({vendors:[],partners:[],recipients:[],external:[]});
  const [loading,setLoading]=useState(true);
  const [kind,setKind]=useState<Kind>('partner');
  const [partner,setPartner]=useState('');
  const [vendor,setVendor]=useState('');
  // Ecosystem and ISV reports go out as a mail draft from Thomas's own mail client, never from the app.
  const external=kind==='ecosystem'||kind==='isv'||kind==='insight';
  const [period,setPeriod]=useState('year');
  const [theme,setTheme]=useState('standard');
  const suggestion=wrappedTheme(suggestedTheme(new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Stockholm'})));
  const [start,setStart]=useState('');const [end,setEnd]=useState('');
  const [intro,setIntro]=useState('');const [search,setSearch]=useState('');const [group,setGroup]=useState<RecipientGroup|'all'>('all');
  const [selected,setSelected]=useState<string[]>([]);
  const [busy,setBusy]=useState('');
  const [preview,setPreview]=useState<{html:string;report:WrappedReport}|null>(null);
  const [showPreview,setShowPreview]=useState(false);const [confirmSend,setConfirmSend]=useState(false);
  const [contactsView,setContactsView]=useState(false);
  const [contactSearch,setContactSearch]=useState('');
  const [contactForm,setContactForm]=useState(emptyContact);const [editId,setEditId]=useState<string|null>(null);
  const [showContact,setShowContact]=useState(false);const [deleteContact,setDeleteContact]=useState<Contact|null>(null);
  const request=useRef<string|null>(null);
  const requestAction=useRef<string|null>(null);
  async function invoke(action:string,extra:Record<string,unknown>={}) {
    const {data,error}=await supabase.functions.invoke('manage-partner-reports',{body:{action,token,...extra}});
    if(error) {
      let message=error.message;
      if(error instanceof FunctionsHttpError) { const detail=await error.context.json().catch(()=>null);message=detail?.error || message; }
      if(message.includes('session')) onSessionExpired?.();
      throw new Error(message);
    }
    if(data?.error) throw new Error(data.error);
    return data;
  }
  async function reload() {
    if(!token) return;
    try {setContext(await invoke('wrapped_context'));} catch(e) {toast.error(e instanceof Error?e.message:'Kunde inte läsa kontakterna.');} finally {setLoading(false);}
  }
  useEffect(()=>{void reload();},[token]);
  useEffect(()=>{setPreview(null);request.current=null;},[kind,partner,vendor,period,start,end,intro,theme]);
  const recipients=useMemo(()=>{
    const extern=(isvOnly?:boolean)=>registerRecipients(context.external).filter(c=>!isvOnly||((c.audience==='isv'||Boolean(c.vendor_slug))&&(!vendor||!c.vendor_slug||c.vendor_slug===vendor))).map(c=>({email:c.email,name:c.contact_name,company:c.company_name,partner_slug:c.partner_slug||null,vendor_slug:c.vendor_slug||undefined,source:'Kontaktregistret',audience:c.audience}));
    const list=kind==='isv' ? [...context.recipients.filter(r=>r.vendor_slug&&(!vendor||r.vendor_slug===vendor)),...extern(true)] : kind==='ecosystem'||kind==='insight' ? [...context.recipients,...extern()] : context.recipients.filter(r=>r.partner_slug===partner);
    const unique=new Map<string,Recipient>();for(const r of list) if(!unique.has(r.email)) unique.set(r.email,r);
    const levels=Object.fromEntries(context.partners.map(p=>[p.slug,p.level||'']));
    return [...unique.values()].map(r=>({...r,group:recipientGroup(r,levels)}));
  },[context,kind,partner,vendor]);
  useEffect(()=>{setSelected(external?[]:recipients.map(r=>r.email));},[kind,partner,recipients]);
  const visible=recipients.filter(r=>!external||group==='all'||r.group===group).filter(r=>`${r.company} ${r.name} ${r.email}`.toLowerCase().includes(search.toLowerCase()));
  const selectedEmails=selected.filter(e=>recipients.some(r=>r.email===e));
  const canPreview=external||Boolean(partner);
  const payload=()=>({kind,partner_slug:external?undefined:partner,vendor_slug:kind==='isv'&&vendor?vendor:undefined,period,start:start||undefined,end:end||undefined,intro,theme});
  const toggle=(email:string,checked:boolean)=>setSelected(s=>checked?[...new Set([...s,email])]:s.filter(v=>v!==email));
  async function run(action:string) {
    setBusy(action);
    try {
      if(action==='wrapped_preview') {setPreview(await invoke(action,payload()));setShowPreview(true);}
      else {
        if(requestAction.current && requestAction.current !== action && request.current) throw new Error('Kontrollera det tidigare utskicket innan du byter utskickstyp.');
        if(!request.current) request.current=crypto.randomUUID();
        requestAction.current=action;
        const result=await invoke(action,{...payload(),recipients:selectedEmails,request_id:request.current});
        if(!result.ok) throw new Error('Utskicket är inte bekräftat. Kontrollera utskicksloggen innan ett nytt försök.');
        toast.success(action==='wrapped_send_test'?'Testmejlet har skickats till Thomas.':`Rapporten har skickats till ${result.recipients || selectedEmails.length} mottagare.`);
        request.current=null;setConfirmSend(false);
      }
    } catch(e) {toast.error(e instanceof Error?e.message:'Åtgärden misslyckades.');} finally {setBusy('');}
  }
  async function saveContact() {
    const parsed=wrappedContactSchema.safeParse(contactForm);
    if(!parsed.success) {toast.error(parsed.error.issues[0]?.message || 'Kontrollera uppgifterna.');return;}
    setBusy('save');
    try {await invoke('wrapped_contact_save',{...parsed.data,...(editId?{id:editId}:{})});await reload();setShowContact(false);toast.success('Kontakten är sparad.');} catch(e) {toast.error(e instanceof Error?e.message:'Kontakten kunde inte sparas.');} finally {setBusy('');}
  }
  async function removeContact() {
    if(!deleteContact)return;setBusy('delete');
    try{await invoke('wrapped_contact_delete',{id:deleteContact.id});await reload();setDeleteContact(null);toast.success('Kontakten är borttagen.');}catch(e){toast.error(e instanceof Error?e.message:'Kunde inte ta bort kontakten.');}finally{setBusy('');}
  }
  const shownContacts=context.external.filter(c=>`${c.company_name} ${c.contact_name} ${c.email||''} ${c.phone||''}`.toLowerCase().includes(contactSearch.toLowerCase()));
  const newContact=()=>{setEditId(null);setContactForm(emptyContact);setShowContact(true);};
  if(loading)return <div className="flex items-center gap-2 py-10 text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin"/>Hämtar rapporter och kontakter…</div>;
  return <section className="space-y-6">
    <div className="flex flex-wrap justify-between items-center gap-3 border-b border-border pb-5">
      <div><h2 className="text-2xl font-bold">{contactsView?'Företag & kontaktpersoner':'d365.se - WRAPPED'}</h2></div>
      <div className="flex flex-wrap gap-2"><Button variant="outline" onClick={()=>setContactsView(!contactsView)}>{contactsView?<ArrowLeft className="mr-2 h-4 w-4"/>:<Building2 className="mr-2 h-4 w-4"/>}{contactsView?'Till rapporterna':'Företag & kontakter'}</Button><Button onClick={newContact}><Plus className="mr-2 h-4 w-4"/>Lägg till kontakt</Button></div>
    </div>
    {contactsView ? <div className="space-y-4"><Input aria-label="Sök externa kontakter" placeholder="Sök företag, person, e-post eller telefon" value={contactSearch} onChange={e=>setContactSearch(e.target.value)}/><p className="text-sm text-muted-foreground" aria-live="polite">{shownContacts.length} av {context.external.length} kontakter visas, {registerRecipients(shownContacts).length} av dem har e-post.</p>{shownContacts.map(c=><div key={c.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-border py-3"><div className="min-w-0"><div className="font-semibold">{c.company_name} <span className="text-xs text-muted-foreground font-normal">{audiences[c.audience]}</span></div><div className="text-sm text-muted-foreground break-all">{[c.contact_name,c.email||'E-post saknas',c.phone].filter(Boolean).join(' · ')}</div></div><div className="flex gap-1"><Button variant="ghost" size="icon" aria-label={`Redigera ${c.contact_name||c.company_name}`} onClick={()=>{setEditId(c.id);setContactForm({company_name:c.company_name,contact_name:c.contact_name,email:c.email||'',phone:c.phone||'',audience:c.audience});setShowContact(true);}}><Pencil className="h-4 w-4"/></Button><Button variant="ghost" size="icon" aria-label={`Ta bort ${c.contact_name||c.company_name}`} onClick={()=>setDeleteContact(c)}><Trash2 className="h-4 w-4"/></Button></div></div>)}{!context.external.length&&<p className="text-muted-foreground py-8">Inga kontakter registrerade.</p>}</div> : <>
      <Tabs value={kind} onValueChange={v=>{setKind(v as Kind);setPeriod(v==='total'?'since':v==='isv'?'addons':'year');if((v==='ecosystem'||v==='isv')&&theme==='avslut')setTheme('standard');}}><TabsList className="h-auto flex-wrap"><TabsTrigger value="overview">Partneröversikt</TabsTrigger><TabsTrigger value="partner">Partner-Wrapped</TabsTrigger><TabsTrigger value="total">Totalrapport</TabsTrigger><TabsTrigger value="ecosystem">Ekosystem-Wrapped</TabsTrigger><TabsTrigger value="isv">ISV-Wrapped</TabsTrigger><TabsTrigger value="insight">Market Insight</TabsTrigger></TabsList></Tabs>
      {kind==='overview' ? <RedaktionWrappedOverview invoke={invoke} theme={theme==='avslut'?'standard':theme} onPrepare={(slug,from,to)=>{setKind('partner');setPartner(slug);setPeriod('custom');setStart(from);setEnd(to);}}/> : kind==='insight' ? <RedaktionMarketInsight invoke={invoke} recipients={recipients}/> : <div className="grid gap-8 lg:grid-cols-2">
        <div className="space-y-5">
          {kind==='isv'&&<div className="space-y-2"><Label htmlFor="wrapped-vendor">Leverantör (ISV)</Label><select id="wrapped-vendor" className={selectClass} value={vendor} onChange={e=>setVendor(e.target.value)}><option value="">Alla tilläggslösningar, ingen enskild leverantör</option>{context.vendors.slice().sort((a,b)=>a.name.localeCompare(b.name,'sv')).map(v=><option key={v.slug} value={v.slug}>{v.name}</option>)}</select><p className="text-xs text-muted-foreground">Med en vald leverantör visas även besöken på leverantörens egna produktsidor.</p></div>}
          {!external&&<div className="space-y-2"><Label htmlFor="wrapped-partner">Partner</Label><select id="wrapped-partner" className={selectClass} value={partner} onChange={e=>setPartner(e.target.value)}><option value="">Välj partner…</option>{context.partners.slice().sort((a,b)=>a.name.localeCompare(b.name,'sv')).map(p=><option key={p.slug} value={p.slug}>{p.name}</option>)}</select></div>}
          <div className="space-y-2"><Label htmlFor="wrapped-period">Period</Label><select id="wrapped-period" className={selectClass} value={period} onChange={e=>setPeriod(e.target.value)}>{kind==='isv'&&<option value="addons">Sedan tilläggskatalogen startade (2026-11-01)</option>}<option value="quarter">Senaste tre månaderna</option><option value="half">Senaste sex månaderna</option><option value="year">Senaste tolv månaderna</option><option value="since">{external?'Sedan första registrerade besöket':'Sedan publicering'}</option><option value="custom">Egen period / avtalsavslut</option></select></div>
          {period==='custom'&&<div className="grid grid-cols-2 gap-3"><div className="space-y-2"><Label htmlFor="wrapped-start">Från</Label><Input id="wrapped-start" type="date" value={start} onChange={e=>setStart(e.target.value)}/></div><div className="space-y-2"><Label htmlFor="wrapped-end">Till</Label><Input id="wrapped-end" type="date" value={end} onChange={e=>setEnd(e.target.value)}/></div></div>}
          <fieldset className="space-y-2"><legend className="text-sm font-medium">Tema</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Tema">{WRAPPED_THEMES.filter(t=>t.id!=='avslut'||!external).map(t=><button key={t.id} type="button" role="radio" aria-checked={theme===t.id} title={t.when} onClick={()=>{setTheme(t.id);if(t.id==='avslut'&&kind==='partner')setPeriod('since');}} className={`flex items-center gap-2 rounded-md border px-2.5 py-2 text-left text-sm transition-colors ${theme===t.id?'border-foreground bg-muted font-semibold':'border-input hover:border-foreground/40'}`}><img src={t.image} alt="" loading="lazy" width={48} height={24} className="h-6 w-12 shrink-0 rounded object-cover" style={{background:t.header}}/><span className="min-w-0 leading-tight">{t.label}</span></button>)}</div>
            <p className="text-xs text-muted-foreground">{wrappedTheme(theme).when}.{suggestion.id!==theme&&<> Förslag för idag: <button type="button" className="font-semibold text-foreground underline underline-offset-4" onClick={()=>setTheme(suggestion.id)}>{suggestion.label}</button>.</>}{theme==='avslut'&&' Rapporten får rubriken Slutrapport och ett tack för samarbetet före din signatur.'}</p>
          </fieldset>
          <div className="space-y-2"><Label htmlFor="wrapped-intro">Personlig hälsning</Label><Textarea id="wrapped-intro" maxLength={3000} rows={5} value={intro} onChange={e=>setIntro(e.target.value)} placeholder="Hej! Här kommer en sammanfattning av perioden på d365.se."/></div>
          <div className="flex flex-wrap gap-2"><Button disabled={!canPreview||Boolean(busy)} onClick={()=>run('wrapped_preview')}>{busy==='wrapped_preview'?<Loader2 className="h-4 w-4 mr-2 animate-spin"/>:<Eye className="h-4 w-4 mr-2"/>}Förhandsgranska</Button><Button variant="outline" disabled={!preview||Boolean(busy)} onClick={()=>run('wrapped_send_test')}><Mail className="h-4 w-4 mr-2"/>Mejla test till mig</Button></div>
          {preview&&<div className="border-t border-border pt-4 text-sm text-muted-foreground">Period: {preview.report.start} till {preview.report.end}<br/>{preview.report.isv?<>Besökare på tilläggslösningar: {preview.report.isv.addonVisitors}</>:<>Identifierade företag: {preview.report.partner?.identified??preview.report.site.identified}</>}<br/><Button variant="link" className="px-0" onClick={()=>setShowPreview(true)}>Öppna rapporten igen</Button></div>}
        </div>
        <div className="space-y-4 lg:border-l lg:border-border lg:pl-8">
          <div className="flex justify-between gap-2 items-center"><h3 className="text-lg font-semibold">Mottagare <span className="text-muted-foreground text-sm font-normal">({selectedEmails.length} valda)</span></h3><Button variant="ghost" size="sm" onClick={()=>setSelected(visible.every(r=>selected.includes(r.email))?selected.filter(e=>!visible.some(r=>r.email===e)):[...new Set([...selected,...visible.map(r=>r.email)])])}>{visible.length>0&&visible.every(r=>selected.includes(r.email))?'Avmarkera visade':'Välj visade'}</Button></div>
          {external&&<WrappedRecipientFilter recipients={recipients} group={group} onGroup={setGroup} shown={visible.length} shownSelected={visible.filter(r=>selected.includes(r.email)).length}/>}
          <Input value={search} onChange={e=>setSearch(e.target.value)} aria-label="Sök rapportmottagare" placeholder="Sök företag eller kontakt"/>
          <div className="max-h-80 overflow-y-auto divide-y divide-border">{visible.map(r=><label key={r.email} className="flex gap-3 py-3 items-start cursor-pointer"><Checkbox aria-label={`Välj ${r.email}`} checked={selected.includes(r.email)} onCheckedChange={v=>toggle(r.email,v===true)} className="mt-1"/><span className="min-w-0"><span className="block text-sm font-medium">{r.name||r.company||r.email}</span><span className="block text-xs text-muted-foreground break-all">{r.email}</span><span className="block text-xs text-muted-foreground">{r.company} · {r.source}</span></span></label>)}{!visible.length&&<p className="text-sm text-muted-foreground py-6">{kind==='isv'?'Inga registrerade kontakter. Lägg till en kontakt med mottagartypen ISV.':kind==='ecosystem'?'Inga matchande kontakter.':partner?'Inga aktiva rapportmottagare registrerade.':'Välj en partner för att se mottagarna.'}</p>}</div>
          <div className="border-t border-border pt-4 flex flex-wrap gap-2">
            {!external&&<Button disabled={!preview||!selectedEmails.length||Boolean(busy)} onClick={()=>setConfirmSend(true)}><Send className="mr-2 h-4 w-4"/>Skicka rapport</Button>}
            <Button variant="outline" disabled={!preview||!selectedEmails.length||Boolean(busy)} onClick={()=>{if(!preview)return;if(selectedEmails.length>DRAFT_MAX_RECIPIENTS){toast.error(`Högst ${DRAFT_MAX_RECIPIENTS} mottagare per mejlunderlag. Dela upp utskicket med filtret.`);return;}downloadReport(emailDraft(preview.html,preview.report.title,selectedEmails,external),'d365-wrapped.eml','message/rfc822');}}><Download className="mr-2 h-4 w-4"/>Hämta mejlunderlag</Button>
          </div>
        </div>
      </div>}
    </>}
    <Dialog open={showPreview} onOpenChange={setShowPreview}><DialogContent className="max-w-3xl"><DialogHeader><DialogTitle>{preview?.report.title||'Rapport'}</DialogTitle></DialogHeader><iframe title="Wrapped förhandsgranskning" sandbox="" srcDoc={preview?.html} className="w-full h-[65vh] border border-border rounded-md bg-background"/></DialogContent></Dialog>
    <Dialog open={showContact} onOpenChange={setShowContact}><DialogContent><DialogHeader><DialogTitle>{editId?'Redigera kontakt':'Lägg till företag & kontaktperson'}</DialogTitle></DialogHeader><form className="space-y-4" onSubmit={e=>{e.preventDefault();void saveContact();}}><div className="space-y-2"><Label htmlFor="wrapped-company">Företag</Label><Input id="wrapped-company" required maxLength={160} value={contactForm.company_name} onChange={e=>setContactForm({...contactForm,company_name:e.target.value})}/></div><div className="space-y-2"><Label htmlFor="wrapped-name">Kontaktperson</Label><Input id="wrapped-name" maxLength={120} value={contactForm.contact_name} onChange={e=>setContactForm({...contactForm,contact_name:e.target.value})}/></div><div className="space-y-2"><Label htmlFor="wrapped-email">E-post</Label><Input id="wrapped-email" type="email" maxLength={255} value={contactForm.email} onChange={e=>setContactForm({...contactForm,email:e.target.value})}/></div><div className="space-y-2"><Label htmlFor="wrapped-phone">Telefon</Label><Input id="wrapped-phone" type="tel" maxLength={40} value={contactForm.phone} onChange={e=>setContactForm({...contactForm,phone:e.target.value})}/></div><div className="space-y-2"><Label htmlFor="wrapped-audience">Mottagartyp</Label><select id="wrapped-audience" className={selectClass} value={contactForm.audience} onChange={e=>setContactForm({...contactForm,audience:e.target.value as Contact['audience']})}>{Object.entries(audiences).map(([key,value])=><option key={key} value={key}>{value}</option>)}</select></div><Button type="submit" disabled={Boolean(busy)}>{busy==='save'&&<Loader2 className="mr-2 h-4 w-4 animate-spin"/>}Spara kontakt</Button></form></DialogContent></Dialog>
    <AlertDialog open={confirmSend} onOpenChange={setConfirmSend}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Skicka rapporten?</AlertDialogTitle><AlertDialogDescription>{context.partners.find(p=>p.slug===partner)?.name}, {selectedEmails.length} mottagare på samma Till-rad.</AlertDialogDescription></AlertDialogHeader><div className="text-sm break-all max-h-40 overflow-y-auto">{selectedEmails.join(', ')}</div><AlertDialogFooter><AlertDialogCancel disabled={Boolean(busy)}>Avbryt</AlertDialogCancel><Button disabled={Boolean(busy)} onClick={()=>run('wrapped_send')}>{busy&&<Loader2 className="mr-2 h-4 w-4 animate-spin"/>}Bekräfta utskick</Button></AlertDialogFooter></AlertDialogContent></AlertDialog>
    <AlertDialog open={Boolean(deleteContact)} onOpenChange={v=>{if(!v)setDeleteContact(null);}}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Ta bort kontakten?</AlertDialogTitle><AlertDialogDescription>{deleteContact?.contact_name||deleteContact?.company_name} tas bort från kontaktregistret.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Avbryt</AlertDialogCancel><Button variant="destructive" disabled={Boolean(busy)} onClick={removeContact}>Ta bort</Button></AlertDialogFooter></AlertDialogContent></AlertDialog>
  </section>;
}
