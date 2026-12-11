/** D365 Market Insight: the full web/print report and the short mail version. The standard theme is the fixed editorial identity; a chosen Wrapped theme changes colours, cover image and greeting only. */
import { INSIGHT_MIN_GROUP, INSIGHT_STAGES, IDENTIFIED_COMPANIES_TEXT, addonLaunchNote, type MarketInsight } from './marketInsightModel.ts';
import { ADDON_CATALOG_START } from './wrappedModel.ts';
import { wrappedTheme } from './wrappedThemes.ts';
import { renderInsightCharts } from './insightCharts.ts';
export const INSIGHT_CHAPTERS = ['Årets viktigaste insikter', 'Räckvidd och engagemang', 'Köpresans sju stadier', 'ERP', 'CRM & Customer Experience', 'AI & Power Platform', 'ISV & tilläggslösningar', 'Intresse över produktgränserna', 'Mest besökta sidor, produkter och guider', 'Beslutsverktyg och aktiviteter', 'Partnerintresse på ekosystemnivå', 'Utveckling över tid', 'Datakällor, definitioner och metodik'];
export interface InsightExtras { theme?: string; title: string; createdAt: string; comments: Record<string, string>; identified: { site: number; areas: Record<string, number> }; registry: { partners: number; verified: number; solutions: number; byArea: { label: string; count: number }[] } }
const base = { navy: '#15363f', petrol: '#0e7c86', text: '#22353b', muted: '#566b73', line: '#dce6e9', wash: '#f3f7f8', light: '#d6ecef', white: '#ffffff' };
const mix = (a: string, b: string, t: number) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
/** The theme's colours for one report. 'avslut' belongs to a partner's last report, so it falls back to the standard identity here. */
function palette(themeId?: string) {
  const theme = wrappedTheme(themeId === 'avslut' ? 'standard' : themeId);
  const ink = { ...base, navy: theme.header, petrol: theme.accent, light: theme.light };
  const tint = mix(ink.light, '#ffffff', 0.25);
  return { theme, ink, themed: theme.id !== 'standard',
    area: { erp: ink.navy, crm: ink.petrol, ai: '#5b6f9a', isv: '#8a6d3b' } as Record<string, string>,
    stage: [tint, mix(tint, ink.petrol, 0.35), mix(tint, ink.petrol, 0.7), ink.petrol, mix(ink.petrol, ink.navy, 0.4), mix(ink.petrol, ink.navy, 0.75), ink.navy] };
}
const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] || c));
const fmt = (n: number) => n.toLocaleString('sv-SE');
const dec = (n: number) => n.toLocaleString('sv-SE', { maximumFractionDigits: 1 });
/** Small groups are never printed as a number. */
const safe = (n: number) => n > 0 && n < INSIGHT_MIN_GROUP ? `färre än ${INSIGHT_MIN_GROUP}` : fmt(n);
const share = (n: number, s: number) => n > 0 && n < INSIGHT_MIN_GROUP ? 'visas inte' : `${dec(s)}\u00a0%`;
/** One wording for how the two stage shares are counted, used under every stage table. */
const STAGE_SHARE_NOTE = 'Andelen av sidvisningarna räknas på sidor med stadium, så de sju stadierna är tillsammans 100\u00a0%. En besökaridentitet kan besöka sidor i flera stadier och räknas då i vart och ett av dem, så andelarna av identiteterna blir tillsammans mer än 100\u00a0%.';
const months = ['jan', 'feb', 'mar', 'apr', 'maj', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
const mon = (k: string) => months[Number(k.slice(5, 7)) - 1];

/** Sentences for chapter 1, written from the model so they always match the charts. */
export function insightHighlights(m: MarketInsight): string[] {
  const [erp, crm, ai, isv] = m.areas;
  const out: string[] = [];
  out.push(`${fmt(m.data.visitors)} besökaridentiteter stod för ${fmt(m.data.pageviews)} sidvisningar under perioden, inklusive interna besök men utan känd robottrafik.`);
  if (crm.visitors >= INSIGHT_MIN_GROUP && erp.visitors) out.push(`CRM & Customer Experience har ${fmt(crm.visitors)} besökaridentiteter, vilket motsvarar ${dec(crm.visitors / erp.visitors * 100)}\u00a0% av ERP:s räckvidd. Räknat i sidvisningar är motsvarande andel ${dec(crm.views / Math.max(1, erp.views) * 100)}\u00a0%.`);
  if (crm.only !== null && crm.only >= INSIGHT_MIN_GROUP) out.push(`${dec(crm.onlyShare!)}\u00a0% av CRM-publiken har inte besökt sidor om ERP eller AI & Power Platform. d365.se har alltså en egen CRM-publik.`);
  if (erp.profileVisitors >= INSIGHT_MIN_GROUP && crm.profileVisitors >= INSIGHT_MIN_GROUP) out.push(`${dec(crm.profileShare)}\u00a0% av CRM-publiken och ${dec(erp.profileShare)}\u00a0% av ERP-publiken har också besökt partnerprofiler.`);
  const early = ai.stages[0].visitors + ai.stages[1].visitors;
  if (ai.visitors >= INSIGHT_MIN_GROUP && early >= INSIGHT_MIN_GROUP) out.push(`Inom AI & Power Platform gäller ${dec(ai.stages[0].stagedShare + ai.stages[1].stagedShare)}\u00a0% av sidvisningarna på sidor med stadium omvärldsorientering och problemidentifiering.`);
  const peak = [...isv.months].sort((a, b) => b.views - a.views)[0];
  if (peak?.views) out.push(`Sidorna om tilläggslösningar hade flest visningar i ${mon(peak.label)} ${peak.label.slice(0, 4)} (${fmt(peak.views)} sidvisningar). ${addonLaunchNote(ADDON_CATALOG_START, m.start)}`);
  if (m.cross.all >= INSIGHT_MIN_GROUP) out.push(`${fmt(m.cross.all)} besökaridentiteter har besökt sidor inom både ERP, CRM & Customer Experience och AI & Power Platform.`);
  return out;
}

export function renderMarketInsight(m: MarketInsight, x: InsightExtras) {
  const { theme, ink, themed, area: AREA_INK, stage: STAGE_INK } = palette(x.theme);
  const launch = m.areas[3].views ? addonLaunchNote(ADDON_CATALOG_START, m.start) : '';
  const [erp, crm, ai, isv] = m.areas;
  let chapter = 0;
  const open = (id: string, kicker?: string) => { const n = ++chapter; const title = INSIGHT_CHAPTERS[n - 1]; return `<section class="ch" id="${id}"><div class="num">${String(n).padStart(2, '0')}</div><h2>${esc(title)}</h2>${kicker ? `<p class="lead">${esc(kicker)}</p>` : ''}`; };
  const close = (n: number) => `${x.comments[String(n)] ? `<aside class="comment"><div class="k">Redaktionens kommentar</div><p>${esc(x.comments[String(n)])}</p></aside>` : ''}</section>`;
  const kpi = (value: string, label: string, dark = false) => `<div class="kpi${dark ? ' dark' : ''}"><div class="v">${value}</div><div class="l">${esc(label)}</div></div>`;
  const note = (t: string) => `<p class="note">${esc(t)}</p>`;
  const bars = (items: { label: string; value: number; text?: string }[], color = ink.petrol) => { const max = Math.max(1, ...items.map(i => i.value)); return `<div class="bars">${items.map(i => `<div class="bar"><div class="bl">${esc(i.label)}</div><div class="bt"><span style="width:${Math.max(1, Math.round(i.value / max * 100))}%;background:${color}"></span></div><div class="bv">${i.text ?? fmt(i.value)}</div></div>`).join('')}</div>`; };
  const table = (head: string[], rows: (string | number)[][]) => `<div class="tw"><table><thead><tr>${head.map((h, i) => `<th${i ? ' class="r"' : ''}>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, i) => `<td${i ? ' class="r"' : ''}>${typeof c === 'number' ? fmt(c) : c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const toplist = (items: { label: string; views: number; visitors: number }[], first: string) => items.length ? table([first, 'Sidvisningar', 'Besökaridentiteter'], items.map(i => [esc(i.label), i.views, i.visitors])) : note(`Underlaget är för litet för att visas (färre än ${INSIGHT_MIN_GROUP} besökaridentiteter per rad).`);
  const stageBar = (stages: typeof erp.stages, unstaged: number, total: number) => `<div class="stack">${stages.map((s, i) => s.views ? `<span title="${esc(s.name)}" style="width:${s.views / Math.max(1, total) * 100}%;background:${STAGE_INK[i]}"></span>` : '').join('')}${unstaged ? `<span style="width:${unstaged / Math.max(1, total) * 100}%;background:${ink.line}"></span>` : ''}</div>`;
  const legend = `<div class="legend">${INSIGHT_STAGES.map(([k, name], i) => `<span><i style="background:${STAGE_INK[i]}"></i>${k} ${esc(name)}</span>`).join('')}<span><i style="background:${ink.line}"></i>Utan stadium</span></div>`;
  const columns = (items: { label: string; views: number }[], color: string) => { const max = Math.max(1, ...items.map(i => i.views)); return `<div class="cols">${items.map(i => `<div class="col"><div class="cv">${fmt(i.views)}</div><div class="cb"><span style="height:${Math.max(1, Math.round(i.views / max * 100))}%;background:${color};${m.data.partialMonths.includes(i.label) ? 'opacity:.45' : ''}"></span></div><div class="cl">${mon(i.label)}</div></div>`).join('')}</div>`; };
  const areaChapter = (a: typeof erp, n: number) => {
    const staged = a.stages.filter(s => s.views);
    return `${open(a.key, a.tagline)}
<div class="kpis">${kpi(fmt(a.visitors), 'Besökaridentiteter', true)}${kpi(fmt(a.views), 'Sidvisningar')}${kpi(dec(a.viewsPerVisitor), 'Sidvisningar per identitet')}${kpi(safe(x.identified.areas[a.key] || 0), 'Identifierade företag')}</div>${a.key === 'isv' && launch ? `<p class="flag">${esc(launch)}</p>` : ''}
<h3>Direkt och indirekt intresse</h3>${bars([{ label: 'Produkt- och områdessidor', value: a.directViews }, { label: 'Artiklar och guider om området', value: a.indirectViews }], AREA_INK[a.key])}
<h3>Köpresans stadier</h3>${stageBar(a.stages, a.unstagedViews, a.views)}${staged.length ? table(['Stadium', 'Sidvisningar', 'Andel av sidvisningar', 'Identiteter', 'Andel av identiteter'], staged.map(s => [`${s.stage} ${esc(s.name)}`, s.views, `${dec(s.stagedShare)}\u00a0%`, safe(s.visitors), share(s.visitors, s.visitorShare)])) : ''}${staged.length ? note(STAGE_SHARE_NOTE) : ''}${a.unstagedViews ? note(`${fmt(a.unstagedViews)} sidvisningar gäller sidor utan stadium (navigation, omärkta sidor eller sidor för partners) och ingår inte i andelen av sidvisningarna.`) : ''}
${a.products.length ? `<h3>Mest besökta produkter</h3>${toplist(a.products, 'Produkt')}` : ''}
<h3>Mest besökta sidor</h3>${toplist(a.pages, 'Sida')}
<h3>Månad för månad</h3>${columns(a.months, AREA_INK[a.key])}
<h3>Beslutsverktyg och partnerintresse</h3>${table(['Publiken har också besökt', 'Identiteter', 'Andel av områdets publik'], [...a.tools.map(t => [esc(t.label), safe(t.visitors), share(t.visitors, t.share)]), ['Partnerprofiler', safe(a.profileVisitors), share(a.profileVisitors, a.profileShare)]])}
${close(n)}`;
  };
  const seg = (parts: { label: string; value: number; color: string }[]) => { const total = Math.max(1, parts.reduce((n, p) => n + p.value, 0)); return `<div class="stack tall">${parts.filter(p => p.value).map(p => `<span style="width:${p.value / total * 100}%;background:${p.color}"></span>`).join('')}</div><div class="legend">${parts.map(p => `<span><i style="background:${p.color}"></i>${esc(p.label)}: ${safe(p.value)} (${share(p.value, p.value / total * 100)})</span>`).join('')}</div>`; };
  const c = m.cross, act = m.actions;
  const css = `*{box-sizing:border-box}body{margin:0;font-family:Arial,Helvetica,sans-serif;color:${ink.text};background:${ink.white};line-height:1.55;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.wrap{max-width:900px;margin:0 auto;padding:0 28px}.cover{background:${ink.navy};color:${ink.white};padding:72px 0 64px}.cover .k{font-size:13px;letter-spacing:.14em;color:${ink.light}}.cover h1{font-family:Georgia,'Times New Roman',serif;font-size:52px;line-height:1.05;margin:18px 0 14px;font-weight:400}.cover p{font-size:18px;max-width:560px;color:${ink.light};margin:0 0 28px}.cover .meta{font-size:13px;color:${ink.light};border-top:1px solid rgba(255,255,255,.25);padding-top:16px}
.toc{columns:2;column-gap:40px;padding:28px 0;border-bottom:1px solid ${ink.line};font-size:14px}.toc div{padding:5px 0;break-inside:avoid}.toc b{color:${ink.petrol};display:inline-block;width:30px}
.ch{padding:44px 0 12px;border-bottom:1px solid ${ink.line};break-before:page}.ch .num{font-family:Georgia,serif;font-size:15px;color:${ink.petrol};letter-spacing:.1em}.ch h2{font-family:Georgia,'Times New Roman',serif;font-weight:400;font-size:32px;line-height:1.15;margin:6px 0 10px;color:${ink.navy}}.lead{font-size:17px;color:${ink.muted};margin:0 0 20px}h3{font-size:15px;margin:28px 0 10px;color:${ink.navy};break-after:avoid}
.kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:18px 0}.kpi{background:${ink.wash};padding:18px 16px;break-inside:avoid}.kpi.dark{background:${ink.navy};color:${ink.white}}.kpi .v{font-size:28px;font-weight:700;line-height:1.15}.kpi .l{font-size:12.5px;margin-top:6px}
.four{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:18px 0}.area{padding:18px 16px;color:${ink.white};break-inside:avoid}.area .n{font-size:13px;font-weight:700;min-height:34px}.area .v{font-size:34px;font-weight:700;line-height:1.1;margin:8px 0 4px}.area .l{font-size:12px;opacity:.9}
.bars{margin:8px 0}.bar{display:grid;grid-template-columns:minmax(120px,34%) 1fr 96px;gap:10px;align-items:center;padding:5px 0;font-size:13.5px;break-inside:avoid}.bt{background:${ink.wash};height:16px}.bt span{display:block;height:16px}.bv{text-align:right;font-weight:700}
.stack{display:flex;height:22px;background:${ink.wash};margin:8px 0;overflow:hidden}.stack.tall{height:30px}.stack span{display:block;height:100%}.legend{display:flex;flex-wrap:wrap;gap:6px 16px;font-size:12px;color:${ink.muted};margin:6px 0 14px}.legend i{display:inline-block;width:10px;height:10px;margin-right:5px}
.cols{display:flex;gap:6px;align-items:flex-end;margin:10px 0 4px;break-inside:avoid}.col{flex:1;text-align:center;min-width:0}.cb{height:110px;display:flex;align-items:flex-end;background:${ink.wash}}.cb span{display:block;width:100%}.cv{font-size:11px;font-weight:700;margin-bottom:3px}.cl{font-size:11px;color:${ink.muted};margin-top:4px}
table{width:100%;border-collapse:collapse;font-size:13.5px;margin:8px 0;break-inside:avoid}th{text-align:left;padding-left:10px;font-size:12px;color:${ink.muted};font-weight:400;border-bottom:2px solid ${ink.navy};padding:7px 6px 7px 0}td{border-bottom:1px solid ${ink.line};padding:8px 6px 8px 0}.tw{overflow-x:auto}td:first-child{min-width:128px;overflow-wrap:break-word}.r{text-align:right;white-space:nowrap;padding-left:10px}th:first-child{padding-left:0}td.r{font-weight:700}
.flag{font-size:14px;line-height:1.6;margin:10px 0 16px;padding:12px 16px;background:${ink.wash};border-left:4px solid ${ink.petrol};break-inside:avoid}.cover img{display:block;width:100%;max-width:900px;height:auto;margin:0 auto 36px}.cover .g{font-family:Georgia,'Times New Roman',serif;font-style:italic;font-size:20px;margin:0 0 22px;color:${ink.white}}
.note{font-size:12px;color:${ink.muted};margin:6px 0 14px}.comment{border-left:4px solid ${ink.petrol};background:${ink.wash};padding:14px 18px;margin:22px 0;break-inside:avoid}.comment .k{font-size:12px;letter-spacing:.08em;color:${ink.petrol};text-transform:uppercase}.comment p{margin:6px 0 0;white-space:pre-line}
ul.ins{padding:0;margin:14px 0;list-style:none}ul.ins li{padding:12px 0 12px 18px;border-left:4px solid ${ink.petrol};margin:0 0 10px;font-size:16px;background:${ink.wash};padding-right:14px}
.foot{padding:28px 0 60px;font-size:12px;color:${ink.muted}}
@media(max-width:640px){.wrap{padding:0 16px}.cover h1{font-size:36px}.kpis,.four{grid-template-columns:repeat(2,1fr)}.toc{columns:1}.bar{grid-template-columns:1fr 70px}.bar .bl{grid-column:1/-1}.ch h2{font-size:26px}.cols{gap:2px}.cv{font-size:9px}}
@page{size:A4;margin:16mm 14mm}@media print{.wrap{max-width:none;padding:0}.cover{padding:60mm 12mm 40mm;break-after:page}.toc{break-after:page}.ch{border:0;padding-top:0}}`;
  const body = `<header class="cover"><div class="wrap">${themed ? `<img src="https://d365.se${theme.image}" alt="">` : ''}<div class="k">D365.SE · MARKET INSIGHT${theme.season ? ` · ${esc(theme.season.toUpperCase())}` : ''}</div><h1>Dynamics\u00a0365 Market\u00a0Insight</h1><p>Vad besökarna på d365.se undersöker, strukturerar och utvärderar inför sina investeringar i Dynamics\u00a0365.</p>${theme.greeting ? `<p class="g">${esc(theme.greeting)}</p>` : ''}<div class="meta">Mätperiod ${m.start} till ${m.end} · Datauttag ${x.createdAt.slice(0, 10)} · d365.se-redaktionen</div></div></header>
<div class="wrap"><nav class="toc" aria-label="Innehåll">${INSIGHT_CHAPTERS.map((t, i) => `<div><b>${String(i + 1).padStart(2, '0')}</b>${esc(t)}</div>`).join('')}</nav>
${open('insikter', 'Rapporten beskriver observerat beteende på d365.se. Den mäter inte marknadsandelar, antal affärsmöjligheter eller faktisk efterfrågan.')}<ul class="ins">${insightHighlights(m).map(t => `<li>${esc(t)}</li>`).join('')}</ul>
<div class="four">${m.areas.map(a => `<div class="area" style="background:${AREA_INK[a.key]}"><div class="n">${esc(a.label)}</div><div class="v">${fmt(a.visitors)}</div><div class="l">besökaridentiteter</div></div>`).join('')}</div>${note('En besökaridentitet kan förekomma inom flera områden. Områdena beskrivs var för sig i kapitel 4 till 7.')}${close(1)}
${open('rackvidd')}<div class="kpis">${kpi(fmt(m.data.visitors), 'Besökaridentiteter', true)}${kpi(fmt(m.data.pageviews), 'Sidvisningar')}${kpi(`${dec(m.engagement.returningShare)}\u00a0%`, 'Återkom minst en annan dag')}${kpi(fmt(x.identified.site), 'Identifierade företag')}</div>
<h3>Vad är identifierade företag?</h3><p class="flag">${esc(IDENTIFIED_COMPANIES_TEXT)}</p>
<h3>Hur många dagar besökarna har varit aktiva</h3>${bars([{ label: 'En dag', value: m.engagement.oneDay }, { label: 'Två till tre dagar', value: m.engagement.twoToThree }, { label: 'Fyra dagar eller fler', value: m.engagement.fourPlus }])}
<h3>Från rå trafik till rapportens underlag</h3>${table(['Urval', 'Sidvisningar'], [['Alla registrerade sidvisningar i perioden', m.data.raw], ['Ingår i underlaget: interna besök och partneradministration', m.data.internal], ['Borträknat: känd robottrafik', m.data.bots], ['<strong>Rapportens underlag</strong>', m.data.pageviews]])}
${note(`Land är känt för ${fmt(m.data.countryKnown)} av sidvisningarna. Av dem kommer ${dec(m.data.swedenShare)}\u00a0% från Sverige. För övriga sidvisningar saknas uppgift om land.`)}${close(2)}
${open('stadier', 'Varje sida på d365.se hör till ett av köpresans sju stadier. Fördelningen visar vilka sidor som besöks, inte i vilket köpstadium en enskild besökare befinner sig.')}${stageBar(m.stages, m.stageOther.reduce((n, s) => n + s.views, 0), m.data.pageviews)}${legend}
${table(['Stadium', 'Sidvisningar', 'Andel av sidvisningar', 'Besökaridentiteter', 'Andel av identiteter'], m.stages.map(s => [`${s.stage} ${esc(s.name)}`, s.views, `${dec(s.stagedShare)}\u00a0%`, safe(s.visitors), share(s.visitors, s.visitorShare)]))}${note(STAGE_SHARE_NOTE)}
<h3>Stadierna per lösningsområde</h3>${m.areas.map(a => `<div style="font-size:13px;font-weight:700;margin-top:10px">${esc(a.label)}</div>${stageBar(a.stages, a.unstagedViews, a.views)}`).join('')}${legend}
${note(`Utan stadium: startsidan, navigation och information (${fmt(m.stageOther[0].views)}), omärkta sidor (${fmt(m.stageOther[1].views)}) och sidor för partners (${fmt(m.stageOther[2].views)}).`)}${close(3)}
${areaChapter(erp, 4)}${areaChapter(crm, 5)}${areaChapter(ai, 6)}${areaChapter(isv, 7)}
${open('korsintresse', 'Hur publiken inom ERP, CRM & Customer Experience och AI & Power Platform överlappar. Varje besökaridentitet räknas en gång.')}
${[erp, crm, ai].map((a, i) => { const o = [erp, crm, ai].filter(b => b !== a); const pair = (k: string) => k === 'erpcrm' || k === 'crmerp' ? c.erpCrm : k === 'erpai' || k === 'aierp' ? c.erpAi : c.crmAi; return `<h3>${esc(a.label)}: ${fmt(a.visitors)} besökaridentiteter</h3>${seg([{ label: `Enbart ${a.label}`, value: a.only!, color: AREA_INK[a.key] }, { label: `Även ${o[0].label}`, value: pair(a.key + o[0].key), color: '#7fb8bf' }, { label: `Även ${o[1].label}`, value: pair(a.key + o[1].key), color: '#a9b6d3' }, { label: 'Alla tre områdena', value: c.all, color: '#c9a86a' }])}`; }).join('')}
<h3>Överlapp med tilläggslösningar</h3>${table(['Område', 'Har även besökt sidor om tilläggslösningar', 'Andel av områdets publik'], [erp, crm, ai].map(a => { const o = a.overlaps.find(v => v.key === 'isv')!; return [esc(a.label), safe(o.visitors), share(o.visitors, o.share)]; }))}
${note('"Enbart" betyder att identiteten inte har besökt sidor inom de två andra områdena under mätperioden.')}${close(8)}
${open('topplistor', 'Äldre adresser som leder vidare till en nuvarande sida räknas ihop med den. Enskilda partnerprofiler ingår aldrig i listorna.')}<h3>Sidor</h3>${toplist(m.top.pages, 'Sida')}<h3>Produkter</h3>${toplist(m.top.products, 'Produkt')}<h3>Artiklar och guider</h3>${toplist(m.top.articles, 'Artikel eller guide')}<h3>Branscher</h3>${toplist(m.top.industries, 'Bransch')}${close(9)}
${open('verktyg', 'Måtten nedan har olika enheter och bildar inte en sammanhängande tratt.')}<h3>Besök på verktygens sidor</h3>${table(['Verktyg', 'Sidvisningar', 'Besökaridentiteter'], m.tools.map(t => [esc(t.label), t.views, safe(t.visitors)]))}
<h3>Registrerade aktiviteter</h3>${table(['Aktivitet', 'Händelser', 'Sessioner'], [['Behovsguiden startad', act.guideStarts.events, safe(act.guideStarts.sessions)], ['Behovsguiden slutförd', act.guideCompleted.events, safe(act.guideCompleted.sessions)], ['Rekommendation visad i Behovsguiden', act.recommendations.events, safe(act.recommendations.sessions)], ['Partnerjämförelse visad', act.compareViews.events, safe(act.compareViews.sessions)], ['Partner tillagd i kortlista', act.shortlistAdds.events, safe(act.shortlistAdds.sessions)], ['Kontaktformulär påbörjat', act.inquiryStarts.events, safe(act.inquiryStarts.sessions)]])}
${note('Aktiviteterna mäts per session och kan inte kopplas till ett lösningsområde. Ett påbörjat kontaktformulär är inte en skickad förfrågan. Nedladdade rapporter och sparade planer mäts inte.')}${close(10)}
${open('partners', 'Samlade siffror för alla partnerprofiler. Enskilda partners siffror visas aldrig.')}<div class="kpis">${kpi(fmt(m.partners.profileViews), 'Visningar av partnerprofiler', true)}${kpi(fmt(m.partners.profileVisitors), 'Besökaridentiteter på profiler')}${kpi(fmt(x.registry.partners), 'Publicerade partnerprofiler i dag')}${kpi(fmt(x.registry.solutions), 'Publicerade tilläggslösningar i dag')}</div>
${x.registry.byArea.length ? `<h3>Publicerade partnerprofiler per område i dag</h3>${bars(x.registry.byArea.map(r => ({ label: r.label, value: r.count })))}${note('En partner kan arbeta inom flera områden.')}` : ''}${close(11)}
${open('trender', 'Varje område visas i sin egen skala, så att utvecklingen syns oavsett volym. Jämför volymer i tabellen.')}${m.areas.map(a => `<h3>${esc(a.label)}</h3>${columns(a.months, AREA_INK[a.key])}`).join('')}
${table(['Månad', ...m.areas.map(a => a.label)], m.months.map(mo => [`${mo.label}${m.data.partialMonths.includes(mo.label) ? ' (ofullständig)' : ''}`, ...m.areas.map(a => a.months.find(v => v.label === mo.label)?.views || 0)]))}
${m.data.partialMonths.length ? note('Ofullständiga månader visas ljusare och ska inte jämföras med hela månader.') : ''}${launch ? `<p class="flag">${esc(launch)}</p>` : ''}${close(12)}
${open('metod')}<table><tbody>
<tr><td><strong>Källor</strong></td><td>Sajtens registrerade sidvisningar, registrerade aktiviteter i verktygen, företagsidentifiering samt partner- och tilläggsregistret.</td></tr>
<tr><td><strong>Mätperiod</strong></td><td>${m.start} till ${m.end}. Datauttag ${x.createdAt.slice(0, 10)}.</td></tr>
<tr><td><strong>Urval</strong></td><td>Interna besök och partneradministration ingår. Känd robottrafik är borträknad. Besök från partners och leverantörer ingår och kan inte skiljas från köpares besök.</td></tr>
<tr><td><strong>Besökaridentitet</strong></td><td>En anonymiserad nätadress, räknad en gång för hela perioden. Flera personer på samma nät kan räknas som en, och samma person kan räknas flera gånger. En identitet är inte en verifierad person eller ett företag.</td></tr>
<tr><td><strong>Lösningsområden</strong></td><td>Avgörs av vilken sida som besöks. Direkt intresse är produkt- och områdessidor. Indirekt intresse är artiklar och guider om området. Gemensamma beslutsverktyg räknas inte till något område.</td></tr>
<tr><td><strong>Köpresans stadier</strong></td><td>Sidans stadium enligt de stadieregler som gäller vid datauttaget. Äldre adresser räknas till sin nuvarande sida. Stadierna beskriver sidor, inte enskilda besökares köpstadium.</td></tr>
<tr><td><strong>Identifierade företag</strong></td><td>${esc(IDENTIFIED_COMPANIES_TEXT)}</td></tr>
<tr><td><strong>Små grupper</strong></td><td>Grupper med färre än ${INSIGHT_MIN_GROUP} besökaridentiteter visas inte som siffra.</td></tr>
<tr><td><strong>Begränsningar</strong></td><td>Sidvisningar visar intresse, inte marknadsandelar, affärsmöjligheter eller efterfrågan. Nya sidor och funktioner har tillkommit under perioden, vilket påverkar jämförelser över tid. Registerantal visar läget vid datauttaget.</td></tr>
</tbody></table>${close(13)}
<div class="foot">d365.se-redaktionen · Moveahead AB (Dynamic Factory) · d365.se</div></div>`;
  return `<!doctype html><html lang="sv"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(x.title)}</title><style>${css}</style></head><body>${body}</body></html>`;
}

/** Short mail version: the main insights only, never a copy of the whole report. */
export function renderMarketInsightMail(m: MarketInsight, x: InsightExtras, intro: string) {
  const { theme, ink, themed, area: AREA_INK } = palette(x.theme);
  const cell = (a: MarketInsight['areas'][number]) => `<td width="50%" valign="top" bgcolor="${AREA_INK[a.key]}" style="padding:18px 16px;background:${AREA_INK[a.key]};color:${ink.white};border:4px solid ${ink.white}"><div style="font-size:13px;font-weight:700">${esc(a.label)}</div><div style="font-size:30px;font-weight:700;line-height:1.2;margin-top:6px">${fmt(a.visitors)}</div><div style="font-size:12px">besökaridentiteter</div></td>`;
  return `<!doctype html><html lang="sv"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(x.title)}</title></head><body data-d365-email="premium" style="margin:0;background:${ink.white};font-family:Arial,Helvetica,sans-serif;color:${ink.text};overflow-wrap:anywhere"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="table-layout:fixed"><tr><td align="center" style="padding:20px 8px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:640px;table-layout:fixed;border:1px solid ${ink.line}">
