import { describe, expect, it } from 'vitest';
import { isvOrderConfirmation } from './isvOrder';
import { isCampaignPath, isIsolatedPreviewPath } from './previewPaths';
import { registerSuggestions, contactDone, contactLineError, contactListRows, normalizeContactLine, campaignCsv, campaignEmailText, campaignLogoLabel, campaignOrderSteps, campaignReadiness, offerInterestShares, parseContactImport, campaignSegments, campaignStage, isvOfferPeriod, isvOfferPriceFacts, isvOfferStart, isvOfferRef, isvOfferUrl, type CampaignRow } from './isvOffer';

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
    const text = campaignEmailText({ contactName: 'Anna Berg', product: 'Acme Pay', url: isvOfferUrl('acme'), today: '2026-12-08' });
    expect(text.startsWith('Hej Anna,')).toBe(true);
    expect(text).toContain('hur just Acme Pay skulle kunna presenteras');
    expect(text).toContain('https://d365.se/isv-erbjudande/acme/');
    expect(text).toContain('Introduktionspris: 3 500 kr exkl. moms för hela 2027.');
    expect(text).toContain('Ansluter ni er redan nu ingår även resterande del av december utan extra kostnad.');
    expect(text).toContain('13 år på Microsoft | Lång erfarenhet av ERP, CRM och Dynamics 365');
    expect(text).not.toContain('1997');
    expect(campaignEmailText({ product: 'Acme Pay', url: 'x' }).startsWith('Hej,')).toBe(true);
  });
  it('erbjudandets adress är bara leverantörens namn, och äldre länkar med nyckel känns igen', () => {
    const key = 'k'.repeat(43);
    expect(isvOfferUrl('aritma')).toBe('https://d365.se/isv-erbjudande/aritma/');
    expect(isvOfferRef('aritma')).toEqual({ vendor: 'aritma' });
    expect(isvOfferRef('Aritma')).toEqual({ vendor: 'aritma' });
    expect(isvOfferRef('aritma', key)).toEqual({ vendor: 'aritma', token: key });
    expect(isvOfferRef(key)).toEqual({ token: key });
    expect(isvOfferRef('inte ett namn!')).toEqual({});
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
  it('orderbekräftelsen bär namn ur registret, pris, period och nästa steg, aldrig beställarens egen text', () => {
    const c = isvOrderConfirmation({ orderId: 'ref-1', vendorName: 'Acme AB', productNames: ['Acme Pay', 'Acme Tax'], selection: { kind: 'isv', extra_apps: 2, mediation: false, start_date: '2026-12-10' } });
    expect(c.company).toBe('Acme AB');
    expect(c.orderId).toBe('ref-1');
    expect(c.registered).toBe('Acme Pay, Acme Tax');
    expect(c.extra).toContain('2 extra produkter');
    expect(c.total).toBe('4\u00A0500\u00A0kr exklusive moms för första avtalsåret');
    expect(c.regular).toContain('6\u00A0000\u00A0kr');
    expect(c.period).toContain('2026-12-10 till 2027-12-31');
    expect(c.steps).toHaveLength(4);
    expect(c.note).toContain('följer inte automatiskt av beställning eller betalning');
    const open = isvOrderConfirmation({ orderId: 'ref-2', selection: { kind: 'isv', extra_apps: 0, mediation: false, start_date: '2027-02-01' } });
    expect(open.company).toBe('Enligt er beställning');
    expect(open.registered).toBe('');
    expect(open.total).toContain('3\u00A0500\u00A0kr');
    expect(open.period).toContain('2027-02-01 till 2028-01-31');
  });
  it('en mottagen beställning ger varken verifiering eller aktiv ISV Presence', () => {
    const ordered = { ...row({ ordered_at: '2026-12-10', confirmation_sent_at: '2026-12-10' } as never), verified: false };
    const steps = Object.fromEntries(campaignOrderSteps(ordered).map((x) => [x.id, x.done]));
    expect(steps).toEqual({ order: true, confirmation: true, company: false, contact: false, verified: false, presence: false });
    const done = Object.fromEntries(campaignOrderSteps({ ...row({ ordered_at: '2026-12-10', company_checked_at: '2026-12-11', contact_checked_at: '2026-12-11' } as never, true), verified: true }).map((x) => [x.id, x.done]));
    expect(done).toMatchObject({ company: true, contact: true, verified: true, presence: true });
  });
  it('en granskad logotyp räknas inte som publicerad förrän den finns i registret', () => {
    const details = { contact_title: null, contact_linkedin: null, logo_candidate_url: 'https://acme.se/logo.svg', logo_source: 'Presskit', logo_status: 'godkand' as const };
    expect(campaignLogoLabel({ logo_url: null, details })).toBe('Logotyp godkänd av leverantören, inte publicerad');
    expect(campaignLogoLabel({ logo_url: 'https://d365.se/logo.png', details })).toBe('Godkänd logotyp publicerad');
    expect(campaignLogoLabel({ logo_url: null })).toBe('Logotyp saknas, namn i text');
  });
  it('produktintressen visas som andelar av de kategoriserade sidvisningarna', () => {
    expect(offerInterestShares([{ label: 'A', count: 30 }, { label: 'B', count: 60 }, { label: 'C', count: 10 }, { label: 'D', count: 0 }])).toEqual([{ label: 'B', share: 60 }, { label: 'A', share: 30 }, { label: 'C', share: 10 }]);
    expect(offerInterestShares([])).toEqual([]);
  });
});

