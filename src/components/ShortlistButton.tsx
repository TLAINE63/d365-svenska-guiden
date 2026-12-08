import { Bookmark, BookmarkCheck } from "lucide-react";
import { useShortlist, type ShortlistEntry } from "@/contexts/ShortlistContext";
import { trackPartnerCardEvent, type PartnerCardType } from "@/utils/trackPartnerEvent";

interface Props {
  entry: ShortlistEntry;
  className?: string;
  /** "full" = knapp i full bredd, "compact" = liten knapp i rad */
  variant?: "full" | "compact";
  /** Korttyp för händelseloggning. */
  cardType?: PartnerCardType;
  /** Valt produktområde när händelsen inträffade. */
  productArea?: string | null;
}

/**
 * "Lägg till i kortlista" – beslutsstödjande CTA i aktiv utvärderingsfas.
 * Kortlistan (jämförelse och förfrågan) rymmer högst tre partners. Är den full sparas partnern ändå i Min plan.
 */
const ShortlistButton = ({ entry, className = "", variant = "full", cardType, productArea }: Props) => {
  const { isSaved, isShortlisted, toggle } = useShortlist();
  const saved = isSaved(entry.slug);

  const base =
    variant === "full"
      ? "w-full px-3 py-2 text-xs"
      : "flex-1 px-2 py-1.5 text-xs";

  return (
    <button
      type="button"
      aria-pressed={saved}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggle(entry);
        if (!saved) {
          trackPartnerCardEvent(
            "spara_shortlist",
            { slug: entry.slug },
            cardType ?? (entry.verified ? "verifierad" : "basic"),
            productArea,
          );
        }
      }}
      className={`flex items-center justify-center gap-1.5 rounded-md font-semibold border transition-all ${base} ${
        saved
          ? "bg-[hsl(var(--accent-light))] text-accent border-accent"
          : "bg-transparent text-muted-foreground border-border hover:text-foreground hover:border-foreground/30"
      } ${className}`}
    >
      {saved ? <BookmarkCheck className="h-3.5 w-3.5" /> : <Bookmark className="h-3.5 w-3.5" />}
      {saved ? (isShortlisted(entry.slug) ? "Sparad i kortlista" : "Sparad i Min plan") : "Lägg till i kortlista"}
    </button>
  );
};

export default ShortlistButton;
