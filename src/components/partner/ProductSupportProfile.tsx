// Publik sektion: "Support, Förvaltning & Vidareutveckling" per produktområde.
// Texten kommer från partnern, nivån sätts av d365.se.

import { LifeBuoy, TrendingUp, Info } from "lucide-react";
import { nowrapBrand } from "@/lib/nowrapBrand";
import {
  SUPPORT_FIELDS,
  SUPPORT_LEVEL_META,
  SUPPORT_DISCLAIMER,
  type DeliveryProfileFieldKey,
  type DeliveryProfileValue,
} from "@/data/deliveryProfileFields";

const ICONS: Partial<Record<DeliveryProfileFieldKey, typeof LifeBuoy>> = {
  managedServices: LifeBuoy,
  furtherDevelopment: TrendingUp,
};

interface Props {
  value: DeliveryProfileValue;
  productLabel: string;
  partnerName: string;
}

const ProductSupportProfile = ({ value, productLabel, partnerName }: Props) => {
  const items = SUPPORT_FIELDS.map((f) => ({ ...f, text: (value[f.key] || "").trim() })).filter(
    (f) => f.text.length > 0,
  );
  const level = value.supportLevel ? SUPPORT_LEVEL_META[value.supportLevel] : null;

  if (items.length === 0 && !level) return null;

  return (
    <section aria-labelledby="support-forvaltning-rubrik">
      <h2
        id="support-forvaltning-rubrik"
        className="text-xl sm:text-2xl font-bold text-foreground mb-2 flex items-center gap-2"
      >
        <LifeBuoy className="w-5 h-5 text-primary" />
        Vad händer efter att systemet är i drift?
      </h2>
      <p className="text-sm text-muted-foreground mb-4 max-w-[72ch]">
        {nowrapBrand(`${productLabel}. Så beskriver ${partnerName} ert löpande stöd och möjligheterna att utveckla lösningen vidare.`)}
      </p>

      {level && (
        <div className="mb-5">
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-semibold ${level.className}`}
            title={level.description}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${level.dot}`} aria-hidden="true" />
            {level.label}
          </span>
          <p className="text-xs text-muted-foreground mt-2 max-w-[72ch]">{level.description}</p>
        </div>
      )}

      {items.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2">
          {items.map((item) => {
            const Icon = ICONS[item.key] || LifeBuoy;
            const clean = item.text.replace(/\s+/g, " ");
            const first = clean.split(/(?<=[.!?])\s+(?=[A-ZÅÄÖ])/)[0];
            const preview = first.length > 240 ? `${first.slice(0, 237).replace(/\s+\S*$/, "")}…` : first;
            return (
              <article key={item.key} className="border-t border-border py-5 sm:pr-5">
                <h3 className="text-base font-semibold text-foreground mb-3 flex items-start gap-3">
                  <Icon className="mt-0.5 w-5 h-5 text-accent shrink-0" aria-hidden="true" />
                  {item.key === "managedServices" ? "Stöd i den dagliga verksamheten" : "När era behov förändras"}
                </h3>
                <p className="text-sm text-foreground/85 leading-relaxed">{nowrapBrand(preview)}</p>
                {preview !== clean && <details className="mt-3 text-sm">
                  <summary className="cursor-pointer font-medium text-accent">{item.label}: läs partnerns beskrivning</summary>
                  <p className="mt-3 text-foreground/85 leading-relaxed whitespace-pre-line">{nowrapBrand(item.text)}</p>
                </details>}
              </article>
            );
          })}
        </div>
      )}

      <p className="flex items-start gap-1.5 text-xs text-muted-foreground mt-4 max-w-[72ch]">
        <Info className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" aria-hidden="true" />
        <span>{SUPPORT_DISCLAIMER}</span>
      </p>
    </section>
  );
};

export default ProductSupportProfile;
