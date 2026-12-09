import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Building2, Check, Globe2, Handshake, Images, Play, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import SaveToPlanButton from "@/components/plan/SaveToPlanButton";
import InformationStatusBadge from "@/components/partner/InformationStatusBadge";
import type { IsvSolution } from "@/data/bcIsvSolutions";
import { CE_APP_LABEL, ceApps } from "@/data/bcIsvSolutions";
import { isvProductPath } from "@/lib/isvPresentation";
import { standardIndustriesFor } from "@/lib/isvIndustries";
import { matchVerifiedPartner, type FeaturedPartnerLite } from "@/lib/isvVisibility";
import {
  isvCardLogo,
  isvCardMedia,
  isvCardModelLabels,
  isvCardProducts,
  isvCardTier,
  registeredProductPartners,
  registeredProductPartnersLabel,
  type IsvCardVendor,
} from "@/lib/isvSolutionCard";
import { nowrapBrand } from "@/lib/nowrapBrand";
import { isvBrandCardVars, useIsvBrand } from "@/lib/isvBrand";
import { partnerBrandAccent } from "@/components/partner-brand/brandVars";
import partnerData from "@/data/partnerData.json";

const FEATURED_PARTNERS = (partnerData as FeaturedPartnerLite[]).filter((p) => p.is_featured);
export const ISV_CARD_CTA = "Utforska lösningen";

interface Props {
  solution: IsvSolution;
  /** full: katalog, produktlistor och erbjudanden. compact: bransch-, applikations-, partner- och ISV-profilsidor. */
  variant?: "full" | "compact";
  vendor?: IsvCardVendor;
  /** Öppnar fördjupningen på plats (katalogen). Utan den leder kortet till produktprofilen. */
  onOpen?: () => void;
  /** Exempel i ett personligt erbjudande: visas som med ISV Presence, utan aktiva länkar. */
  example?: { logoUrl?: string | null };
  /** Rubriknivå för produktnamnet, så att sidans rubrikordning hålls. */
  heading?: "h3" | "h4" | "p";
  /** Fyller rutnätscellens höjd (standard). Stäng av när kortet står fritt i en textkolumn. */
  fill?: boolean;
  /** Ersätter sparknappen, t.ex. i en förhandsvisning som inte får skriva till besökarens plan (null döljer den). */
  saveSlot?: ReactNode;
  className?: string;
}

/**
 * Gemensamt produktkort för tilläggslösningar (ISV Produktkort 2027). Produkten är huvudobjektet och
 * produktutvecklaren sekundär avsändare. ISV Presence ger Executive Navy och fylld huvudknapp, annars
 * ljus standard; märkning, logotyp och kontaktvägar följer de befintliga reglerna oberoende av betalning.
 */
