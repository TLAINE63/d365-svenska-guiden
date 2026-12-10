import { isvLevel } from "@/lib/publicationLevel";

/**
 * Redaktionens ISV-vy: en grupp per leverantör med leverantörens egna produkter.
 * Ren funktion utan React, så samma gruppering kan återanvändas i profileringslänken.
 */
export type IsvRow = Record<string, any>;
export interface IsvVendorGroup {
  key: string;
  /** Saknas när produkterna inte har någon leverantörsprofil i registret. */
  slug?: string;
  name: string;
  vendor: IsvRow | null;
  products: IsvRow[];
}
export type IsvGroupFilter = "all" | "premium" | "basic" | "hidden" | "verified";

const norm = (v: unknown) => String(v ?? "").trim().toLowerCase();
const verified = (r: IsvRow) => r.information_status === "verified" && !!r.last_verified_date;

/** Produkten hör till leverantören via registrerad koppling, annars via exakt leverantörsnamn. */
export function vendorGroups(vendors: IsvRow[], products: IsvRow[]): IsvVendorGroup[] {
  const bySlug = new Map<string, IsvVendorGroup>();
  const byName = new Map<string, IsvVendorGroup>();
  for (const v of vendors) {
    const g: IsvVendorGroup = { key: v.slug, slug: v.slug, name: v.name, vendor: v, products: [] };
    bySlug.set(v.slug, g);
    if (!byName.has(norm(v.name))) byName.set(norm(v.name), g);
  }
  const orphans = new Map<string, IsvVendorGroup>();
  for (const p of products) {
    const g = (p.vendor_slug && bySlug.get(p.vendor_slug)) || byName.get(norm(p.vendor));
    if (g) { g.products.push(p); continue; }
    const name = String(p.vendor ?? "").trim() || "Okänd leverantör";
    const key = `namn:${norm(name)}`;
    const o = orphans.get(key) || { key, name, vendor: null, products: [] };
    o.products.push(p);
    orphans.set(key, o);
  }
  return [...bySlug.values(), ...orphans.values()]
    .map((g) => ({ ...g, products: [...g.products].sort((a, b) => String(a.name).localeCompare(String(b.name), "sv")) }))
    .sort((a, b) => a.name.localeCompare(b.name, "sv"));
}

/** Sökningen träffar leverantörens namn och produkternas namn; nivåfiltret gäller leverantören, annars någon av produkterna. */
export function filterGroups(groups: IsvVendorGroup[], term: string, level: IsvGroupFilter): IsvVendorGroup[] {
  const q = norm(term);
  return groups.filter((g) => {
    if (q && !norm(g.name).includes(q) && !g.products.some((p) => norm(p.name).includes(q))) return false;
    if (level === "all") return true;
    if (level === "verified") return g.vendor ? verified(g.vendor) : g.products.some(verified);
    return g.vendor ? isvLevel(g.vendor, "vendor") === level : g.products.some((p) => isvLevel(p, "product") === level);
  });
}

/** Vad som återstår innan leverantören syns med ISV Presence fullt ut. Bara läsning, ändrar ingen status. */
export function presenceSteps(g: IsvVendorGroup): { id: string; label: string; done: boolean }[] {
  const premium = g.products.filter((p) => p.premium_product);
  return [
    { id: "vendor", label: "Leverantören har nivån ISV Presence (Premium)", done: !!g.vendor && isvLevel(g.vendor, "vendor") === "premium" },
    { id: "products", label: "Minst en produkt är vald som Premiumprodukt", done: premium.length > 0 },
    { id: "vendor_verified", label: "Leverantören är verifierad", done: !!g.vendor && verified(g.vendor) },
    { id: "products_verified", label: "Premiumprodukterna är verifierade", done: premium.length > 0 && premium.every(verified) },
    { id: "logo", label: "Logotyp finns för leverantören eller produkten", done: !!g.vendor?.logo_url || premium.some((p) => !!p.logo_url) },
  ];
}
