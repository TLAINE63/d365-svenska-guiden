import { ISV_ORDER_FEES, ISV_INTRO_SEATS, ISV_FIRST_YEAR_START, isvFirstYearPeriod } from '@/lib/isvOrder';

/**
 * ISV Presence 2027: personliga erbjudanden och Redaktionens kampanjvy.
 * Priser kommer från den gemensamma beställningsmodellen; här finns bara period, länk, mejlmall och kampanjsteg.
 */
export const ISV_OFFER_PATH = '/isv-erbjudande/';
/** Adressen är leverantörens kortnamn och inget annat (Thomas 2026-12-11): sidan visar bara publika katalogfakta. */
export const isvOfferPath = (vendorSlug: string) => `${ISV_OFFER_PATH}${encodeURIComponent(vendorSlug)}/`;
export const isvOfferUrl = (vendorSlug: string) => `https://d365.se${isvOfferPath(vendorSlug)}`;
const OLD_OFFER_KEY = /^[A-Za-z0-9_-]{32,64}$/;
/** Vad en besökt adress pekar ut: kortnamnet, och nyckeln ur en äldre länk så att redan utskickade länkar fortsätter fungera. */
export function isvOfferRef(first = '', second?: string): { vendor?: string; token?: string } {
  const key = [second, first].find((s) => s && OLD_OFFER_KEY.test(s));
  const name = first.toLowerCase();
  return { ...(first !== key && /^[a-z0-9-]{1,80}$/.test(name) ? { vendor: name } : {}), ...(key ? { token: key } : {}) };
}

/** Förvalt startdatum är beställningsdagen: visningen kan starta direkt efter godkännande. */
export function isvOfferStart(today = new Date().toISOString().slice(0, 10)): string { return today; }
/** Första avtalsåret: start före 2027 löper till och med 2027-12-31 (december ingår utan kostnad), annars tolv månader. */
export const isvOfferPeriod = isvFirstYearPeriod;
export const isvOfferPriceFacts = () => ({ intro: ISV_ORDER_FEES.introFirstYear, regular: ISV_ORDER_FEES.base, extra: ISV_ORDER_FEES.extraApp, included: ISV_ORDER_FEES.includedApps, seats: ISV_INTRO_SEATS });
const kr = (n: number) => `${n.toLocaleString('sv-SE').replace(/\s/g, '\u00A0')}\u00A0kr`;
export const isvOfferKr = kr;

