import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useIsvSolutions, useIsvVendors } from "@/hooks/useIsvSolutions";
import IsvSolutionCard from "@/components/isv/IsvSolutionCard";
import { isvSolutionsForIndustry } from "@/lib/industryIsvSolutions";

interface Props {
  industry: string;
}

const INITIAL_LIMIT = 6;

/**
 * Renders published ISV add-on solutions tagged for a given standard industry
 * at the bottom of branschguide articles. Pulls live from the catalog and orders
 * neutrally (alphabetically via isvSolutionsForIndustry).
 */
const IndustryIsvListInline = ({ industry }: Props) => {
  const all = useIsvSolutions();
  const vendors = useIsvVendors();
  const [expanded, setExpanded] = useState(false);

  const matching = useMemo(() => isvSolutionsForIndustry(all, industry), [all, industry]);

  if (matching.length === 0) return null;

  const visible = expanded ? matching : matching.slice(0, INITIAL_LIMIT);
  const remaining = matching.length - visible.length;

  return (
    <section className="not-prose my-10 border-y border-border py-6">
      <h3 className="mb-2 text-lg font-semibold text-foreground">
        Branschinriktade tilläggsprodukter för {industry} ({matching.length})
      </h3>
      <p className="mb-5 text-sm text-muted-foreground">
        Tilläggslösningar i d365.se:s katalog som leverantören har angett för {industry.toLowerCase()}.
      </p>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {visible.map((solution) => (
          <IsvSolutionCard
            key={solution.id}
            solution={solution}
            variant="compact"
            vendor={solution.vendorSlug ? vendors[solution.vendorSlug] : undefined}
          />
        ))}
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-4 text-sm">
        {remaining > 0 && (
          <button
            type="button"
            onClick={() => setExpanded(true)}
            className="font-semibold text-primary underline-offset-4 hover:underline"
          >
            Visa alla {matching.length} tilläggsprodukter
          </button>
        )}
        <Link to="/tillagg/" className="font-semibold text-primary underline-offset-4 hover:underline">
          Utforska hela tilläggskatalogen
        </Link>
      </div>
    </section>
  );
};

export default IndustryIsvListInline;