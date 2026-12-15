type ContactInput = { company_name: string; contact_name: string; email: string | null; phone?: string | null; audience: string };
const normalized = (name: string) => name.trim().toLowerCase();
async function all(db: any, table: string, columns: string, order: string) {
  const rows: any[] = [];
  for (let offset = 0; ; ) {
    const result = await db.from(table).select(columns).order(order).range(offset, offset + 999);
    if (result.error) throw new Error('Företagsregistret kunde inte läsas.');
    if (!result.data?.length) return rows;
    rows.push(...result.data);
    offset += result.data.length;
  }
}

/** Resolve the master company before saving; never change subscriptions or public profiles. */
export async function saveWrappedContact(db: any, contact: ContactInput, id?: string) {
  const [registered, partners, vendors] = await Promise.all([
    all(db, 'register_companies', 'id,name,partner_slug,vendor_slug', 'id'),
    all(db, 'partners', 'slug,name', 'slug'),
    all(db, 'isv_vendors', 'slug,name', 'slug'),
  ]);
  const partnerNames = new Map(partners.map(p => [p.slug, p.name]));
  const vendorNames = new Map(vendors.map(v => [v.slug, v.name]));
  // Match the name Huvudregistret displays, retaining the stored name as an alias.
  const companies = registered.map(c => ({ ...c, storedName: c.name, name: partnerNames.get(c.partner_slug) || vendorNames.get(c.vendor_slug) || c.name }));
  const matchesName = (c: any) => [c.name, c.storedName].some(name => normalized(name) === normalized(contact.company_name));
  let company: any = null;
  if (id) {
    const current = await db.from('wrapped_report_contacts').select('company_id,company_name').eq('id', id).single();
    if (current.error || !current.data) throw new Error('Kontakten hittades inte.');
    const linked = companies.find(c => c.id === current.data.company_id);
    if (linked && (normalized(current.data.company_name) === normalized(contact.company_name) || matchesName(linked))) {
      company = linked;
    }
  }
  if (!company) {
    const matches = companies.filter(matchesName);
    if (matches.length > 1) throw new Error('Flera företag har samma namn. Lägg till eller flytta kontakten i Huvudregistret för att välja rätt företag.');
    company = matches[0];
    if (!company) {
      const created = await db.from('register_companies').insert({ name: contact.company_name, is_partner: contact.audience === 'partner', is_isv: contact.audience === 'isv' }).select('id,name,partner_slug,vendor_slug').single();
      if (created.error || !created.data) throw new Error('Företaget kunde inte sparas i Huvudregistret.');
      company = created.data;
    }
  }
  const fields = { ...contact, company_name: company.name, company_id: company.id, partner_slug: company.partner_slug, vendor_slug: company.vendor_slug, updated_at: new Date().toISOString() };
  const query = id ? db.from('wrapped_report_contacts').update(fields).eq('id', id) : db.from('wrapped_report_contacts').insert(fields);
  const { data, error } = await query.select('id').single();
  if (error) throw new Error(error.code === '23505' ? 'Adressen finns redan i kontaktlistan.' : 'Kontakten kunde inte sparas.');
  return { ok: true, id: data.id };
}