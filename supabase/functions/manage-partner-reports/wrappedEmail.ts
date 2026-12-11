import { EMAIL_OWNER } from "../_shared/email-branding.ts";
import { wrappedTheme } from "./wrappedThemes.ts";
import { addonLaunchNote, type MarketInsight } from "./marketInsightModel.ts";
import { ADDON_CATALOG_START, BC_SITE, shownFigures } from "./wrappedModel.ts";
import { renderInsightCharts } from "./insightCharts.ts";
/** Email-only semantic palette. Inline styles keep Outlook's table rendering stable. */
const base = { canvas: '#ffffff', wash: '#f3f7f8', navy: '#15363f', petrol: '#0e7c86', text: '#22353b', muted: '#566b73', line: '#dce6e9', light: '#d6ecef' };
/** Affärsförmedling in Wrapped to partners: one wording for the last report (theme 'avslut') and one for every other partner Wrapped. */
export const REFERRAL_URL = 'https://d365.se/partnerprogram/affarsformedling/';
const REFERRAL_FINAL = { title: 'Fortsatt samarbete via Affärsförmedling', link: 'Läs mer och aktivera Affärsförmedling', text: [
  'Det här är er sista statistikrapport för Premiumabonnemanget. Ert företag finns kvar med er grundprofil i sök- och jämförelsetjänsten på d365.se (och för Business\u00a0Central-partners även på businesscentral.se).',
  'Vill ni fortsätta ta emot matchade och kvalificerade köparförfrågningar från oss utan fast månadskostnad? Med ett Affärsförmedlingsavtal betalar ni endast vid vunnen affär.',
] };
const REFERRAL_STANDARD = { title: 'Affärsförmedling – ta emot matchade köparförfrågningar', link: 'Läs om hur Affärsförmedling fungerar på d365.se', text: [
  'Som Dynamics\u00a0365-partner kan ni ta emot granskade och kvalificerade förfrågningar från verksamheter som söker ny partner via d365.se. Modellen bygger på ren provisionsbaserad affärsförmedling helt utan fasta avgifter.',
] };
export interface WrappedReport {
  title: string; start: string; end: string; createdAt: string; intro: string;
  partnerName?: string; kind: 'partner' | 'total' | 'ecosystem' | 'isv'; theme?: string;
  /** The Market Insight model for the same period: the shared charts with comments. */
  insight?: MarketInsight;
  /** ISV Wrapped: visits to the pages about add-on solutions; `own` only when a vendor is chosen. */
  isv?: { visitors: number; addonVisitors: number; addonViews: number; productViews: number; catalogViews: number; identified: number; months: { label: string; count: number }[]; systems: { label: string; count: number }[]; areas?: { label: string; count: number }[]; own?: { productViews: number; vendorViews: number; visitors: number; identified: number; products: { label: string; count: number }[] } };
  site: { pageviews: number; visitors: number; identified: number; partners: number; verified: number; solutions: number };
  partner?: { profileViews: number; listed: number; matched: number; compared: number; saved: number; websiteClicks: number; identified: number;
    /** The partner's figures on businesscentral.se for the same months, when that site's statistics are read in. */
    bc?: { profileViews: number; listed: number; cardViews: number } | null };
  products: { label: string; count: number }[];
  industries: { label: string; count: number }[];
}
const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c] || c));
const fmt = (n: number) => n.toLocaleString('sv-SE');
/** Only the metrics approved for recipient-facing Wrapped emails; internal reports stay intact. */
export function wrappedDisplayMetrics(r: WrappedReport) {
  const { identified: _siteIdentified, ...site } = r.site;
  // A partner's own figures under the minimum are left out, so a small number never reads as a verdict.
  const partner = r.partner ? shownFigures(r.partner, ['profileViews', 'listed', 'matched'] as const) : undefined;
  const bc = r.partner?.bc ? shownFigures(r.partner.bc, ['profileViews', 'listed', 'cardViews'] as const) : undefined;
  const isv = r.isv ? (() => {
    const { identified: _identified, own, ...metrics } = r.isv;
    if (!own) return { ...metrics, own: undefined };
    const { identified: _ownIdentified, ...ownMetrics } = own;
    return { ...metrics, own: ownMetrics };
  })() : undefined;
  return { site, partner, bc, isv };
}
export function renderWrapped(r: WrappedReport) {
  const display = wrappedDisplayMetrics(r);
  const theme = wrappedTheme(r.theme);
  const ink = { ...base, navy: theme.header, petrol: theme.accent, light: theme.light };
  const heading1 = theme.heading || (r.kind === 'total' ? 'TOTALRAPPORT' : 'WRAPPED');
  const cell = (value: number, label: string, dark = false) => `<td width="50%" valign="top" style="padding:20px 18px;background:${dark ? ink.navy : ink.wash};color:${dark ? ink.canvas : ink.text};border:4px solid ${ink.canvas}"><div style="font-size:30px;font-weight:700;line-height:1.2">${fmt(value)}</div><div style="font-size:13px;margin-top:7px">${esc(label)}</div></td>`;
  const heading = (t: string) => `<h2 style="margin:30px 0 12px;font-size:20px;color:${ink.navy}">${esc(t)}</h2>`;
  const rows = (items: { label: string; count: number }[]) => `<table width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse">${items.map(i=>`<tr><td style="padding:11px 0;border-bottom:1px solid ${ink.line};font-size:14px">${esc(i.label)}</td><td align="right" style="padding:11px 0;border-bottom:1px solid ${ink.line};font-weight:700;font-size:16px">${fmt(i.count)}</td></tr>`).join('')}</table>`;
  const bars = (items: { label: string; count: number }[]) => { const max = Math.max(1, ...items.map(i => i.count)); return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;table-layout:fixed">${items.map(i => `<tr><td width="78" style="padding:7px 0;font-size:13px;color:${ink.muted}">${esc(i.label)}</td><td style="padding:7px 8px"><table role="presentation" width="${Math.max(3, Math.round(i.count / max * 100))}%" cellspacing="0" cellpadding="0"><tr><td bgcolor="${ink.petrol}" style="height:16px;background:${ink.petrol};font-size:0;line-height:0">&nbsp;</td></tr></table></td><td width="56" align="right" style="padding:7px 0;font-weight:700;font-size:14px">${fmt(i.count)}</td></tr>`).join('')}</table>`; };
  const note = (t: string) => `<p style="font-size:12px;color:${ink.muted};line-height:1.6">${esc(t)}</p>`;
  const pair = (a: string, b: string) => `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="table-layout:fixed"><tr>${a}${b}</tr></table>`;
  const flag = (t: string) => `<p style="font-size:14px;line-height:1.6;margin:14px 0;padding:12px 16px;background:${ink.wash};border-left:4px solid ${ink.petrol}">${esc(t)}</p>`;
  // Partners only: the last report offers Affärsförmedling as the way to continue, every other Wrapped presents it before the signature.
  const offer = r.kind !== 'partner' ? null : r.theme === 'avslut' ? REFERRAL_FINAL : REFERRAL_STANDARD;
  const referral = offer ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:28px 0 24px;table-layout:fixed"><tr><td style="padding:20px 22px;background:${ink.wash};border-left:4px solid ${ink.petrol}"><h2 style="margin:0 0 10px;font-size:18px;line-height:1.35;color:${ink.navy}">${esc(offer.title)}</h2>${offer.text.map(t => `<p style="margin:0 0 12px;font-size:15px;line-height:1.7">${esc(t)}</p>`).join('')}<p style="margin:0;font-size:15px;line-height:1.6;font-weight:700"><a href="${REFERRAL_URL}" style="color:${ink.petrol}">${esc(offer.link)}&nbsp;→</a></p></td></tr></table>` : '';
  const shared = r.insight ? renderInsightCharts(r.insight, ink) : '';
  const v = display.isv;
  const figures = (source: Record<string, number | undefined> | undefined, labels: [string, string][]) => labels.flatMap(([key, label]) => source?.[key] === undefined ? [] : [{ label, count: source[key] as number }]);
  const own = figures(display.partner, [['profileViews', 'Profilvisningar'], ['listed', 'Listvisningar, unika mätidentiteter'], ['matched', 'Visats i matchningsflöden, unika mätidentiteter']]);
  const bcRows = figures(display.bc, [['profileViews', 'Profilvisningar'], ['listed', 'Visningar i partnerlistan'], ['cardViews', 'Öppnade partnerkort']]);
  const period = `<span style="white-space:nowrap;overflow-wrap:normal">${esc(r.start)}</span> till <span style="white-space:nowrap;overflow-wrap:normal">${esc(r.end)}</span>`;
  const intro = esc(r.intro).replace(/\b\d{4}-\d{2}-\d{2}\b/g, date => `<span style="white-space:nowrap;overflow-wrap:normal">${date}</span>`);
  const share = v && v.visitors ? Math.round(v.addonVisitors / v.visitors * 100) : 0;
  const isvBody = v ? `${v.own ? `${heading('Era tilläggslösningar på d365.se')}${pair(cell(v.own.productViews, 'Visningar av era produktsidor'), cell(v.own.visitors, 'Unika besökare på era sidor', true))}${rows([{label:'Visningar av er leverantörssida',count:v.own.vendorViews}])}${v.own.products.length ? `<h3 style="margin:22px 0 4px;font-size:15px;color:${ink.navy}">Visningar per produktsida</h3>${rows(v.own.products)}` : ''}` : ''}
${heading('Besökare som tittat på tilläggslösningar')}${flag(addonLaunchNote(ADDON_CATALOG_START, r.start))}${pair(cell(v.addonVisitors, 'Unika besökare på sidor om tilläggslösningar', true), cell(v.addonViews, 'Visningar av sidor om tilläggslösningar'))}${share ? `<p style="font-size:15px;line-height:1.6;margin:14px 0 6px"><strong>${share} procent</strong> av sajtens besökare har tittat på tilläggslösningar under perioden.</p>` : ''}${rows([{label:'Visningar av tilläggskatalogen och guider om tillägg',count:v.catalogViews},{label:'Visningar av produktsidor för enskilda tillägg',count:v.productViews}])}
${v.months.length > 1 ? `${heading('Intresset för tilläggslösningar, månad för månad')}${bars(v.months)}${note('Visningar av sidor om tilläggslösningar per kalendermånad. Första och sista månaden kan vara ofullständiga.')}${r.start < ADDON_CATALOG_START ? note(addonLaunchNote(ADDON_CATALOG_START, r.start)) : ''}` : ''}
${v.systems.length ? `${heading('Visade produktsidor per system')}${bars(v.systems)}${note('En tilläggslösning som stöder flera system räknas under vart och ett av dem.')}` : ''}
${v.areas?.length ? `${heading('Mest besökta tilläggsområden')}${bars(v.areas)}${note('Visade produktsidor grupperade efter vilket behov tillägget löser.')}` : ''}
${heading('d365.se under samma period')}${pair(cell(v.visitors, 'Unika besökare totalt', true), cell(r.site.pageviews, 'Sidvisningar totalt'))}${rows([{label:'Publicerade tilläggslösningar idag',count:r.site.solutions}])}

${shared}` : '';
  return `<!doctype html><html lang="sv"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(r.title)}</title></head><body data-d365-email="premium" style="margin:0;background:${ink.canvas};font-family:Arial,Helvetica,sans-serif;overflow-wrap:anywhere;color:${ink.text}"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="table-layout:fixed"><tr><td align="center" style="padding:20px 8px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:640px;table-layout:fixed;border:1px solid ${ink.line}">
<tr><td bgcolor="${ink.navy}" style="padding:0;background:${ink.navy};line-height:0;font-size:0"><img src="https://d365.se${theme.image}" alt="" width="640" style="display:block;width:100%;max-width:640px;height:auto;border:0"></td></tr>
<tr><td style="padding:32px 24px;background:${ink.navy};color:${ink.canvas}"><img src="https://d365.se/d365guide-logo.png" alt="d365.se" width="48" height="48" style="display:block;margin-bottom:24px"><div style="font-size:14px;color:${ink.light}">d365.se${theme.season ? ` · ${esc(theme.season)}` : ''}</div><h1 style="font-size:32px;margin:8px 0 18px;line-height:1.1">${heading1}</h1><div style="font-size:22px;font-weight:700">${esc(r.partnerName || (v ? 'Tilläggslösningar på d365.se' : 'Vårt gemensamma avtryck'))}</div><div style="font-size:13px;margin-top:12px;color:${ink.light}">${period}</div></td></tr>
<tr><td style="height:5px;background:${ink.petrol}"></td></tr>${theme.greeting ? `<tr><td align="center" style="padding:16px 24px;background:${ink.light};color:${ink.navy};font-family:Georgia,'Times New Roman',serif;font-style:italic;font-size:18px">${esc(theme.greeting)}</td></tr>` : ''}<tr><td style="padding:24px"><p style="font-size:16px;line-height:1.7;margin:0 0 24px;white-space:pre-line">${intro}</p>
${v ? isvBody : `${own.length ? `${heading('Ert avtryck på d365.se')}${rows(own)}` : ''}${bcRows.length ? `${heading(`Ert avtryck på ${BC_SITE}`)}${rows(bcRows)}${note(`Era Business\u00a0Central-uppgifter visas även på ${BC_SITE}. Siffrorna därifrån räknas per kalendermånad och är visningar, inte unika besökare.`)}` : ''}
${heading('d365.se under samma period')}<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="table-layout:fixed"><tr>${cell(r.site.pageviews, 'Sidvisningar totalt')}${cell(r.site.visitors, 'Unika besökare per dag, summerat', true)}</tr><tr>${cell(r.site.partners, 'Publicerade partnerprofiler idag')}${cell(r.site.solutions, 'Publicerade tilläggslösningar idag')}</tr></table>
${rows([{label:'Verifierade publicerade partners idag',count:r.site.verified}])}
${r.products.length ? `${heading('Sidvisningar på produktsidor')}${rows(r.products)}<p style="font-size:12px;color:${ink.muted};line-height:1.6">Visningar av de angivna produktsidorna, inte konstaterade köpbehov eller produktval.</p>` : ''}

${shared}
`}
${referral || (theme.closing ? `<p style="font-size:16px;line-height:1.7;margin:24px 0;padding:18px 20px;background:${ink.wash};border-left:4px solid ${ink.petrol}">${esc(theme.closing)}</p>` : '')}<p style="font-size:14px;line-height:1.7;border-top:1px solid ${ink.line};padding-top:20px">Med vänliga hälsningar<br><strong>Thomas Laine</strong><br>d365.se-redaktionen<br><a href="mailto:${EMAIL_OWNER}" style="color:${ink.petrol}">${EMAIL_OWNER}</a><br>Moveahead AB (Dynamic Factory)<br><a href="https://d365.se/kontakt/" style="color:${ink.petrol}">Kontakta oss</a> · <a href="https://d365.se" style="color:${ink.petrol}">d365.se</a></p></td></tr></table></td></tr></table></body></html>`;
}
