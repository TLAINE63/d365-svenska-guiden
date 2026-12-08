import { describe, expect, it } from 'vitest';
import { isCampaignPath, isIsolatedPreviewPath } from './previewPaths';
import { campaignCsv, campaignEmailText, campaignReadiness, parseContactImport, campaignSegments, campaignStage, isvOfferPeriod, isvOfferPriceFacts, isvOfferStart, isvOfferUrl, type CampaignRow } from './isvOffer';

const offer = { token: 't'.repeat(43), revoked_at: null, sent_at: null, note: null, first_viewed_at: null, last_viewed_at: null, view_count: 0, pdf_downloaded_at: null, order_started_at: null, ordered_at: null, order_id: null };
const row = (o: Partial<typeof offer> = {}, presence = false): CampaignRow => ({ vendor_slug: 'acme', vendor_name: 'Acme', website: null, logo_url: null, presence_active: presence, contact: null, offer: { ...offer, ...o }, products: [{ id: 'acme-pay', name: 'Acme Pay', category: 'Finance', apps: ['Business Central', 'Sales'], geo: [], short_description: null }] });

describe('ISV Presence-erbjudandet', () => {
  it('beställning i december 2026: start direkt, december ingår och perioden löper till 2027-12-31', () => {
    expect(isvOfferStart('2026-12-08')).toBe('2026-12-08');
    expect(isvOfferPeriod('2026-12-08')).toEqual({ start: '2026-12-08', end: '2027-12-31' });
    expect(isvOfferPeriod('2027-01-01').end).toBe('2027-12-31');
  });
  it('från 2027 löper första avtalsåret tolv månader från start', () => {
    expect(isvOfferPeriod('2027-03-10').end).toBe('2028-03-09');
  });
  it('erbjudandesidor hålls utanför vanlig mätning men är inte förhandsvisningar som spärrar formulär', () => {
    expect(isCampaignPath('/isv-erbjudande/abc')).toBe(true);
    expect(isCampaignPath('/isvprogram/')).toBe(false);
    expect(isIsolatedPreviewPath('/isv-erbjudande/abc/')).toBe(false);
  });
  it('pris: 3 500 kr första året, 5 000 kr från år två, tre produkter ingår, 500 kr per extra produkt', () => {
    expect(isvOfferPriceFacts()).toMatchObject({ intro: 3500, regular: 5000, included: 3, extra: 500, seats: 20 });
  });
  it('besök och nedladdning räknas aldrig som beställning', () => {
    expect(campaignStage(row())).toBe('ej_kontaktad');
    expect(campaignStage(row({ sent_at: '2026-12-09' }))).toBe('utskickad');
    expect(campaignStage(row({ sent_at: '2026-12-09', first_viewed_at: '2026-12-10' }))).toBe('besokt');
    expect(campaignStage(row({ first_viewed_at: '2026-12-10', pdf_downloaded_at: '2026-12-10' }))).toBe('underlag');
    expect(campaignStage(row({ order_started_at: '2026-12-10' }))).toBe('paborjad');
    expect(campaignStage(row({ ordered_at: '2026-12-10' }))).toBe('bestalld');
    expect(campaignStage(row({}, true))).toBe('aktiverad');
  });
  it('mejlet bär produktnamn, förnamn och den personliga länken', () => {
    const text = campaignEmailText({ contactName: 'Anna Berg', product: 'Acme Pay', url: isvOfferUrl('abc'), today: '2026-12-08' });
    expect(text.startsWith('Hej Anna,')).toBe(true);
    expect(text).toContain('hur just Acme Pay skulle kunna presenteras');
    expect(text).toContain('https://d365.se/isv-erbjudande/abc/');
    expect(text).toContain('Introduktionspris: 3 500 kr exkl. moms för hela 2027.');
    expect(text).toContain('Ansluter ni er redan nu ingår även resterande del av december utan extra kostnad.');
    expect(text).toContain('13 år på Microsoft | Lång erfarenhet av ERP, CRM och Dynamics 365');
    expect(text).not.toContain('1997');
    expect(campaignEmailText({ product: 'Acme Pay', url: 'x' }).startsWith('Hej,')).toBe(true);
  });
  it('urval per produktområde bygger på produkternas egna appar', () => {
    expect(campaignSegments(row())).toEqual(['Business Central', 'CRM']);
  });
  it('exporten neutraliserar formeltecken och utelämnar återkallade länkar', () => {
    const csv = campaignCsv([{ ...row({ revoked_at: '2026-12-09' }), vendor_name: '=Acme' }]);
    expect(csv).toContain(`"'=Acme"`);
    expect(csv).not.toContain('isv-erbjudande');
  });
  it('från årsskiftet lovar mejlet varken december eller hela 2027', () => {
    const text = campaignEmailText({ product: 'Acme Pay', url: 'x', today: '2027-01-02' });
    expect(text).not.toContain('december');
    expect(text).toContain('Introduktionspris: 3 500 kr exkl. moms första avtalsåret.');
  });
  it('redo för utskick kräver kontaktväg, gällande länk, ingen aktiv Presence och inget avböjande; saknad logotyp hindrar inte', () => {
    const contact = { name: 'Anna Berg', email: 'anna@acme.se', source: 'Leverantörskontakt' };
    expect(campaignReadiness(row()).ready).toBe(false);
    expect(campaignReadiness({ ...row(), contact }).ready).toBe(true);
    expect(campaignReadiness({ ...row({ revoked_at: '2026-12-09' }), contact }).ready).toBe(false);
    expect(campaignReadiness({ ...row({ declined_at: '2026-12-09' } as never), contact }).ready).toBe(false);
    expect(campaignReadiness({ ...row({ ordered_at: '2026-12-09' }), contact }).ready).toBe(false);
    expect(campaignReadiness({ ...row({}, true), contact }).ready).toBe(false);
    expect(campaignStage(row({ declined_at: '2026-12-09', sent_at: '2026-12-08' } as never))).toBe('avbojt');
  });
  it('kontaktimport läser företag, namn och e-post och hoppar över rader utan giltig adress', () => {
    const r = parseContactImport('Företag;Namn;E-post\nAcme AB;Anna Berg;Anna@Acme.se\nBeta AB;;info(at)beta.se\nGamma\tKarl Ek\tkarl@gamma.se');
    expect(r.rows).toEqual([{ company: 'Acme AB', name: 'Anna Berg', email: 'anna@acme.se' }, { company: 'Gamma', name: 'Karl Ek', email: 'karl@gamma.se' }]);
    expect(r.skipped).toEqual(['Beta AB;;info(at)beta.se']);
  });
});
