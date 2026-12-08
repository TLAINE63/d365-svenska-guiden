import { Package } from "lucide-react";
import { useIsvSolutions, useIsvVendors } from "@/hooks/useIsvSolutions";
import IsvSolutionCard from "@/components/isv/IsvSolutionCard";
import type { IsvSolution } from "@/data/bcIsvSolutions";
import type { TabKey } from "@/components/partner/types";

/** Vilken produktflik en ISV-produkt hör till, utifrån produkterna den är byggd för. */
export const isvMatchesTab = (products: string[] | undefined, tab: TabKey): boolean => {
  const list = products?.length ? products : ["Business Central"];
  return list.some((p) => {
    const v = p.toLowerCase();
    if (v.includes("business central")) return tab === "bc";
    if (v.includes("finance") || v.includes("supply chain") || v.includes("f&o") || v.includes("f&scm")) return tab === "fsc";
    return tab === "crm";
  });
};

export const resoldProductsFor = (solutions: IsvSolution[], partnerSlug: string, tab: TabKey) =>
  solutions.filter((s) => (s.partnerSlugs || []).includes(partnerSlug) && isvMatchesTab(s.products, tab));

/** ISV-produkter där leverantören själv angett partnern som återförsäljare. */
/** ownSolutionText: partnerns egna branschlösningar som redan visas på sidan; produkter som nämns där upprepas inte här. */
export default function PartnerResoldIsvProducts({ partnerSlug, partnerName, tab, ownSolutionText }: { partnerSlug: string; partnerName: string; tab: TabKey; ownSolutionText?: string }) {
  const own = (ownSolutionText || "").toLowerCase();
  const items = resoldProductsFor(useIsvSolutions(), partnerSlug, tab).filter((s) => !own || !own.includes(s.name.trim().toLowerCase()));
  const vendors = useIsvVendors();
  if (!items.length) return null;
  return (
    <section>
      <h2 className="text-xl sm:text-2xl font-bold text-foreground mb-2 flex items-center gap-2">
        <Package className="w-5 h-5 text-primary" />
        Tilläggslösningar som {partnerName} säljer
      </h2>
      <p className="text-sm text-muted-foreground mb-4">{partnerName} är registrerad produktpartner för dessa tilläggslösningar. Uppgiften kommer från respektive produktutvecklare och gäller tilläggsprodukten.</p>
      <ul className="grid sm:grid-cols-2 gap-4">
        {items.map((s) => <li key={s.id}><IsvSolutionCard solution={s} variant="compact" vendor={s.vendorSlug ? vendors[s.vendorSlug] : undefined} /></li>)}
      </ul>
    </section>
  );
}
