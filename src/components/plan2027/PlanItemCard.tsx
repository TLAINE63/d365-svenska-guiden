import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import IsvSolutionCard from "@/components/isv/IsvSolutionCard";
import PartnerCardHeader from "@/components/partner/PartnerCardHeader";
import { useIsvSolutions } from "@/hooks/useIsvSolutions";
import { D365_PRODUCT_BRANDING } from "@/data/d365ProductBranding";
import partnerData from "@/data/partnerData.json";
import { nowrapBrand } from "@/lib/nowrapBrand";
import { KORTLISTA_MAX, PARTNER_RELATIONS, PRODUCT_RELATIONS, relationLabel, type Initiative, type PlanItem, type Relation } from "@/lib/plan2027/model";
import type { PlanActions } from "./types";

type FeaturedPartner = { slug: string; name: string; logo_url?: string | null; logo_dark_bg?: boolean | null; is_featured?: boolean | null; applications?: string[] | null; information_status?: string | null; information_verified_at?: string | null };
const FEATURED = (partnerData as FeaturedPartner[]).filter((p) => p.is_featured);
/** Planens produktnycklar till den gemensamma tabellen med Microsofts ikoner. */
const APP_ICON: Record<string, string> = {
  "business-central": "Business Central", "finance-scm": "Finance & Supply Chain Management", sales: "Sales", "customer-insights": "Customer Insights (Marketing)",
  "customer-service": "Customer Service", "field-service": "Field Service", "contact-center": "Contact Center", "project-operations": "Project Operations", commerce: "Commerce", "human-resources": "Human Resources",
};
export const KIND_LABEL: Record<PlanItem["kind"], string> = { ms_app: "Dynamics\u00A0365-produkt", isv: "Tilläggsprodukt", partner: "Partner" };
const sel = "min-h-10 w-full max-w-full rounded-md border border-input bg-card px-2 py-1.5 text-base text-foreground sm:text-sm";
const quiet = "text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline";

/** Kortet för ett sparat alternativ. Återanvänder sajtens publicerade kort, så att nivå och märkning är desamma som i listorna. */
function ItemFace({ item }: { item: PlanItem }) {
  const solutions = useIsvSolutions();
  if (item.kind === "isv") {
    const solution = solutions.find((s) => s.id === item.ref);
    // saveSlot={null}: kortets egen sparknapp skriver till besökarens plan och hör inte hemma inne i planen.
    if (solution) return <IsvSolutionCard solution={solution} variant="compact" heading="h3" saveSlot={null} />;
  }
  if (item.kind === "partner") {
    const p = FEATURED.find((x) => x.slug === item.ref);
    if (p) return (
      <article data-plan-card="partner-premium" className="premium-partner-card flex h-full flex-col overflow-hidden rounded-lg border border-border bg-background text-foreground">
        <PartnerCardHeader partner={p} to={item.url || `/partner/${p.slug}/`} compact className="h-full p-4">
          {p.applications?.length ? <p className="mt-3 text-xs text-muted-foreground">{nowrapBrand(p.applications.slice(0, 3).join(" · "))}</p> : null}
        </PartnerCardHeader>
      </article>
    );
  }
  const icon = item.kind === "ms_app" ? D365_PRODUCT_BRANDING[APP_ICON[item.ref]]?.icon : undefined;
  return (
    <article data-plan-card={item.kind === "partner" ? "partner-basic" : item.kind} className="relative flex h-full flex-col rounded-lg border border-border bg-card p-4 transition-transform duration-300 hover:-translate-y-1">
      <div className="flex items-start gap-3">
        {icon && <img src={icon} alt="" className="h-10 w-10 shrink-0" loading="lazy" />}
        <div className="min-w-0 flex-1">
          <h3 className="break-words text-base font-bold leading-snug text-foreground">{nowrapBrand(item.label)}</h3>
          <p className="mt-0.5 text-xs text-muted-foreground">{item.kind === "partner" ? "Partner, grundprofil" : KIND_LABEL[item.kind]}</p>
        </div>
      </div>
      {item.url && <Link to={item.url} className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-semibold text-foreground after:absolute after:inset-0 after:rounded-lg after:content-[''] hover:text-primary">
        {item.kind === "partner" ? "Visa partnerprofilen" : "Visa produktsidan"}<ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Link>}
    </article>
  );
}

interface Props { item: PlanItem; initiatives: Initiative[]; actions: PlanActions; shortlistFull: boolean; /** Dölj valet av initiativ, t.ex. inne i ett initiativ där flytten görs med en egen länk. */ compact?: boolean; className?: string }

export default function PlanItemCard({ item, initiatives, actions, shortlistFull, compact, className = "" }: Props) {
  const relations = item.kind === "partner" ? PARTNER_RELATIONS : PRODUCT_RELATIONS;
  return (
    <li className={`flex min-w-0 flex-col gap-2 print:gap-0 ${className}`} data-plan-item={item.id}>
      <div className="flex-1 print:hidden"><ItemFace item={item} /></div>
      <div className="grid gap-2 rounded-lg bg-muted/60 p-3 print:hidden">
        <label className="flex min-w-0 flex-col gap-1 text-xs text-muted-foreground">Vad gäller?
          <select className={sel} value={item.relation} aria-label={`Vad gäller för ${item.label}`} onChange={(e) => actions.updateItem(item.id, { relation: e.target.value as Relation })}>
            {relations.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
          </select>
        </label>
        {!compact && initiatives.length > 0 && <label className="flex min-w-0 flex-col gap-1 text-xs text-muted-foreground">Hör till initiativ
          <select className={sel} value={item.initiativeId ?? ""} aria-label={`Initiativ för ${item.label}`} onChange={(e) => actions.moveItem(item.id, e.target.value || null)}>
            <option value="">Inte kopplat till något initiativ</option>
            {initiatives.map((i) => <option key={i.id} value={i.id}>{i.title}</option>)}
          </select>
        </label>}
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          {item.kind === "partner"
            ? <button type="button" className={quiet} aria-pressed={Boolean(item.shortlisted)} disabled={!item.shortlisted && shortlistFull}
                title={!item.shortlisted && shortlistFull ? `Kortlistan rymmer ${KORTLISTA_MAX} partners` : undefined}
                onClick={() => actions.updateItem(item.id, { shortlisted: !item.shortlisted })}>
                {item.shortlisted ? "I kortlistan för jämförelse, ta ur" : shortlistFull ? `Kortlistan är full (${KORTLISTA_MAX})` : "Lägg i kortlistan för jämförelse"}
              </button>
            : <span />}
          <span className="flex items-center gap-4">
            {compact && item.initiativeId && <button type="button" className={quiet} onClick={() => actions.moveItem(item.id, null)}>Ta ur initiativet</button>}
            <button type="button" className={quiet} onClick={() => actions.removeItem(item.id)} aria-label={`Ta bort ${item.label} ur planen`}>Ta bort</button>
          </span>
        </div>
      </div>
      {/* I utskrift ersätts kortet av en rad med samma uppgifter. */}
      <p className="hidden text-sm text-foreground print:block"><strong className="font-semibold">{nowrapBrand(item.label)}</strong> · {item.kind === "partner" ? (item.verified ? "Partner, verifierad" : "Partner, grundprofil") : KIND_LABEL[item.kind]} · {relationLabel(item.kind, item.relation)}{item.kind === "partner" && item.shortlisted ? ", i kortlistan" : ""}</p>
    </li>
  );
}