export default function IsvSolutionCard({ solution: s, variant = "full", vendor, onOpen, example, heading = "h3", fill = true, saveSlot, className = "" }: Props) {
  const tier = isvCardTier(s, !!example);
  const presence = tier === "presence";
  // Leverantörens färger och bild: bara utseendet, och bara för kort som redan visas med ISV Presence.
  const brand = useIsvBrand(s.vendorSlug, presence);
  const brandProps = brand ? { "data-brand": s.vendorSlug, style: isvBrandCardVars(brand.colors) } : {};
  const stripe = brand && <span aria-hidden className="absolute inset-x-0 top-0 z-10 h-1" style={{ background: partnerBrandAccent() }} />;
  const full = variant === "full";
  const logo = isvCardLogo(s, vendor, FEATURED_PARTNERS, example ? example.logoUrl ?? null : undefined);
  const apps = [...isvCardProducts(s), ...ceApps(s).map((a) => CE_APP_LABEL[a])].filter((v, i, arr) => arr.indexOf(v) === i);
  const shownApps = apps.slice(0, full ? 4 : 2);
  const industries = standardIndustriesFor([...(s.industries || []), ...(s.industryFocus || [])]).map((i) => i.name);
  const partnerCount = registeredProductPartners(s);
  const alsoPartner = matchVerifiedPartner(vendor?.name || s.vendor, s.vendorSlug, FEATURED_PARTNERS);
  const useCases = (s.useCases || []).slice(0, 3);
  const initials = s.vendor.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  const Heading = heading as "h3";
  // Leverantörens egna produktbilder och videodemo: samma regel som produktsidan (kräver ISV Presence).
  const media = isvCardMedia(example ? { ...s, hasPresence: true } : s);
  const mediaChip = "inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-border px-2 py-0.5 text-[11px] font-medium text-foreground";
  const mediaChips = (media.hasVideo || media.imageCount > 0) && (
    <ul className="flex flex-wrap gap-1.5" aria-label="Produktmaterial">
      {media.hasVideo && <li className={mediaChip}><Play className="h-3 w-3 text-accent" aria-hidden="true" />Videodemo</li>}
      {media.imageCount > 0 && <li className={mediaChip}><Images className="h-3 w-3 text-accent" aria-hidden="true" />{media.imageCount} {media.imageCount === 1 ? "produktbild" : "produktbilder"}</li>}
    </ul>
  );
  const label = `${ISV_CARD_CTA}: ${s.name}`;

  const tile = (size: string) => (
    <div data-partner-logo-tile="light" className={`${size} flex shrink-0 items-center justify-center rounded-md border border-border p-1.5 ${logo ? "bg-background" : "bg-muted"}`}>
      {logo
        ? <img src={logo} alt={`${s.vendor} logotyp`} loading="lazy" className="max-h-full max-w-full object-contain" />
        : <span aria-hidden="true" className={`text-sm font-semibold ${presence ? "text-inherit" : "text-foreground"}`}>{initials}</span>}
    </div>
  );

  const ctaInner = <>{ISV_CARD_CTA}<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" /></>;
  const stretch = "after:absolute after:inset-0 after:rounded-lg after:content-['']";
  const cta = (size: "default" | "sm", extra: string): ReactNode => {
    const cls = `h-auto whitespace-normal ${extra}`;
    const v = presence ? "default" : "outline";
    if (example) return <Button asChild variant={v} size={size} className={cls}><span aria-hidden="true">{ctaInner}</span></Button>;
    if (onOpen) return <Button type="button" variant={v} size={size} onClick={onOpen} aria-label={label} className={`${cls} ${stretch}`}>{ctaInner}</Button>;
    return <Button asChild variant={v} size={size} className={`${cls} ${stretch}`}><Link to={isvProductPath(s.id)} aria-label={label}>{ctaInner}</Link></Button>;
  };

  // Spara i Min plan: samma knapp i alla placeringar. Visas inte i exempelvyn, där knappar är inaktiva.
  const save = saveSlot !== undefined ? saveSlot : !example && <SaveToPlanButton variant="icon" kind="isv" refId={s.id} label={s.name} url={isvProductPath(s.id)} />;
  const shell = `isv-solution-card group relative flex ${fill ? "h-full" : ""} flex-col overflow-hidden rounded-lg border border-border bg-background text-left text-foreground transition-transform duration-300 ${example ? "" : "hover:-translate-y-1 focus-within:ring-2 focus-within:ring-ring"} ${className}`;
  const status = <InformationStatusBadge kind="isv" isvProduct className="max-w-full !whitespace-normal text-left" partner={{ information_status: s.informationStatus, information_verified_at: s.lastVerifiedDate }} />;
  const appPills = shownApps.length > 0 && (
    <ul className="flex flex-wrap gap-1.5" aria-label="Fungerar med">
      {shownApps.map((p) => <li key={p} className="whitespace-nowrap rounded border border-border bg-card px-2 py-0.5 text-[11px] font-medium text-foreground">{p}</li>)}
      {apps.length > shownApps.length && <li className="px-1 py-0.5 text-[11px] text-muted-foreground">+{apps.length - shownApps.length}</li>}
    </ul>
  );

  if (!full) {
    return (
      <article data-isv-solution-card="compact" data-tier={tier} {...brandProps} className={`${shell} p-4 ${brand ? "pt-5" : ""}`}>
        {stripe}
        <div className="flex items-start gap-3">
          {tile("h-10 w-10")}
          <div className="min-w-0 flex-1">
            <Heading className="break-words text-base font-bold leading-snug text-foreground" data-heading>{s.name}</Heading>
            <p className="mt-0.5 text-xs text-muted-foreground">av {s.vendor}</p>
          </div>
        </div>
        {s.shortDescription && <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-muted-foreground">{nowrapBrand(s.shortDescription)}</p>}
        <div className="mt-3">{appPills}</div>
        {mediaChips && <div className="mt-2">{mediaChips}</div>}
        {partnerCount > 0 && <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground"><Users className="h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />{registeredProductPartnersLabel(partnerCount)}</p>}
        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-2 pt-4">
          {status}
          <span className="flex items-center gap-2">{save}{cta("sm", "px-3 py-1.5 text-xs font-semibold")}</span>
        </div>
      </article>
    );
  }

  const facts: { icon: typeof Users; label: string; value: string }[] = [];
  if (industries.length) facts.push({ icon: Building2, label: "Branscher", value: industries.slice(0, 3).join(", ") + (industries.length > 3 ? ` +${industries.length - 3}` : "") });
  if (s.geo?.length) facts.push({ icon: Globe2, label: "Marknader", value: s.geo.join(", ") });
  if (partnerCount > 0) facts.push({ icon: Users, label: "Försäljning via partners", value: registeredProductPartnersLabel(partnerCount) });
  if (alsoPartner) facts.push({ icon: Handshake, label: "Produktutvecklaren", value: "Är även Dynamics\u00A0365-partner" });

  return (
    <article data-isv-solution-card="full" data-tier={tier} {...brandProps} className={shell}>
      {stripe}
      {media.image ? (
        <div data-isv-card-media className={`relative shrink-0 border-b border-border bg-card ${brand ? "mt-1" : ""}`}>
          <img src={media.image.url} alt={media.image.caption || `${s.name}, produktbild`} loading="lazy" className="aspect-video w-full object-cover object-top" />
          {media.hasVideo && <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-background/90 px-3 py-1 text-xs font-semibold text-foreground"><Play className="h-3.5 w-3.5 text-accent" aria-hidden="true" />Videodemo</span>}
          {media.imageCount > 1 && <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-background/90 px-3 py-1 text-xs font-medium text-foreground"><Images className="h-3.5 w-3.5 text-accent" aria-hidden="true" />{media.imageCount} bilder</span>}
        </div>
      ) : example && !brand ? (
        <div className="m-4 mb-0 flex aspect-[16/6] shrink-0 items-center justify-center rounded border border-dashed border-border p-3 text-center text-xs text-muted-foreground">Här visas er produktbild och märkningen Videodemo</div>
      ) : null}
      {brand && !media.image && <div aria-hidden className="relative h-28 shrink-0">
        <img src={brand.image.url} alt="" loading="lazy" className="h-full w-full object-cover" style={{ objectPosition: brand.image.position }} />
        <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, transparent 30%, color-mix(in srgb, var(--bh-bg) 60%, transparent) 72%, var(--bh-bg) 100%)" }} />
        <span className="absolute right-2 top-3 rounded bg-background/60 px-1.5 py-0.5 text-[11px] leading-tight text-foreground">Illustrationsbild</span>
      </div>}
      <div className={`flex items-start justify-between gap-4 border-b border-border px-6 ${brand && !media.image ? "pb-5 pt-2" : "py-5"}`}>
        <div className="min-w-0 flex-1">
          <Heading className="break-words text-xl font-bold leading-tight text-foreground" data-heading>{s.name}</Heading>
          <p className="mt-1.5 text-sm text-muted-foreground">av {s.vendor}</p>
          <div className="mt-3">{status}</div>
        </div>
        {tile("h-14 w-14")}
      </div>

      <div className="flex flex-1 flex-col px-6 pb-6 pt-4">
        <ul className="mb-4 flex flex-wrap gap-1.5" aria-label="Teknisk produktmodell">
          {isvCardModelLabels(s).map((m) => <li key={m} className="rounded-full border border-border px-2.5 py-0.5 text-xs font-medium text-muted-foreground">{nowrapBrand(m)}</li>)}
        </ul>

        {s.shortDescription && <p className="mb-4 line-clamp-3 text-sm leading-relaxed text-foreground">{nowrapBrand(s.shortDescription)}</p>}

        {!media.image && mediaChips && <div className="mb-4">{mediaChips}</div>}

        {useCases.length > 0 && (
          <div className="mb-4">
            <p className="mb-2 text-xs font-semibold text-muted-foreground">Används till</p>
            <ul className="space-y-1.5">
              {useCases.map((u) => (
                <li key={u} className="flex items-start gap-2 text-sm leading-snug">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                  <span className="line-clamp-2">{nowrapBrand(u)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mb-4">
          <p className="mb-2 text-xs font-semibold text-muted-foreground">Fungerar med</p>
          {appPills}
        </div>

        {facts.length > 0 && (
          <dl className="mb-4 space-y-2">
            {facts.map(({ icon: Icon, label: l, value }) => (
              <div key={l} className="flex items-start gap-2.5">
                <Icon className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                <div className="min-w-0 text-[13px] leading-snug">
                  <dt className="text-xs font-medium text-muted-foreground">{l}</dt>
                  <dd className="break-words text-foreground">{value}</dd>
                </div>
              </div>
            ))}
          </dl>
        )}

        <div className="mt-auto flex items-center gap-2 pt-2">
          {cta("default", "flex min-w-0 flex-1 items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-semibold")}
          {save}
        </div>
      </div>
    </article>
  );
}
