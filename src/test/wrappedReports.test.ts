import { describe, expect, it } from 'vitest';
import { reportRange, identifiedSummary, allowedPartnerRecipients, appPageviews } from '../../supabase/functions/manage-partner-reports/wrappedModel';
import { emailDraft, recipientGroup, registerRecipients, wrappedContactSchema } from '../lib/wrappedReports';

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
  it('kontaktregistret tar emot personer utan e-post men kräver namn eller e-post', () => {
    expect(wrappedContactSchema.safeParse({company_name:'Exempelbolaget',contact_name:'Testperson',email:'',phone:'070-000 00 00',audience:'partner'}).success).toBe(true);
    expect(wrappedContactSchema.safeParse({company_name:'Exempelbolaget',contact_name:'',email:'',audience:'partner'}).success).toBe(false);
  });
  it('bara registerkontakter med e-post blir rapportmottagare', () => expect(registerRecipients([{email:'a@exempel.se'},{email:null}])).toEqual([{email:'a@exempel.se'}]));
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

import { renderWrapped, wrappedDisplayMetrics, type WrappedReport } from '../../supabase/functions/manage-partner-reports/wrappedEmail';
describe('Wrapped, mottagarens mått utan ändrad intern statistik', () => {
  const report: WrappedReport = { title:'Modia', start:'2025-12-11', end:'2026-12-11', createdAt:'2026-12-11', intro:'Hej', kind:'partner', site:{pageviews:100,visitors:50,identified:7,partners:10,verified:5,solutions:20}, partner:{profileViews:46,listed:30,matched:8,compared:2,saved:0,websiteClicks:0,identified:1}, products:[], industries:[] };
  it('utelämnar identifierade verksamheter på alla nivåer men bevarar källans värden', () => {
    const source = {...report, isv:{visitors:50,addonVisitors:10,addonViews:20,productViews:12,catalogViews:8,identified:3,months:[],systems:[],own:{productViews:4,vendorViews:3,visitors:2,identified:1,products:[]}}};
    const display = wrappedDisplayMetrics(source);
    expect(Object.keys(display.site)).not.toContain('identified');
    expect(Object.keys(display.partner ?? {})).not.toContain('identified');
    expect(Object.keys(display.isv ?? {})).not.toContain('identified');
    expect(Object.keys(display.isv?.own ?? {})).not.toContain('identified');
    expect([source.site.identified,source.partner?.identified,source.isv.identified,source.isv.own.identified]).toEqual([7,1,3,1]);
  });
  it('utelämnar jämförelser oavsett antal men bevarar profil-, list- och matchningsvärden', () => {
    for (const compared of [2,200]) {
      const source = {...report,partner:{...report.partner,profileViews:46,listed:30,matched:8,identified:1,saved:0,websiteClicks:0,compared}};
      expect(wrappedDisplayMetrics(source).partner).toEqual({profileViews:46,listed:30});
      expect(source.partner.compared).toBe(compared);
    }
  });
  it('förklarar inte hur siffrorna tagits fram, varken för partner eller ISV', () => {
    const isv = {...report, kind:'isv' as const, isv:{visitors:50,addonVisitors:10,addonViews:20,productViews:12,catalogViews:8,identified:3,months:[],systems:[]}};
    for (const html of [renderWrapped(report), renderWrapped(isv as WrappedReport)]) {
      for (const text of ['Om siffrorna', 'Underlag:', 'robottrafik', 'Skapad 2026-12-11']) expect(html).not.toContain(text);
    }
  });
});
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
  it('slutrapporten till en partner erbjuder Affärsförmedling som fortsättning',()=>{
    const html=renderWrapped({...report,kind:'partner',theme:'avslut'});
    expect(html).toContain('Fortsatt samarbete via Affärsförmedling');
    expect(html).toContain('betalar ni endast vid vunnen affär');
    expect(html).toContain('href="https://d365.se/partnerprogram/affarsformedling/"');
    expect(html).not.toContain('ta emot matchade köparförfrågningar');
  });
  it('övriga Wrapped till partners visar Affärsförmedling före signaturen',()=>{
    for(const theme of ['standard','vinter','nyar']){
      const html=renderWrapped({...report,kind:'partner',theme});
      expect(html).toContain('Affärsförmedling – ta emot matchade köparförfrågningar');
      expect(html).toContain('href="https://d365.se/partnerprogram/affarsformedling/"');
      expect(html.indexOf('helt utan fasta avgifter')).toBeLessThan(html.indexOf('Med vänliga hälsningar'));
      expect(html).not.toContain('Fortsatt samarbete via Affärsförmedling');
    }
  });
  it('Affärsförmedling visas inte i rapporter som inte går till en partner',()=>{
    for(const kind of ['total','ecosystem','isv'] as const) expect(renderWrapped({...report,kind})).not.toContain('Affärsförmedling');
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

import { ADDON_CATALOG_START, addonPath, addonSummary, vendorPath } from '../../supabase/functions/manage-partner-reports/wrappedModel';
describe('ISV-Wrapped, besök på tilläggslösningar',()=>{
  const sols=[{solution_id:'egen',vendor_slug:'vi',name:'Egen produkt',products:['Business Central']},{solution_id:'annan',vendor_slug:'de',name:'Annan produkt',products:['Sales']}];
  const hit=(page_path:string,ip:string,visited_at='2026-11-02T10:00:00Z')=>({page_path,ip_anonymized:ip,session_id:null,visited_at});
  const traffic=[hit('/kunskapscenter/dynamics-365-tillagg/?produkt=Sales','1'),hit('/isv/produkt/egen/','1','2026-12-01T10:00:00Z'),hit('/isv/produkt/annan/','2'),hit('/isv/leverantor/vi/','2'),hit('/crm/','3'),hit('/crm/','3','2026-11-03T10:00:00Z')];
  it('katalogen, guiderna, produkt- och leverantörssidorna räknas som tilläggssidor, inte ISV-programmet',()=>expect(['/kunskapscenter/dynamics-365-tillagg/','/tillagg/','/tillagg/crm/','/business-central/tillagg/ehandel','/isv/produkt/x','/isv/leverantor/y','/isvprogram/','/crm/'].map(addonPath)).toEqual([true,true,true,true,true,true,false,false]));
  it('en besökare räknas en gång för hela perioden, även över flera dagar',()=>expect(addonSummary(traffic,sols).visitors).toBe(3));
  it('lyfter fram besökarna på tilläggslösningar skilt från övriga',()=>{
    const s=addonSummary(traffic,sols);
    expect([s.addonVisitors,s.addonViews,s.productViews,s.catalogViews]).toEqual([2,4,2,2]);
    expect(s.months).toEqual([{label:'2026-11',count:3},{label:'2026-12',count:1}]);
  });
  it('leverantören ser bara sina egna produktsidor, aldrig en annan leverantörs',()=>{
    const own=addonSummary(traffic,sols,'vi').own;
    expect(own).toEqual({productViews:1,vendorViews:1,visitors:2,products:[{label:'Egen produkt',count:1}]});
    expect(vendorPath(sols,'vi')('/isv/produkt/annan/')).toBe(false);
  });
  it('utan vald leverantör finns inga leverantörssiffror i rapporten',()=>expect(addonSummary(traffic,sols).own).toBeUndefined());
  it('identifierade företag kan avgränsas till tilläggssidorna',()=>expect(identifiedSummary([{organisation_uuid:'a',visited_urls:[{url:'/isv/produkt/egen/'}]},{organisation_uuid:'b',visited_urls:[{url:'/crm/'}]}],addonPath).count).toBe(1));
  it('perioden sedan tilläggskatalogen startade börjar 2026-11-01',()=>{expect(ADDON_CATALOG_START).toBe('2026-11-01');expect(reportRange('addons','2026-12-10').start).toBe('2026-11-01');});
  it('visade produktsidor grupperas per behovsområde, katalogsidor räknas inte',()=>{
    const withCat=[{...sols[0],category:'AP automation'},{...sols[1],category:'WMS'}];
    expect(addonSummary(traffic,withCat).areas).toEqual([{label:'Ekonomi, fakturor och betalningar',count:1},{label:'Lager och logistik',count:1}]);
    expect(addonSummary(traffic,sols).areas).toEqual([]);
  });
  it('ISV-rapporten visar tilläggsbesöken och inga partnersiffror',()=>{
    const html=renderWrapped({title:'T',start:'2026-01-01',end:'2026-12-09',createdAt:'2026-12-09T10:00:00Z',intro:'Hej',kind:'isv',site:{pageviews:6,visitors:0,identified:1,partners:1,verified:1,solutions:2},products:[],industries:[],isv:{...addonSummary(traffic,sols),own:undefined,identified:1}});
    expect(html).toContain('Besökare som tittat på tilläggslösningar');
    expect(html).toContain('67 procent');
    expect(html).not.toContain('Ert avtryck');
    expect(html).not.toContain('Era tilläggslösningar');
  });
});
import { parseSitePartnerStats, shownFigures, siteFigures, WRAPPED_MIN_VALUE } from '../../supabase/functions/manage-partner-reports/wrappedModel';
describe('Wrapped, minst 10 för partnerns egna värden', () => {
  const base: WrappedReport = { title:'T', start:'2026-01-01', end:'2026-12-11', createdAt:'2026-12-11', intro:'Hej', kind:'partner', site:{pageviews:100,visitors:50,identified:7,partners:10,verified:5,solutions:20}, products:[], industries:[] };
  const partner = (p: Partial<NonNullable<WrappedReport['partner']>>) => ({profileViews:0,listed:0,matched:0,compared:0,saved:0,websiteClicks:0,identified:0,...p});
  it('gränsen är 10', () => expect(WRAPPED_MIN_VALUE).toBe(10));
  it('visar 10 men inte 9', () => expect(shownFigures({a:10,b:9,c:0},['a','b','c'] as const)).toEqual({a:10}));
  it('ett värde under 10 står varken som rad eller siffra i mejlet', () => {
    const html = renderWrapped({...base, partner:partner({profileViews:46,listed:30,matched:8})});
    expect(html).toContain('Profilvisningar');
    expect(html).toContain('Listvisningar');
    expect(html).not.toContain('Visats i matchningsflöden');
  });
  it('utan något värde på minst 10 utelämnas hela avsnittet', () => {
    const html = renderWrapped({...base, partner:partner({profileViews:9,listed:4,matched:1})});
    expect(html).not.toContain('Ert avtryck på d365.se');
    expect(wrappedDisplayMetrics({...base, partner:partner({profileViews:9,listed:4,matched:1})}).site.pageviews).toBe(100);
  });
  it('källrapporten behåller de låga värdena för intern statistik', () => {
    const source = {...base, partner:partner({profileViews:9,listed:4,matched:1})};
    expect(wrappedDisplayMetrics(source).partner).toEqual({});
    expect(source.partner.profileViews).toBe(9);
  });
});
describe('Wrapped, siffror från businesscentral.se', () => {
  const head = 'partner_slug,month,site,profile_views,web_clicks,phone_clicks,email_clicks,listings,card_views,comparisons';
  const csv = `${head}\r\nmodia,2026-10,businesscentral.se,12,1,0,0,40,5,2\r\nmodia,2026-11,businesscentral.se,3,0,0,0,25,6,0\r\ninbiz,2026-11,businesscentral.se,0,0,0,0,9,0,0\r\n`;
  it('läser exportfilen per partner och månad', () => expect(parseSitePartnerStats(csv)).toHaveLength(3));
  it('summerar bara partnerns egna rader inom perioden', () => {
    const rows = parseSitePartnerStats(csv);
    expect(siteFigures(rows,'modia','2026-01-01','2026-12-11')).toEqual({profileViews:15,listed:65,cardViews:11});
    expect(siteFigures(rows,'modia','2026-11-01','2026-12-11')).toEqual({profileViews:3,listed:25,cardViews:6});
    expect(siteFigures(rows,'saknas','2026-01-01','2026-12-11')).toBeNull();
  });
  it('stoppar filer från en annan sajt, utan rätt kolumner eller med ogiltiga värden', () => {
    expect(()=>parseSitePartnerStats(`${head}\nmodia,2026-10,d365.se,1,0,0,0,1,1,0`)).toThrow();
    expect(()=>parseSitePartnerStats('partner_slug,month\nmodia,2026-10')).toThrow();
    expect(()=>parseSitePartnerStats(`${head}\nmodia,2026-13,businesscentral.se,1,0,0,0,1,1,0`)).toThrow();
    expect(()=>parseSitePartnerStats(`${head}\nmodia,2026-10,businesscentral.se,-1,0,0,0,1,1,0`)).toThrow();
  });
  it('mejlet visar bara businesscentral.se-värden på minst 10', () => {
    const html = renderWrapped({ title:'T', start:'2026-01-01', end:'2026-12-11', createdAt:'2026-12-11', intro:'Hej', kind:'partner', site:{pageviews:100,visitors:50,identified:7,partners:10,verified:5,solutions:20}, products:[], industries:[], partner:{profileViews:46,listed:30,matched:8,compared:0,saved:0,websiteClicks:0,identified:0,bc:{profileViews:15,listed:65,cardViews:6}} });
    expect(html).toContain('Ert avtryck på businesscentral.se');
    expect(html).toContain('Visningar i partnerlistan');
    expect(html).not.toContain('Öppnade partnerkort');
  });
  it('utan inlästa siffror visas inget avsnitt om businesscentral.se', () => {
    const html = renderWrapped({ title:'T', start:'2026-01-01', end:'2026-12-11', createdAt:'2026-12-11', intro:'Hej', kind:'partner', site:{pageviews:100,visitors:50,identified:7,partners:10,verified:5,solutions:20}, products:[], industries:[], partner:{profileViews:46,listed:30,matched:8,compared:0,saved:0,websiteClicks:0,identified:0,bc:null} });
    expect(html).not.toContain('Ert avtryck på businesscentral.se');
  });
});

describe('Mottagarfilter i Wrapped', () => {
  const levels = { premiumbolag: 'premium', grundbolag: 'basic', doldbolag: 'hidden' };
  it('delar in mottagare i Premiumpartners, Grundprofilpartners, ISV:er och övriga', () => {
    expect(recipientGroup({ partner_slug: 'premiumbolag', audience: 'partner' }, levels)).toBe('premium');
    expect(recipientGroup({ partner_slug: 'grundbolag', audience: 'partner' }, levels)).toBe('basic');
    expect(recipientGroup({ partner_slug: null, vendor_slug: 'leverantor', audience: 'isv' }, levels)).toBe('isv');
    expect(recipientGroup({ partner_slug: null, audience: 'isv' }, levels)).toBe('isv');
    expect(recipientGroup({ partner_slug: null, audience: 'microsoft' }, levels)).toBe('other');
    expect(recipientGroup({ partner_slug: null, audience: 'partner' }, levels)).toBe('other');
    expect(recipientGroup({ partner_slug: 'doldbolag', audience: 'partner' }, levels)).toBe('other');
  });
});
