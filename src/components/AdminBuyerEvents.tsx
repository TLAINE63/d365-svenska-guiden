// Genomförda aktiviteter i Admin → Stadier (köpresan Del F): antal per händelse och de senaste raderna per session.
import { PAGE_STAGE_LABELS, type PageStage } from "@/lib/pageStage";

export interface BuyerEventRow {
  created_at: string;
  session_id: string;
  event_type: string;
  tool: string;
  stage: string | null;
  product_tags: string[];
  existing_customer_context: boolean;
  is_internal: boolean;
}

const EVENT_LABELS: Record<string, string> = {
  tool_started: "Påbörjat verktyg",
  tool_completed: "Genomfört verktyg",
  partner_compare: "Partnerjämförelse",
  shortlist_created: "Kortlista skapad",
  kravspec_downloaded: "Kravspecifikation nedladdad",
  plan_saved: "Plan sparad",
  send_result_submitted: "Resultat skickat per mejl",
  request_submitted: "Förfrågan skickad",
  second_opinion_submitted: "Second opinion skickad",
  contact_submitted: "Kontaktformulär skickat",
  booking_click: "Klick på bokningslänken",
  newsletter_submitted: "Nyhetsbrev",
};

const when = (iso: string) => `${iso.slice(0, 10)} ${iso.slice(11, 16)}`;

export default function AdminBuyerEvents({ events }: { events: BuyerEventRow[] }) {
  const groups = new Map<string, { type: string; tool: string; total: number; internal: number }>();
  for (const e of events) {
    const key = `${e.event_type}|${e.tool}`;
    const g = groups.get(key) ?? { type: e.event_type, tool: e.tool, total: 0, internal: 0 };
    g.total += 1;
    if (e.is_internal) g.internal += 1;
    groups.set(key, g);
  }
  const summary = [...groups.values()].sort((a, b) => a.tool.localeCompare(b.tool) || a.type.localeCompare(b.type));

  return (
    <section aria-labelledby="genomforda-aktiviteter" className="rounded-lg border border-border bg-card p-5">
      <h2 id="genomforda-aktiviteter" className="text-xl font-semibold">Genomförda aktiviteter, senaste 30 dagarna</h2>
      <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
        En påbörjad eller genomförd aktivitet sparas högst en gång per besökssession och verktyg. Här sparas ingen bolagsidentitet och inga kontaktuppgifter.
        Här ingår guider, behovsanalyser, kravspecifikationer, kalkyler, jämförelse, kortlista, sparad plan, formulär och bokningsklick. Interna besök visas här men är märkta.
      </p>
      {events.length === 0 ? <p className="mt-3 text-sm">Inga händelser än.</p> : (
        <>
          <ul className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
            {summary.map((g) => (
              <li key={`${g.type}|${g.tool}`} className="flex items-center justify-between gap-3 rounded-md border border-border px-3 py-2">
                <span>{EVENT_LABELS[g.type] ?? g.type}{g.tool ? `, ${g.tool}` : ""}</span>
                <span className="shrink-0 tabular-nums"><span className="font-semibold">{g.total}</span>{g.internal > 0 && <span className="text-muted-foreground"> (varav {g.internal} interna)</span>}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 max-h-80 overflow-auto rounded-md border border-border">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-muted-foreground">
                  <th className="px-3 py-2 font-medium">Tid (UTC)</th><th className="px-3 py-2 font-medium">Händelse</th><th className="px-3 py-2 font-medium">Verktyg</th><th className="px-3 py-2 font-medium">Stadium</th><th className="px-3 py-2 font-medium">Session</th><th className="px-3 py-2 font-medium">Internt</th>
                </tr>
              </thead>
              <tbody>
                {events.slice(0, 100).map((e) => (
                  <tr key={`${e.session_id}|${e.event_type}|${e.tool}`} className="border-b border-border last:border-0">
                    <td className="whitespace-nowrap px-3 py-1.5 tabular-nums">{when(e.created_at)}</td>
                    <td className="px-3 py-1.5">{EVENT_LABELS[e.event_type] ?? e.event_type}</td>
                    <td className="px-3 py-1.5">{e.tool}</td>
                    <td className="px-3 py-1.5">{e.stage ? PAGE_STAGE_LABELS[e.stage as PageStage] ?? e.stage : ""}</td>
                    <td className="px-3 py-1.5 font-mono text-xs">{e.session_id}</td>
                    <td className="px-3 py-1.5">{e.is_internal ? "Ja" : ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
