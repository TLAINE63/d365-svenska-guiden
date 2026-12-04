import { Sparkles, Users, Briefcase, Workflow, LifeBuoy, TrendingUp, Bot } from "lucide-react";
import { nowrapBrand } from "@/lib/nowrapBrand";
import {
  DELIVERY_FIELDS,
  type DeliveryProfileFieldKey,
  type DeliveryProfileValue,
} from "@/data/deliveryProfileFields";

const ICONS: Record<DeliveryProfileFieldKey, typeof Users> = {
  typicalCustomers: Users,
  typicalProjects: Briefcase,
  deliveryModel: Workflow,
  managedServices: LifeBuoy,
  furtherDevelopment: TrendingUp,
  aiAutomation: Bot,
};

const BUYER_HEADINGS: Record<DeliveryProfileFieldKey, string> = {
  typicalCustomers: "Arbetar de med företag som ert?",
  typicalProjects: "Vilka projekt tar de sig an?",
  deliveryModel: "Hur blir samarbetet i praktiken?",
  managedServices: "Vilket stöd får ni efter starten?",
  furtherDevelopment: "Hur kan lösningen utvecklas vidare?",
  aiAutomation: "Vad kan de bidra med inom AI och automation?",
};

interface Props {
  value: DeliveryProfileValue;
  productLabel: string;
  partnerName: string;
}

/** Publik visning av partnerns leveransprofil för ett produktområde. */
const ProductDeliveryProfile = ({ value, productLabel, partnerName }: Props) => {
  const items = DELIVERY_FIELDS.map((f) => ({
    ...f,
    text: (value[f.key] || "").trim(),
  })).filter((f) => f.text.length > 0);

  if (items.length === 0 && !value.aiSummary) return null;


  return (
    <section aria-labelledby="leveransprofil-rubrik">
      <h2
        id="leveransprofil-rubrik"
        className="text-xl sm:text-2xl font-bold text-foreground mb-2 flex items-center gap-2"
      >
        <Workflow className="w-5 h-5 text-primary" />
        Så kan {partnerName} hjälpa er
      </h2>
      <p className="text-sm text-muted-foreground mb-5 max-w-[72ch]">
        {nowrapBrand(`${productLabel}. Partnerns egna beskrivningar av kunder, uppdrag och samarbete.`)}
      </p>

      {value.aiSummary && (
        <div className="mb-5 rounded-lg border border-border bg-muted/40 p-4 sm:p-5">
          <p className="text-[15px] text-foreground leading-relaxed max-w-[72ch]">{nowrapBrand(value.aiSummary)}</p>
          <div className="mt-2 text-[11px] text-muted-foreground inline-flex items-center gap-1">
            <Sparkles className="w-3 h-3" /> Neutral AI-sammanfattning från d365.se
          </div>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {items.map((item) => {
          const Icon = ICONS[item.key];
          const clean = item.text.replace(/\s+/g, " ");
          const first = clean.split(/(?<=[.!?])\s+(?=[A-ZÅÄÖ])/)[0];
          const preview = first.length > 240 ? `${first.slice(0, 237).replace(/\s+\S*$/, "")}…` : first;
          const hasMore = preview !== clean;
          return (
            <article key={item.key} className="border-t border-border py-5 sm:pr-5">
              <h3 className="text-base font-semibold text-foreground mb-3 flex items-start gap-3">
                <Icon className="mt-0.5 w-5 h-5 text-accent shrink-0" aria-hidden="true" />
                {BUYER_HEADINGS[item.key]}
              </h3>
              <p className="text-sm text-foreground/85 leading-relaxed">{nowrapBrand(preview)}</p>
              {hasMore && <details className="mt-3 text-sm">
                <summary className="cursor-pointer font-medium text-accent">{item.label}: läs partnerns beskrivning</summary>
                <p className="mt-3 text-foreground/85 leading-relaxed whitespace-pre-line">{nowrapBrand(item.text)}</p>
              </details>}
            </article>
          );
        })}
      </div>
    </section>
  );
};

export default ProductDeliveryProfile;
