import { FINDERS_FEE_CAP_TEXT, FINDERS_FEE_VALUE_TEXT, ORDER_PRICES } from "@/lib/partnerOrder";
import { ORGANIZATION } from "@/data/organization";
import purposeImage from "@/assets/partner-mail-kopare-och-partner.jpg.asset.json";
import shortOffer from "@/assets/partnererbjudande-2027-kundavtal-12-manader.pdf.asset.json";
import { BUYER_CHOICE, DEAL_EXAMPLE_VALUE, PREMIUM_VS_BASIC } from "@/data/premiumVsBasic";
import { premiumDealExample } from "@/lib/premiumValue";

/**
 * Säljbrev Premium: samma siffror och villkor som Säljunderlaget, som mejlsäker HTML.
 * Brevet lämnar sajten endast som mejlutkast (.eml) som Thomas skickar från sitt eget mejlprogram.
 */
const NB = "\u00A0";
const D365 = `Dynamics${NB}365`;
export const SALES_KIT_INCLUDED: [string, string][] = [
  ["Synlighet & egen profillänk", `En mer detaljerad presentation av företaget och er ${D365}-kompetens.`],
  ["Redaktionell granskning", "Vi går igenom era uppgifter. Märket Verifierad partner publiceras efter godkänd granskning, med datum. Ingen kvalitetsgaranti."],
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
  /** Tidsbegränsat extra som Thomas själv anger per brev. Visas bara när texten är ifylld. */
  offerText?: string;
  offerDeadline?: string;
  /** Mottagarens nuvarande profil: adress samt de produktområden och branscher som faktiskt visas där. Saknas uppgiften nämns den inte. */
  profile?: { url: string; products: string[]; industries: string[] };
};

/** Vad underlaget betyder för de roller som brukar få brevet vidarebefordrat. */
export const SALES_LETTER_ROLES: [string, string][] = [
  ["VD", "Fast och förutsägbar årsavgift för Premium. Affärsförmedling kostar ingenting utan vunnen affär och har ett tak per affär."],
  ["Säljchef", "Kvalificerade kundmöten utan mötesavgift. Vi utlovar inget antal möten, ersättning utgår först vid vunnen affär."],
  ["Marknadschef", "Fördjupad profil, direktlänk med UTM-mätning och en månadsrapport som visar visningar, jämförelser och klick."],
  ["Affärsområdeschef", `En egen presentation per produktområde inom ${D365}, med era branscher, kunder och er kompetens.`],
];

const fmt = (n: number) => n.toLocaleString("sv-SE");
const kr = (n: number) => `${fmt(n)}${NB}kr`;
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Introduktionsbonusen i Partnererbjudande 2027; förifylls i brevet och kan ändras eller tas bort per brev. */
export const SALES_LETTER_DEFAULT_OFFER = `INSIDE-intervju utan extra kostnad (ord. 4${NB}900 kr)`;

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
  `<td width="50%" valign="top" style="padding:6px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #d9e2e7;border-radius:8px;background:#f6f9fa;"><tr><td style="padding:14px 16px;${FONT}"><div style="font-size:12px;color:#5b6b75;">${esc(label)}</div><div style="font-size:20px;font-weight:bold;color:#0f2a3d;line-height:1.3;overflow-wrap:anywhere;">${esc(value)}</div>${note ? `<div style="font-size:12px;color:#5b6b75;">${esc(note)}</div>` : ""}</td></tr></table></td>`;
const grid = (cells: string[]) => {
  const rows: string[] = [];
  for (let i = 0; i < cells.length; i += 2) rows.push(`<tr>${cells[i]}${cells[i + 1] ?? '<td width="50%"></td>'}</tr>`);
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0;">${rows.join("")}</table>`;
};
const h2 = (text: string) => `<h2 style="${FONT}font-size:18px;color:#0f2a3d;margin:28px 0 10px;">${esc(text)}</h2>`;
const offerBox = (title: string, lead: string, points: string[]) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #d9e2e7;border-radius:8px;margin:0 0 12px;"><tr><td style="padding:16px 18px;${FONT}"><div style="font-size:17px;font-weight:bold;color:#0f2a3d;">${esc(title)}</div><div style="font-size:14px;line-height:1.5;color:#22323c;padding:4px 0 8px;">${esc(lead)}</div>${points.map((t) => `<div style="font-size:14px;line-height:1.5;color:#22323c;padding:3px 0;"><span style="color:#007c68;font-weight:bold;">✓</span>&nbsp;${esc(t)}</div>`).join("")}</td></tr></table>`;
const p = (text: string, style = "font-size:15px;color:#22323c;") => `<p style="${FONT}${style}line-height:1.6;margin:0 0 12px;">${text}</p>`;

