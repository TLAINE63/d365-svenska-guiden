import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';
import { z } from 'zod';
import { describe, expect, it, vi } from 'vitest';

function handler(file: string, globals: Record<string, unknown>) {
  const source = readFileSync(file, 'utf8').replace(/^import .*;\r?\n/gm, '');
  const compiled = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None } }).outputText;
  let callback: (req: Request) => Promise<Response>;
  runInNewContext(compiled, {
    z, Request, Response, console, corsHeaders: {},
    Deno: { serve: (fn: typeof callback) => { callback = fn; }, env: { get: () => 'test-only-value' } },
    ...globals,
  });
  return (req: Request) => callback(req);
}

describe('Selected public handler security fixes', () => {
  it('rejects visitor-supplied order attribution before reading or writing any offer', async () => {
    const from = vi.fn();
    const run = handler('supabase/functions/isv-offer/index.ts', { createClient: () => ({ from }) });
    const result = await run(new Request('https://example.test', { method: 'POST', body: JSON.stringify({ action: 'event', event: 'ordered', vendor: 'acme', order_id: '00000000-0000-4000-8000-000000000001' }) }));
    expect(result.status).toBe(403);
    expect(from).not.toHaveBeenCalled();
  });

  it.each([true, false])('buyer event internal status comes only from the checked marker (%s)', async (marked) => {
    const upsert = vi.fn((_row: { is_internal: boolean }, _options: unknown) => ({ select: async () => ({ data: [{ id: 'event' }], error: null }) }));
    const from = vi.fn((table: string) => {
      if (table === 'buyer_events') return { upsert };
      if (table === 'page_stage_rules' || table === 'page_tag_rules') return { select: async () => ({ data: [], error: null }) };
      throw new Error(`Unexpected private lookup: ${table}`);
    });
    const internalMarkerOk = vi.fn(async () => marked);
    const run = handler('supabase/functions/track-buyer-event/index.ts', {
      createClient: () => ({ from }), internalMarkerOk,
      BUYER_EVENT_TOOLS: { 'kom-igang': { base: '/kom-igang/' } }, BUYER_EVENT_TYPES: ['tool_started'], BUYER_MEASURE_TYPES: [],
      buyerEventPath: () => '/kom-igang/paborjad/', measureEventOk: () => false,
      activityStage: () => 'explore', sortStageRules: (r: unknown) => r, tagsForPath: () => [], existingCustomerContextForPath: () => false,
    });
    const result = await run(new Request('https://example.test', {
      method: 'POST', headers: { origin: 'https://d365.se', 'user-agent': 'Mozilla/5.0', 'cf-connecting-ip': '127.0.0.1' },
      body: JSON.stringify({ event_type: 'tool_started', tool: 'kom-igang', session_id: 'test-session', internal: true }),
    }));
    expect(result.status).toBe(200);
    expect(internalMarkerOk).toHaveBeenCalledWith(true);
    expect(upsert.mock.calls[0][0].is_internal).toBe(marked);
    expect(from.mock.calls.map(([table]) => table)).not.toContain('internal_traffic_ips');
  });

  it.each([false, true])('only a newly created order can be attributed, replay=%s', async (replay) => {
    const tracking = vi.fn();
    const order = { id: 'new-order', email: 'contact@acme.test', selection: { kind: 'isv', extra_apps: 0, mediation: false, start_date: '2027-01-01' }, company: 'Acme', contact_name: 'Test', price_ex_vat: 3500, terms_snapshot: {} };
    const from = (table: string) => {
      const chain: Record<string, (...args: unknown[]) => unknown> = {};
      for (const method of ['select', 'eq', 'is', 'gte', 'order', 'limit']) chain[method] = () => chain;
      chain.insert = () => chain;
      chain.update = (data: unknown) => { if (table === 'isv_offers') tracking(data); return chain; };
      chain.single = async () => ({ data: order, error: null });
      chain.maybeSingle = async () => ({ data: table === 'partner_program_orders' ? (replay ? order : null) : table === 'isv_offers' ? { vendor_slug: 'acme', revoked_at: null } : { name: 'Acme' }, error: null });
      chain.then = (...args: unknown[]) => Promise.resolve({ data: [], error: null, count: 0 }).then(args[0] as (v: unknown) => unknown);
      return chain;
    };
    const run = handler('supabase/functions/partner-program-order/index.ts', {
      createClient: () => ({ from }), isFreeEmailDomain: () => false, verifyAdminJWT: async () => false,
      orderValidation: () => null, isvOrderValidation: () => null, isvOrderPrice: () => 3500, orderPrice: () => 8000,
      isvOrderSnapshot: () => ({}), orderSnapshot: () => ({}), termsDisplayText: () => '', ORDER_VERSION: 'test', ISV_ORDER_VERSION: 'test', ORDER_AREAS: {},
      isvFirstYearPeriod: () => ({ start: '2027-01-01', end: '2027-12-31' }), isvOrderConfirmation: () => ({}),
      sendTemplateEmail: async () => ({ sent: false }),
    });
    const result = await run(new Request('https://example.test', { method: 'POST', body: JSON.stringify({ request_id: '00000000-0000-4000-8000-000000000001', company: 'Acme', organization_number: '123456-7890', contact_name: 'Test', email: 'contact@acme.test', invoice_email: 'invoice@acme.test', invoice_address: 'Test address', selection: order.selection, accept: true, authority: true, mediation_accept: false, offer_vendor: 'acme' }) }));
    expect(result.status).toBe(200);
    if (replay) expect(tracking).not.toHaveBeenCalled();
    else expect(tracking).toHaveBeenCalledWith(expect.objectContaining({ order_id: 'new-order' }));
  });
});