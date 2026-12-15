import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import EmptyResultsNextSteps from "@/components/nextsteps/EmptyResultsNextSteps";
import { Link } from "react-router-dom";
import { useNavigate } from 'react-router-dom';
import { isvProductPath } from '@/lib/isvPresentation';
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { X, ArrowRight, Search } from "lucide-react";
import {
  CATEGORIES,
  DELIVERY_MODELS,
  RELEVANCE_LABEL,
  deliveryLabel,
  deliveryModelFromType,
  CE_APPS,
  CE_APP_LABEL,
  ceApps,
  ceRelevance,
  type CeApp,
  type DeliveryModel,
  type IsvSolution,
} from "@/data/bcIsvSolutions";
import { useIsvSolutions, useIsvVendors, useVerifiedIsvContacts, type IsvVendorPublic, type IsvPublicContact } from "@/hooks/useIsvSolutions";
import { useAllPartnerNames } from "@/hooks/useAllPartnerNames";
import { useBasicPartners } from "@/hooks/useBasicPartners";
import { ISV_COMPARISONS } from "@/data/isvComparisons";
import { D365_PRODUCT_BRANDING } from "@/data/d365ProductBranding";
import { INDUSTRY_IMAGES } from "@/data/industryImages";
import { STANDARD_INDUSTRIES } from "@/data/standardIndustries";
import { ISV_PRODUCT_GROUPS, ISV_TOP_NEEDS } from "@/lib/isvProductGroups";
import { ISV_BUYER_NEEDS, needForCategory } from "@/lib/isvBuyerNeeds";
import { catalogueSearch, matchesCatalogueSearch, ISV_PROBLEM_SEARCHES } from "@/lib/isv/catalogSearch";
import { standardIndustriesFor } from "@/lib/isvIndustries";
import { categoryLabelSv } from "@/lib/isvCategoryLabels";
import { ISV_SOLUTION_KINDS, ISV_SOLUTION_KIND_LABEL, solutionKindOf, type IsvSolutionKind } from "@/lib/isvSolutionKind";
import { isvPartnerDestination } from "@/lib/isvPartnerDestination";
import InformationStatusBadge from "@/components/partner/InformationStatusBadge";
import ProtectedContact from "@/components/partner/ProtectedContact";
import {
  isvHelpLines,
  isvInformationStatusOf,
  matchesIsvStatusFilter,
  trackIsv,
  type IsvInformationStatus,
} from "@/lib/isvInformationStatus";
import partnerData from "@/data/partnerData.json";
import IsvProductExtras from "@/components/isv/IsvProductExtras";
import IsvSolutionCard from "@/components/isv/IsvSolutionCard";
import { matchVerifiedPartner, isVendorVerified, productExposure, type FeaturedPartnerLite } from "@/lib/isvVisibility";

const FEATURED_PARTNERS = (partnerData as FeaturedPartnerLite[]).filter((p) => p.is_featured);
const vendorInfo = (s: IsvSolution, vendor?: IsvVendorPublic) => {
  const partner = matchVerifiedPartner(vendor?.name || s.vendor, s.vendorSlug, FEATURED_PARTNERS);
  const vendorVerified = isVendorVerified(vendor?.information_status, partner);
  const product = productExposure(s.informationStatus, s.hasPresence);
  const logo = product.showLogo ? s.logoUrl || vendor?.logo_url || partner?.logo_url || null : null;
  const website = product.showWebsite ? s.vendorWebsite || vendor?.website || partner?.website || null : null;
  return { partner, vendorVerified, product, logo, website };
};

const PlanContactDialog = lazy(() => import("@/components/plan/PlanContactDialog"));

const withUtm = (url: string) => {
  try {
    const u = new URL(url);
    u.searchParams.set("utm_source", "d365.se");
    u.searchParams.set("utm_medium", "referral");
    u.searchParams.set("utm_campaign", "isv-katalog");
    return u.toString();
  } catch {
    return url;
  }
};

/** Lösningar utan angivna produkter räknas som Business Central-tillägg. */
const solutionProducts = (s: IsvSolution): string[] =>
  s.products?.length ? s.products : ["Business Central"];

/** Lösningens branschtaggar översatta till /branscher/-branscher. */
const solutionIndustries = (s: IsvSolution) =>
  standardIndustriesFor([...(s.industries || []), ...(s.industryFocus || [])]);
const INDUSTRY_SLUG_BY_NAME = new Map(STANDARD_INDUSTRIES.map((i) => [i.name, i.slug]));

const model = (s: IsvSolution): DeliveryModel => s.deliveryModel || deliveryModelFromType(s.type);

/** Presentationstext för leveransform, anpassad efter lösningens produkter. */
const deliveryText = (s: IsvSolution) => deliveryLabel(model(s), solutionProducts(s));

const DELIVERY_BADGE: Record<DeliveryModel, string> = {
  native_isv: "bg-primary/10 text-primary border-primary/30",
  external_saas: "bg-amber-100 text-amber-900 border-amber-300",
  integration_layer: "bg-slate-100 text-slate-800 border-slate-300",
  industry_solution: "bg-violet-50 text-violet-900 border-violet-200",
};

/** Etikett för leveransform i filterraden (produktneutral). */
const DELIVERY_FILTER_LABEL: Record<DeliveryModel, string> = {
  native_isv: "Native (ISV)",
  external_saas: "Externt system (SaaS)",
  integration_layer: "Integrationslager",
  industry_solution: "Branschlösning",
};

type FocusFilter = "finance" | "supply";
const FOCUS_LABEL: Record<FocusFilter, string> = {
  finance: "Finance",
  supply: "Supply Chain",
};