describe('Snabbregistrering av kontakter', () => {
  const v = (slug: string, name: string, email?: string): CampaignRow => ({ ...row(), vendor_slug: slug, vendor_name: name, contact: email ? { name: null, email, source: 'Leverantörskontakt' } : null });
  const list = [v('c', 'Cesium', 'a@cesium.se'), v('a', 'Ångström'), v('b', 'Beta', 'saknar-snabel')];
  it('en leverantör är klar när huvudkontakten har en giltig e-postadress', () => {
    expect(list.map(contactDone)).toEqual([true, false, false]);
  });
  it('filtrerar på klara och ej klara och sorterar på namn eller läge', () => {
    expect(contactListRows(list, { filter: 'saknas' }).map((r) => r.vendor_name)).toEqual(['Beta', 'Ångström']);
    expect(contactListRows(list, { filter: 'klara' }).map((r) => r.vendor_name)).toEqual(['Cesium']);
    expect(contactListRows(list, { sort: 'klara_forst' }).map((r) => r.vendor_name)).toEqual(['Cesium', 'Beta', 'Ångström']);
    expect(contactListRows(list, { sort: 'saknas_forst' }).map((r) => r.vendor_name)).toEqual(['Beta', 'Ångström', 'Cesium']);
    expect(contactListRows(list, { search: 'cesium.se' }).map((r) => r.vendor_name)).toEqual(['Cesium']);
  });
  it('en rad som just fyllts i ligger kvar i urvalet tills det byts', () => {
    const filled = list.map((r) => r.vendor_slug === 'a' ? v('a', 'Ångström', 'ny@angstrom.se') : r);
    expect(contactListRows(filled, { filter: 'saknas', frozen: new Map([['a', false]]) }).map((r) => r.vendor_name)).toEqual(['Beta', 'Ångström']);
    expect(contactListRows(filled, { filter: 'saknas' }).map((r) => r.vendor_name)).toEqual(['Beta']);
  });
  it('städar raden och stoppar ogiltig e-post, fel LinkedIn-adress och en tom extra kontakt', () => {
    expect(normalizeContactLine({ name: ' Anna ', title: '', email: ' Anna@Acme.SE ', linkedin: 'linkedin.com/in/anna' })).toEqual({ name: 'Anna', title: '', email: 'anna@acme.se', linkedin: 'https://linkedin.com/in/anna' });
    const ok = { name: 'Anna', title: '', email: 'anna@acme.se', linkedin: '' };
    expect(contactLineError(ok)).toBeNull();
    expect(contactLineError({ ...ok, email: 'anna(at)acme.se' })).toMatch(/E-postadressen/);
    expect(contactLineError({ ...ok, linkedin: 'https://example.com/anna' })).toMatch(/LinkedIn/);
    expect(contactLineError({ name: '', title: 'VD', email: '', linkedin: '' })).toBeNull();
    expect(contactLineError({ name: '', title: 'VD', email: '', linkedin: '' }, { requireIdentity: true })).toMatch(/namn eller e-post/);
  });
  it('exporten tar med fler kontakter i sista kolumnen', () => {
    const csv = campaignCsv([{ ...row(), extra_contacts: [{ id: '1', name: 'Eva Al', email: 'eva@acme.se', title: 'VD', linkedin: null }] }]);
    expect(csv.split('\r\n')[0].endsWith('"Fler kontakter"')).toBe(true);
    expect(csv.split('\r\n')[1].endsWith('"Eva Al, VD, eva@acme.se"')).toBe(true);
  });
});

describe('registerSuggestions', () => {
  const reg = [
    { id: 'a', name: 'Bo Ek', email: 'bo@acme.se', phone: null },
    { id: 'b', name: 'Eva Al', email: null, phone: null },
    { id: 'c', name: 'Eva Al', email: 'eva@acme.se', phone: '070' },
    { id: 'd', name: 'Ida Ny', email: null, phone: null },
  ];
  it('visar inte den som redan är kontakt och visar en person en gång, med e-post först', () => {
    const out = registerSuggestions({ contact: { name: 'Bo Ek', email: 'bo@acme.se', source: 'Leverantörskontakt' }, extra_contacts: [], register_contacts: reg });
    expect(out.map((c) => c.id)).toEqual(['c', 'd']);
  });
  it('är tom utan registerpersoner', () => expect(registerSuggestions({ contact: null })).toEqual([]));
});
