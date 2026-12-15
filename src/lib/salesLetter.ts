import { FINDERS_FEE_CAP_TEXT, ORDER_PRICES } from "@/lib/partnerOrder";
import { ORGANIZATION } from "@/data/organization";

/**
 * Säljbrev Premium: samma siffror och villkor som Säljunderlaget, som mejlsäker HTML.
 * Brevet lämnar sajten endast som mejlutkast (.eml) som Thomas skickar från sitt eget mejlprogram.
 */
const NB = "\u00A0";
const D365 = `Dynamics${NB}365`;
export const SALES_KIT_INCLUDED: [string, string][] = [
  ["Synlighet & egen profillänk", `En mer detaljerad presentation av företaget och er ${D365}-kompetens.`],
  ["Verifierad partner", "Kontrollerade uppgifter med datum för senaste verifiering. Ingen kvalitetsgaranti."],
  ["Nyheter som får spridning", "Vi bevakar LinkedIn-inlägg, kundcase och events från er verksamhet."],
  ["Vi lär känna era prioriteringar", "Löpande dialog om kompetens, målgrupper och uppdrag ni söker."],
  ["Aktivt arbete med affärer", "Vi fångar förfrågningar, identifierar intressesignaler och skapar relevanta kontakter."],
  ["Direktlänk till er webbplats", "Knappen \"Till partnerns webbplats\" med UTM-mätning, så ni ser varje besök från d365.se i er egen statistik."],
  ["Månadsrapport", "Varje månad: visningar i listan, profilvisningar, jämförelser och klick till er webbplats."],
  ["INSIDE-intervju, endast Premium", `Redaktionell videointervju för 4${NB}900 kr (exkl. moms), publicerad på d365.se och YouTube. INSIDE gäller endast partners med Premium.`],
  ["Resultatbaserad förmedling", "Inga mötesavgifter för någon partner. Premium: 2,5 % vid affär. Grundprofil: 5 % vid affär. Premium innehåller inga utlovade möten."],
];

export type SalesLetterMetrics = { profileViews: number; listed: number; matched: number; compared: number; websiteClicks: number };
export type SalesLetterInput = {
  partnerName: string;
  isPremium: boolean;
  month: string;
  site: { uniqueVisitors: number; pageViews: number };
  metrics: SalesLetterMetrics | null;
  greetingName?: string;
  intro: string;
};

const fmt = (n: number) => n.toLocaleString("sv-SE");
const kr = (n: number) => `${fmt(n)}${NB}kr`;
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export const salesLetterSubject = (partnerName: string, month: string) => `${partnerName} på d365.se: era siffror för ${month}`;

export function defaultSalesLetterIntro(partnerName: string, isPremium: boolean) {
  return [
    `Jag har tagit fram ett kort underlag om hur ${partnerName} syns på d365.se och hur många som använder sajten när de utvärderar ${D365}.`,
    isPremium
      ? "Nedan ser ni era egna siffror tillsammans med det som ingår i Premium."
      : "Ni finns redan med som grundprofil. Nedan ser ni era egna siffror och vad Premium lägger till.",
  ].join("\n");
}

const FONT = "font-family:Arial,Helvetica,sans-serif;";
const cell = (label: string, value: string, note = "") =>
  `<td width="50%" valign="top" style="padding:6px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #d9e2e7;border-radius:8px;background:#f6f9fa;"><tr><td style="padding:14px 16px;${FONT}"><div style="font-size:12px;color:#5b6b75;">${esc(label)}</div><div style="font-size:24px;font-weight:bold;color:#0f2a3d;line-height:1.3;">${esc(value)}</div>${note ? `<div style="font-size:12px;color:#5b6b75;">${esc(note)}</div>` : ""}</td></tr></table></td>`;
const grid = (cells: string[]) => {
  const rows: string[] = [];
  for (let i = 0; i < cells.length; i += 2) rows.push(`<tr>${cells[i]}${cells[i + 1] ?? '<td width="50%"></td>'}</tr>`);
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 -6px;">${rows.join("")}</table>`;
};
const h2 = (text: string) => `<h2 style="${FONT}font-size:18px;color:#0f2a3d;margin:28px 0 10px;">${esc(text)}</h2>`;
const p = (text: string, style = "font-size:15px;color:#22323c;") => `<p style="${FONT}${style}line-height:1.6;margin:0 0 12px;">${text}</p>`;

