/**
 * Huvudregistret för partnerföretag och kontakter: rena regler som delas av
 * funktionen manage-register och Redaktionens vy. Inga importer, så modulen
 * kan läsas både på servern och i webbläsaren.
 */
export const SALES_STATUSES = [
  { id: 'ej_kontaktad', label: 'Ej kontaktad' },
  { id: 'kontaktad', label: 'Kontaktad' },
  { id: 'dialog', label: 'Dialog pågår' },
  { id: 'offert', label: 'Offert skickad' },
  { id: 'kund', label: 'Kund' },
  { id: 'avbojt', label: 'Avböjt' },
  { id: 'vilande', label: 'Vilande' },
] as const;
export type SalesStatus = typeof SALES_STATUSES[number]['id'];
export const SALES_STATUS_IDS = SALES_STATUSES.map((s) => s.id) as [SalesStatus, ...SalesStatus[]];
export const salesStatusLabel = (id: string | null | undefined) => SALES_STATUSES.find((s) => s.id === id)?.label ?? 'Ej kontaktad';

export const REGISTER_LISTS = [
  { id: 'partner_newsletter', label: 'Partnerbrev', needs: 'partner' },
  { id: 'isv_newsletter', label: 'ISV-brev', needs: 'isv' },
  { id: 'monthly_report', label: 'Månadsrapport', needs: 'partner' },
] as const;
export type RegisterList = typeof REGISTER_LISTS[number]['id'];
export const REGISTER_LIST_IDS = REGISTER_LISTS.map((l) => l.id) as [RegisterList, ...RegisterList[]];

/** aktiv = får utskicket, pausad = avstängd av redaktionen, sparrad = personen har själv tackat nej eller adressen är spärrad, saknas = finns inte på listan. */
export type ListState = 'aktiv' | 'pausad' | 'sparrad' | 'saknas';

export interface SubscriptionRow { status?: string | null; contact_optout?: boolean | null }
/** En persons eget nej och en spärrad adress går alltid före redaktionens val. */
export function subscriptionState(row: SubscriptionRow | null | undefined, suppressed: boolean): ListState {
  if (suppressed || row?.contact_optout || row?.status === 'avregistrerad') return row || suppressed ? 'sparrad' : 'saknas';
  if (!row) return 'saknas';
  return row.status === 'aktiv' ? 'aktiv' : 'pausad';
}
export function reportState(rows: { is_active?: boolean | null }[], suppressed: boolean): ListState {
  if (suppressed) return 'sparrad';
  if (!rows.length) return 'saknas';
  return rows.some((r) => r.is_active) ? 'aktiv' : 'pausad';
}
/** Vad ett klick i registret får göra med en lista. Ett eget nej kan aldrig slås på igen härifrån. */
export function listChange(state: ListState, on: boolean): 'add' | 'activate' | 'pause' | 'none' | 'blocked' {
  if (on) return state === 'sparrad' ? 'blocked' : state === 'saknas' ? 'add' : state === 'pausad' ? 'activate' : 'none';
  return state === 'aktiv' ? 'pause' : 'none';
}

export interface RegisterCompanyRoles { is_partner?: boolean | null; is_isv?: boolean | null; partner_slug?: string | null; vendor_slug?: string | null }
/** En post på sajten gör alltid företaget till den rollen; kryssrutan gäller företag som saknar post. */
export function companyRoles(c: RegisterCompanyRoles) {
  return { partner: Boolean(c.partner_slug || c.is_partner), isv: Boolean(c.vendor_slug || c.is_isv) };
}
/** ISV-brevet används även för prospekt; en publik katalogpost krävs inte. */
export function canReceiveIsvNewsletter(c: RegisterCompanyRoles | null | undefined) {
  return Boolean(c && companyRoles(c).isv);
}
export type RoleFilter = 'all' | 'partner' | 'isv' | 'other';
export function matchesRole(c: RegisterCompanyRoles, role: RoleFilter) {
  const r = companyRoles(c);
  return role === 'all' || (role === 'partner' && r.partner) || (role === 'isv' && r.isv) || (role === 'other' && !r.partner && !r.isv);
}
/** Säljstatusfiltret träffar den roll som filtret gäller, annars någon av företagets roller. */
export function matchesSalesStatus(c: RegisterCompanyRoles & { partner_sales_status?: string | null; isv_sales_status?: string | null }, status: string, role: RoleFilter) {
  if (status === 'all') return true;
  const r = companyRoles(c);
  const partner = r.partner && c.partner_sales_status === status, isv = r.isv && c.isv_sales_status === status;
  return role === 'partner' ? partner : role === 'isv' ? isv : partner || isv;
}
/** Unika e-postadresser i den ordning de står, utan tomma. */
export function uniqueEmails(contacts: { email?: string | null }[]) {
  return [...new Set(contacts.map((c) => (c.email || '').trim().toLowerCase()).filter(Boolean))];
}