${themed ? `<tr><td bgcolor="${ink.navy}" style="padding:0;background:${ink.navy};line-height:0;font-size:0"><img src="https://d365.se${theme.image}" alt="" width="640" style="display:block;width:100%;max-width:640px;height:auto;border:0"></td></tr>` : ''}
<tr><td bgcolor="${ink.navy}" style="padding:36px 24px;background:${ink.navy};color:${ink.white}"><div style="font-size:12px;letter-spacing:2px;color:${ink.light}">D365.SE · MARKET INSIGHT${theme.season ? ` · ${esc(theme.season.toUpperCase())}` : ''}</div><h1 style="font-family:Georgia,'Times New Roman',serif;font-weight:400;font-size:32px;line-height:1.1;margin:12px 0">Dynamics&nbsp;365 Market&nbsp;Insight</h1><div style="font-size:13px;color:${ink.light}">${m.start} till ${m.end}</div></td></tr><tr><td style="height:5px;background:${ink.petrol};font-size:0;line-height:0">&nbsp;</td></tr>${theme.greeting ? `<tr><td align="center" style="padding:16px 24px;background:${ink.light};color:${ink.navy};font-family:Georgia,'Times New Roman',serif;font-style:italic;font-size:18px">${esc(theme.greeting)}</td></tr>` : ''}
<tr><td style="padding:24px"><p style="font-size:16px;line-height:1.7;margin:0 0 22px;white-space:pre-line">${esc(intro)}</p>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="table-layout:fixed"><tr>${cell(m.areas[0])}${cell(m.areas[1])}</tr><tr>${cell(m.areas[2])}${cell(m.areas[3])}</tr></table>
<h2 style="font-size:19px;color:${ink.navy};margin:26px 0 10px">Rapportens viktigaste insikter</h2>${insightHighlights(m).slice(0, 5).map(t => `<p style="font-size:14.5px;line-height:1.6;margin:0 0 10px;padding:10px 14px;background:${ink.wash};border-left:4px solid ${ink.petrol}">${esc(t)}</p>`).join('')}
${renderInsightCharts(m, ink, 'Rapportens grafer i korthet', true)}
<p style="font-size:12px;color:${ink.muted};line-height:1.7;margin:22px 0 0">Siffrorna beskriver observerat beteende på d365.se, inte marknadsandelar eller faktisk efterfrågan. En besökaridentitet är en anonymiserad nätadress och kan förekomma inom flera områden. Hela rapporten med alla tretton kapitel och metodbeskrivning bifogas.</p>
<p style="font-size:15px;line-height:1.7;margin:22px 0 0">Vänliga hälsningar<br><strong>Thomas Laine</strong><br>d365.se-redaktionen</p></td></tr></table></td></tr></table></body></html>`;
}