export function salesLetterHtml(input: SalesLetterInput) {
  const thomas = ORGANIZATION.advisors[0];
  const name = esc(input.partnerName);
  const m = input.metrics;
  const intro = input.intro.split(/\n+/).map((line) => line.trim()).filter(Boolean).map((line) => p(esc(line))).join("");
  const [, y1, y2, y3] = ORDER_PRICES.year, [, m1, m2, m3] = ORDER_PRICES.month;
  return `<!doctype html><html lang="sv"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${name} på d365.se</title></head>
<body style="margin:0;padding:0;background:#ffffff;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;"><tr><td align="center" style="padding:16px 8px;">
<table role="presentation" width="640" cellpadding="0" cellspacing="0" style="width:100%;max-width:640px;border:1px solid #d9e2e7;border-radius:12px;overflow:hidden;">
<tr><td style="background:#0f2a3d;padding:28px 28px 26px;${FONT}">
<div style="font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#a9c6d3;">Premium Partner · d365.se</div>
<h1 style="${FONT}font-size:26px;line-height:1.25;color:#ffffff;margin:10px 0 0;">Era nästa ${D365}-kunder letar redan. Finns ni med när de väljer partner?</h1>
</td></tr>
<tr><td style="padding:26px 28px 8px;">
${p(input.greetingName ? `Hej ${esc(input.greetingName)},` : "Hej,")}
${intro}
${h2("d365.se senaste 30 dagarna")}
${grid([
  cell("Unika besökare", fmt(input.site.uniqueVisitors)),
  cell("Sidvisningar", fmt(input.site.pageViews)),
  cell("57 %", "av köpresan", "har passerat före första leverantörskontakt"),
  cell("84 %", "förstahandsval", "väljs före första kontakten"),
])}
${p("Trafik: d365.se, anonym och cookiefri mätning. Köpresa: 6sense, 2026 B2B Buyer Experience Report, European Edition.", "font-size:12px;color:#5b6b75;")}
${m ? `${h2(`${input.partnerName} på d365.se, ${input.month}`)}
${grid([
  cell("Visad i listan", fmt(m.listed), "unika köpare"),
  cell("Matchad", fmt(m.matched), "unika"),
  cell("Jämförd", fmt(m.compared), "mot andra partners"),
  cell("Profilvisningar", fmt(m.profileViews)),
  cell("Klick till webbplats", fmt(m.websiteClicks)),
])}` : ""}
${input.isPremium ? "" : p("Som grundprofil syns ni, men köparen kan inte klicka vidare till er webbplats. Premium ger direktknapp, verifiering och aktiv förmedling.", "font-size:15px;color:#22323c;padding-top:14px;")}
${h2("Det här ingår i Premium")}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${SALES_KIT_INCLUDED.map(([t, d]) => `<tr><td style="padding:8px 0;border-bottom:1px solid #e6ecef;${FONT}font-size:14px;line-height:1.5;color:#22323c;"><strong style="color:#0f2a3d;">${esc(t)}</strong><br>${esc(d)}</td></tr>`).join("")}</table>
${h2("Pris och villkor")}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:2px solid #0e7c86;border-radius:8px;"><tr><td style="padding:16px 18px;${FONT}">
<div style="font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#5b6b75;">Premium Partner</div>
<div style="font-size:26px;font-weight:bold;color:#0f2a3d;white-space:nowrap;">${kr(y1)}/år</div>
<div style="font-size:13px;line-height:1.5;color:#22323c;">För ett produktområde, exkl. moms (${kr(m1)}/mån vid månadsbetalning). Två produktområden ${kr(y2)}/år (${kr(m2)}/mån), tre ${kr(y3)}/år (${kr(m3)}/mån).</div>
</td></tr></table>
${p(`<strong>Affärsförmedling</strong> tecknas separat från Premium. Inga mötesavgifter. Vid vunnen affär 2,5 % med Premium eller 5 % med Grundprofil av fakturerat konsult- och projektvärde. ${esc(FINDERS_FEE_CAP_TEXT)}`, "font-size:14px;color:#22323c;margin-top:14px;")}
${p("Verifierad är en kontroll, Premium är ett erbjudande. Matchning styrs av kundens behov, inte betalnivå. Vi lovar inte ett visst antal leads.", "font-size:12px;color:#5b6b75;")}
${p("Svara gärna på det här mejlet, så går vi igenom underlaget tillsammans.")}
<table role="presentation" cellpadding="0" cellspacing="0" style="margin:6px 0 18px;"><tr><td style="background:#d64a1f;border-radius:6px;"><a href="${ORGANIZATION.url}/partnerprogram/" style="display:inline-block;padding:12px 20px;${FONT}font-size:15px;font-weight:bold;color:#ffffff;text-decoration:none;">Läs mer om Partnerprogrammet</a></td></tr></table>
${p(`Vänliga hälsningar<br><strong>${esc(thomas.name)}</strong><br>${esc(thomas.telephoneDisplay)}<br><a href="mailto:${esc(thomas.email)}" style="color:#0e7c86;">${esc(thomas.email)}</a><br><a href="${ORGANIZATION.url}" style="color:#0e7c86;">d365.se</a>`)}
</td></tr>
<tr><td style="border-top:1px solid #d9e2e7;padding:14px 28px;${FONT}font-size:12px;color:#5b6b75;">${esc(ORGANIZATION.legalName)} · D365.SE</td></tr>
</table></td></tr></table></body></html>`;
}
