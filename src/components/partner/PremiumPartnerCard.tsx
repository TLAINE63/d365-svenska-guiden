import ContactPortrait from "@/components/partner/ContactPortrait";
import { Helmet } from "react-helmet-async";
import { PB_FONT_HREF, PartnerBrandCard, resolvePartnerBrand } from "@/components/partner-brand";
import { d365PartnerBrand } from "@/lib/partnerBrandModel";
import { usePublishedPartnerDesigns } from "@/data/publishedPartnerDesigns";
import VerifiedPartnerBadge from "@/components/VerifiedPartnerBadge";
import { episodesForPartner } from "@/data/d365Inside";
import { useState, type MouseEventHandler } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Building2, Check, ExternalLink, Globe2, Mail, MapPin, Puzzle, Star, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { DatabasePartner, ProductFilterInput } from "@/hooks/usePartners";
import { hasDatedVerification } from "@/lib/publicationLevel";
import { useSavePartner } from "@/hooks/useSavePartner";
import { useIsvSolutions } from "@/hooks/useIsvSolutions";
import { resoldProductsFor } from "@/components/isv/PartnerResoldIsvProducts";
import RelatedPartyBadge from "@/components/RelatedPartyBadge";
import PartnerRequestDialog from "@/components/PartnerRequestDialog";
import { displayApplicationName, getApplicationIcon, normalizeApplications, sortApplications } from "@/lib/applicationLabels";
import { nowrapBrand } from "@/lib/nowrapBrand";
import { swedishPossessive } from "@/lib/utils";
import { trackPartnerClick } from "@/utils/trackPartnerClick";
import { trackPartnerFunnel } from "@/lib/partnerSearchFunnel";
import {
  PREMIUM_PRODUCT_ICON_APP,
  PREMIUM_PRODUCT_LABELS,
  availablePremiumProducts,
  deliversInternationally,
  differentiator,
  extraApplications,
  initialPremiumProduct,
  orderedGeography,
  targetSegment,
  supportingStrengths,
  premiumCustomerStory,
  type PremiumProductKey,
} from "@/lib/premiumCard";

interface Props {
  partner: DatabasePartner;
  profileUrl: string;
  onProfileClick: MouseEventHandler<HTMLAnchorElement>;
  productKey?: string | null;
  highlightedIndustry?: string;
  highlightedGeography?: string;
  highlightedCompanySize?: string;
  highlightedRevenue?: string;
}

const list = (items: string[], max: number) =>
  items.length > max ? `${items.slice(0, max).join(", ")} +${items.length - max}` : items.join(", ");

/**
 * Premiumkort för publicerade partners. Branscher, målgrupp, referenser,
 * tilläggslösningar och kontaktperson följer vald Dynamics-produkt.
 */
