import { createContext, useCallback, useContext, useMemo, ReactNode } from "react";
import { trackFunnelEvent } from "@/utils/trackFunnelEvent";
import { trackPartnerEvent } from "@/utils/trackPartnerEvent";
import { trackUnderlagEvent } from "@/utils/trackUnderlagEvent";
import { toast } from "sonner";
import { signalBuyerActivity } from "@/lib/buyerEvents";
import { getPlan2027, removePlanRef, savePlanItem, usePlan2027 } from "@/lib/plan2027/store";
import { KORTLISTA_MAX, isSaved as isSavedIn, shortlistedPartners } from "@/lib/plan2027/model";

export type ShortlistEntry = {
  slug: string;
  name: string;
  /** Full profile path, e.g. /partner/xxx/ eller /basic/xxx/ */
  url: string;
  /** true = verifierad partner, false = övrig partner */
  verified?: boolean;
  addedAt?: number;
};

interface ShortlistContextValue {
  /** Kortlistan: de partners (högst tre) som används för jämförelse och förfrågan. */
  items: ShortlistEntry[];
  /** Sant när partnern är sparad i Min plan, i kortlistan eller som sparat alternativ. */
  isSaved: (slug: string) => boolean;
  /** Sant när partnern ligger i kortlistan. */
  isShortlisted: (slug: string) => boolean;
  toggle: (entry: ShortlistEntry) => void;
  remove: (slug: string) => void;
  clear: () => void;
  count: number;
}

/** Kortlistan rymmer högst tre partners (jämförelse och förfrågan). Fler partners kan sparas i Min plan. */
export const SHORTLIST_MAX = KORTLISTA_MAX;

const fallback: ShortlistContextValue = { items: [], isSaved: () => false, isShortlisted: () => false, toggle: () => {}, remove: () => {}, clear: () => {}, count: 0 };

const ShortlistContext = createContext<ShortlistContextValue | null>(null);

/**
 * Sparade partners ligger i Min plan (plan2027). Den här kontexten är kortlistans vy av samma uppgifter,
 * så att jämförelse och förfrågan fungerar som tidigare utan en egen kopia.
 */
export const ShortlistProvider = ({ children }: { children: ReactNode }) => {
  const plan = usePlan2027();
  const items = useMemo<ShortlistEntry[]>(
    () => shortlistedPartners(plan).map((p) => ({ slug: p.ref, name: p.label, url: p.url, verified: Boolean(p.verified), addedAt: Date.parse(p.addedAt) || undefined })),
    [plan],
  );

  const toggle = useCallback((entry: ShortlistEntry) => {
    const current = getPlan2027();
    const exists = isSavedIn(current, "partner", entry.slug);
    const size = shortlistedPartners(current).length;
    if (exists) {
      removePlanRef("partner", entry.slug);
    } else {
      const room = size < SHORTLIST_MAX;
      savePlanItem({ kind: "partner", ref: entry.slug, label: entry.name, url: entry.url, verified: entry.verified, shortlisted: room });
      if (!room) {
        toast("Partnern är sparad i Min plan.", {
          description: "Kortlistan för jämförelse och förfrågan rymmer tre partners. Ni väljer vilka tre i Min plan.",
          action: { label: "Öppna Min plan", onClick: () => { window.location.href = "/underlag/?vy=sparat"; } },
        });
      }
    }
    trackFunnelEvent({
      event_type: "cta_click",
      event_name: exists ? "partner_removed_from_shortlist" : "partner_added_to_shortlist",
      metadata: { partner: entry.slug, size: exists ? Math.max(0, size - 1) : Math.min(SHORTLIST_MAX, size + 1), verified: entry.verified ?? false },
    });
    if (!exists) {
      // Köpresan F.6: kortlistan räknas som skapad när den första partnern sparas.
      if (size === 0) signalBuyerActivity("shortlist_created", "kortlista");
      trackUnderlagEvent("partner_saved", { partner: entry.slug });
      trackPartnerEvent({ event: "partner_saved", partnerSlug: entry.slug, metadata: { verified: entry.verified ?? false, size: Math.min(SHORTLIST_MAX, size + 1) } });
    }
  }, []);

  const remove = useCallback((slug: string) => removePlanRef("partner", slug), []);
  const clear = useCallback(() => { for (const p of shortlistedPartners(getPlan2027())) removePlanRef("partner", p.ref); }, []);

  const value = useMemo<ShortlistContextValue>(
    () => ({
      items,
      isSaved: (slug: string) => isSavedIn(plan, "partner", slug),
      isShortlisted: (slug: string) => items.some((e) => e.slug === slug),
      toggle,
      remove,
      clear,
      count: items.length,
    }),
    [items, plan, toggle, remove, clear],
  );

  return <ShortlistContext.Provider value={value}>{children}</ShortlistContext.Provider>;
};

/** Fungerar även utan provider (SSR/prerender) – returnerar då en tom shortlist. */
export const useShortlist = (): ShortlistContextValue =>
  useContext(ShortlistContext) ?? fallback;