const list = (items: string[]) => items.length > 1 ? `${items.slice(0, -1).join(", ")} och ${items[items.length - 1]}` : items[0] || "";
const linkStyle = "color:#0e7c86;";
const moneyRow = (label: string, value: string, strong = false) =>
  `<tr><td style="padding:6px 0;border-top:1px solid #d9e2e7;${FONT}font-size:14px;color:#22323c;${strong ? "font-weight:bold;" : ""}">${esc(label)}</td><td align="right" style="padding:6px 0;border-top:1px solid #d9e2e7;${FONT}font-size:14px;color:#0f2a3d;font-weight:bold;white-space:nowrap;">${esc(value)}</td></tr>`;

/** Grundprofil mot Premium för en mottagare med grundprofil: bara uppgifter som faktiskt visas i profilen nämns. */
function compareSection(input: SalesLetterInput) {
  if (input.isPremium) return "";
  const name = esc(input.partnerName);
  const pr = input.profile;
  const shown = pr ? [pr.products.length ? `produktområdena ${esc(list(pr.products))}` : "", pr.industries.length ? `branscherna ${esc(list(pr.industries))}` : ""].filter(Boolean) : [];
  const today = `${name} visas idag med en grundprofil som d365.se har sammanställt ur publika källor.${shown.length ? ` Den visar ${shown.join(" samt ")}.` : ""} Uppgifterna är inte bekräftade av er.${pr ? ` <a href="${esc(pr.url)}" style="${linkStyle}">Se er nuvarande profil</a>` : ""}`;
  const ex = premiumDealExample(DEAL_EXAMPLE_VALUE);
  const half = (label: string, text: string, style: string) => `<td width="50%" valign="top" style="padding:2px 12px 10px;${FONT}font-size:13px;line-height:1.45;${style}"><span style="display:block;font-size:11px;font-weight:normal;color:#5b6b75;">${label}</span>${esc(text)}</td>`;
  return `${h2("Vad möter köparen när de jämför er med andra partners?")}
${p(`<strong style="color:#0f2a3d;">${esc(BUYER_CHOICE.headline)}.</strong> ${esc(BUYER_CHOICE.lead)}`)}
${p(today)}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="table-layout:fixed;border:1px solid #d9e2e7;border-radius:8px;margin:0 0 12px;">
${PREMIUM_VS_BASIC.map((r, i) => `<tr><td colspan="2" style="padding:10px 12px 4px;${i ? "border-top:1px solid #e6ecef;" : ""}${FONT}font-size:14px;line-height:1.4;font-weight:bold;color:#0f2a3d;">${i + 1}. ${esc(r.step)} <span style="display:block;font-size:12px;font-weight:normal;color:#0e7c86;">Affärsvärde: ${esc(r.value)}</span></td></tr><tr>${half("Grundprofil", r.basic, "color:#5b6b75;")}${half("Premium", r.premium, "color:#0f2a3d;font-weight:bold;")}</tr>`).join("")}
</table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef6f5;border-radius:8px;margin:0 0 10px;"><tr><td style="padding:16px 18px;${FONT}">
<div style="font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#007c68;font-weight:bold;">En förmedlad affär på ${kr(ex.dealValue)}</div>
<div style="font-size:18px;line-height:1.35;font-weight:bold;color:#0f2a3d;padding:4px 0 10px;">Premium kan betala sig redan vid en enda förmedlad affär</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
${moneyRow("Förmedlingsavgift med Grundprofil, 5 %", kr(ex.basicFee))}
${moneyRow("Förmedlingsavgift med Premium, 2,5 %", kr(ex.premiumFee))}
${moneyRow("Besparing i förmedlingsavgift", kr(ex.saving))}
${moneyRow("Årsavgift Premium, ett produktområde", `−${kr(ex.annualFee)}`)}
${moneyRow("Nettobesparing inklusive Premiumavgiften", kr(ex.net), true)}
</table>
<div style="font-size:12px;line-height:1.5;color:#5b6b75;padding-top:8px;">Dessutom får ni hela årets Premiumförmåner. Kalkylen förutsätter ett separat affärsförmedlingsavtal och en vunnen förmedlad affär.</div>
</td></tr></table>
${p(`${esc(BUYER_CHOICE.disclaimer)} <a href="${ORGANIZATION.url}/partnerprogram/#grundprofil-premium" style="${linkStyle}">Se hela jämförelsen i partnerprogrammet</a>`, "font-size:12px;color:#5b6b75;")}`;
}

export function salesLetterHtml(input: SalesLetterInput) {
  const thomas = ORGANIZATION.advisors[0];
  const name = esc(input.partnerName);
  const m = input.metrics;
  const intro = input.intro.split(/\n+/).map((line) => line.trim()).filter(Boolean).map((line) => p(esc(line))).join("");
  const offer = (input.offerText || "").trim();
  const deadline = /^\d{4}-\d{2}-\d{2}$/.test(input.offerDeadline || "") ? input.offerDeadline : "";
  const [, y1, y2, y3] = ORDER_PRICES.year, [, m1, m2, m3] = ORDER_PRICES.month;
  return `<!doctype html><html lang="sv"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${name} på d365.se</title></head>
<body style="margin:0;padding:0;background:#ffffff;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;"><tr><td align="center" style="padding:16px 8px;">
<table role="presentation" width="640" cellpadding="0" cellspacing="0" style="width:100%;max-width:640px;border:1px solid #d9e2e7;border-radius:12px;overflow:hidden;">
<tr><td style="background:#0f2a3d;padding:28px 28px 26px;${FONT}">
<div style="font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#a9c6d3;">Beslutsunderlag · d365.se</div>
<h1 style="${FONT}font-size:26px;line-height:1.25;color:#ffffff;margin:10px 0 0;">Köparen väljer ofta partner före första kontakten. Så kan ${name} finnas med i det valet.</h1>
</td></tr>
<tr><td style="padding:26px 28px 8px;">
${p(input.greetingName ? `Hej ${esc(input.greetingName)},` : "Hej,")}
${intro}
${p("Underlaget är skrivet för att kunna vidarebefordras till de kollegor som deltar i beslutet.", "font-size:14px;color:#5b6b75;")}
<img src="${ORGANIZATION.url}${purposeImage.url}" width="584" alt="Två perspektiv, en gemensam ambition: d365.se hjälper köparen att välja och gör partnerns kompetens synlig." style="display:block;width:100%;max-width:584px;height:auto;border:0;border-radius:8px;margin:6px 0 8px;">
${p(`Illustration. d365.se är en svensk köpguide för ${D365}: köparen får hjälp att välja, och ni blir synliga medan valet förbereds.`, "font-size:12px;color:#5b6b75;")}
${h2("d365.se senaste 30 dagarna")}
${grid([
  cell("Unika besökare", fmt(input.site.uniqueVisitors)),
  cell("Sidvisningar", fmt(input.site.pageViews)),
  cell("57 %", "av köpresan", "har passerat före första leverantörskontakt"),
  cell("84 %", "förstahandsval", "vinner slutligen affären, enligt europeiska B2B-köpgrupper"),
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
${compareSection(input)}
${h2("Två erbjudanden som kan tecknas var för sig")}
${offerBox("Premium: bli vald på rätt grunder", "En fördjupad presentation som köparen kan gå vidare från.", [
  "Direktknapp till er webbplats med UTM-mätning",
  "Redaktionell granskning, märket Verifierad partner efter godkännande",
  "Månadsrapport med visningar, jämförelser och klick",
  "Möjlighet att boka INSIDE-intervju",
])}
${offerBox("Affärsförmedling: betala först när ni vinner affären", "Vi fångar köparnas förfrågningar och introducerar er när behovet passar er kompetens.", [
  "Inga mötesavgifter och ingen fast avgift",
  "2,5 % vid vunnen affär med Premium, 5 % med Grundprofil",
  "Tak för avgiften per affär",
  "Ingen affär, ingen avgift för Affärsförmedling",
])}
${h2("Vad betyder det för er ledningsgrupp?")}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${SALES_LETTER_ROLES.map(([t, d]) => `<tr><td width="150" valign="top" style="padding:8px 8px 8px 0;border-bottom:1px solid #e6ecef;${FONT}font-size:14px;font-weight:bold;color:#0f2a3d;">${esc(t)}</td><td valign="top" style="padding:8px 0;border-bottom:1px solid #e6ecef;${FONT}font-size:14px;line-height:1.5;color:#22323c;">${esc(d)}</td></tr>`).join("")}</table>
${offer ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fff4ee;border:2px solid #d64a1f;border-radius:8px;margin:26px 0 0;"><tr><td style="padding:16px 18px;${FONT}"><div style="font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#d64a1f;font-weight:bold;">Ingår just nu</div><div style="font-size:17px;line-height:1.4;font-weight:bold;color:#0f2a3d;padding-top:4px;">${esc(offer)}</div>${deadline ? `<div style="font-size:14px;color:#22323c;padding-top:4px;">Gäller vid beställning av Premium senast ${esc(deadline)}.</div>` : ""}</td></tr></table>` : ""}
${h2("Det här ingår i Premium")}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${SALES_KIT_INCLUDED.map(([t, d]) => `<tr><td style="padding:8px 0;border-bottom:1px solid #e6ecef;${FONT}font-size:14px;line-height:1.5;color:#22323c;"><strong style="color:#0f2a3d;">${esc(t)}</strong><br>${esc(d)}</td></tr>`).join("")}</table>
${h2("Pris och villkor")}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:2px solid #0e7c86;border-radius:8px;"><tr><td style="padding:16px 18px;${FONT}">
<div style="font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#5b6b75;">Premium Partner</div>
<div style="font-size:26px;font-weight:bold;color:#0f2a3d;white-space:nowrap;">${kr(y1)}/år</div>
<div style="font-size:13px;line-height:1.5;color:#22323c;">För ett produktområde, exkl. moms (${kr(m1)}/mån vid månadsbetalning). Två produktområden ${kr(y2)}/år (${kr(m2)}/mån), tre ${kr(y3)}/år (${kr(m3)}/mån).</div>
</td></tr></table>
${p(`<strong>Affärsförmedling</strong> tecknas separat från Premium. Inga mötesavgifter. Vid vunnen affär 2,5 % med Premium eller 5 % med Grundprofil av ${esc(FINDERS_FEE_VALUE_TEXT)}. ${esc(FINDERS_FEE_CAP_TEXT)}`, "font-size:14px;color:#22323c;margin-top:14px;")}
${p("Verifierad är en kontroll, Premium är ett erbjudande. Matchning styrs av kundens behov, inte betalnivå. Vi lovar inte ett visst antal leads.", "font-size:12px;color:#5b6b75;")}
${h2("Förslag: en personlig genomgång av er profil")}
${p("Jag går gärna igenom er profil tillsammans med er på cirka 20 minuter: vad köparen ser idag, vad Premium skulle tillföra och hur Affärsförmedling fungerar. Svara på det här mejlet så hittar vi en tid, gärna med hela er beslutsgrupp.")}
<table role="presentation" cellpadding="0" cellspacing="0" style="margin:6px 0 18px;"><tr><td style="background:#d64a1f;border-radius:6px;"><a href="${ORGANIZATION.url}/partnerprogram/#priser-innehall" style="display:inline-block;padding:12px 20px;${FONT}font-size:15px;font-weight:bold;color:#ffffff;text-decoration:none;">Se priser och villkor</a></td></tr></table>
${p(`Erbjudandet i korthet finns också som PDF att dela internt: <a href="${ORGANIZATION.url}${shortOffer.url}" style="color:#0e7c86;">Partnererbjudande 2027 (6 sidor)</a>`, "font-size:14px;color:#22323c;")}
${p(`Vänliga hälsningar<br><strong>${esc(thomas.name)}</strong><br>${esc(thomas.telephoneDisplay)}<br><a href="mailto:${esc(thomas.email)}" style="color:#0e7c86;">${esc(thomas.email)}</a><br><a href="${ORGANIZATION.url}" style="color:#0e7c86;">d365.se</a>`)}
</td></tr>
<tr><td style="border-top:1px solid #d9e2e7;padding:14px 28px;${FONT}font-size:12px;color:#5b6b75;">${esc(ORGANIZATION.legalName)} · D365.SE</td></tr>
</table></td></tr></table></body></html>`;
}