export default function PremiumPartnerCard({
  partner,
  profileUrl,
  onProfileClick,
  productKey,
  highlightedIndustry,
  highlightedGeography,
  highlightedCompanySize,
  highlightedRevenue,
}: Props) {
  const filters = (partner.product_filters || {}) as Record<string, ProductFilterInput | undefined>;
  const products = availablePremiumProducts(filters);
  const [active, setActive] = useState<PremiumProductKey | null>(() => initialPremiumProduct(products, productKey));
  const [contactOpen, setContactOpen] = useState(false);
  const { saved, planOnly, toggle } = useSavePartner(partner.slug, partner.name || "Partner");
  const solutions = useIsvSolutions();

  const pf = active ? filters[active] : undefined;
  const productLabel = active ? PREMIUM_PRODUCT_LABELS[active] : null;
  usePublishedPartnerDesigns();
  const brand = resolvePartnerBrand(d365PartnerBrand(partner));

  const industries = (pf?.industries?.length ? pf.industries : partner.industries || []) as string[];
  const segment = targetSegment(pf?.companySize);
  const geo = orderedGeography(pf?.geography?.length ? pf.geography : partner.geography);
  const international = deliversInternationally(geo);
  const offices = (partner.office_cities || []) as string[];
  const references = ((pf?.customerExamples?.length ? pf.customerExamples : !active ? partner.customer_examples : []) || []) as string[];
  const statement = differentiator(pf?.keyPoints, partner.positioning_statement);
  const strengths = supportingStrengths(pf?.keyPoints);
  const story = premiumCustomerStory(partner.slug, active, references, pf?.customerCaseLinks || []);
  const otherReferences = references.filter((name) => name !== story?.customer);

  const isvTab = active === "bc" || active === "fsc" ? active : "crm";
  const ownApps = (partner.industry_apps || [])
    .filter((a) => !active || !a.application || PREMIUM_PRODUCT_ICON_APP[active] === a.application || (active === "fsc" && /finance|supply/i.test(a.application)))
    .map((a) => a.name?.trim())
    .filter(Boolean) as string[];
  const addOns = Array.from(new Set([...ownApps, ...(active ? resoldProductsFor(solutions, partner.slug, isvTab).map((s) => s.name) : [])]));

  const moreApps = extraApplications(
    sortApplications(normalizeApplications((partner.applications || []).map(displayApplicationName))),
    products,
  );

  const contactName = pf?.contactName?.trim() || (!active ? partner.contactPerson?.trim() : "") || "";
  const contactPhoto = pf?.contactPhotoUrl?.trim() || (!active ? partner.contact_photo_url?.trim() : "") || "";
  const landingUrl = pf?.landingPageUrl?.trim() || "";

  const facts: { icon: typeof Users; label: string; value: string; note?: string }[] = [];
  if (industries.length) facts.push({ icon: Building2, label: "Branscher de arbetar med", value: list(industries, 3) });
  if (segment) facts.push({ icon: Users, label: "Kunder de riktar sig till", value: segment.label, note: segment.range });
  if (geo.length) facts.push({ icon: Globe2, label: "Här kan de leverera", value: geo.join(", "), note: international ? "Även internationella projekt" : undefined });
  if (offices.length) facts.push({ icon: MapPin, label: "Här finns teamet", value: list(offices, 3) });
  if (addOns.length) facts.push({ icon: Puzzle, label: "Tillägg för fler verksamhetsbehov", value: list(addOns, 3) });

  return (
    <article
      data-premium-partner-card
      data-brand-tier={brand.isFallback ? "premium-fallback" : "premium-brand"}
      className="partner-brand-list-card group relative flex h-full flex-col overflow-hidden rounded-lg border border-border bg-card text-card-foreground motion-safe:transition-transform motion-safe:duration-300 motion-safe:hover:-translate-y-1"
    >
      <Helmet><link rel="stylesheet" href={PB_FONT_HREF} /></Helmet>
      <PartnerBrandCard
        brand={brand}
        variant="opening"
        href={profileUrl}
        linkAs={Link}
        onProfileClick={onProfileClick}
        badge={<>
          {hasDatedVerification(partner) && <VerifiedPartnerBadge className="!border-[color:var(--bh-line)] !bg-[var(--bh-bg)] !text-[color:var(--bh-fg)]" />}
          {episodesForPartner(partner.slug).length > 0 && <span data-inside-badge className="mt-2 block text-xs text-[color:var(--bh-soft)]">Videointervju</span>}
        </>}
      />

      <div className="flex flex-1 flex-col px-6 pb-6 pt-4">
        {partner.related_party && <div className="mb-3"><RelatedPartyBadge /></div>}

        {products.length > 0 && (
          <div role="tablist" aria-label={`Dynamics 365-produkter hos ${partner.name}`} className="mb-4 flex flex-wrap gap-1.5">
            {products.map((key) => {
              const icon = getApplicationIcon(PREMIUM_PRODUCT_ICON_APP[key]);
              const selected = key === active;
              return (
                <Button variant="ghost"
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActive(key)}
                  className={`inline-flex min-h-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors ${
                    selected
                      ? "border-foreground bg-foreground text-background hover:bg-foreground hover:text-background"
                      : "border-border bg-card text-muted-foreground hover:border-foreground/50 hover:text-foreground"
                  }`}
                >
                  {icon && <img src={icon} alt="" aria-hidden="true" width="14" height="14" loading="lazy" decoding="async" className="h-3.5 w-3.5" />}
                  {PREMIUM_PRODUCT_LABELS[key]}
                </Button>
              );
            })}
          </div>
        )}

        {(story || statement) && (
          <div className="mb-5 border-l-2 border-primary pl-3">
            <h3 className="mb-1 text-xs font-semibold text-muted-foreground">{story ? "Bäst för er som…" : `Partnerns inriktning inom ${productLabel || "Dynamics\u00A0365"}`}</h3>
            <p className="text-base font-semibold leading-relaxed text-foreground">{nowrapBrand(story?.fit || statement || "")}</p>
          </div>
        )}

        {strengths.length > 0 && (
          <div className="mb-5">
            <h3 className="mb-2 text-xs font-semibold text-muted-foreground">Styrkor att ta med er</h3>
            <ul className="space-y-2">
              {strengths.map((strength) => <li key={strength} className="flex items-start gap-2 text-sm leading-snug">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                <span>{nowrapBrand(strength)}</span>
              </li>)}
            </ul>
          </div>
        )}

        {facts.length > 0 && (
          <dl data-partner-selection-facts className="mb-4 space-y-2.5">
            {facts.map(({ icon: Icon, label, value, note }) => (
              <div key={label} className="flex items-start gap-2.5">
                <Icon className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                <div className="min-w-0 text-[13px] leading-snug">
                  <dt className="mb-0.5 text-xs font-medium text-muted-foreground">{label}</dt>
                  <dd className="break-words text-foreground">
                    {nowrapBrand(value)}
                    {note && <span className="block text-muted-foreground">{note}</span>}
                  </dd>
                </div>
              </div>
            ))}
          </dl>
        )}

        {moreApps.length > 0 && (
          <p className="mb-4 text-xs leading-snug text-muted-foreground">
            <span className="font-semibold text-foreground">Kan även leverera: </span>
            {nowrapBrand(moreApps.join(", "))}
          </p>
        )}

        {references.length > 0 && (
          <div className="mb-4">
            {story && <div className="mb-3 border-l-2 border-accent pl-3">
              <h3 className="text-sm font-semibold">Så gjorde {story.customer}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{nowrapBrand(story.summary)}</p>
              <a href={story.source} target="_blank" rel="noopener noreferrer"
                onClick={() => trackPartnerClick(partner.name || "Partner", story.source, "premium-card-customer-case", { product: active || undefined })}
                className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-foreground underline underline-offset-4">
                Läs kundberättelsen hos {partner.name}<ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
              </a>
            </div>}
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Kunder att jämföra er med{productLabel ? ` inom ${productLabel}` : ""}
            </p>
            <ul className="flex flex-wrap gap-1.5">
              {otherReferences.slice(0, 5).map((name) => (
                <li key={name} className="rounded border border-border bg-card px-2 py-0.5 text-xs font-medium text-foreground">{name}</li>
              ))}
              {otherReferences.length > 5 && <li className="px-1 py-0.5 text-xs text-muted-foreground">+{otherReferences.length - 5}</li>}
            </ul>
          </div>
        )}

        <div className="mt-auto space-y-3">
          {contactName && (
            <div className="flex items-center gap-3 rounded-md border border-border bg-card p-3">
              <ContactPortrait name={contactName} photo={contactPhoto} className="rounded-full text-sm" />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">{contactName}</p>
                <p className="text-xs text-muted-foreground">Prata om ert behov{productLabel ? ` inom ${productLabel}` : ""}</p>
              </div>
            </div>
          )}

          <p className="text-sm leading-snug text-muted-foreground">Nyfiken på hur {partner.name} skulle ta sig an ert behov?</p>
          <Button asChild className="h-auto">
          <Link
            to={profileUrl}
            onClick={onProfileClick}
            className="flex w-full items-center justify-center gap-1.5 rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Utforska {partner.name}
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </Link>
          </Button>

          <div className="flex gap-2">
            <Button variant="ghost"
              type="button"
              onClick={() => {
                trackPartnerFunnel("partner_selfservice_clicked", { partner_slug: partner.slug, via: "fa_kontakt" });
                setContactOpen(true);
              }}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-md border border-border px-3 py-2 text-xs font-semibold text-foreground transition-colors hover:border-foreground/60"
            >
              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
              Få kontakt
            </Button>
            <Button variant="ghost"
              type="button"
              aria-pressed={saved}
              onClick={() => toggle(`/partner/${partner.slug}/`, hasDatedVerification(partner))}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-md border px-3 py-2 text-xs font-semibold transition-colors ${
                saved ? "border-foreground bg-foreground text-background" : "border-border text-foreground hover:border-foreground/60"
              }`}
            >
              <Star className={`h-3.5 w-3.5 ${saved ? "fill-current" : ""}`} aria-hidden="true" />
              {saved ? (planOnly ? "Sparad i Min plan" : "I kortlistan") : "Spara i kortlista"}
            </Button>
          </div>

          {landingUrl && active && (
            <a
              href={landingUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                trackPartnerFunnel("partner_selfservice_clicked", { partner_slug: partner.slug, via: "landningssida" });
                trackPartnerClick(
                  partner.name || "Partner",
                  landingUrl,
                  typeof window !== "undefined" ? `${window.location.pathname}-landing-${active}` : `landing-${active}`,
                  { product: active },
                );
              }}
              className="flex items-center justify-center gap-1.5 text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              {productLabel} på {swedishPossessive(partner.name)} webbplats
            </a>
          )}

          <p className="text-[11px] leading-snug text-muted-foreground">
            Partnerns registrerade uppgifter, inte en AI-bedömning.
          </p>
        </div>
      </div>

      <PartnerRequestDialog
        open={contactOpen}
        onOpenChange={setContactOpen}
        partnerSlug={partner.slug}
        partnerName={partner.name || "Partner"}
        selectedProduct={productLabel?.replace(/\u00A0/g, " ") || undefined}
        industry={highlightedIndustry}
        geography={highlightedGeography}
        companySize={highlightedCompanySize}
        revenue={highlightedRevenue}
        mode="contact"
      />
    </article>
  );
}
