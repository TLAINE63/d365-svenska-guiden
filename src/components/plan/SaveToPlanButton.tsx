import { Bookmark, BookmarkCheck } from "lucide-react";
import { toast } from "sonner";
import { itemId } from "@/lib/plan2027/model";
import { removePlanItem, savePlanItem, usePlan2027 } from "@/lib/plan2027/store";

interface Props {
  kind: "ms_app" | "isv";
  /** Katalogens eget id: produktnyckel eller ISV-produktens id. */
  refId: string;
  label: string;
  url: string;
  /** "button" = knapp med text, "icon" = liten ikonknapp för kort, "onDark" = textknapp på mörk yta. */
  variant?: "button" | "icon" | "onDark";
  className?: string;
}

/**
 * Spara i Min plan: ett klick, utan konto, företagsuppgifter, initiativ eller kontaktbegäran.
 * Sparar bara i webbläsaren som ett osorterat alternativ. Skickar ingen mätning och inga uppgifter.
 */
export default function SaveToPlanButton({ kind, refId, label, url, variant = "button", className = "" }: Props) {
  const plan = usePlan2027();
  const unsorted = itemId(kind, refId, null);
  const here = plan.items.some((i) => i.id === unsorted);
  const elsewhere = !here && plan.items.some((i) => i.kind === kind && i.ref === refId);
  const saved = here || elsewhere;
  const open = { label: "Öppna Min plan", onClick: () => { window.location.href = "/underlag/?vy=sparat"; } };
  const click = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (here) { removePlanItem(unsorted); toast("Borttagen ur Min plan."); return; }
    if (elsewhere) { toast("Finns redan i Min plan.", { description: "Den ligger i ett av era initiativ.", action: open }); return; }
    savePlanItem({ kind, ref: refId, label, url });
    toast("Sparad i Min plan.", { description: "Sparas i den här webbläsaren. Ingen kontaktas.", action: open });
  };
  const Icon = saved ? BookmarkCheck : Bookmark;
  const text = saved ? "Sparad i Min plan" : "Spara i Min plan";
  if (variant === "icon") {
    return (
      <button type="button" onClick={click} aria-pressed={saved} aria-label={`${text}: ${label}`} title={text}
        className={`relative z-10 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${saved ? "border-accent text-accent" : "border-border text-muted-foreground hover:text-foreground"} ${className}`}>
        <Icon className="h-4 w-4" aria-hidden="true" />
      </button>
    );
  }
  const tone = variant === "onDark"
    ? "border-white/30 text-white hover:bg-white/10"
    : saved ? "border-accent bg-[hsl(var(--accent-light))] text-accent" : "border-border text-foreground hover:border-foreground/40";
  return (
    <button type="button" onClick={click} aria-pressed={saved}
      className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-md border px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${tone} ${className}`}>
      <Icon className="h-4 w-4" aria-hidden="true" />{text}
    </button>
  );
}