export interface CampaignProduct { id: string; name: string; category: string; apps: string[]; geo: string[]; short_description: string | null }
export interface CampaignOffer { token: string; revoked_at: string | null; sent_at: string | null; note: string | null; first_viewed_at: string | null; last_viewed_at: string | null; view_count: number; pdf_downloaded_at: string | null; order_started_at: string | null; ordered_at: string | null; order_id: string | null; declined_at?: string | null; company_checked_at?: string | null; contact_checked_at?: string | null; confirmation_sent_at?: string | null }
export interface CampaignRow { vendor_slug: string; vendor_name: string; website: string | null; logo_url: string | null; presence_active: boolean; products: CampaignProduct[]; contact: { name: string | null; email: string; source: string } | null; offer: CampaignOffer | null; verified?: boolean; details?: CampaignDetails; extra_contacts?: CampaignExtraContact[]; register_contacts?: RegisterContact[] }
/** En person i det gemensamma kontaktregistret som hör till leverantören. Blir kampanjkontakt först när redaktören lägger till den. */
export interface RegisterContact { id: string; name: string; email: string | null; phone: string | null }
/** Registerpersoner som ännu inte är kontakt hos leverantören: samma e-post eller samma namn som en befintlig kontakt visas inte, och en person visas en gång (med e-post om den finns). */
export function registerSuggestions(row: Pick<CampaignRow, 'contact' | 'extra_contacts' | 'register_contacts'>): RegisterContact[] {
  const low = (v?: string | null) => (v ?? '').trim().toLowerCase();
  const used = [row.contact, ...(row.extra_contacts ?? [])].filter(Boolean) as { name: string | null; email: string | null }[];
  const emails = new Set(used.map((c) => low(c.email)).filter(Boolean)); const names = new Set(used.map((c) => low(c.name)).filter(Boolean));
  const byName = new Map<string, RegisterContact>();
  for (const c of row.register_contacts ?? []) {
    if ((c.email && emails.has(low(c.email))) || names.has(low(c.name))) continue;
    const k = low(c.name) || low(c.email); const prev = byName.get(k);
    if (!prev || (!prev.email && c.email)) byName.set(k, c);
  }
  return [...byName.values()].sort((a, b) => Number(!a.email) - Number(!b.email) || a.name.localeCompare(b.name, 'sv'));
}
/** Fler kontaktpersoner hos samma leverantör. Huvudkontakten (contact) är den som räknas för "Redo för utskick". */
export interface CampaignExtraContact { id: string; name: string | null; email: string | null; title: string | null; linkedin: string | null }
export type LogoStatus = 'saknas' | 'forslag' | 'godkand' | 'avbojd';
/** Interna kompletteringar per leverantör. Logotypstatus är redaktionens granskning; publik visning styrs fortfarande av registrets logotyp. */
export interface CampaignDetails { contact_title: string | null; contact_linkedin: string | null; logo_candidate_url: string | null; logo_source: string | null; logo_status: LogoStatus }
export const LOGO_STATUS_LABEL: Record<LogoStatus, string> = { saknas: 'Logotyp saknas, namn i text', forslag: 'Logotypförslag att granska', godkand: 'Logotyp godkänd av leverantören, inte publicerad', avbojd: 'Logotyp avböjd, namn i text' };
/** Publicerad logotyp går före granskningsstatus: bara den visas publikt. */
export const campaignLogoLabel = (row: Pick<CampaignRow, 'logo_url' | 'details'>): string => row.logo_url ? 'Godkänd logotyp publicerad' : LOGO_STATUS_LABEL[row.details?.logo_status ?? 'saknas'];
/** Orderhantering: vad som återstår från mottagen beställning till aktiverad ISV Presence. Betalning eller beställning ger aldrig verifiering. */
export function campaignOrderSteps(row: Pick<CampaignRow, 'presence_active' | 'verified' | 'offer'>): { id: string; label: string; done: boolean }[] {
  const o = row.offer;
  return [
    { id: 'order', label: 'Beställning mottagen', done: !!o?.ordered_at },
    { id: 'confirmation', label: 'Orderbekräftelse skickad', done: !!o?.confirmation_sent_at },
    { id: 'company', label: 'Företaget kontrollerat', done: !!o?.company_checked_at },
    { id: 'contact', label: 'Kontaktuppgifter kontrollerade', done: !!o?.contact_checked_at },
    { id: 'verified', label: 'Leverantören verifierad i ISV-registret', done: row.verified === true },
    { id: 'presence', label: 'ISV Presence aktiverat', done: row.presence_active },
  ];
}

/** Kampanjens steg. Ett besök eller en nedladdning är intresse, aldrig en beställning. */
export type CampaignStage = 'aktiverad' | 'bestalld' | 'avbojt' | 'paborjad' | 'underlag' | 'besokt' | 'utskickad' | 'ej_kontaktad';
export const CAMPAIGN_STAGE_LABEL: Record<CampaignStage, string> = {
  aktiverad: 'ISV Presence aktiverat', bestalld: 'Beställning mottagen', avbojt: 'Avböjt fler mejl', paborjad: 'Beställning påbörjad',
  underlag: 'Beslutsunderlag nedladdat', besokt: 'Erbjudande besökt', utskickad: 'Utskickat', ej_kontaktad: 'Ej kontaktad',
};
export function campaignStage(row: Pick<CampaignRow, 'presence_active' | 'offer'>): CampaignStage {
  if (row.presence_active) return 'aktiverad';
  const o = row.offer;
  if (o?.ordered_at) return 'bestalld';
  if (o?.declined_at) return 'avbojt';
  if (o?.order_started_at) return 'paborjad';
  if (o?.pdf_downloaded_at) return 'underlag';
  if (o?.first_viewed_at) return 'besokt';
  if (o?.sent_at) return 'utskickad';
  return 'ej_kontaktad';
}

