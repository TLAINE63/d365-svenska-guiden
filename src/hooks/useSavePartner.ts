import { usePartnerCompare } from "@/contexts/PartnerCompareContext";
import { useShortlist } from "@/contexts/ShortlistContext";

/**
 * Kortens spara-knapp: partnern läggs både i det flytande valet (jämför/kontakta)
 * och i kortlistan i Min plan, så att /kortlista/ och siffran vid Min plan visar samma sak.
 * Krysset i det flytande fältet tar bara bort partnern därifrån; den ligger kvar i Min plan.
 */
export function useSavePartner(slug: string | null | undefined, name: string) {
  const compare = usePartnerCompare();
  const kortlista = useShortlist();
  const inCompare = slug ? compare.isSelected(slug) : false;
  const inPlan = slug ? kortlista.isSaved(slug) : false;
  const saved = inCompare || inPlan;
  /** Sparad i Min plan men utanför kortlistans tre platser. */
  const planOnly = Boolean(slug) && inPlan && !kortlista.isShortlisted(slug as string);

  const toggle = (url: string, verified: boolean) => {
    if (!slug) return;
    if (saved) {
      if (inCompare) compare.remove(slug);
      if (inPlan) kortlista.remove(slug);
      return;
    }
    compare.toggle({ slug, name });
    kortlista.toggle({ slug, name, url, verified });
  };

  return { saved, planOnly, toggle };
}
