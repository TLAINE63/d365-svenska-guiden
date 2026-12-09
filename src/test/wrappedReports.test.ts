import { describe, expect, it } from 'vitest';
import { reportRange, identifiedSummary, allowedPartnerRecipients, appPageviews } from '../../supabase/functions/manage-partner-reports/wrappedModel';
import { emailDraft, wrappedContactSchema } from '../lib/wrappedReports';

describe('Wrapped, perioder och mottagare', () => {
  it('visar tre månader', () => expect(reportRange('quarter','2026-12-09').start).toBe('2026-09-09'));
  it('visar sex månader', () => expect(reportRange('half','2026-12-09').start).toBe('2026-06-09'));
  it('visar tolv månader', () => expect(reportRange('year','2026-12-09').start).toBe('2025-12-09'));
  it('klarar sista dagen i månaden utan överrullning', () => expect(reportRange('quarter','2026-05-31').start).toBe('2026-02-28'));
  it('totalperioden börjar på publiceringsdatumet', () => expect(reportRange('since','2026-12-09','2026-02-14T10:00:00Z').start).toBe('2026-02-14'));
  it('egen period kan sluta vid avtalsavslut och inkluderar hela sista dagen', () => expect(reportRange('custom','2026-12-09',null,'2026-01-01','2026-06-30').until).toBe('2026-07-01T00:00:00.000Z'));
  it('accepterar inte omvänd eller framtida period', () => {
    expect(()=>reportRange('custom','2026-12-09',null,'2026-12-10','2026-12-11')).toThrow();
    expect(()=>reportRange('custom','2026-12-09',null,'2026-06-30','2026-01-01')).toThrow();
  });
  it('flera registrerade personer hos samma partner får samma rapport', () => expect(allowedPartnerRecipients(['a@partner.se','b@partner.se','A@partner.se'],['a@partner.se','b@partner.se'],[])).toEqual(['a@partner.se','b@partner.se']));
  it('en annan partners kontakt får aldrig en privat rapport', () => expect(()=>allowedPartnerRecipients(['a@annan.se'],['a@partner.se'],[])).toThrow());
  it('avregistrerade mottagare får inte rapporten', () => expect(()=>allowedPartnerRecipients(['a@partner.se'],['a@partner.se'],['a@partner.se'])).toThrow());
  it('externa företag registreras utan partnerprofil', () => expect(wrappedContactSchema.parse({company_name:'Exempelbolaget',contact_name:'Testperson',email:'test@exempel.se',audience:'other'})).toEqual({company_name:'Exempelbolaget',contact_name:'Testperson',email:'test@exempel.se',audience:'other'}));
  it('externa kontakter döljs för varandra i mejlunderlaget', () => {
    const eml=emailDraft('<p>Test</p>','Wrapped',['a@exempel.se','b@annan.se'],true);
    expect(eml).toContain('Bcc: a@exempel.se, b@annan.se');
    expect(eml).not.toContain('\r\nTo:');
  });
});
describe('Wrapped, identifierade företag och faktiska mätpunkter',()=>{
  const visit=(id:string,url:string)=>({organisation_uuid:id,company_name:'HEMLIGT FÖRETAG',company_industry:'Tillverkning',visited_urls:[{url}]});
  it('räknar ett identifierat företag en gång per period',()=>expect(identifiedSummary([visit('a','/crm/'),visit('a','/businesscentral/')]).count).toBe(1));
  it('partnerns egna företag kräver en besökt profil, aldrig en konkurrentprofil',()=>expect(identifiedSummary([visit('a','/partner/sirocco-group/'),visit('b','/partner/annan/')],'sirocco-group').count).toBe(1));
  it('företagsnamn lämnas aldrig i resultatet',()=>expect(JSON.stringify(identifiedSummary([visit('a','/crm/')]))).not.toContain('HEMLIGT'));
  it('externa sajter räknas inte som identifierade företag på d365.se',()=>expect(identifiedSummary([visit('a','https://d365guide.com/partner/sirocco-group/')]).count).toBe(0));
  it('branscher med färre än fem företag undertrycks i ekosystemet',()=>expect(identifiedSummary(Array.from({length:4},(_,i)=>visit(String(i),'/crm/'))).industries).toEqual([]));
  it('fem företag kan visas som branschaggregat',()=>expect(identifiedSummary(Array.from({length:5},(_,i)=>visit(String(i),'/crm/'))).industries).toEqual([{label:'Tillverkning',count:5}]));
  it('sidvisningar är inte påstådda produktval',()=>expect(appPageviews([{page_path:'/businesscentral/'},{page_path:'/d365sales/?x=1'},{page_path:'/crm/'}])).toEqual([{label:'Business\u00a0Central',count:1},{label:'Sales',count:1}]));
});

import { renderWrapped } from '../../supabase/functions/manage-partner-reports/wrappedEmail';
import { WRAPPED_THEMES, suggestedTheme, wrappedTheme } from '../../supabase/functions/manage-partner-reports/wrappedThemes';
describe('Wrapped, teman',()=>{
  const report={title:'Test',start:'2026-01-01',end:'2026-12-09',createdAt:'2026-12-09T10:00:00Z',intro:'Hej',kind:'partner' as const,partnerName:'Exempelpartner',site:{pageviews:1,visitors:1,identified:1,partners:1,verified:1,solutions:1},products:[],industries:[]};
  it('föreslår Lucia fram till 13 december, sedan jul och nyår',()=>{
    expect(suggestedTheme('2026-12-09')).toBe('lucia');
    expect(suggestedTheme('2026-12-20')).toBe('jul');
    expect(suggestedTheme('2026-12-30')).toBe('nyar');
  });
  it('föreslår årstiden övriga månader',()=>expect(['2026-02-10','2026-04-10','2026-07-10','2026-10-10'].map(suggestedTheme)).toEqual(['vinter','var','sommar','host']));
  it('ett okänt tema ger standardutseendet',()=>expect(wrappedTheme('finns-inte').id).toBe('standard'));
  it('avslutningstemat blir en slutrapport med tack för samarbetet',()=>{
    const html=renderWrapped({...report,theme:'avslut'});
    expect(html).toContain('SLUTRAPPORT');
    expect(html).toContain('sista statistikrapport');
  });
  it('standardtemat har ingen avslutningstext eller säsongshälsning',()=>{
    const html=renderWrapped(report);
    expect(html).toContain('WRAPPED');
    expect(html).not.toContain('sista statistikrapport');
    expect(html).not.toContain('God jul');
  });
  it('varje tema har en egen bild och mejlet hämtar den från d365.se',()=>{
    expect(new Set(WRAPPED_THEMES.map(t=>t.image)).size).toBe(WRAPPED_THEMES.length);
    for(const t of WRAPPED_THEMES) expect(renderWrapped({...report,theme:t.id})).toContain(`src="https://d365.se${t.image}"`);
  });
  it('jultemat lägger till hälsningen utan att ändra siffrorna',()=>expect(renderWrapped({...report,theme:'jul'})).toContain('God jul och gott nytt år'));
});