/**
 * Redo för utskick: alla kontrollpunkter måste vara uppfyllda. Logotyp är aldrig ett hinder, eftersom kampanjbilden
 * och exemplet visar företagsnamnet i text när godkänd logotyp saknas, men raden säger vilket av de två som gäller.
 */
export interface ReadinessCheck { id: 'kontakt' | 'namn' | 'erbjudande' | 'bild' | 'logotyp' | 'status' | 'avbojt'; label: string; ok: boolean }
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export function campaignReadiness(row: CampaignRow): { ready: boolean; checks: ReadinessCheck[] } {
  const lead = row.products[0]; const o = row.offer;
  const checks: ReadinessCheck[] = [
    { id: 'kontakt', label: row.contact?.email && EMAIL.test(row.contact.email) ? 'Kontaktväg finns' : 'Kontaktväg saknas', ok: !!row.contact?.email && EMAIL.test(row.contact.email) },
    { id: 'namn', label: row.vendor_name.trim() && lead?.name.trim() ? 'Företags- och produktnamn finns' : 'Företags- eller produktnamn saknas', ok: !!row.vendor_name.trim() && !!lead?.name.trim() },
    { id: 'erbjudande', label: o && !o.revoked_at ? 'Erbjudandelänk gäller' : 'Erbjudandelänk saknas eller är återkallad', ok: !!o && !o.revoked_at },
    { id: 'bild', label: lead ? 'Kampanjbild kan skapas' : 'Ingen produkt att visa i kampanjbilden', ok: !!lead },
    { id: 'logotyp', label: row.logo_url ? 'Godkänd logotyp finns' : 'Ingen godkänd logotyp, företagsnamnet visas i text', ok: true },
    { id: 'status', label: row.presence_active ? 'Har redan ISV Presence' : o?.ordered_at ? 'Har redan beställt' : 'Ingen aktiv ISV Presence', ok: !row.presence_active && !o?.ordered_at },
    { id: 'avbojt', label: o?.declined_at ? 'Har avböjt fler mejl' : 'Har inte avböjt kontakt', ok: !o?.declined_at },
  ];
  return { ready: checks.every((c) => c.ok), checks };
}

/** Produktområden för urval i kampanjvyn, ur produkternas egna Dynamics 365-applikationer. */
export const CAMPAIGN_SEGMENTS = ['Business Central', 'Finance & Supply Chain Management', 'CRM', 'Övriga appar'] as const;
export type CampaignSegment = typeof CAMPAIGN_SEGMENTS[number];
const CRM_APPS = new Set(['Sales', 'Customer Service', 'Field Service', 'Contact Center', 'Customer Insights (Marketing)']);
export function campaignSegments(row: Pick<CampaignRow, 'products'>): CampaignSegment[] {
  const apps = new Set(row.products.flatMap((p) => p.apps));
  return CAMPAIGN_SEGMENTS.filter((seg) => seg === 'CRM' ? [...apps].some((a) => CRM_APPS.has(a)) : seg === 'Övriga appar' ? [...apps].some((a) => a !== 'Business Central' && a !== 'Finance & Supply Chain Management' && !CRM_APPS.has(a)) : apps.has(seg));
}
/** Produkten som mejlet och kampanjbilden utgår från: leverantörens första produkt i katalogens ordning. */
export const campaignLeadProduct = (row: Pick<CampaignRow, 'products'>): CampaignProduct | undefined => row.products[0];

export const CAMPAIGN_SUBJECTS = [
  { id: 'A', label: 'Personlig', build: (c: { product: string; company: string }) => `Så här kan ${c.product} synas på d365.se under 2027` },
  { id: 'B', label: 'Nyfikenhet', build: (c: { product: string; company: string }) => `Känner svenska Dynamics 365-kunder till ${c.product}?` },
  { id: 'C', label: 'Saklig', build: (c: { product: string; company: string }) => `${c.company} på d365.se – inför 2027` },
  { id: 'D', label: 'Affärsnytta', build: (c: { product: string; company: string }) => `Ökad synlighet för ${c.product} inom Dynamics 365` },
] as const;