function FilterRow<T extends string>({
  label,
  options,
  selected,
  onToggle,
  onClear,
  labelFor,
  iconFor,
  imageFor,
  countFor,
}: {
  label: string;
  options: readonly T[];
  selected: Set<T>;
  onToggle: (v: T) => void;
  onClear: () => void;
  /** Visningstext när värdet är internt (t.ex. leveransform). */
  labelFor?: (v: T) => string;
  /** Liten produktlogotyp före texten. */
  iconFor?: (v: T) => string | undefined;
  /** Rund miniatyrbild före texten (branschbild). */
  imageFor?: (v: T) => string | undefined;
  /** Antal träffar; 0 inaktiverar knappen. */
  countFor?: (v: T) => number;
}) {

  const allActive = selected.size === 0;
  return (
    <div className="flex flex-col md:flex-row md:items-start gap-3 md:gap-5">
      <div className="md:w-24 shrink-0 pt-1.5">
        <span className="text-[11px] font-bold uppercase tracking-[0.15em] text-muted-foreground">
          {label}
        </span>
      </div>
      <div className="flex flex-wrap gap-2 flex-1">
        <button
          type="button"
          onClick={onClear}
          className={`px-3.5 py-1.5 text-xs font-medium rounded-full border transition-all ${
            allActive
              ? "bg-primary text-primary-foreground border-primary shadow-sm"
              : "bg-background text-muted-foreground border-border hover:border-primary/40"
          }`}
        >
          Alla
        </button>
        {options.map((opt) => {
          const active = selected.has(opt);
          const icon = iconFor?.(opt);
          const image = imageFor?.(opt);
          const count = countFor?.(opt);
          const empty = count === 0 && !active;
          return (
            <button
              key={opt}
              type="button"
              onClick={() => onToggle(opt)}
              disabled={empty}
              className={`inline-flex items-center gap-2 ${image ? "pl-1 pr-3.5 py-1" : icon ? "px-3 py-1.5" : "px-3.5 py-1.5"} text-xs font-medium rounded-full border transition-all disabled:opacity-40 disabled:cursor-not-allowed ${
                active
                  ? "bg-primary/10 text-primary border-primary/30 font-semibold"
                  : "bg-background text-foreground border-border hover:border-primary/40 hover:bg-muted/50"
              }`}
            >
              {image && <img src={image} alt="" loading="lazy" className="w-6 h-6 rounded-full object-cover shrink-0" />}
              {icon && <img src={icon} alt="" loading="lazy" className="w-4 h-4 object-contain shrink-0" />}
              <span>{labelFor ? labelFor(opt) : opt}</span>
              {count !== undefined && <span className="text-muted-foreground font-normal">{count}</span>}

            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Återförsäljare/partners som ISV:n själv angett (slugs mot partnerdatabasen). */
export const IsvResellers = ({ slugs, products, headingAs: H = "h4" }: { slugs: string[]; products?: string[]; headingAs?: "h3" | "h4" }) => {
  const destination = isvPartnerDestination(products);
  const { data: partners = [] } = useAllPartnerNames();
  const { data: basicPartners = [] } = useBasicPartners();
  if (!slugs.length) {
    return (
      <section>
        <H className="font-semibold text-foreground mb-1">Registrerade produktpartners</H>
        <p className="text-sm text-muted-foreground">
          Inga produktpartners är registrerade hos d365.se för den här produkten. Det betyder inte att produkten saknar återförsäljare. Söker ni en partner som kan hjälpa er att införa tillägget?{" "}
          <Link to={destination.to} className="text-primary underline underline-offset-2">
            {destination.label} →
          </Link>
        </p>
      </section>
    );
  }
  const names = slugs.map((slug) => partners.find((p) => p.slug === slug) || { slug, name: slug, is_featured: false });
  return (
    <section>
      <H className="font-semibold text-foreground mb-1">Registrerade produktpartners</H>
      <div className={`flex flex-wrap ${H === "h3" ? "gap-2.5 mt-3" : "gap-1.5"}`}>
        {names.map((p) => {
          const basicPartner = basicPartners.find((partner) => partner.slug === p.slug);
          const profileUrl = p.is_featured
            ? `/partner/${p.slug}/`
            : basicPartner ? `/basic/${basicPartner.slug}/` : null;
          const badge = (
            <Badge variant="outline" className={`${H === "h3" ? "text-sm px-3 py-1.5" : "text-[11px]"} bg-muted/50 text-foreground border-border`}>
              {basicPartner && !p.is_featured ? basicPartner.name : p.name}
            </Badge>
          );
          return profileUrl ? (
            <Link
              key={p.slug}
              to={profileUrl}
              className="rounded-sm underline underline-offset-2 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              {badge}
            </Link>
          ) : <span key={p.slug}>{badge}</span>;
        })}
      </div>
      <p className="text-xs text-muted-foreground mt-1">Angivet av leverantören.</p>
    </section>
  );
};

const SolutionDetail = ({
  s,
  onClose,
  vendor,
  onHelp,
  contacts,
}: {
  s: IsvSolution | null;
  onClose: () => void;
  vendor?: IsvVendorPublic;
  onHelp: (s: IsvSolution) => void;
  contacts?: { vendor: Record<string, IsvPublicContact>; product: Record<string, IsvPublicContact> };
}) => (
  <Dialog open={!!s} onOpenChange={(o) => !o && onClose()}>
    <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto p-0 gap-0 overflow-x-hidden">
      {s && (
        <>
          <DialogHeader className="relative text-left px-7 pt-8 pb-6 bg-[linear-gradient(135deg,hsl(30_14%_9%)_0%,hsl(24_20%_13%)_55%,hsl(14_60%_18%)_100%)]">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,hsl(var(--primary)/0.25),transparent_60%)]" />
            <div className="absolute top-0 left-0 right-0 h-[3px] bg-[linear-gradient(90deg,hsl(var(--primary)),hsl(var(--primary-glow)))]" />
            <div className="relative flex items-center gap-2 mb-3 flex-wrap">
              <span className="px-2 py-0.5 text-[11px] font-medium rounded border border-white/25 bg-white/10 text-white backdrop-blur-sm">
                {deliveryText(s)}
              </span>
              <span className="px-2 py-0.5 text-[11px] font-semibold rounded border border-white/30 bg-white/15 text-white">
                {ISV_SOLUTION_KIND_LABEL[solutionKindOf(s)]}
              </span>
              <span className="px-2 py-0.5 text-[11px] font-medium rounded border border-white/15 bg-white/5 text-white/80">
                {categoryLabelSv(s.category)}
              </span>
              {s.subcategory && (
                <span className="px-2 py-0.5 text-[11px] font-medium rounded border border-white/15 bg-white/5 text-white/60">
                  {s.subcategory}
                </span>
              )}
            </div>
            <DialogTitle className="relative text-3xl font-['Playfair_Display'] font-semibold text-white">{s.name}</DialogTitle>
            <DialogDescription className="relative text-sm text-white/60">{s.vendor}</DialogDescription>
          </DialogHeader>

          <div className="space-y-5 px-7 py-6 text-sm leading-relaxed">
            <section aria-label="Informationsstatus för produkten" className="flex flex-wrap items-center gap-2">
              <InformationStatusBadge
                kind="isv"
                isvProduct
                showDate
                partner={{ information_status: s.informationStatus, information_verified_at: s.lastVerifiedDate }}
              />
              <span className="text-xs text-muted-foreground">Gäller produkten. Leverantörens status visas separat nedan.</span>
            </section>
            <section className="space-y-3">
              <div>
                <h4 className="font-semibold text-foreground mb-1">Byggd för</h4>
                <div className="flex flex-wrap gap-1.5">
                  {solutionProducts(s).map((p) => (
                    <Badge key={p} variant="outline" className="text-[11px] border-primary/40 text-primary">
                      {p}
                    </Badge>
                  ))}
                </div>
              </div>
              {(s.businessCentralRelevance || s.financeRelevance || s.supplyChainRelevance) && (
                <div className="flex flex-wrap gap-4">
                  {s.businessCentralRelevance && (
                    <p className="text-xs text-muted-foreground">
                      <span className="font-semibold text-foreground whitespace-nowrap">Business Central:</span>{" "}
                      {RELEVANCE_LABEL[s.businessCentralRelevance]}
                    </p>
                  )}
                  {s.financeRelevance && (
                    <p className="text-xs text-muted-foreground">
                      <span className="font-semibold text-foreground">Finance:</span>{" "}
                      {RELEVANCE_LABEL[s.financeRelevance]}
                    </p>
                  )}
                  {s.supplyChainRelevance && (
                    <p className="text-xs text-muted-foreground">
                      <span className="font-semibold text-foreground">Supply Chain:</span>{" "}
                      {RELEVANCE_LABEL[s.supplyChainRelevance]}
                    </p>
                  )}
                </div>
              )}
              {ceApps(s).length > 0 && (
                <div>
                  <h4 className="font-semibold text-foreground mb-1">Relevanta CE-applikationer</h4>
                  <div className="flex flex-wrap gap-1.5">
                    {ceApps(s).map((a) => {
                      const r = ceRelevance(s, a);
                      return (
                        <Badge key={a} variant="outline" className="text-[11px] border-accent/40 text-accent">
                          {CE_APP_LABEL[a]}
                          {r === "partial" ? " (delvis)" : ""}
                        </Badge>
                      );
                    })}
                  </div>
                </div>
              )}
              {solutionIndustries(s).length ? (
                <div>
                  <h4 className="font-semibold text-foreground mb-1">Branscher</h4>
                  <div className="flex flex-wrap gap-1.5">
                    {solutionIndustries(s).map((i) => (
                      <Link key={i.slug} to={`/branscher/${i.slug}/`}>
                        <Badge variant="outline" className="text-[11px] hover:border-primary/40">
                          {i.name}
                        </Badge>
                      </Link>
                    ))}
                  </div>
                </div>
              ) : null}
            </section>
            <section>
              <h4 className="font-semibold text-foreground mb-1">Kort beskrivning</h4>
              <p className="text-foreground/80">{s.what || s.shortDescription}</p>
            </section>
            {s.bestFor && (
              <section className="p-4 rounded bg-primary/5 border border-primary/20">
                <h4 className="font-semibold text-foreground mb-1">Passar bäst för</h4>
                <p className="text-foreground/80">{s.bestFor}</p>
              </section>
            )}
            {s.considerations && (
              <section className="p-4 rounded bg-muted/40 border border-border">
                <h4 className="font-semibold text-foreground mb-1">Tänk på</h4>
                <p className="text-foreground/80">{s.considerations}</p>
              </section>
            )}
            {s.useCases.length > 0 && (
              <section>
                <h4 className="font-semibold text-foreground mb-1">Vad den används till</h4>
                <ul className="list-disc pl-5 space-y-1 text-foreground/80">
                  {s.useCases.map((u) => <li key={u}>{u}</li>)}
                </ul>
              </section>
            )}
            {s.whenFits && (
              <section>
                <h4 className="font-semibold text-foreground mb-1">När den passar</h4>
                <p className="text-foreground/80">{s.whenFits}</p>
              </section>
            )}

            {s.combos.length > 0 && (
              <section className="p-4 rounded bg-muted/40 border border-border">
                <h4 className="font-semibold text-foreground mb-2">Vanliga kombinationer</h4>
                <ul className="space-y-1 text-foreground/80">
                  {s.combos.map((c) => <li key={c}>→ {c}</li>)}
                </ul>
              </section>
            )}
            <IsvProductExtras solution={s} />
            <IsvResellers slugs={s.partnerSlugs || []} products={solutionProducts(s)} />
            <section className="flex flex-wrap gap-1.5 pt-2 border-t border-border">
              {s.tags.map((t) => (
                <span key={t} className="text-[10px] bg-muted text-muted-foreground px-2 py-0.5 rounded">
                  {t}
                </span>
              ))}
            </section>
            {(() => {
              const matches = ISV_COMPARISONS.filter((c) => c.solutionIds.includes(s.id));
              if (matches.length === 0) return null;
              return (
                <section className="p-4 rounded-lg bg-primary/5 border border-primary/20">
                  <h4 className="font-semibold text-foreground mb-2">Jämför sida vid sida</h4>
                  <p className="text-xs text-muted-foreground mb-3">
                    Gå direkt till beslutsunderlaget – samma struktur, samma fält, så du kan välja.
                  </p>
                  <ul className="space-y-1.5">
                    {matches.map((c) => (
                      <li key={c.slug}>
                        <Link to={`/compare/${c.slug}`} className="text-sm text-primary hover:underline font-medium">
                          → {c.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })()}
            <details
              className="rounded-lg border border-border bg-muted/30 p-4"
              onToggle={(e) => {
                if ((e.currentTarget as HTMLDetailsElement).open) {
                  trackIsv("isv_vendor_viewed", {
                    vendor_slug: s.vendorSlug || null,
                    information_status: isvInformationStatusOf(vendor?.information_status),
                    source_page: typeof window !== "undefined" ? window.location.pathname : null,
                  });
                }
              }}
            >
              <summary className="cursor-pointer font-semibold text-foreground">Om leverantören {vendor?.name || s.vendor}</summary>
              <div className="mt-3 space-y-2">
                <InformationStatusBadge
                  kind="isv"
                  showDate
                  partner={{ information_status: vendorInfo(s, vendor).vendorVerified ? "verified" : vendor?.information_status, information_verified_at: vendor?.last_verified_date }}
                />
                {vendorInfo(s, vendor).partner && (
                  <p className="text-xs text-muted-foreground">
                    Leverantören har även en partnerprofil på d365.se.{" "}
                    <Link to={`/partner/${vendorInfo(s, vendor).partner?.slug}/`} className="text-primary underline underline-offset-2">Se partnerprofilen</Link>
                  </p>
                )}
                {vendorInfo(s, vendor).vendorVerified && (() => {
                  const c = s.vendorSlug ? contacts?.vendor[s.vendorSlug] : undefined;
                  const name = c?.contact_name || vendorInfo(s, vendor).partner?.contact_person;
                  if (!name && !c?.contact_email) return null;
                  return (
                    <div className="space-y-1 text-foreground/80">
                      {name && <p><span className="font-semibold">Kontaktperson:</span> {name}</p>}
                      {c?.contact_email && <ProtectedContact kind="email" value={c.contact_email} className="text-sm text-primary" />}
                    </div>
                  );
                })()}
                <p className="text-foreground/80">
                  {vendor?.description || "Leverantören har ännu inte beskrivit sin verksamhet på d365.se."}
                </p>
                <p className="text-xs text-muted-foreground">
                  Leverantörens och produktens status sätts var för sig. En verifierad leverantör gör inte produkten verifierad.
                </p>
              </div>
            </details>

            {vendorInfo(s, vendor).product.showContact && contacts?.product[s.id] && (() => {
              const c = contacts.product[s.id];
              return (
                <section aria-label="Kontakt för produkten" className="rounded-lg border border-border p-4 space-y-1.5">
                  <h4 className="font-semibold text-foreground">Kontakt för {s.name}</h4>
                  {c.contact_name && <p className="text-foreground/80">{c.contact_name}</p>}
                  <div className="flex flex-wrap gap-x-5 gap-y-1">
                    {c.contact_email && <ProtectedContact kind="email" value={c.contact_email} className="text-sm text-primary" />}
                    {c.contact_phone && <ProtectedContact kind="phone" value={c.contact_phone} className="text-sm text-primary" />}
                  </div>
                </section>
              );
            })()}

            <section className="space-y-2 pt-3 border-t border-border" aria-label="Nästa steg">
              <Button asChild variant="outline" className="w-full"><Link to={isvProductPath(s.id)}>Öppna produktprofilen<ArrowRight className="w-4 h-4" /></Link></Button>
              {vendorInfo(s, vendor).website && (
                <Button asChild className="w-full h-auto min-h-10 whitespace-normal">
                  <a
                    href={withUtm(vendorInfo(s, vendor).website!)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() =>
                      trackIsv("isv_product_selfservice_clicked", {
                        product_id: s.id,
                        vendor_slug: s.vendorSlug || null,
                        information_status: isvInformationStatusOf(s.informationStatus),
                        conversion_type: "self_service",
                      })
                    }
                  >
                    Besök produktens webbplats →
                  </a>
                </Button>
              )}
              <Button
                variant={vendorInfo(s, vendor).website ? "outline" : "default"}
                className="w-full h-auto min-h-10 whitespace-normal"
                onClick={() => onHelp(s)}
              >
                Få hjälp att bedöma om lösningen passar →
              </Button>
              <p className="text-xs text-muted-foreground">
                Webbplatslänken skickar inga uppgifter om er. Ber ni om hjälp går underlaget bara till d365.se, inget skickas till leverantören.
              </p>
              <Button asChild variant="ghost" className="w-full h-auto min-h-10 whitespace-normal">
                <Link to={isvPartnerDestination(solutionProducts(s)).to}>{isvPartnerDestination(solutionProducts(s)).label} →</Link>
              </Button>
            </section>
          </div>
        </>
      )}
    </DialogContent>
  </Dialog>
);

interface BcIsvCatalogProps {
  defaultFiltersOpen?: boolean;
  showCta?: boolean;
  /** Förvalda Dynamics 365-produkter. Tom = alla produkter. */
  defaultProducts?: string[];
  /** Visa produktfiltret överst (gemensam D365-katalog). */
  showProductFilter?: boolean;
  /** Öppna en specifik lösning direkt (id, namn eller slug från t.ex. AI-sök). */
  openSolutionId?: string;
  /** Förifylld fritextsökning. */
  defaultQuery?: string;
  /** Förvalda kategorier (t.ex. från en kategorilandningssida). */
  defaultCategories?: string[];
  /** Förvalda Customer Engagement-applikationer. */
  defaultCeApps?: string[];
  /** Förvald leverantör (exakt namn). */
  defaultVendor?: string;
  /** Katalogen visar bara dessa produkter (t.ex. menyvalet Tillägg för Business Central); övriga system erbjuds inte som val. */
  lockedProducts?: string[];
}

const slugify = (v: string) =>
  v.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

const BcIsvCatalog = ({
  defaultProducts = [],
  showProductFilter = false,
  openSolutionId,
  defaultQuery = "",
  defaultCategories = [],
  defaultCeApps = [],
  defaultVendor = "",
  lockedProducts = [],
}: BcIsvCatalogProps = {}) => {
  const [cats, setCats] = useState<Set<string>>(new Set(defaultCategories));
  const [ceSel, setCeSel] = useState<Set<CeApp>>(
    new Set(defaultCeApps.filter((a): a is CeApp => (CE_APPS as readonly string[]).includes(a)))
  );
  const [deliveries, setDeliveries] = useState<Set<DeliveryModel>>(new Set());
  const [industries, setIndustries] = useState<Set<string>>(new Set());
  const [focus, setFocus] = useState<Set<FocusFilter>>(new Set());
  const [kinds, setKinds] = useState<Set<IsvSolutionKind>>(new Set());
  const [products, setProducts] = useState<Set<string>>(new Set(defaultProducts));
  const [query, setQuery] = useState(defaultQuery);
  const [vendorSel, setVendorSel] = useState(defaultVendor);
  const [groupByVendor, setGroupByVendor] = useState(false);
  const [open, setOpen] = useState<IsvSolution | null>(null);
  const [autoOpened, setAutoOpened] = useState(false);
  // Alla lösningar visas från start (Thomas 2026-12-09); verifierade syns på sina kort och kan väljas under Fler filter.
  const [statusSel, setStatusSel] = useState<Set<IsvInformationStatus>>(new Set());
  const [helpFor, setHelpFor] = useState<IsvSolution | null>(null);

  const toggle = <T,>(set: Set<T>, setter: (s: Set<T>) => void) => (v: T) => {
    const next = new Set(set);
    next.has(v) ? next.delete(v) : next.add(v);
    setter(next);
  };

  const BC_ISV_SOLUTIONS = useIsvSolutions();
  const navigate = useNavigate();
  const vendors = useIsvVendors();
  const contacts = useVerifiedIsvContacts();

  /** Av eller på: alla lösningar, eller endast verifierade av d365.se. */
  const applyStatus = (v: IsvInformationStatus | null) => {
    setStatusSel(v ? new Set([v]) : new Set());
    trackIsv("isv_verification_filter_applied", { information_status: v ?? "all" });
  };

  const openSolution = (s: IsvSolution) => {
    navigate(isvProductPath(s.id));
  };

  // När produktfiltret visas är defaultProducts bara ett förval, inte en hård avgränsning.
  const scoped = useMemo(() => {
    if (lockedProducts.length) return BC_ISV_SOLUTIONS.filter((s) => solutionProducts(s).some((p) => lockedProducts.includes(p)));
    if (showProductFilter || !defaultProducts.length) return BC_ISV_SOLUTIONS;
    return BC_ISV_SOLUTIONS.filter((s) =>
      solutionProducts(s).some((p) => defaultProducts.includes(p))
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [BC_ISV_SOLUTIONS, defaultProducts, showProductFilter, lockedProducts.join("|")]);
  const showSystemStep = showProductFilter && lockedProducts.length !== 1;
  const productGroups = lockedProducts.length
    ? ISV_PRODUCT_GROUPS.map((g) => ({ ...g, collapsed: false, products: g.products.filter((p) => lockedProducts.includes(p)) })).filter((g) => g.products.length)
    : ISV_PRODUCT_GROUPS;

  // Filteralternativ byggs från det som faktiskt finns i katalogen.
  const options = useMemo(() => {
    const catSet = new Set<string>();
    const indCount = new Map<string, number>();
    const delSet = new Set<DeliveryModel>();
    const ceSet = new Set<CeApp>();
    for (const s of scoped) {
      for (const a of ceApps(s)) ceSet.add(a);
      if (s.category) catSet.add(s.category);
      for (const i of solutionIndustries(s)) indCount.set(i.name, (indCount.get(i.name) || 0) + 1);

      delSet.add(model(s));
    }
    const catOrder = (c: string) => {
      const i = (CATEGORIES as readonly string[]).indexOf(c);
      return i === -1 ? 999 : i;
    };
    return {
      categories: [...catSet].sort((a, b) => catOrder(a) - catOrder(b) || a.localeCompare(b, "sv")),
      // Samma branscher och ordning som /branscher/.
      industries: STANDARD_INDUSTRIES.map((i) => i.name),
      industryCount: indCount,
      deliveries: DELIVERY_MODELS.filter((d) => delSet.has(d)),
      ceApps: CE_APPS.filter((a) => ceSet.has(a)),
    };
  }, [scoped]);

  type Facet = "products" | "industries" | "cats" | "vendor" | "kind";
  // skip = facetten vars egna knappar räknas, så antal speglar övriga aktiva val.
  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    const search = catalogueSearch(q);
    return (s: IsvSolution, skip?: Facet) => {
      if (skip !== "vendor" && vendorSel && s.vendor.trim() !== vendorSel) return false;
      if (skip !== "cats" && cats.size && !cats.has(s.category)) return false;
      // Informationsstatus ändrar bara urvalet, aldrig ordningen.
      if (statusSel.size && !matchesIsvStatusFilter(s.informationStatus, [...statusSel][0])) return false;
      if (deliveries.size && !deliveries.has(model(s))) return false;
      if (skip !== "kind" && kinds.size && !kinds.has(solutionKindOf(s))) return false;
      if (skip !== "industries" && industries.size) {
        if (!solutionIndustries(s).some((i) => industries.has(i.name))) return false;
      }
      if (focus.size) {
        const ok =
          (focus.has("finance") && s.financeRelevance && s.financeRelevance !== "no") ||
          (focus.has("supply") && s.supplyChainRelevance && s.supplyChainRelevance !== "no");
        if (!ok) return false;
      }
      if (ceSel.size) {
        const apps = ceApps(s);
        if (!apps.some((a) => ceSel.has(a))) return false;
      }
      if (skip !== "products" && products.size && !solutionProducts(s).some((p) => products.has(p))) return false;
      if (q) {
        const hay = [
          s.name,
          s.vendor,
          s.category,
          categoryLabelSv(s.category),
          ISV_SOLUTION_KIND_LABEL[solutionKindOf(s)],
          s.subcategory || "",
          deliveryText(s),
          s.shortDescription,
          s.what,
          s.whenFits,
          s.bestFor || "",
          s.considerations || "",
          ...(s.tags || []),
          ...(s.useCases || []),
          ...(s.industries || []),
          ...(s.industryFocus || []),
          ...solutionIndustries(s).map((i) => i.name),
          ...solutionProducts(s),
          ...ceApps(s).map((a) => CE_APP_LABEL[a]),
        ]
          .join(" ")
          .toLowerCase();
        if (!matchesCatalogueSearch(search, hay, s.category)) return false;
      }
      return true;
    };
  }, [cats, deliveries, industries, focus, products, ceSel, query, statusSel, vendorSel, kinds]);

  const filtered = useMemo(() => scoped.filter((s) => matches(s)), [scoped, matches]);

  // Dynamiska antal per facett, räknade om efter övriga aktiva val.
  const facetCounts = useMemo(() => {
    const prod = new Map<string, number>();
    const ind = new Map<string, number>();
    const cat = new Map<string, number>();
    const ven = new Map<string, number>();
    const kind = new Map<string, number>();
    let prodAll = 0;
    for (const s of scoped) {
      if (matches(s, "products")) {
        prodAll++;
        for (const p of solutionProducts(s)) prod.set(p, (prod.get(p) || 0) + 1);
      }
      if (matches(s, "industries")) for (const i of solutionIndustries(s)) ind.set(i.name, (ind.get(i.name) || 0) + 1);
      if (matches(s, "kind")) { const k = solutionKindOf(s); kind.set(k, (kind.get(k) || 0) + 1); }
      if (matches(s, "cats") && s.category) cat.set(s.category, (cat.get(s.category) || 0) + 1);
      if (matches(s, "vendor")) {
        const v = s.vendor.trim();
        if (v) ven.set(v, (ven.get(v) || 0) + 1);
      }
    }
    return { prod, ind, cat, ven, kind, prodAll };
  }, [scoped, matches]);

  // Alla leverantörer i katalogen, alfabetiskt; antal räknas om efter övriga val.
  const vendorOptions = useMemo(
    () => [...new Set(scoped.map((s) => s.vendor.trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, "sv")),
    [scoped]
  );

  // Köparbehov (grupper av kategorier) sorterade efter träffar för aktiva val; valda behov hålls synliga.
  const needCount = (id: string) => {
    const n = ISV_BUYER_NEEDS.find((x) => x.id === id);
    if (!n) return 0;
    return n.categories.reduce((sum, c) => sum + (facetCounts.cat.get(c) || 0), 0);
  };
  const selectedNeeds = useMemo(() => {
    const ids = new Set<string>();
    for (const c of cats) ids.add(needForCategory(c).id);
    return ids;
  }, [cats]);
  const needs = useMemo(() => {
    const present = new Set(options.categories.map((c) => needForCategory(c).id));
    const sorted = ISV_BUYER_NEEDS.filter((n) => present.has(n.id))
      .map((n) => n.id)
      .sort((a, b) => needCount(b) - needCount(a));
    const top = sorted.filter((id) => needCount(id) > 0).slice(0, ISV_TOP_NEEDS);
    for (const id of selectedNeeds) if (!top.includes(id)) top.push(id);
    return { top, rest: sorted.filter((id) => !top.includes(id)) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [options.categories, facetCounts, selectedNeeds]);
  const toggleNeed = (id: string) => {
    const n = ISV_BUYER_NEEDS.find((x) => x.id === id);
    if (!n) return;
    const next = new Set(cats);
    if (selectedNeeds.has(id)) {
      for (const c of [...next]) if (needForCategory(c).id === id) next.delete(c);
    } else {
      for (const c of options.categories) if (needForCategory(c).id === id) next.add(c);
    }
    setCats(next);
  };
  const [showMoreApps, setShowMoreApps] = useState(false);
  const [showMoreNeeds, setShowMoreNeeds] = useState(false);


  // Djuplänk: öppna en specifik lösning direkt (t.ex. från AI-sök)
  useEffect(() => {
    if (autoOpened || !openSolutionId || !BC_ISV_SOLUTIONS.length) return;
    const key = slugify(openSolutionId);
    const match = BC_ISV_SOLUTIONS.find(
      (s) => slugify(s.id) === key || slugify(s.name) === key
    );
    if (match) {
      openSolution(match);
      setAutoOpened(true);
    }
  }, [openSolutionId, BC_ISV_SOLUTIONS, autoOpened]);

  // Varje leverantör får en egen rubrik i bokstavsordning, även den med en enda lösning.
  const vendorGroups = useMemo(() => {
    const map = new Map<string, IsvSolution[]>();
    for (const s of filtered) {
      const key = s.vendor.trim() || "Övriga";
      map.set(key, [...(map.get(key) || []), s]);
    }
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0], "sv"));
  }, [filtered]);

  const activeCount =
    cats.size +
    deliveries.size +
    industries.size +
    focus.size +
    kinds.size +
    ceSel.size +
    (showSystemStep ? products.size : 0) +
    statusSel.size +
    (vendorSel ? 1 : 0) +
    (query.trim() ? 1 : 0);

  const clearAll = () => {
    setCats(new Set());
    setDeliveries(new Set());
    setIndustries(new Set());
    setFocus(new Set());
    setKinds(new Set());
    setCeSel(new Set());
    setQuery("");
    setVendorSel("");
    if (showProductFilter) setProducts(new Set());
    setStatusSel(new Set());
  };


  return (
    <div>
      {/* Sök och filter */}
      <div className="rounded-2xl border border-border bg-card shadow-[0_1px_2px_hsl(var(--foreground)/0.04),0_22px_48px_-28px_hsl(var(--foreground)/0.22)] py-7 px-5 sm:py-9 sm:px-8 md:px-10 mb-8">
        <div className="space-y-7">
            <div>
              <label htmlFor="isv-search" className="mb-3 block text-lg font-semibold text-foreground sm:text-xl">
                Beskriv ert problem eller sök produkt och funktion
              </label>
              <div className="relative">
                <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" aria-hidden="true" />
                <input
                  id="isv-search"
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Till exempel: för mycket manuell fakturahantering"
                  aria-describedby="isv-search-help"
                  className="w-full rounded-2xl border-2 border-border bg-background py-4 pl-14 pr-12 text-base text-foreground shadow-sm placeholder:text-muted-foreground focus:border-foreground/60 focus:outline-none focus:ring-4 focus:ring-primary/15 sm:text-lg"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    aria-label="Rensa sökning"
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    <X className="w-5 h-5" />
                  </button>
                )}
              </div>
              <p id="isv-search-help" className="mt-2.5 text-sm text-muted-foreground">Sök med egna ord, en funktion, produkt eller leverantör. Problemfraser kopplas till möjliga behovsområden, inte till en garanti om produktens funktioner.</p>
              <div className="mt-3 flex flex-wrap gap-2" aria-label="Exempel på problem att söka efter">
                {ISV_PROBLEM_SEARCHES.slice(0, 4).map((problem) => <Button key={problem.label} type="button" variant="outline" size="sm" className="h-auto whitespace-normal text-left" onClick={() => setQuery(problem.label)}>{problem.label}</Button>)}
              </div>
              {catalogueSearch(query).problems.length > 0 && <p className="mt-3 text-sm text-muted-foreground" role="status">Söktolkat behov: {catalogueSearch(query).problems.map((problem) => problem.label).join("; ")}. Kontrollera lösningarnas beskrivningar för att se vad som passar.</p>}
            </div>
          {showSystemStep && (
            <section aria-labelledby="isv-step-system">
              <h3 id="isv-step-system" className="text-sm font-semibold text-foreground mb-3">
                Ert system
              </h3>
              <div className="space-y-3">
                {productGroups.filter((g) => !g.collapsed || showMoreApps || g.products.some((p) => products.has(p))).map((g) => (
                  <div key={g.label} className="flex flex-col md:flex-row md:items-start gap-2 md:gap-5">
                    <span className="md:w-40 shrink-0 pt-1.5 text-[11px] font-bold uppercase tracking-[0.15em] text-muted-foreground">
                      {g.label}
                    </span>
                    <div className="flex flex-wrap gap-2 flex-1">
                      {g.products.map((p) => {
                        const active = products.has(p);
                        const count = facetCounts.prod.get(p) || 0;
                        const icon = D365_PRODUCT_BRANDING[p]?.icon;
                        return (
                          <button
                            key={p}
                            type="button"
                            onClick={() => toggle(products, setProducts)(p)}
                            disabled={count === 0 && !active}
                            aria-pressed={active}
                            className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-full border transition-all disabled:opacity-40 disabled:cursor-not-allowed ${
                              active
                                ? "bg-primary/10 text-primary border-primary/30 font-semibold"
                                : "bg-background text-foreground border-border hover:border-primary/40 hover:bg-muted/50"
                            }`}
                          >
                            {icon && <img src={icon} alt="" loading="lazy" className="w-4 h-4 object-contain shrink-0" />}
                            <span>{D365_PRODUCT_BRANDING[p]?.label || p}</span>
                            <span className="text-muted-foreground font-normal">{count}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
                <div className="flex flex-wrap gap-2 md:pl-[11.25rem]">
                  <button
                    type="button"
                    onClick={() => setProducts(new Set())}
                    aria-pressed={products.size === 0}
                    className={`px-3.5 py-1.5 text-xs font-medium rounded-full border transition-all ${
                      products.size === 0
                        ? "bg-primary text-primary-foreground border-primary shadow-sm"
                        : "bg-background text-muted-foreground border-border hover:border-primary/40"
                    }`}
                  >
                    {lockedProducts.length ? "Alla" : "Visa alla tillägg"} ({facetCounts.prodAll})
                  </button>
                  {!showMoreApps && !lockedProducts.length && (
                    <button
                      type="button"
                      onClick={() => setShowMoreApps(true)}
                      className="px-3.5 py-1.5 text-xs font-medium rounded-full border border-dashed border-border text-muted-foreground hover:text-foreground"
                    >
                      Fler appar
                    </button>
                  )}
                </div>
              </div>
            </section>
          )}
          <section aria-labelledby="isv-step-need" className={showSystemStep ? "pt-5 border-t border-border/60" : ""}>
            <h3 id="isv-step-need" className="text-sm font-semibold text-foreground mb-3">
              Vad behöver ni lösa?
            </h3>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              {(showMoreNeeds ? [...needs.top, ...needs.rest] : needs.top).map((id) => {
                const active = selectedNeeds.has(id);
                const count = needCount(id);
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => toggleNeed(id)}
                    disabled={count === 0 && !active}
                    aria-pressed={active}
                    className={`flex min-h-14 items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                      active
                        ? "border-foreground bg-foreground text-background"
                        : "border-border bg-background text-foreground hover:border-foreground/50 hover:bg-muted/50"
                    }`}
                  >
                    <span>{ISV_BUYER_NEEDS.find((n) => n.id === id)?.label || id}</span>
                    <span className={`shrink-0 text-xs font-medium tabular-nums ${active ? "opacity-70" : "text-muted-foreground"}`}>{count}</span>
                  </button>
                );
              })}
            </div>
            {needs.rest.length > 0 && (
              <button
                type="button"
                onClick={() => setShowMoreNeeds((v) => !v)}
                className="mt-3 text-sm font-semibold text-foreground underline underline-offset-4 hover:text-primary"
              >
                {showMoreNeeds ? "Visa färre behov" : `Fler behov (${needs.rest.length})`}
              </button>
            )}
            {selectedNeeds.size > 0 && (
              <div className="mt-4">
                <FilterRow
                  label="Funktion"
                  options={options.categories.filter((c) => selectedNeeds.has(needForCategory(c).id))}
                  selected={cats}
                  onToggle={(c) => {
                    const need = needForCategory(c).id;
                    const ofNeed = options.categories.filter((x) => needForCategory(x).id === need);
                    const next = new Set(cats);
                    if (ofNeed.every((x) => next.has(x))) {
                      ofNeed.forEach((x) => next.delete(x));
                      next.add(c);
                    } else if (next.has(c)) next.delete(c);
                    else next.add(c);
                    setCats(next);
                  }}
                  onClear={() => setCats(new Set())}
                  labelFor={categoryLabelSv}
                  countFor={(c) => facetCounts.cat.get(c) || 0}
                />
              </div>
            )}
          </section>
          <details className="pt-6 border-t border-border/60 group" open={kinds.size + industries.size + (vendorSel ? 1 : 0) + deliveries.size + focus.size + ceSel.size + statusSel.size > 0 || undefined}>
            <summary className="cursor-pointer text-sm font-semibold text-foreground list-none inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 hover:border-primary/40">
              Fler filter <span className="font-normal text-muted-foreground">(bransch, leverantör, lösningstyp, leveransform)</span>
            </summary>
            <div className="space-y-6 mt-5">
          <section aria-labelledby="isv-step-industry">
            <h3 id="isv-step-industry" className="text-sm font-semibold text-foreground mb-1">
              Bransch
            </h3>
            <p className="text-xs text-muted-foreground mb-3">
              Generella lösningar, som e-faktura eller e-signering, är ofta inte märkta med bransch. Välj bransch bara om ni vill avgränsa.
            </p>
            <FilterRow
              label="Bransch"
              options={options.industries}
              selected={industries}
              onToggle={toggle(industries, setIndustries)}
              onClear={() => setIndustries(new Set())}
              imageFor={(n) => INDUSTRY_IMAGES[INDUSTRY_SLUG_BY_NAME.get(n) || ""]}
              countFor={(n) => facetCounts.ind.get(n) || 0}
            />
          </section>
          <section aria-labelledby="isv-step-vendor">
            <h3 id="isv-step-vendor" className="text-sm font-semibold text-foreground mb-1">
              Leverantör
            </h3>
            <p className="text-xs text-muted-foreground mb-3">
              Många leverantörer har flera tillägg. Välj en leverantör för att se alla deras lösningar.
            </p>
            <div className="flex items-center gap-2">
              <select
                value={vendorSel}
                onChange={(e) => setVendorSel(e.target.value)}
                aria-label="Välj leverantör"
                className="w-full sm:w-80 py-2 px-3 text-sm rounded-md border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
              >
                <option value="">Alla leverantörer ({vendorOptions.length})</option>
                {vendorOptions.map((v) => {
                  const n = facetCounts.ven.get(v) || 0;
                  return (
                    <option key={v} value={v} disabled={n === 0 && v !== vendorSel}>
                      {v} ({n})
                    </option>
                  );
                })}
              </select>
              {vendorSel && (
                <button
                  type="button"
                  onClick={() => setVendorSel("")}
                  className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1"
                >
                  <X className="w-3.5 h-3.5" /> Rensa
                </button>
              )}
            </div>
          </section>
            <div>
              <FilterRow
                label="Lösningstyp"
                options={ISV_SOLUTION_KINDS}
                selected={kinds}
                onToggle={toggle(kinds, setKinds)}
                onClear={() => setKinds(new Set())}
                labelFor={(k) => ISV_SOLUTION_KIND_LABEL[k]}
                countFor={(k) => facetCounts.kind.get(k) || 0}
              />
            </div>
              <FilterRow
                label="Leveransform"
                options={options.deliveries}
                selected={deliveries}
                onToggle={toggle(deliveries, setDeliveries)}
                onClear={() => setDeliveries(new Set())}
                labelFor={(d) => DELIVERY_FILTER_LABEL[d]}
              />
              <FilterRow
                label="Område"
                options={["finance", "supply"] as FocusFilter[]}
                selected={focus}
                onToggle={toggle(focus, setFocus)}
                onClear={() => setFocus(new Set())}
                labelFor={(f) => FOCUS_LABEL[f]}
              />
              {options.ceApps.length > 0 && (
                <FilterRow
                  label="CE-applikation"
                  options={options.ceApps}
                  selected={ceSel}
                  onToggle={toggle(ceSel, setCeSel)}
                  onClear={() => setCeSel(new Set())}
                  labelFor={(a) => CE_APP_LABEL[a]}
                />
              )}
          {/* Enda statusfiltret för köpare: endast verifierade av d365.se. Ändrar bara urvalet, aldrig ordningen. */}
          <label className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm font-medium cursor-pointer">
            <input
              type="checkbox"
              className="h-4 w-4 accent-[hsl(var(--accent))]"
              checked={statusSel.has("verified")}
              onChange={(e) => applyStatus(e.target.checked ? "verified" : null)}
            />
            Endast lösningar verifierade av d365.se
          </label>
            </div>
          </details>
        </div>

      </div>

      <div className="mb-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <p className="text-lg font-semibold text-foreground" aria-live="polite">
          {filtered.length === scoped.length ? `${scoped.length} tilläggslösningar` : `${filtered.length} av ${scoped.length} tilläggslösningar`}
        </p>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
          {vendorGroups.length > 0 && (
            <label className="inline-flex cursor-pointer items-center gap-2 text-muted-foreground">
              <input
                type="checkbox"
                checked={groupByVendor}
                onChange={(e) => setGroupByVendor(e.target.checked)}
                className="h-4 w-4 rounded border-border accent-[hsl(var(--cta-orange))]"
              />
              Gruppera per leverantör
            </label>
          )}
          {activeCount > 0 && (
            <button type="button" onClick={clearAll} className="inline-flex items-center gap-1 font-semibold text-foreground underline underline-offset-4 hover:text-primary">
              <X className="h-4 w-4" aria-hidden="true" /> Rensa alla val
            </button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyResultsNextSteps
          sourceTemplate="isv_category"
          message="Inga lösningar matchar valda filter."
          onResetFilters={clearAll}
          resetLabel="Rensa filter"
          broaden={statusSel.size ? { label: "Visa även ej verifierade lösningar", onClick: () => applyStatus(null) } : undefined}
          alternatives={[
            { label: "Hitta relevanta partners", to: "/valjdynamics365partner/" },
            { label: "Starta behovsguiden", to: "/kom-igang/" },
          ]}
          context="Tilläggskatalogen utan träffar"
        />
      ) : groupByVendor && vendorGroups.length > 0 ? (
        <div className="space-y-10">
          {vendorGroups.map(([vendor, list]) => (
            <section key={vendor}>
              <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4 pb-2 border-b border-border">
                <h3 className="text-lg font-semibold text-foreground">
                  {vendor}
                  <span className="ml-2 text-sm font-normal text-muted-foreground">
                    {list.length === 1 ? "1 lösning" : `${list.length} lösningar`}
                  </span>
                </h3>
                {list[0]?.vendorWebsite && (
                  <a
                    href={list[0].vendorWebsite}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-primary hover:underline"
                  >
                    Leverantörens webbplats
                  </a>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {list.map((s) => (
                  <IsvSolutionCard key={s.id} solution={s} vendor={s.vendorSlug ? vendors[s.vendorSlug] : undefined} onOpen={() => openSolution(s)} />
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((s) => (
            <IsvSolutionCard key={s.id} solution={s} vendor={s.vendorSlug ? vendors[s.vendorSlug] : undefined} onOpen={() => openSolution(s)} />
          ))}
        </div>
      )}

      <SolutionDetail
        s={open}
        onClose={() => setOpen(null)}
        vendor={open?.vendorSlug ? vendors[open.vendorSlug] : undefined}
        contacts={contacts}
        onHelp={(s) => setHelpFor(s)}
      />

      {helpFor && (
        <Suspense fallback={null}>
          <PlanContactDialog
            mode="advisory"
            onClose={() => setHelpFor(null)}
            topic={{
              title: "Få hjälp att bedöma om lösningen passar",
              description: "d365.se går igenom ert behov och lösningen manuellt och hör av sig. Inget skickas till leverantören eller någon partner.",
              helpWith: `Bedöma tilläggslösning: ${helpFor.name}`,
              startEvent: "isv_product_help_started",
              submitEvent: "isv_product_help_requested",
              messageLabel: "Vad behöver lösningen klara hos er? (valfritt)",
              hideFocus: true,
              extras: [{ key: "isv_produkt", label: "Lösningen ni tittar på", lines: isvHelpLines(helpFor) }],
              metadata: {
                initial_intent: "IsvRequirement",
                product_id: helpFor.id,
                vendor_slug: helpFor.vendorSlug ?? null,
                information_status: isvInformationStatusOf(helpFor.informationStatus),
                recipient: "d365.se",
                conversion_type: "advisory",
              },
              advisory: { placement: "isv_product_help", cta: "Få hjälp att bedöma om lösningen passar", pageType: "isv_katalog" },
              doneTitle: "Tack, vi har tagit emot ert underlag",
              showDoneSummary: true,
              doneNotes: [
                "d365.se går igenom underlaget manuellt och hör av sig.",
                "Inget har skickats till leverantören eller någon partner. En introduktion görs bara efter ert godkännande.",
              ],
            }}
          />
        </Suspense>
      )}
    </div>
  );
};

export default BcIsvCatalog;
