import { describe, expect, it } from 'vitest';
import { insightArchiveBlock, insightArea, insightPath, marketInsight, isReportBot, type InsightRow } from '../../supabase/functions/manage-partner-reports/marketInsightModel';
import { insightHighlights, renderMarketInsight, renderMarketInsightMail } from '../../supabase/functions/manage-partner-reports/marketInsightReport';
import { emailDraft } from '@/lib/wrappedReports';

const row = (page_path: string, ip: string, day = '2026-10-01', extra: Partial<InsightRow> = {}): InsightRow => ({ page_path, ip_anonymized: ip, session_id: null, visited_at: `${day}T10:00:00Z`, stage: '4', geo_country_code: 'SE', ...extra });
const many = (path: string, prefix: string, n: number, extra: Partial<InsightRow> = {}) => Array.from({ length: n }, (_, i) => row(path, `${prefix}${i}`, '2026-10-01', extra));
const extras = { title: 'D365 Market Insight', createdAt: '2026-12-09T10:00:00Z', comments: {}, identified: { site: 0, areas: {} }, registry: { partners: 0, verified: 0, solutions: 0, byArea: [] } };

describe('Market Insight: lösningsområden', () => {
  it('räknar äldre adresser till sin nuvarande sida', () => {
    expect(insightPath('/business-central/')).toBe('/businesscentral');
    expect(insightPath('/d365-sales?x=1')).toBe('/d365sales');
    expect(insightPath('/valj-partner/steg')).toBe('/valjdynamics365partner');
  });
  it('avgör området av sidan, inte av ord i en partners namn', () => {
    expect(insightArea('/partner/crm-konsulterna')).toBeNull();
    expect(insightArea('/crm/')).toEqual({ area: 'crm', direct: true });
    expect(insightArea('/ai/exempel/bc-sales-order-agent/')).toEqual({ area: 'ai', direct: true });
    expect(insightArea('/kunskapscenter/business-central-tillagg')).toEqual({ area: 'isv', direct: true });
    expect(insightArea('/artiklar/dynamics-365-flyttar-in-i-copilot/')).toEqual({ area: 'ai', direct: false });
    expect(insightArea('/artiklar/ai-sok-dynamics-365-partners/')).toBeNull();
    expect(insightArea('/kom-igang/')).toBeNull();
  });
});

describe('Market Insight: urval och räkning', () => {
  it('inkluderar interna besök och räknar en identitet en gång', () => {
    const m = marketInsight([
      row('/crm', 'a', '2026-10-01'), row('/crm', 'a', '2026-10-02'),
      row('/redaktion', 'b'), row('/crm', 'c', '2026-10-01', { is_internal: true }), row('/crm', 'd', '2026-10-01', { stage: 'partneradmin' }),
      row('/crm', 'e', '2026-10-01', { user_agent: 'Googlebot/2.1' }),
    ], [], '2026-10-01', '2026-10-31');
    expect(m.data).toMatchObject({ raw: 6, internal: 3, bots: 1, pageviews: 5, visitors: 4 });
    expect(m.areas[1]).toMatchObject({ views: 4, visitors: 3 });
    expect(m.engagement.twoToThree).toBe(1);
  });
  it('utesluter robotar även när de är märkta som interna, med samma urval i Wrapped', () => {
    const rows = [row('/tillagg', 'human', '2026-10-01', { is_internal: true }), row('/tillagg', 'bot', '2026-10-01', { is_internal: true, user_agent: 'Googlebot/2.1' })];
    expect(rows.filter(r => !isReportBot(r))).toEqual([rows[0]]);
    expect(marketInsight(rows, [], '2026-10-01', '2026-10-31').data).toMatchObject({ pageviews: 1, visitors: 1, internal: 1, bots: 1 });
  });
  it('delar upp varje områdes publik utan att någon räknas två gånger', () => {
    const m = marketInsight([
      ...many('/crm', 'c', 6), ...many('/erp', 'e', 7),
      row('/crm', 'x'), row('/erp', 'x'), row('/crm', 'y'), row('/copilot', 'y'), row('/crm', 'z'), row('/erp', 'z'), row('/copilot', 'z'),
    ], [], '2026-10-01', '2026-10-31');
    const crm = m.areas[1];
    expect(crm.visitors).toBe(9);
    expect(crm.only).toBe(6);
    expect(crm.only! + m.cross.erpCrm + m.cross.crmAi + m.cross.all).toBe(crm.visitors);
    expect(m.cross).toMatchObject({ erpCrm: 1, crmAi: 1, all: 1, erpOnly: 7 });
  });
  it('markerar ofullständiga månader', () => {
    const m = marketInsight([row('/crm', 'a', '2026-02-10'), row('/crm', 'a', '2026-03-10'), row('/crm', 'a', '2026-12-05')], [], '2026-02-04', '2026-12-09');
    expect(m.data.partialMonths).toEqual(['2026-02', '2026-12']);
  });
  it('använder dagens stadieregler när de skickas med', () => {
    const m = marketInsight([row('/business-central', 'a', '2026-10-01', { stage: 'omarkt' })], [], '2026-10-01', '2026-10-31', p => p === '/businesscentral' ? '4' : 'omarkt');
    expect(m.areas[0].stages[3].views).toBe(1);
    expect(m.areas[0].unstagedViews).toBe(0);
  });
});

