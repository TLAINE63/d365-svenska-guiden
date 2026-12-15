import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { createClient } from 'npm:@supabase/supabase-js@2';
import { z } from 'npm:zod@3.23.8';
import { verifyAdminJWT } from '../_shared/isvAuth.ts';
import { isFreeEmailDomain } from '../_shared/freeEmailDomains.ts';
import { orderPrice, orderValidation, orderSnapshot, termsDisplayText, ORDER_VERSION, ORDER_AREAS, type OrderSelection } from '../_shared/partnerOrder.ts';
import { isvOrderPrice, isvOrderValidation, isvOrderSnapshot, isvOrderConfirmation, isvFirstYearPeriod, ISV_ORDER_VERSION, type IsvOrderSelection } from '../_shared/isvOrder.ts';
import { sendTemplateEmail } from '../_shared/transactional-email-templates/send-email.ts';
const field = (n:number) => z.string().trim().min(2).max(n);
const email = z.string().trim().email().max(255).refine(v => !isFreeEmailDomain(v));
const schema = z.object({ request_id:z.string().uuid(), company:field(200), organization_number:z.string().regex(/^\d{6}-?\d{4}$/), contact_name:field(100), email, invoice_email:email, invoice_address:field(500), selection:z.union([z.object({kind:z.literal('isv'),extra_apps:z.number().int().min(0).max(20),mediation:z.boolean(),start_date:z.string()}),z.object({level:z.enum(['basic','premium']),period:z.enum(['month','year']),areas:z.array(z.enum(['bc','fscm','crm'])).min(1).max(3),mediation:z.boolean(),start_date:z.string()})]), accept:z.literal(true), authority:z.literal(true), mediation_accept:z.boolean(), honeypot:z.string().max(0).optional(), offer_vendor:z.string().regex(/^[a-z0-9-]{1,80}$/).optional(), offer_token:z.string().regex(/^[A-Za-z0-9_-]{32,64}$/).optional() });
const response=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...corsHeaders,'Content-Type':'application/json'}});
Deno.serve(async req=>{
 if(req.method==='OPTIONS')return new Response('ok',{headers:corsHeaders});
 if(req.method!=='POST')return response({error:'Metoden stöds inte.'},405);
 try{
  const key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'); const url=Deno.env.get('SUPABASE_URL');
  if(!key||!url)return response({error:'Beställning är tillfälligt otillgänglig.'},503);
  const db=createClient(url,key); const body=await req.json();
  if(body.action==='list'){
   if(!(await verifyAdminJWT(String(body.token||''),key,['admin','editor'])))return response({error:'Åtkomst saknas.'},401);
   const {data,error}=await db.from('partner_program_orders').select('*').order('created_at',{ascending:false}).limit(100);
   if(error)throw error;return response({orders:data});
  }
  const parsed=schema.safeParse(body);if(!parsed.success)return response({error:'Kontrollera företagsuppgifter, e-post och avtalsaccept.'},400);
  const d=parsed.data;const isv=(d.selection as {kind?:string}).kind==='isv';const selection=d.selection as OrderSelection;const isel=d.selection as IsvOrderSelection;
  const invalid=isv?isvOrderValidation(isel,d.accept,d.authority,d.mediation_accept):orderValidation(selection,d.accept,d.authority,d.mediation_accept);if(invalid)return response({error:invalid},400);
  const {data:prior}=await db.from('partner_program_orders').select('id,email,selection,company,contact_name,price_ex_vat,terms_snapshot').eq('request_id',d.request_id).maybeSingle();
  // A repeated request_id returns the stored order as is. Comparing the submitted fields with the stored row
  // and answering differently would let a caller test guesses about a private order.
  if(!prior){
   const {count,error:countError}=await db.from('partner_program_orders').select('id',{count:'exact',head:true}).eq('email',d.email.toLowerCase()).gte('created_at',new Date(Date.now()-86400000).toISOString());
   if(countError)throw countError;if((count??0)>=3)return response({error:'För många beställningar. Kontakta oss för hjälp.'},429);
  }
  let row=prior;
  if(!row){
   const {data,error}=await db.from('partner_program_orders').insert({request_id:d.request_id,company:d.company,organization_number:d.organization_number,contact_name:d.contact_name,email:d.email.toLowerCase(),invoice_email:d.invoice_email.toLowerCase(),invoice_address:d.invoice_address,selection,price_ex_vat:isv?isvOrderPrice(isel):orderPrice(selection),terms_version:isv?ISV_ORDER_VERSION:ORDER_VERSION,terms_snapshot:{...(isv?isvOrderSnapshot(isel):orderSnapshot(selection)),accept:true,authority:true,mediation_accept:d.mediation_accept}}).select('id,email,selection,company,contact_name,price_ex_vat,terms_snapshot').single();
   if(error)throw error;row=data;
  }
  if(!row)throw new Error('No order');
  let notified=false;
  try{
   const result=await sendTemplateEmail('partner-order','thomas.laine@dynamicfactory.se',{idempotencyKey:`partner-order-${row.id}`,replyTo:'thomas.laine@dynamicfactory.se',templateData:{company:row.company,orderId:row.id,summary:isv?`ISV Presence · ${isel.extra_apps} extra appar\n${row.price_ex_vat} kr exklusive moms / år\nFörsta avtalsåret: ${isvFirstYearPeriod(isel.start_date).start} till ${isvFirstYearPeriod(isel.start_date).end}`:`${selection.level==='premium'?'Premium':'Grundprofil'} · ${selection.areas.map(a=>ORDER_AREAS[a]??a).join(', ')}\n${row.price_ex_vat} kr exklusive moms / ${selection.period==='year'?'år':'månad'}\nÖnskad start: ${selection.start_date}\nAffärsförmedlingsavtal: ${selection.mediation?'Ja':'Nej'}`,contact:`${d.contact_name}, ${d.email}\nOrg.nr ${d.organization_number}\nFaktura: ${d.invoice_email}\n${d.invoice_address}`,terms:termsDisplayText(row.terms_snapshot)}});notified=result.sent;
  }catch{console.error('partner order notification failed');}
  // Orderbekräftelse till beställaren av ISV Presence. Innehållet är fast: företags- och produktnamn läses ur registret
  // via erbjudandelänken och aldrig ur det beställaren skrivit, så ingen egen text kan mejlas till en vald adress.
  let confirmed=false;
  if(isv){
   try{
    let vendorName:string|null=null;let productNames:string[]=[];let offerSlug:string|null=null;
    if(d.offer_vendor||d.offer_token){
     // Erbjudandet pekas ut med leverantörens kortnamn; äldre sidor skickar länkens nyckel.
     const q=db.from('isv_offers').select('vendor_slug,revoked_at,order_started_at');
     const {data:offer}=await (d.offer_vendor?q.eq('vendor_slug',d.offer_vendor):q.eq('token',d.offer_token!)).maybeSingle();
     if(offer&&!offer.revoked_at){
      offerSlug=offer.vendor_slug;
      // Only the handler that created this order may attribute it. Replays cannot retarget an existing order.
      if(!prior){
       const now=new Date().toISOString();
       const {error:trackingError}=await db.from('isv_offers').update({order_id:row.id,ordered_at:now,order_started_at:offer.order_started_at??now}).eq('vendor_slug',offerSlug).is('order_id',null).is('revoked_at',null);
       if(trackingError)throw trackingError;
      }
      const [{data:v},{data:ps}]=await Promise.all([db.from('isv_vendors').select('name').eq('slug',offer.vendor_slug).maybeSingle(),db.from('isv_solutions').select('name').eq('vendor_slug',offer.vendor_slug).eq('is_published',true).eq('publish_d365',true).order('sort_order').order('name')]);
      vendorName=v?.name??null;productNames=(ps??[]).map(p=>p.name);
     }
    }
    const result=await sendTemplateEmail('isv-order-confirmation',row.email,{idempotencyKey:`isv-order-confirmation-${row.id}`,replyTo:'thomas.laine@dynamicfactory.se',templateData:isvOrderConfirmation({orderId:row.id,vendorName,productNames,selection:row.selection as IsvOrderSelection})});
    confirmed=result.sent;
    if(confirmed&&offerSlug)await db.from('isv_offers').update({confirmation_sent_at:new Date().toISOString()}).eq('vendor_slug',offerSlug).is('confirmation_sent_at',null);
   }catch{console.error('isv order confirmation failed');}
  }
  return response({success:true,order_id:row.id,notified,confirmed});
 }catch{console.error('partner order failed');return response({error:'Beställningen kunde inte sparas. Försök igen med samma beställning.'},500);}
});
