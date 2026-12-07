import { contactInitials } from "@/lib/partnerContacts";
import { cn } from "@/lib/utils";

interface Props {
  name?: string | null;
  photo?: string | null;
  /** Storlek och form, t.ex. "h-20 w-20 rounded-lg". */
  className?: string;
  eager?: boolean;
}

/** Kontaktpersonens foto, eller en ruta med initialer när foto saknas, så bildrutan aldrig är tom. */
export default function ContactPortrait({ name, photo, className, eager }: Props) {
  const label = name?.trim() || "";
  if (photo?.trim()) {
    return (
      <img
        src={photo.trim()}
        alt={label ? `Foto av ${label}` : "Partnerns kontaktperson"}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        className={cn("h-12 w-12 shrink-0 rounded-lg border border-border object-cover", className)}
      />
    );
  }
  if (!label) return null;
  return (
    <span
      aria-hidden="true"
      data-contact-avatar
      className={cn(
        "flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-accent/40 bg-gradient-to-br from-accent/25 to-accent/5 font-semibold tracking-wide text-accent",
        className,
      )}
    >
      {contactInitials(label)}
    </span>
  );
}