describe('Market Insight: rapporten', () => {
  const rows = [...many('/crm', 'c', 8), ...many('/partner/sirocco-group', 'c', 8, { stage: '6' }), ...many('/erp', 'e', 8), row('/d365fieldservice', 'solo'), row('/underlag', 'solo')];
  const m = marketInsight(rows, [{ event_name: 'tool_start', session_id: 's1' }], '2026-10-01', '2026-10-31');
  const html = renderMarketInsight(m, extras);
  it('visar aldrig enskilda partnerprofiler eller små grupper som siffra', () => {
    expect(html).not.toContain('sirocco');
    expect(m.top.pages.map(p => p.label)).toEqual(['/crm', '/erp']);
    expect(m.partners).toMatchObject({ profileViews: 8, profilesViewed: 1 });
    expect(m.top.products).toEqual([]);
    expect(html).toContain('färre än 5');
  });
  it('har alla tretton kapitel och ingen säsongsbild', () => {
    expect((html.match(/<section class="ch"/g) || []).length).toBe(13);
    expect(html).not.toContain('/assets/wrapped');
    expect(html).toContain('Mätperiod 2026-10-01 till 2026-10-31');
  });
  it('skriver insikterna ur modellen', () => {
    expect(insightHighlights(m)[0]).toContain(`${m.data.visitors} besökaridentiteter`);
  });
  it('gör mejlet kort och bifogar hela rapporten i underlaget', () => {
    const mail = renderMarketInsightMail(m, extras, 'Hej');
    expect(mail.length).toBeLessThan(html.length / 2);
    const draft = emailDraft(mail, 'D365 Market Insight', ['a@example.com'], true, { filename: 'rapport.html', content: html });
    expect(draft).toContain('Bcc: a@example.com');
    expect(draft).toContain('multipart/mixed');
    expect(draft).toContain('Content-Disposition: attachment; filename="rapport.html"');
  });
});

describe('Market Insight-arkivet', () => {
  it('låter ett utkast godkännas och tas bort', () => {
    expect(insightArchiveBlock('draft', 'approve')).toBe('');
    expect(insightArchiveBlock('draft', 'delete')).toBe('');
  });
  it('låser en godkänd rapport mot borttagning och ny godkännande', () => {
    expect(insightArchiveBlock('approved', 'delete')).toContain('kan inte tas bort');
    expect(insightArchiveBlock('approved', 'approve')).toContain('redan godkänd');
  });
});