export const CAMPAIGN_BENEFITS = [
  'En individuellt designad företagsprofil.',
  'Upp till tre fördjupade produktprofiler.',
  'Synlighet i relevanta bransch- och produktsammanhang.',
  'Möjlighet att visa produktbilder, demonstrationer och kundcase.',
  'Direkta kontaktvägar till er verksamhet.',
];
export const CAMPAIGN_LINK_TEXT = 'Se er individuella presentation och ert erbjudande →';
export const CAMPAIGN_IMAGE_MARKER = '[Infoga kampanjbilden här och länka den till erbjudandet]';

/** Thomas godkända mejlmall (senast ändrad 2026-12-08: december ingår, ny signatur). Delarna före och efter bilden hålls isär så att bilden kan läggas emellan. */
export function campaignEmailParts(c: { contactName?: string | null; product: string; url: string; today?: string }) {
  const beforeNewYear = (c.today ?? new Date().toISOString().slice(0, 10)) < ISV_FIRST_YEAR_START;
  const priceText = `${ISV_ORDER_FEES.introFirstYear.toLocaleString('sv-SE').replace(/\s/g, ' ')} kr exkl. moms`;
  const first = (c.contactName || '').trim().split(/\s+/)[0];
  const before = [
    first ? `Hej ${first},` : 'Hej,',
    'Era lösningar finns redan med i vårt register över tilläggslösningar på d365.se.',
    'Om du inte känner till oss sedan tidigare är d365.se en svensk köp- och kunskapsguide för företag och organisationer som vill förstå, välja och utveckla sina lösningar inom Microsofts affärsekosystem.',
    'Bra produkter förtjänar att bli upptäckta.',
    'Inför 2027 lanserar vi därför ISV Presence – en möjlighet för produktleverantörer att öka sin synlighet bland svenska Dynamics 365-kunder och partners.',
    `Vi har tagit fram ett exempel på hur just ${c.product} skulle kunna presenteras på d365.se:`,
  ];
  const after = [
    beforeNewYear ? `Introduktionspris: ${priceText} för hela 2027.` : `Introduktionspris: ${priceText} första avtalsåret.`,
    ...(beforeNewYear ? ['Ansluter ni er redan nu ingår även resterande del av december utan extra kostnad.'] : []),
    'Via länken kan ni se er presentation, jämföra med dagens kostnadsfria profil, ladda ner ett beslutsunderlag och beställa direkt.',
    'Hör gärna av dig om du har några frågor.',
    'Med vänliga hälsningar,',
    'Thomas Laine\nMedgrundare, d365.se\n13 år på Microsoft | Lång erfarenhet av ERP, CRM och Dynamics 365',
    'https://d365.se',
    'Om ni inte önskar fler mejl om ISV Presence, meddela mig gärna.',
  ];
  return { before, after, benefits: CAMPAIGN_BENEFITS, url: c.url };
}
export function campaignEmailText(c: { contactName?: string | null; product: string; url: string; today?: string }): string {
  const p = campaignEmailParts(c);
  return [...p.before, CAMPAIGN_IMAGE_MARKER, `${CAMPAIGN_LINK_TEXT}\n${p.url}`, `Med ISV Presence får ni:\n${p.benefits.map((b) => `- ${b}`).join('\n')}`, ...p.after].join('\n\n');
}
const esc = (v: string) => v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** Samma mejl som formaterad text, med kampanjbilden klickbar när den finns. */
export function campaignEmailHtml(c: { contactName?: string | null; product: string; url: string; image?: string; today?: string }): string {
  const p = campaignEmailParts(c); const para = (t: string) => `<p>${esc(t).replace(/\n/g, '<br>')}</p>`;
  const link = `<a href="${esc(p.url)}">`;
  return [...p.before.map((t) => t === 'Bra produkter förtjänar att bli upptäckta.' ? `<p><strong>${esc(t)}</strong></p>` : para(t)),
    c.image ? `<p>${link}<img src="${c.image}" width="600" alt="${esc(`Exempel på presentation av ${c.product} med ISV Presence`)}" style="max-width:100%;height:auto;border:0"></a></p>` : para(CAMPAIGN_IMAGE_MARKER),
    `<p><strong>${link}${esc(CAMPAIGN_LINK_TEXT)}</a></strong></p>`, '<p>Med ISV Presence får ni:</p>', `<ul>${p.benefits.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>`,
    ...p.after.map((t, i) => i === 0 ? `<p><strong>${esc(t)}</strong></p>` : t === 'https://d365.se' ? '<p><a href="https://d365.se">https://d365.se</a></p>' : para(t))].join('');
}

