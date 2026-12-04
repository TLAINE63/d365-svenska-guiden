// Partnerstatistik: var i köpresan besökarna är. Hämtar totalsiffror per stadium via public_buyer_stage_shares,
// som läser stadiet enligt den aktiva versionen av stadiereglerna (Admin → Stadier).
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { buyerStageShares, formatShare, isStageCounts } from "@/lib/buyerStageShares";

export default function BuyerStageShares() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["public-buyer-stage-shares"],
    queryFn: async () => {
      const { data, error } = await (supabase.rpc as any)("public_buyer_stage_shares");
      if (error) throw error;
      return isStageCounts(data) ? buyerStageShares(data) : [];
    },
    staleTime: 10 * 60_000,
  });

  if (isLoading) return <p className="text-sm text-muted-foreground">Laddar köpresan…</p>;
  if (isError) return <p className="text-sm text-muted-foreground">Fördelningen per stadium kunde inte hämtas just nu.</p>;
  if (!data?.length) return null;
  const top = Math.max(...data.map((s) => s.percent), 1);
  const late = data.filter((s) => Number(s.stage) >= 4).reduce((sum, s) => sum + s.percent, 0);

  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <h3 className="font-semibold">Var i köpresan är besökarna?</h3>
      <p className="mt-1 text-sm text-muted-foreground">
        Andel av sidvisningarna per stadium, utifrån vilka sidor besökarna läser. {formatShare(late)} av
        sidvisningarna gäller stadium 4–7, där köparen strukturerar behov, jämför lösningar och utvärderar partners.
      </p>
      <ol className="mt-4 space-y-3">
        {data.map((s) => (
          <li key={s.stage}>
            <div className="mb-1 flex justify-between gap-3 text-sm">
              <span>
                <span className="font-medium">{s.stage}. {s.name}</span>
                <span className="block text-xs text-muted-foreground">{s.question}</span>
              </span>
              <span className="whitespace-nowrap font-semibold tabular-nums">{formatShare(s.percent)}</span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-accent transition-all duration-700" style={{ width: `${(s.percent / top) * 100}%` }} />
            </div>
          </li>
        ))}
      </ol>
      <p className="mt-4 text-xs text-muted-foreground">
        Stadiet beskriver sidans innehåll, inte en bekräftad köpavsikt. Sidor för partners, administration och ren navigation räknas inte med.
      </p>
    </div>
  );
}
