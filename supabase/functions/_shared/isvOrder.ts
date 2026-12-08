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
