import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { voteShares, type MfChoice } from "@/lib/miljonfragan";

export interface MfAdminStats {
  question_id: string;
  views: number;
  visitors: number;
  votes: number;
  vote_share: number | string;
  sources: { source: string; visitors: number }[] | null;
  related_clicks: number;
  next_step_clicks: number;
  shares: number;
  homepage_clicks: number;
}

export interface MfStatsQuestion {
  id: string;
  number: number;
  question: string;
  counts: Record<MfChoice, number>;
}

const number = (value: number | string | undefined) => Number(value) || 0;
const percent = (value: number | string | undefined) => `${number(value).toLocaleString("sv-SE", { maximumFractionDigits: 1 })} %`;

/** Summerad statistik per fråga. Inga sessions-id, adresser eller andra besöksuppgifter lämnar servern. */
export default function MiljonfragaStats({ questions, stats, statsError = false }: { questions: MfStatsQuestion[]; stats: MfAdminStats[]; statsError?: boolean }) {
  const [selectedId, setSelectedId] = useState(questions[0]?.id || "");
  useEffect(() => {
    if (!questions.some((question) => question.id === selectedId)) setSelectedId(questions[0]?.id || "");
  }, [questions, selectedId]);
  const byId = new Map(stats.map((row) => [row.question_id, row]));
  const selected = questions.find((question) => question.id === selectedId) || null;
  const selectedStats = selected ? byId.get(selected.id) : undefined;
  const { shares } = voteShares(selected?.counts || {});

  if (!questions.length) return <p className="text-sm text-muted-foreground">Det finns inga frågor att visa statistik för ännu.</p>;

  return (
    <div className="space-y-6">
      {statsError && <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">Statistiken kunde inte hämtas just nu. Frågorna och rösterna nedan går fortfarande att hantera som vanligt.</p>}
      <p className="max-w-4xl text-sm leading-relaxed text-muted-foreground">Besökare är unika besökssessioner på frågans egen sida och på Miljonfrågans huvudsida medan frågan var aktuell. Alla besökare ingår. Röstandelen är ungefärlig eftersom röster och besök mäts separat. Klick på fördjupningslänkar och startsidan mäts från 2026-12-17.</p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[62rem] text-sm">
          <thead><tr className="border-b border-border text-left">
            <th className="p-2 font-medium">Nr</th><th className="p-2 font-medium">Fråga</th><th className="p-2 text-right font-medium">Besökare</th><th className="p-2 text-right font-medium">Röster</th><th className="p-2 text-right font-medium">Röstandel</th><th className="p-2 text-right font-medium">Via LinkedIn</th><th className="p-2 text-right font-medium">Fördjupning</th><th className="p-2 text-right font-medium">Rådgivning</th>
          </tr></thead>
          <tbody>{questions.map((question) => {
            const row = byId.get(question.id);
            const linkedin = row?.sources?.find((source) => source.source === "LinkedIn")?.visitors || 0;
            return (
              <tr key={question.id} className={`border-b border-border ${selectedId === question.id ? "bg-muted/60" : ""}`}>
                <td className="p-2 font-semibold">{question.number}</td>
                <td className="max-w-md p-2"><Button type="button" variant="link" className="h-auto whitespace-normal p-0 text-left font-medium" onClick={() => setSelectedId(question.id)}>{question.question || "Ingen frågeställning ännu"}</Button></td>
                <td className="p-2 text-right">{number(row?.visitors)}<span className="block text-xs text-muted-foreground">{number(row?.views)} sidvisningar</span></td>
                <td className="p-2 text-right">{number(row?.votes)}</td>
                <td className="p-2 text-right">{percent(row?.vote_share)}</td>
                <td className="p-2 text-right">{number(linkedin)}</td>
                <td className="p-2 text-right">{number(row?.related_clicks)}</td>
                <td className="p-2 text-right">{number(row?.next_step_clicks)}</td>
              </tr>
            );
          })}</tbody>
        </table>
      </div>

      {selected && (
        <section aria-labelledby="mf-stats-vald" className="grid gap-6 rounded-lg border border-border bg-muted/30 p-5 lg:grid-cols-2">
          <div>
            <h3 id="mf-stats-vald" className="text-lg font-semibold">Miljonfråga {selected.number}: trafikkällor</h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {selectedStats?.sources?.length ? selectedStats.sources.map((source) => <Badge key={source.source} variant="secondary">{source.source}: {number(source.visitors)} besökare</Badge>) : <p className="text-sm text-muted-foreground">Inga registrerade besök ännu.</p>}
            </div>
            <dl className="mt-5 grid grid-cols-2 gap-4 text-sm">
              <div><dt className="text-muted-foreground">Delningar</dt><dd className="text-xl font-semibold">{number(selectedStats?.shares)}</dd></div>
              <div><dt className="text-muted-foreground">Klick från startsidan</dt><dd className="text-xl font-semibold">{number(selectedStats?.homepage_clicks)}</dd></div>
            </dl>
          </div>
          <div>
            <h3 className="text-lg font-semibold">Svarsfördelning</h3>
            <ul className="mt-3 space-y-2">{shares.map((share) => (
              <li key={share.choice} className="grid grid-cols-[1.5rem_minmax(0,1fr)_4rem] items-center gap-2 text-sm">
                <span className="font-semibold">{share.choice}</span>
                <span className="h-2 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full bg-primary" style={{ width: `${share.percent}%` }} /></span>
                <span className="text-right">{share.votes} · {share.percent} %</span>
              </li>
            ))}</ul>
          </div>
        </section>
      )}
    </div>
  );
}
