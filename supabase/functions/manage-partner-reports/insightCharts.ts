/** The Market Insight charts in mail-safe form (tables only), each with one comment written from the model. Shared by every Wrapped mail and the Market Insight mail, so a chart never differs between reports. */
import { INSIGHT_MIN_GROUP, type MarketInsight } from './marketInsightModel.ts';
export interface ChartInk { navy: string; petrol: string; text: string; muted: string; line: string; wash: string }
/** `columns` names the two figure columns when every item also carries `extra`. */
export interface InsightChart { title: string; items: { label: string; value: number; text: string; extra?: string }[]; comment: string; columns?: [string, string] }
const fmt = (n: number) => n.toLocaleString('sv-SE');
const dec = (n: number) => n.toLocaleString('sv-SE', { maximumFractionDigits: 1 });
const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] || c));
const MONTHS = ['januari', 'februari', 'mars', 'april', 'maj', 'juni', 'juli', 'augusti', 'september', 'oktober', 'november', 'december'];
export const monthName = (key: string) => `${MONTHS[Number(key.slice(5, 7)) - 1]} ${key.slice(0, 4)}`;
/** Groups under the limit keep their bar at zero and are never printed as a number. */
const group = (label: string, n: number) => n > 0 && n < INSIGHT_MIN_GROUP ? { label, value: 0, text: `färre än ${INSIGHT_MIN_GROUP}` } : { label, value: n, text: fmt(n) };

/** The charts and their comments as data, so the sentences can be tested against the figures. */
export function insightCharts(m: MarketInsight): InsightChart[] {
  const out: InsightChart[] = [];
  if (!m.data.pageviews) return out;
  const crm = m.areas[1];
  const lead = [...m.areas].sort((a, b) => b.visitors - a.visitors)[0];
  out.push({
    title: 'Besökare per lösningsområde', items: m.areas.map(a => group(a.label, a.visitors)),
    comment: `${lead.visitors >= INSIGHT_MIN_GROUP ? `${lead.label} har flest besökaridentiteter (${fmt(lead.visitors)}). ` : ''}${crm.only !== null && crm.only >= INSIGHT_MIN_GROUP ? `${dec(crm.onlyShare!)}\u00a0% av CRM-publiken har inte besökt sidor om ERP eller AI & Power Platform, så varje område har sin egen publik. ` : ''}En besökaridentitet kan förekomma inom flera områden.`,
  });
  const staged = m.stages.filter(s => s.views);
  if (staged.length) {
    const top = [...staged].sort((a, b) => b.views - a.views)[0];
    out.push({
      title: 'Köpresans sju stadier', columns: ['Andel av sidvisningarna', 'Andel av besökarna'],
      items: m.stages.map(s => ({ label: `${s.stage} ${s.name}`, value: s.views, text: `${dec(s.stagedShare)}\u00a0%`, extra: s.visitors > 0 && s.visitors < INSIGHT_MIN_GROUP ? 'visas inte' : `${dec(s.visitorShare)}\u00a0%` })),
      comment: `Flest sidvisningar gäller sidor för ${top.name.toLowerCase()} (${dec(top.stagedShare)}\u00a0% av sidvisningarna på sidor med stadium, där de sju stadierna tillsammans är 100\u00a0%). Andelen av besökarna visar hur många besökaridentiteter som har besökt sidor i stadiet. Samma besökare kan besöka sidor i flera stadier, så de andelarna blir tillsammans mer än 100\u00a0%. Fördelningen visar vilka sidor som besöks, inte i vilket köpstadium en enskild besökare befinner sig.`,
    });
  }
  if (m.months.length > 1) {
    const whole = m.months.filter(x => !m.data.partialMonths.includes(x.label));
    const peak = [...(whole.length ? whole : m.months)].sort((a, b) => b.views - a.views)[0];
    out.push({
      title: 'Sidvisningar månad för månad', items: m.months.map(x => ({ label: `${monthName(x.label)}${m.data.partialMonths.includes(x.label) ? ' (del av månad)' : ''}`, value: x.views, text: fmt(x.views) })),
      comment: `Flest sidvisningar under en hel månad hade ${monthName(peak.label)} (${fmt(peak.views)}).${m.data.partialMonths.length ? ' Månader som bara delvis ingår i perioden ska inte jämföras med hela månader.' : ''}`,
    });
  }
  const e = m.engagement;
  out.push({
    title: 'Hur många dagar besökarna har varit aktiva', items: [group('En dag', e.oneDay), group('Två till tre dagar', e.twoToThree), group('Fyra dagar eller fler', e.fourPlus)],
    comment: `${dec(e.returningShare)}\u00a0% av besökaridentiteterna återkom minst en annan dag under perioden.`,
  });
  if (m.top.products.length) out.push({
    title: 'Mest besökta produkter', items: m.top.products.map(p => ({ label: p.label, value: p.views, text: fmt(p.views) })),
    comment: `${m.top.products[0].label} har flest sidvisningar (${fmt(m.top.products[0].views)}). Sidvisningar visar intresse, inte produktval eller efterfrågan.`,
  });
  return out;
}

export function renderInsightCharts(m: MarketInsight, ink: ChartInk, heading = 'Marknaden på d365.se i grafer', method = false) {
  const charts = insightCharts(m);
  if (!charts.length) return '';
  const bars = (c: InsightChart) => { const max = Math.max(1, ...c.items.map(i => i.value)); const head = (t: string) => `<td width="72" align="right" valign="bottom" style="padding:0 0 4px 8px;font-size:11px;line-height:1.3;color:${ink.muted}">${esc(t)}</td>`; return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;table-layout:fixed">${c.columns ? `<tr><td width="38%"></td><td></td>${c.columns.map(head).join('')}</tr>` : ''}${c.items.map(i => `<tr><td width="38%" style="padding:6px 8px 6px 0;font-size:13px;color:${ink.text}">${esc(i.label)}</td><td style="padding:6px 0"><table role="presentation" width="${Math.max(2, Math.round(i.value / max * 100))}%" cellspacing="0" cellpadding="0"><tr><td bgcolor="${ink.petrol}" style="height:16px;background:${ink.petrol};font-size:0;line-height:0">&nbsp;</td></tr></table></td><td width="72" align="right" style="padding:6px 0 6px 8px;font-weight:700;font-size:13px;white-space:nowrap">${i.text}</td>${c.columns ? `<td width="72" align="right" style="padding:6px 0 6px 8px;font-weight:700;font-size:13px;white-space:nowrap">${i.extra ?? ''}</td>` : ''}</tr>`).join('')}</table>`; };
  return `<h2 style="margin:30px 0 6px;font-size:20px;color:${ink.navy}">${esc(heading)}</h2><p style="font-size:13px;color:${ink.muted};line-height:1.6;margin:0 0 6px">Graferna kommer ur D365 Market Insight för samma period.</p>
${charts.map(c => `<h3 style="margin:22px 0 8px;font-size:15px;color:${ink.navy}">${esc(c.title)}</h3>${bars(c)}<p style="font-size:13.5px;line-height:1.6;margin:10px 0 0;padding:10px 14px;background:${ink.wash};border-left:4px solid ${ink.petrol};color:${ink.text}"><strong>Kommentar:</strong> ${esc(c.comment)}</p>`).join('')}${method ? `<p style="font-size:12px;color:${ink.muted};line-height:1.6;margin:14px 0 0">Graferna inkluderar interna besök, även våra och partners egna besök. Känd robottrafik är borträknad. Grupper med färre än ${INSIGHT_MIN_GROUP} besökaridentiteter visas inte som siffra.</p>` : ''}`;
}
