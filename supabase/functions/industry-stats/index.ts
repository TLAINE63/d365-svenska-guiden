import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { createClient } from 'npm:@supabase/supabase-js@2';
import { z } from 'npm:zod@3.23.8';
import { verifyAdminJWT } from '../_shared/isvAuth.ts';
import { INDUSTRY_GROUPS } from './groups.ts';
import { INDUSTRY_TO_ARTICLE_SLUG } from '../_shared/industryArticleSlugs.ts';
const schema = z.object({ token: z.string().min(1).max(4096) }).strict();
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
});
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Metoden stöds inte.' }, 405);
  try {
    const parsed = schema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return json({ error: 'Ogiltig begäran.' }, 400);
    const secret = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!secret || !await verifyAdminJWT(parsed.data.token, secret, ['admin', 'editor'])) return json({ error: 'Logga in igen.' }, 401);
    const db = createClient(Deno.env.get('SUPABASE_URL')!, secret);
    const { data, error } = await db.rpc('editor_industry_stats', { _groups: INDUSTRY_GROUPS.map(g => ({ ...g, article: INDUSTRY_TO_ARTICLE_SLUG[g.slug] || null })) });
    if (error) throw error;
    return json(data);
  } catch (error) {
    console.error('industry-stats failed', error instanceof Error ? error.message : String((error as { message?: string })?.message || 'Unknown error'));
    return json({ error: 'Branschstatistiken kunde inte hämtas. Försök igen.' }, 500);
  }
});