/** CSV med semikolon; celler som börjar med formeltecken neutraliseras. */
const cell = (v: unknown) => { let t = v == null ? '' : String(v); if (/^[=+\-@\t\r]/.test(t)) t = `'${t}`; return `"${t.replace(/"/g, '""')}"`; };
export function campaignCsv(rows: CampaignRow[]): string {
  const head = ['Företag', 'Webbplats', 'Redo för utskick', 'Återstår', 'Logotyp', 'Logotypkälla', 'Produkter', 'Antal produkter', 'Dynamics 365-appar', 'Kontaktperson', 'Befattning', 'E-post', 'LinkedIn', 'Kontaktkälla', 'Status', 'Utskickat', 'Besökt', 'Underlag nedladdat', 'Beställning påbörjad', 'Beställning mottagen', 'Grundprofil', 'Erbjudandelänk', 'Ämnesrad', 'Pris exkl. moms', 'Anteckning', 'Fler kontakter'];
  const day = (v?: string | null) => (v ? v.slice(0, 10) : '');
  const lines = rows.map((r) => { const lead = campaignLeadProduct(r); const o = r.offer;
    const ready = campaignReadiness(r);
    return [r.vendor_name, r.website ?? '', ready.ready ? 'Ja' : 'Nej', ready.checks.filter((c) => !c.ok).map((c) => c.label).join(', '), campaignLogoLabel(r), r.details?.logo_source ?? '', r.products.map((p) => p.name).join(', '), r.products.length, [...new Set(r.products.flatMap((p) => p.apps))].join(', '), r.contact?.name ?? '', r.details?.contact_title ?? '', r.contact?.email ?? '', r.details?.contact_linkedin ?? '', r.contact?.source ?? '',
      CAMPAIGN_STAGE_LABEL[campaignStage(r)], day(o?.sent_at), day(o?.first_viewed_at), day(o?.pdf_downloaded_at), day(o?.order_started_at), day(o?.ordered_at),
      lead ? `https://d365.se/isv/produkt/${encodeURIComponent(lead.id)}/` : '', o && !o.revoked_at ? isvOfferUrl(r.vendor_slug) : '', lead ? CAMPAIGN_SUBJECTS[0].build({ product: lead.name, company: r.vendor_name }) : '', ISV_ORDER_FEES.introFirstYear, o?.note ?? '', (r.extra_contacts ?? []).map((c) => [c.name, c.title, c.email].filter(Boolean).join(', ')).join(' | ')].map(cell).join(';'); });
  return `\uFEFF${[head.map(cell).join(';'), ...lines].join('\r\n')}`;
}

/** Leverantörens företagsprofil, visas bara för leverantörer med aktiv ISV Presence. */
export const isvVendorPath = (slug: string) => `/isv/leverantor/${encodeURIComponent(slug)}/`;

/**
 * Kontaktlista att klistra in från CRM eller kalkylblad: en rad per kontakt med företag, namn och e-post
 * åtskilda av semikolon, tabb eller komma. Rader utan giltig e-post och rubrikrader hoppas över.
 */
export interface ContactImportRow { company: string; name: string; email: string }
export function parseContactImport(text: string): { rows: ContactImportRow[]; skipped: string[] } {
  const rows: ContactImportRow[] = []; const skipped: string[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim(); if (!line) continue;
    const cells = line.split(line.includes('\t') ? '\t' : line.includes(';') ? ';' : ',').map((c) => c.trim().replace(/^"|"$/g, ''));
    const email = cells.find((c) => EMAIL.test(c));
    if (!email) { if (!/e-?post|email|mejl/i.test(line)) skipped.push(line); continue; }
    const rest = cells.filter((c) => c && c !== email);
    if (!rest[0]) { skipped.push(line); continue; }
    rows.push({ company: rest[0].slice(0, 200), name: (rest[1] ?? '').slice(0, 120), email: email.toLowerCase() });
  }
  return { rows, skipped };
}

