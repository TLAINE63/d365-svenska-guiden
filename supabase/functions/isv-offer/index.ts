import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { createClient } from 'npm:@supabase/supabase-js@2';
import { z } from 'npm:zod@3.23.8';

/**
 * Personligt ISV Presence-erbjudande. Adressen är leverantörens kortnamn (äldre länkar bär en nyckel
 * som fortfarande godtas) och ger bara läsning av leverantörens publika katalogfakta samt räknar
 * kampanjens egna steg på erbjudanderaden. En återkallad rad öppnas inte på något av sätten.
 * Inga kontaktuppgifter lämnas ut och ingen IP, kaka eller besöks-id sparas.
 */
const schema = z.object({
  token: z.string().regex(/^[A-Za-z0-9_-]{32,64}$/).optional(),
  vendor: z.string().regex(/^[a-z0-9-]{1,80}$/).optional(),
  action: z.enum(['get', 'event']),
  event: z.enum(['viewed', 'pdf', 'order_started', 'ordered']).optional(),
  order_id: z.string().uuid().optional(),
}).refine((d) => d.token || d.vendor);
const response = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return response({ error: 'Metoden stöds inte.' }, 405);
  try {
    const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'); const url = Deno.env.get('SUPABASE_URL');
    if (!key || !url) return response({ error: 'Erbjudandet är tillfälligt otillgängligt.' }, 503);
    const parsed = schema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return response({ error: 'Ogiltig begäran.' }, 400);
    const d = parsed.data; const db = createClient(url, key);
    const find = (column: 'token' | 'vendor_slug', value: string) => db.from('isv_offers').select('vendor_slug, revoked_at, view_count, first_viewed_at, pdf_downloaded_at, order_started_at, order_id').eq(column, value).maybeSingle();
    let { data: offer, error } = d.token ? await find('token', d.token) : { data: null, error: null };
    if (error) throw error;
    if (!offer && d.vendor) { ({ data: offer, error } = await find('vendor_slug', d.vendor)); if (error) throw error; }
    if (!offer || offer.revoked_at) return response({ error: 'Länken gäller inte längre.' }, 404);

    if (d.action === 'get') {
      const { data: vendor, error: vendorError } = await db.from('isv_vendors').select('slug, name, website, logo_url, description, premium_vendor').eq('slug', offer.vendor_slug).maybeSingle();
      if (vendorError) throw vendorError;
      if (!vendor) return response({ error: 'Länken gäller inte längre.' }, 404);
      return response({ vendor });
    }

    const now = new Date().toISOString();
    if (d.event === 'viewed') {
      await db.from('isv_offers').update({ view_count: (offer.view_count ?? 0) + 1, last_viewed_at: now, first_viewed_at: offer.first_viewed_at ?? now }).eq('vendor_slug', offer.vendor_slug);
    } else if (d.event === 'pdf') {
      if (!offer.pdf_downloaded_at) await db.from('isv_offers').update({ pdf_downloaded_at: now }).eq('vendor_slug', offer.vendor_slug);
    } else if (d.event === 'order_started') {
      if (!offer.order_started_at) await db.from('isv_offers').update({ order_started_at: now }).eq('vendor_slug', offer.vendor_slug);
    } else if (d.event === 'ordered') {
      // Räknas bara när beställningen verkligen finns: en ISV-beställning skapad den senaste timmen.
      if (!d.order_id) return response({ error: 'Beställningsnummer saknas.' }, 400);
      const { data: order } = await db.from('partner_program_orders').select('id, selection, created_at').eq('id', d.order_id).maybeSingle();
      const fresh = order && (order.selection as { kind?: string })?.kind === 'isv' && Date.now() - new Date(order.created_at).getTime() < 3600000;
      if (!fresh) return response({ error: 'Beställningen kunde inte kopplas.' }, 400);
      if (!offer.order_id) await db.from('isv_offers').update({ order_id: order.id, ordered_at: now, order_started_at: offer.order_started_at ?? now }).eq('vendor_slug', offer.vendor_slug);
    } else return response({ error: 'Händelse saknas.' }, 400);
    return response({ ok: true });
  } catch {
    console.error('isv offer failed');
    return response({ error: 'Erbjudandet kunde inte läsas.' }, 500);
  }
});
