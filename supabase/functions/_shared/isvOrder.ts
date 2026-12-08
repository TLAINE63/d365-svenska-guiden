import { COMMERCIAL_PRINCIPLES_TEXT } from './partnerOrder.ts';
export const ISV_ORDER_VERSION = '2026-12-08';
/** Beställning före detta datum: visningen kan starta direkt efter godkännande och första avtalsåret löper året ut (Thomas 2026-12-08). */
export const ISV_FIRST_YEAR_START = '2027-01-01';
export const ISV_FIRST_YEAR_END = '2027-12-31';
export const ISV_ORDER_FEES = { base: 5000, introFirstYear: 3500, extraApp: 500, includedApps: 3, licenseRate: 0.05, consultRate: 0.025 };
/** Introduktionspriset gäller de första 20 nya ISV-leverantörerna; d365.se bekräftar platsen vid granskning av beställningen. */
export const ISV_INTRO_SEATS = 20;
export const ISV_MAX_EXTRA_APPS = 20;
export type IsvOrderSelection = { kind: 'isv'; extra_apps: number; mediation: boolean; start_date: string };
export const ISV_SUBSCRIPTION_TERMS = 'ISV Presence omfattar verifieringsprocessen (grundkontroll), logotyp, webblänk och kontaktuppgifter för verifierad leverantör och app, upp till tre aktiva demofilmer från YouTube per app som visas under Produktdemonstrationer i d365.se INSIDE, märkena Verifierad ISV och Verifierad tilläggslösning med datum när respektive verifiering är godkänd samt möjlighet till visning på businesscentral.se för BC-appar. Verifierad status kan inte köpas eller garanteras och beslutas manuellt av d365.se-redaktionen. Pris: 5 000 kr per år och ISV inklusive tre appar, 500 kr per år för varje app utöver de tre. Introduktionspris 2027: 3 500 kr för första året inklusive tre appar för de första 20 nya ISV-leverantörerna; från år två gäller ordinarie pris om inget annat avtalas. Vid beställning före 2027-01-01 kan visningen starta direkt efter godkännande utan extra kostnad, och det första avtalsåret löper då till och med 2027-12-31. Avgiften faktureras årsvis i förskott. Produktion av INSIDE-film offereras separat. Betalning påverkar aldrig ordningen i katalogen.\n\n' + COMMERCIAL_PRINCIPLES_TEXT;
/** Finder's fee för ISV är pausad tills vidare (beslut 2026-11-17) och erbjuds inte i beställningsflödet. Texten behålls för historiska beställningars villkorsunderlag. */
export const ISV_MEDIATION_TERMS = 'Affärsförmedlingsavtal för ISV, frivilligt och separat från ISV Presence. ISV:n bedömer varje affärsmöjlighet och accepterar villkoren före introduktion. Ersättning utgår först när en överenskommen affär genomförs: 5% av ISV:ns nettointäkter från produktlicenser eller abonnemang under affärens första 12 månader, samt 2,5% av nettointäkterna från ett separat förmedlat implementations- eller konsultuppdrag. Ersättning gäller endast nya, registrerade och godkända affärsmöjligheter och beräknas på betalade intäkter exklusive moms, rabatter, återbetalningar och vidarefakturerade tredjepartskostnader. Ersättningen gäller endast direktförsäljning mellan ISV:n och slutkunden. Säljs produkten via en återförsäljande Dynamics 365-partner som får partnermarginal eller provision från ISV:n utgår ingen ersättning för affärsförmedling från ISV:n till d365.se. Samma intäkt provisionsbeläggs aldrig dubbelt, och ersättningen gäller normalt första affären, inte förnyelser eller tilläggsbeställningar. Ingen ersättning uppstår av enbart ett formulär, ett klick eller en obesvarad förfrågan.';
/** Pris för första året (introduktionspris). */
export function isvOrderPrice(s: IsvOrderSelection): number { return ISV_ORDER_FEES.introFirstYear + Math.max(0, Math.floor(s.extra_apps)) * ISV_ORDER_FEES.extraApp; }
/** Ordinarie årspris från år två. */
export function isvOrderRegularPrice(s: IsvOrderSelection): number { return ISV_ORDER_FEES.base + Math.max(0, Math.floor(s.extra_apps)) * ISV_ORDER_FEES.extraApp; }
export function isvOrderValidation(s: IsvOrderSelection, accept: boolean, authority: boolean, mediationAccept: boolean): string | null {
 if (s.kind !== 'isv' || !Number.isInteger(s.extra_apps) || s.extra_apps < 0 || s.extra_apps > ISV_MAX_EXTRA_APPS) return `Ange 0 till ${ISV_MAX_EXTRA_APPS} extra appar.`;
 if (typeof s.mediation !== 'boolean') return 'Välj om förmedlingsavtalet ska ingå.';
 if (!/^\d{4}-\d{2}-\d{2}$/.test(s.start_date) || Number.isNaN(Date.parse(s.start_date)) || new Date(s.start_date).toISOString().slice(0,10) !== s.start_date || s.start_date < new Date().toISOString().slice(0,10)) return 'Välj ett giltigt startdatum från dagens datum.';
 if (!accept || !authority) return 'Acceptera villkoren och bekräfta din behörighet att beställa.';
 if (s.mediation && !mediationAccept) return 'Acceptera förmedlingsvillkoren separat.';
 return null;
}
export function isvOrderSnapshot(s: IsvOrderSelection) { return { version: ISV_ORDER_VERSION, subscription: ISV_SUBSCRIPTION_TERMS, mediation: s.mediation ? ISV_MEDIATION_TERMS : null, selection: s, price_ex_vat: isvOrderPrice(s), regular_price_ex_vat: isvOrderRegularPrice(s) }; }

