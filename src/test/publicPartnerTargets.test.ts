import { describe, expect, it, vi } from 'vitest';
import { publicPartnerTargets, bindPublicExposures } from '../../supabase/functions/_shared/publicPartnerTargets';

describe('Public partner identity boundary', () => {
  it('reads names only from public views, preserving visible basic profiles', async () => {
    const from = vi.fn((view: string) => ({ select: () => ({ in: async () => ({ data: view === 'partners_public' ? [{ id: 'premium-id', slug: 'premium', name: 'Premium' }] : [{ id: 'basic-id', slug: 'basic', name: 'Basic' }], error: null }) }) }));
    const result = await publicPartnerTargets({ from }, ['premium', 'basic', 'hidden']);
    expect(from.mock.calls.map(([view]) => view)).toEqual(['partners_public', 'partners_basic_public']);
    expect(result.map(p => p.name)).toEqual(['Premium', 'Basic']);
    expect(result.some(p => p.slug === 'hidden')).toBe(false);
  });
  it('does not silently continue when a public view lookup fails', async () => {
    const error = new Error('lookup failed');
    const from = () => ({ select: () => ({ in: async () => ({ data: null, error }) }) });
    await expect(publicPartnerTargets({ from }, ['premium'])).rejects.toThrow('lookup failed');
  });
  it('replaces forged identities and excludes hidden targets', () => {
    expect(bindPublicExposures([{ partner_slug: 'premium', partner_id: 'victim-id' }, { partner_slug: 'hidden', partner_id: 'hidden-id' }], [{ slug: 'premium', id: 'actual-id' }])).toEqual([{ partner_slug: 'premium', partner_id: 'actual-id' }]);
  });
});

import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';
import { z } from 'zod';

function inquiryHandler(db: unknown) {
  const source = readFileSync('supabase/functions/submit-inquiry/index.ts', 'utf8').replace(/^import .*;\r?\n/gm, '');
  const compiled = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None } }).outputText;
  let callback: (req: Request) => Promise<Response>;
  runInNewContext(compiled, {
    z, Request, Response, console, crypto, publicPartnerTargets,
    createClient: () => db, inquiryCors: () => ({}), isInquiryOrigin: () => true,
    siteFromOrigin: () => 'd365.se', isFreeEmailDomain: () => false,
    cleanSessionPages: () => [], cleanPagePath: () => null, cleanConsentVersion: () => null, cleanToolContext: () => [],
    Deno: { serve: (fn: typeof callback) => { callback = fn; }, env: { get: () => '' } },
  });
  return (req: Request) => callback(req);
}

it.each(['hidden', 'basic'])('inquiry handles %s without reading its private name or mailing it', async slug => {
  const insert = vi.fn();
  const eq = vi.fn((_key: string, _value: unknown) => chain);
  let current = '';
  const chain: any = {
    select: () => chain, eq,
    in: async () => ({ data: current === 'partners_basic_public' && slug === 'basic' ? [{ id: 'basic-id', slug: 'basic', name: 'Public Basic' }] : [], error: null }),
    insert: (value: unknown) => { insert(current, value); return chain; },
    single: async () => ({ data: { id: 'inquiry' }, error: null }),
  };
  // Independent chains keep concurrent public lookups scoped to their own view.
  const from = (table: string) => {
    if (table === 'partners_public' || table === 'partners_basic_public') return { select: () => ({ in: async () => ({ data: table === 'partners_basic_public' && slug === 'basic' ? [{ id: 'basic-id', slug: 'basic', name: 'Public Basic' }] : [], error: null }) }) };
    current = table; return chain;
  };
  const run = inquiryHandler({ from });
  const response = await run(new Request('https://example.test', { method: 'POST', headers: { origin: 'https://d365.se' }, body: JSON.stringify({ inquiry_type: 'partner', contact_name: 'Test', email: 'test@company.test', company: 'Test', privacy_ack: true, partners: [{ slug, consent: true, name: 'Caller supplied name' }] }) }));
  expect(eq).toHaveBeenCalledWith('is_featured', true);
  if (slug === 'hidden') { expect(response.status).toBe(400); expect(insert).not.toHaveBeenCalled(); }
  else { expect(response.status).toBe(200); expect(await response.json()).toMatchObject({ partners: [], intros: ['Public Basic'] }); expect(insert.mock.calls.map(([table]) => table)).toEqual(['inquiries']); }
});
