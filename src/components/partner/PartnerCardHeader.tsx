import { hasDatedVerification } from "@/lib/publicationLevel";
import type { MouseEventHandler, ReactNode } from "react";
import { Link } from "react-router-dom";
import { optimizedLogo } from "@/lib/optimizedLogo";
import VerifiedPartnerBadge from "@/components/VerifiedPartnerBadge";
import { PlayCircle } from "lucide-react";
import { episodesForPartner } from "@/data/d365Inside";

interface Props {
  partner: { name: string; slug?: string | null; logo_url?: string | null; logo_dark_bg?: boolean | null; is_featured?: boolean | null; information_status?: string | null; information_verified_at?: string | null };
  to: string;
  verified?: boolean;
  compact?: boolean;
  onClick?: MouseEventHandler<HTMLAnchorElement>;
  className?: string;
  children?: ReactNode;
}

/** One native link covers the name, badge, logo and space between them. */
export default function PartnerCardHeader({ partner, to, verified = true, compact = false, onClick, className = "", children }: Props) {
  return (
    <Link to={to} onClick={onClick} aria-label={`Visa ${partner.name}s partnerprofil`}
      data-partner-card-header
      className={`group/header flex w-full items-start justify-between gap-4 text-foreground transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring ${className}`}>
      <div className="min-w-0 flex-1">
        <h3 className={`${compact ? "text-base" : "text-xl"} break-words font-bold leading-tight group-hover/header:text-primary`}>{partner.name}</h3>
        {verified && hasDatedVerification(partner) && <div className="mt-3"><VerifiedPartnerBadge logoDarkBg={partner.logo_dark_bg} /></div>}
        {partner.slug && episodesForPartner(partner.slug).length > 0 && (
          <div className="mt-2">
            <span data-inside-badge className="inline-flex items-center gap-1 rounded-full border border-border bg-secondary px-2 py-0.5 text-xs font-medium text-secondary-foreground">
              <PlayCircle className="h-3.5 w-3.5 text-accent" aria-hidden="true" /> Videointervju
            </span>
          </div>
        )}
        {children}
      </div>
      <div className={`${compact ? "h-12 w-16" : "h-20 w-24"} flex shrink-0 items-center justify-center rounded-md border border-border p-2 ${partner.logo_dark_bg ? "bg-foreground" : "bg-background"}`} data-partner-logo-tile={partner.logo_dark_bg ? "dark" : "light"}>
        {partner.logo_url ? <img src={optimizedLogo(partner.logo_url)} alt={`${partner.name} logotyp`} loading="lazy" className="max-h-full max-w-full object-contain" /> : <span className="text-xs font-semibold text-inherit">{partner.name.slice(0, 2).toUpperCase()}</span>}
      </div>
    </Link>
  );
}