/** Första avtalsåret: start före 2027 löper till och med 2027-12-31 (december ingår utan kostnad), annars tolv månader. */
export function isvFirstYearPeriod(start: string): { start: string; end: string } {
 if (start < ISV_FIRST_YEAR_START) return { start, end: ISV_FIRST_YEAR_END };
 const d = new Date(`${start}T00:00:00Z`);
 d.setUTCFullYear(d.getUTCFullYear() + 1); d.setUTCDate(d.getUTCDate() - 1);
 return { start, end: d.toISOString().slice(0, 10) };
}
const isvKr = (n: number) => `${String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00A0')}\u00A0kr`;
export interface IsvOrderConfirmation { company: string; orderId: string; offer: string; included: string; registered: string; extra: string; total: string; regular: string; period: string; invoicing: string; steps: string[]; note: string }
/**
 * Orderbekräftelsens fasta innehåll. Företags- och produktnamn kommer bara ur registret (via erbjudandelänken),
 * aldrig ur det beställaren skrivit, så bekräftelsen kan inte bära godtycklig text till en godtycklig adress.
 */
export function isvOrderConfirmation(input: { orderId: string; vendorName?: string | null; productNames?: string[]; selection: IsvOrderSelection }): IsvOrderConfirmation {
 const s = input.selection; const extra = Math.max(0, Math.floor(s.extra_apps)); const period = isvFirstYearPeriod(s.start_date);
 const names = (input.productNames ?? []).filter(Boolean);
 return {
  company: input.vendorName?.trim() || 'Enligt er beställning',
  orderId: input.orderId,
  offer: 'ISV Presence 2027, introduktionspris första avtalsåret',
  included: `${ISV_ORDER_FEES.includedApps} produktprofiler ingår. Vilka produkter som ska presenteras stämmer vi av med er vid aktiveringen.`,
  registered: names.length ? `${names.slice(0, 12).join(', ')}${names.length > 12 ? ` och ${names.length - 12} till` : ''}` : '',
  extra: extra ? `${extra} extra ${extra === 1 ? 'produkt' : 'produkter'}, ${isvKr(ISV_ORDER_FEES.extraApp)} per produkt och år` : 'Inga extra produkter',
  total: `${isvKr(isvOrderPrice(s))} exklusive moms för första avtalsåret`,
  regular: `${isvKr(isvOrderRegularPrice(s))} exklusive moms per år från år två, om inget annat avtalas`,
  period: `${period.start} till ${period.end}. Avtalet förlängs därefter årsvis enligt villkoren.`,
  invoicing: 'Avgiften faktureras årsvis i förskott till den fakturaadress ni angav i beställningen. Ingen faktura skickas innan beställningen är kontrollerad.',
  steps: [
   'Vi kontrollerar företag, kontaktuppgifter och beställning.',
   'När kontrollen är klar aktiveras ISV Presence och de produktprofiler som ingår.',
   'Ni får besked och kompletterar bilder, produktfakta och kundcase.',
   'Den fördjupade presentationen publiceras på d365.se.',
  ],
  note: 'Verifiering beslutas av d365.se-redaktionen och följer inte automatiskt av beställning eller betalning.',
 };
}