/** Produktintressen på erbjudandesidan: hela procent av de kategoriserade sidvisningarna, störst först. Rader under en procent utelämnas. */
export function offerInterestShares(rows: { label: string; count: number }[]): { label: string; share: number }[] {
  const total = rows.reduce((sum, r) => sum + Math.max(0, r.count), 0);
  if (!total) return [];
  return rows.map((r) => ({ label: r.label, share: Math.round((Math.max(0, r.count) / total) * 100) })).filter((r) => r.share >= 1).sort((a, b) => b.share - a.share);
}

/**
 * Snabbregistrering av kontakter i kampanjvyn. En leverantör är klar när huvudkontakten har en giltig e-postadress,
 * samma regel som kontrollpunkten "Kontaktväg finns" i campaignReadiness.
 */
export type ContactListFilter = 'alla' | 'saknas' | 'klara';
export type ContactListSort = 'namn' | 'saknas_forst' | 'klara_forst';
export const contactDone = (row: Pick<CampaignRow, 'contact'>): boolean => !!row.contact?.email && EMAIL.test(row.contact.email);
/**
 * Urval och ordning i snabblistan. `frozen` håller kvar läget för rader som ändrats sedan urvalet gjordes,
 * så att en rad inte försvinner eller byter plats medan man fyller i nästa.
 */
export function contactListRows(rows: CampaignRow[], opts: { filter?: ContactListFilter; sort?: ContactListSort; search?: string; frozen?: Map<string, boolean> } = {}): CampaignRow[] {
  const { filter = 'alla', sort = 'namn', search = '', frozen } = opts;
  const done = (r: CampaignRow) => frozen?.get(r.vendor_slug) ?? contactDone(r);
  const q = search.trim().toLowerCase();
  const text = (r: CampaignRow) => [r.vendor_name, r.contact?.name, r.contact?.email, ...(r.extra_contacts ?? []).flatMap((c) => [c.name, c.email]), ...(r.register_contacts ?? []).flatMap((c) => [c.name, c.email])].filter(Boolean).join(' ').toLowerCase();
  const byName = (a: CampaignRow, b: CampaignRow) => a.vendor_name.localeCompare(b.vendor_name, 'sv');
  return rows
    .filter((r) => (filter === 'alla' || (filter === 'klara') === done(r)) && (!q || text(r).includes(q)))
    .sort((a, b) => sort === 'namn' || done(a) === done(b) ? byName(a, b) : (sort === 'klara_forst') === done(a) ? -1 : 1);
}
export interface ContactLineValues { name: string; title: string; email: string; linkedin: string }
const LINKEDIN = /^https:\/\/([a-z0-9-]+\.)?linkedin\.com\//i;
/** Städar en inmatad rad: blanksteg bort, e-post i gemener och https:// framför en LinkedIn-adress som klistrats in utan. */
export function normalizeContactLine(v: ContactLineValues): ContactLineValues {
  const linkedin = v.linkedin.trim();
  return { name: v.name.trim(), title: v.title.trim(), email: v.email.trim().toLowerCase(), linkedin: linkedin && !/^https?:\/\//i.test(linkedin) ? `https://${linkedin}` : linkedin.replace(/^http:\/\//i, 'https://') };
}
/** Felmeddelande för en rad, eller null när den kan sparas. En extra kontakt måste ha namn eller e-post. */
export function contactLineError(v: ContactLineValues, opts: { requireIdentity?: boolean } = {}): string | null {
  if (v.email && !EMAIL.test(v.email)) return 'E-postadressen ser inte rätt ut.';
  if (v.linkedin && !LINKEDIN.test(v.linkedin)) return 'LinkedIn-adressen ska börja med linkedin.com.';
  if (opts.requireIdentity && !v.name && !v.email) return 'Ange namn eller e-post, eller ta bort kontakten.';
  return null;
}
