import { describe, expect, it } from 'vitest';
import { defaultSalesLetterIntro, salesLetterHtml, salesLetterSubject } from '../lib/salesLetter';
import { emailDraft } from '../lib/wrappedReports';

const base = { partnerName: 'Exempel & Co <AB>', isPremium: false, month: '2026-11', site: { uniqueVisitors: 631, pageViews: 2064 },
  metrics: { listed: 33, matched: 2, compared: 1, profileViews: 7, websiteClicks: 0 }, greetingName: 'Anna', intro: defaultSalesLetterIntro('Exempel & Co <AB>', false) };

describe('Säljbrev Premium', () => {
  it('visar partnerns egna siffror och sajtens trafik', () => {
    const html = salesLetterHtml(base);
    expect(html).toContain('Hej Anna,');
    expect(html).toContain('Exempel &amp; Co &lt;AB&gt; på d365.se, 2026-11');
    expect(html).not.toContain('<AB>');
    expect(html).toMatch(/>33</);
    expect(html).toMatch(/2\s064/);
  });
  it('tar aldrig ut mötesavgift och lovar inga leads', () => {
    const html = salesLetterHtml(base);
    expect(html).toContain('Inga mötesavgifter');
    expect(html).not.toContain('3 500');
    expect(html).toContain('Vi lovar inte ett visst antal leads');
    expect(html).toContain('2,5 % med Premium eller 5 % med Grundprofil');
  });
  it('utelämnar partnersiffror som saknas och grundprofiltexten för Premiumpartners', () => {
    const html = salesLetterHtml({ ...base, metrics: null, isPremium: true, greetingName: undefined });
    expect(html).not.toContain('Visad i listan');
    expect(html).not.toContain('Som grundprofil syns ni');
    expect(html).toContain('Hej,');
  });
  it('visar extra erbjudande endast när Thomas har angett det', () => {
    expect(salesLetterHtml(base)).not.toContain('Ingår just nu');
    const html = salesLetterHtml({ ...base, offerText: 'INSIDE-intervju <ingår>', offerDeadline: '2027-01-31' });
    expect(html).toContain('INSIDE-intervju &lt;ingår&gt;');
    expect(html).toContain('senast 2027-01-31');
    expect(salesLetterHtml({ ...base, offerText: 'Extra', offerDeadline: '31/1' })).not.toContain('Gäller vid beställning');
  });
  it('fungerar som vidarebefordrat beslutsunderlag med bild i ett format som mejlprogram visar', () => {
    const html = salesLetterHtml(base);
    expect(html).toMatch(/<img src="https:\/\/d365\.se\/[^"]+\.jpg"[^>]+alt="[^"]+"/);
    for (const role of ['VD', 'Säljchef', 'Marknadschef', 'Affärsområdeschef']) expect(html).toContain(`>${role}<`);
    expect(html).toContain('Ingen affär, ingen avgift för Affärsförmedling');
  });
  it('följer skrivreglerna: inget långt tankestreck', () => expect(salesLetterHtml(base)).not.toContain('—'));
  it('blir ett osänt utkast adresserat till partnerns kontakt', () => {
    const eml = emailDraft(salesLetterHtml(base), salesLetterSubject('Exempel', '2026-11'), ['anna@exempel.se'], false);
    expect(eml).toContain('X-Unsent: 1');
    expect(eml).toContain('To: anna@exempel.se');
  });
});
