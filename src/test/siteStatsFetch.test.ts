import { describe, expect, it } from 'vitest';
import { BC_EXPORT_SCHEMA, fetchSiteStatsCsv } from '../../supabase/functions/manage-partner-reports/siteStatsFetch';

const TOKEN = 'x'.repeat(32);
const reply = (status: number, body = 'partner_slug,month\n', schema: string | null = BC_EXPORT_SCHEMA) =>
  async () => new Response(body, { status, headers: schema ? { 'X-Export-Schema': schema } : {} });

describe('hämtning av partnerstatistik från businesscentral.se', () => {
  it('skickar nyckeln som Bearer och aldrig i adressen', async () => {
    let seen: { url: string; auth: string } | null = null;
    const csv = await fetchSiteStatsCsv(TOKEN, async (url, init) => { seen = { url, auth: init.headers.Authorization }; return new Response('a,b\n1,2', { headers: { 'X-Export-Schema': BC_EXPORT_SCHEMA } }); });
    expect(csv).toBe('a,b\n1,2');
    expect(seen!.auth).toBe(`Bearer ${TOKEN}`);
    expect(seen!.url).not.toContain(TOKEN);
  });
  it('anropar inte sajten utan nyckel', async () => {
    let called = false;
    await expect(fetchSiteStatsCsv(undefined, async () => { called = true; return new Response(''); })).rejects.toThrow(/saknas/);
    expect(called).toBe(false);
  });
  it('läser inte in något vid nekad nyckel, fel eller okänt format', async () => {
    await expect(fetchSiteStatsCsv(TOKEN, reply(401))).rejects.toThrow(/godkände inte/);
    await expect(fetchSiteStatsCsv(TOKEN, reply(503))).rejects.toThrow(/just nu/);
    await expect(fetchSiteStatsCsv(TOKEN, reply(200, 'a,b\n1,2', 'annat'))).rejects.toThrow(/okänt format/);
    await expect(fetchSiteStatsCsv(TOKEN, reply(200, '  '))).rejects.toThrow(/ingen läsbar/);
  });
  it('visar aldrig nyckeln i felmeddelanden', async () => {
    const error = await fetchSiteStatsCsv(TOKEN, reply(401, TOKEN)).catch(e => e as Error);
    expect((error as Error).message).not.toContain(TOKEN);
  });
});
