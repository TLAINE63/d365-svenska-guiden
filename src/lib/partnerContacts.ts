/**
 * Kontaktpersoner på partnerprofiler: en huvudkontakt för hela partnern och en kontakt per
 * produktområde. Bara registrerade uppgifter används; saknas foto visas initialer.
 */
export interface PartnerContact {
  name: string;
  email: string;
  phone: string;
  photo: string;
}

interface ProductContactFields {
  contactName?: string | null;
  contactEmail?: string | null;
  contactPhone?: string | null;
  contactPhotoUrl?: string | null;
}

interface ContactSource {
  contactPerson?: string | null;
  contact_photo_url?: string | null;
  email?: string | null;
  phone?: string | null;
  product_filters?: unknown;
}

const clean = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const norm = (v: string) => v.toLowerCase().replace(/\s+/g, " ").trim();

export const samePerson = (a?: string | null, b?: string | null) => Boolean(a && b && norm(a) === norm(b));

export function contactInitials(name: string): string {
  return name.trim().split(/\s+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
}

function filters(partner: ContactSource): Record<string, ProductContactFields | undefined> {
  const pf = partner.product_filters;
  return pf && typeof pf === "object" ? (pf as Record<string, ProductContactFields | undefined>) : {};
}

/** Produktnycklar i product_filters för en produktetikett, t.ex. "Business Central". */
export function productKeysFromLabel(label?: string | null): string[] {
  const value = (label || "").toLowerCase();
  if (value.includes("business central")) return ["bc"];
  if (/finance|supply/.test(value)) return ["fsc"];
  if (/crm|customer engagement/.test(value)) return ["sales", "service", "crm"];
  if (/sales|marketing|insights/.test(value)) return ["sales", "crm"];
  if (/service|contact center|field/.test(value)) return ["service", "crm"];
  return [];
}

/** Första registrerade kontakten bland de angivna produktnycklarna. */
export function productContact(partner: ContactSource, keys: string[]): PartnerContact | null {
  const pf = filters(partner);
  for (const key of keys) {
    const c = pf[key];
    const name = clean(c?.contactName), email = clean(c?.contactEmail), phone = clean(c?.contactPhone);
    if (name || email || phone) return { name, email, phone, photo: clean(c?.contactPhotoUrl) };
  }
  return null;
}

/**
 * Partnerns huvudkontakt. Foto, e-post och telefon som saknas på huvudkontakten hämtas från
 * en produktkontakt med samma namn, eftersom det är samma person. Saknas huvudkontakt helt
 * används första registrerade produktkontakten.
 */
export function mainContact(partner: ContactSource): PartnerContact | null {
  const name = clean(partner.contactPerson);
  const productContacts = Object.values(filters(partner)).filter(Boolean) as ProductContactFields[];
  if (!name) {
    const first = productContact(partner, Object.keys(filters(partner)));
    const email = clean(partner.email), phone = clean(partner.phone);
    if (first?.name) return first;
    return email || phone ? { name: "", email, phone, photo: clean(partner.contact_photo_url) } : first;
  }
  const twins = productContacts.filter((c) => samePerson(c.contactName, name));
  const pick = (own: unknown, field: keyof ProductContactFields) =>
    clean(own) || clean(twins.find((c) => clean(c[field]))?.[field]);
  return {
    name,
    email: pick(partner.email, "contactEmail"),
    phone: pick(partner.phone, "contactPhone"),
    photo: pick(partner.contact_photo_url, "contactPhotoUrl"),
  };
}