import { insightCharts, renderInsightCharts } from '../../supabase/functions/manage-partner-reports/insightCharts';
import { IDENTIFIED_COMPANIES_TEXT, addonLaunchNote } from '../../supabase/functions/manage-partner-reports/marketInsightModel';
import { renderWrapped } from '../../supabase/functions/manage-partner-reports/wrappedEmail';
describe('Market Insight: tema, grafer och förklaringar', () => {
  const rows = [...many('/crm', 'c', 8), ...many('/erp', 'e', 6), ...many('/isv/produkt/x', 'i', 5)];
  const m = marketInsight(rows, [], '2026-10-01', '2026-10-31');
  const wrapped = { title: 'T', start: '2026-10-01', end: '2026-10-31', createdAt: '2026-12-10T10:00:00Z', intro: 'Hej', kind: 'partner' as const, site: { pageviews: 1, visitors: 1, identified: 1, partners: 1, verified: 1, solutions: 1 }, products: [], industries: [] };
  it('ett valt tema byter färg, bild och hälsning men aldrig siffrorna', () => {
    const plain = renderMarketInsight(m, extras), jul = renderMarketInsight(m, { ...extras, theme: 'jul' });
    expect(jul).toContain('#5a1620');
    expect(jul).toContain('God jul och gott nytt år');
    expect(jul).toContain('wrapped-jul.jpg');
    expect(plain).not.toContain('wrapped-standard.jpg');
    const figures = (h: string) => (h.match(/<td class="r">[^<]*<\/td>/g) || []).join('');
    expect(figures(jul)).toBe(figures(plain));
  });
  it('avslutningstemat hör till partnerns sista rapport och används inte här', () => {
    expect(renderMarketInsight(m, { ...extras, theme: 'avslut' })).not.toContain('Tack för samarbetet');
  });
  it('varje graf har en kommentar som stämmer med modellens siffror', () => {
    const charts = insightCharts(m);
    expect(charts.map(c => c.title)).toContain('Köpresans sju stadier');
    for (const c of charts) expect(c.comment.length).toBeGreaterThan(20);
    expect(charts[0].comment).toContain(`CRM & Customer Experience har flest besökaridentiteter (${m.areas[1].visitors})`);
  });
  it('stadiernas sidvisningar blir tillsammans 100 %, medan en besökare räknas i varje stadium den besökt', () => {
    const s = marketInsight([...many('/crm', 'v', 6, { stage: '4' }), ...many('/valjdynamics365partner', 'v', 6, { stage: '6' }), ...many('/', 'v', 8, { stage: 'neutral' })], [], '2026-10-01', '2026-10-31');
    expect(s.stages.reduce((n, x) => n + x.stagedShare, 0)).toBe(100);
    expect(s.stages[3]).toMatchObject({ stagedShare: 50, viewShare: 30, visitorShare: 75 });
    expect(s.stages[3].visitorShare + s.stages[5].visitorShare).toBe(150);
    const chart = insightCharts(s).find(c => c.title === 'Köpresans sju stadier')!;
    expect(chart.columns).toEqual(['Andel av sidvisningarna', 'Andel av besökarna']);
    expect(chart.items[3]).toMatchObject({ text: '50\u00a0%', extra: '75\u00a0%' });
    expect(chart.comment).toContain('mer än 100');
    expect(renderMarketInsight(s, extras)).toContain('Andel av identiteter');
  });
  it('små grupper skrivs aldrig som siffra i graferna', () => {
    const small = marketInsight([...many('/crm', 'c', 8), ...many('/erp', 'e', 2)], [], '2026-10-01', '2026-10-31');
    expect(insightCharts(small)[0].items.find(i => i.label === 'ERP')).toMatchObject({ value: 0, text: 'färre än 5' });
  });
  it('alla Wrapped och Market Insight-mejlet får samma grafer med kommentarer', () => {
    const ink = { navy: '#000000', petrol: '#111111', text: '#222222', muted: '#333333', line: '#444444', wash: '#555555' };
    expect(renderInsightCharts(m, ink)).toContain('Kommentar:');
    expect(renderWrapped({ ...wrapped, insight: m })).toContain('Besökare per lösningsområde');
    expect(renderWrapped({ ...wrapped, kind: 'ecosystem', insight: m })).toContain('Köpresans sju stadier');
    expect(renderMarketInsightMail(m, extras, 'Hej')).toContain('Besökare per lösningsområde');
  });
  it('identifierade företag förklaras fortfarande i Market Insight', () => {
    const text = IDENTIFIED_COMPANIES_TEXT.slice(0, 60);
    expect(renderMarketInsight(m, extras)).toContain(text);
    expect(IDENTIFIED_COMPANIES_TEXT).toContain('Företagsnamn lämnas aldrig ut');
  });
  it('tilläggssidornas lansering i november sägs ut där tilläggssiffror visas', () => {
    expect(addonLaunchNote('2026-11-01', '2026-01-01')).toContain('lanserades på riktigt i november 2026');
    expect(addonLaunchNote('2026-11-01', '2026-01-01')).toContain('Jämför utvecklingen från november');
    expect(addonLaunchNote('2026-11-01', '2026-11-01')).not.toContain('Jämför');
    expect(renderMarketInsight(m, extras)).toContain('lanserades på riktigt i november 2026');
    const isv = { visitors: 3, addonVisitors: 2, addonViews: 4, productViews: 2, catalogViews: 2, identified: 0, months: [], systems: [] };
    expect(renderWrapped({ ...wrapped, kind: 'isv', isv })).toContain('lanserades på riktigt i november 2026');
  });
});
