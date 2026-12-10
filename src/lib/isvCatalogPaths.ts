/**
 * Tilläggskatalogens adresser. Katalogen bor på /tillagg/ och varje systemvy har en egen ren adress
 * (/tillagg/business-central/ osv.) i stället för ?produkt=. Fristående modul utan katalogdata, så att
 * menyn kan använda den.
 */
export const ISV_CATALOG_PATH = "/tillagg/";

export interface IsvCatalogScope {
  slug: string;
  /** Produkterna vyn avgränsas till (samma namn som i katalogen). */
  products: string[];
  /** Namn i rubriken, med hårda mellanslag. */
  name: string;
  /** Text på systemfliken. */
  tab: string;
  title: string;
  description: string;
}

export const ISV_CATALOG_SCOPES: IsvCatalogScope[] = [
  {
    slug: "business-central",
    products: ["Business Central"],
    name: "Business\u00A0Central",
    tab: "Business\u00A0Central",
    title: "Tillägg för Business Central: appar och ISV-lösningar",
    description: "Tilläggslösningar för Business Central: fakturahantering, lager, e-handel, rapportering och branschlösningar. Sök på produkt, leverantör eller behov.",
  },
  {
    slug: "finance-supply-chain",
    products: ["Finance & Supply Chain Management"],
    name: "Finance & Supply\u00A0Chain",
    tab: "Finance & Supply\u00A0Chain",
    title: "Tillägg för Finance & Supply Chain: ISV-lösningar",
    description: "Tilläggslösningar för Dynamics 365 Finance & Supply Chain Management: ekonomi, lager, planering, integration och branschlösningar. Sök på produkt, leverantör eller behov.",
  },
  {
    slug: "crm",
    products: ["Sales", "Customer Insights (Marketing)", "Customer Service", "Field Service", "Contact Center"],
    name: "CRM",
    tab: "CRM och kundmöte",
    title: "Tillägg för Dynamics 365 CRM: Sales, Service och Marketing",
    description: "Tilläggslösningar för Dynamics 365 Sales, Customer Insights, Customer Service, Field Service och Contact Center. Sök på produkt, leverantör eller behov.",
  },
];

export const isvCatalogScope = (slug?: string | null) => ISV_CATALOG_SCOPES.find((s) => s.slug === slug);

const key = (list: string[]) => [...new Set(list.map((p) => p.trim().toLowerCase()).filter(Boolean))].sort().join("|");

/** Systemvyn som motsvarar exakt de här produkterna, om det finns en. */
export const scopeForProducts = (products: string[]) => {
  const k = key(products);
  return k ? ISV_CATALOG_SCOPES.find((s) => key(s.products) === k) : undefined;
};

/** Adress till katalogen för de här produkterna: systemvyns adress när det finns en, annars ?produkt=. */
export const isvCatalogPath = (products: string[] = []) => {
  const scope = scopeForProducts(products);
  if (scope) return `${ISV_CATALOG_PATH}${scope.slug}/`;
  return products.length ? `${ISV_CATALOG_PATH}?produkt=${encodeURIComponent(products.join(","))}` : ISV_CATALOG_PATH;
};

/** Äldre adresser med ?produkt=: flyttar systemet till adressen och behåller övriga val. Null när inget ska flyttas. */
export const isvCatalogTarget = (search: string): string | null => {
  const params = new URLSearchParams(search);
  const scope = scopeForProducts(params.getAll("produkt").flatMap((p) => p.split(",")));
  if (!scope) return null;
  params.delete("produkt");
  const rest = params.toString();
  return `${ISV_CATALOG_PATH}${scope.slug}/${rest ? `?${rest}` : ""}`;
};
