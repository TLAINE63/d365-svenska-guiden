import { Link } from "react-router-dom";
import { ArrowRight, Bot } from "lucide-react";
import SourceNote from "@/components/SourceNote";
import { AGENT_CREDITS_SOURCE, AGENT_PRODUCTS, AGENTS_NOT_IN_CALCULATOR, agentsForProduct, type AgentProduct } from "@/data/agentCredits";
import { creditsPerTask } from "@/lib/agentCost";

const usd = (n: number) => n.toLocaleString("sv-SE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/**
 * Produktsidans agenttabell: färdigbyggda agenter och Microsofts uppskattade förbrukning
 * per uppgift. Endast visning; anger aldrig mognadsgrad (GA/Preview) eller svensk tillgänglighet.
 */
export default function ProductAgentCosts({ products, heading, className = "" }: { products: AgentProduct[]; heading?: string; className?: string }) {
  const groups = products.map((key) => ({ meta: AGENT_PRODUCTS.find((p) => p.key === key)!, agents: agentsForProduct(key) })).filter((g) => g.agents.length);
  if (!groups.length) return null;
  const name = groups.map((g) => g.meta.label).join(" och ");
  return (
    <section id="agentkostnad" className={`scroll-mt-24 bg-background py-10 sm:py-14 ${className}`} aria-labelledby="produkt-agentkostnad-heading">
      <div className="container mx-auto max-w-6xl px-4 sm:px-6">
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-accent"><Bot className="h-4 w-4" aria-hidden /> AI-agenter och löpande kostnad</p>
        <h2 id="produkt-agentkostnad-heading" className="mt-2 text-2xl font-bold text-foreground sm:text-3xl">{heading ?? `Vilka färdiga AI-agenter finns för ${name} och vad kostar de?`}</h2>
        <p className="mt-3 max-w-3xl text-muted-foreground">
          Agenterna debiteras per utförd uppgift med Copilot Credits, utöver användarlicensen. Från 2027 beror förbrukningen på hur komplex uppgiften är. Spannen nedan är Microsofts egna uppskattningar.
        </p>
        {groups.map(({ meta, agents }) => (
          <div key={meta.key} className="mt-6">
            {groups.length > 1 && <h3 className="text-lg font-semibold text-foreground">{meta.label}</h3>}
            <p className="mt-1 text-sm text-muted-foreground">Kräver {meta.license}. Ny debitering från {meta.phase}.</p>
            <div className="mt-3 overflow-x-auto rounded-xl border border-border bg-card">
              <table className="w-full min-w-[36rem] text-left text-sm">
                <thead className="bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-semibold">Agent</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Copilot Credits</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Motsvarar i USD</th>
                  </tr>
                </thead>
                <tbody>
                  {agents.map((a) => {
                    const min = creditsPerTask(a, "light")[0];
                    const max = creditsPerTask(a, "heavy")[1];
                    return (
                      <tr key={a.key} className="border-t border-border align-top">
                        <th scope="row" className="px-4 py-3 font-normal">
                          <span className="font-semibold text-card-foreground">{a.name}</span>
                          <span className="mt-0.5 block text-muted-foreground">{a.what}</span>
                        </th>
                        <td className="whitespace-nowrap px-4 py-3 text-foreground">{min === max ? min : `${min}–${max}`} {a.per}</td>
                        <td className="whitespace-nowrap px-4 py-3 text-foreground">{min === max ? usd(min * 0.01) : `${usd(min * 0.01)}–${usd(max * 0.01)}`}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {AGENTS_NOT_IN_CALCULATOR[meta.key] && <p className="mt-2 text-sm text-muted-foreground">{AGENTS_NOT_IN_CALCULATOR[meta.key]}</p>}
          </div>
        ))}
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
          <Link to={`/kostnad/?agenter=${groups[0].meta.key}#agentkostnad`} className="inline-flex items-center gap-2 rounded bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90">
            Räkna på era volymer <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
          <p className="max-w-xl text-sm text-muted-foreground">Vilka agenter som är allmänt tillgängliga eller i förhandsversion och på vilka språk ändras löpande. Kontrollera läget med er partner före beslut.</p>
        </div>
        <SourceNote
          className="mt-6" source={AGENT_CREDITS_SOURCE.name} href={AGENT_CREDITS_SOURCE.url} updated={AGENT_CREDITS_SOURCE.checked}
          method="Lägsta värdet avser en enkel uppgift och högsta en komplex. Räknat på Microsofts listpris 0,01 USD per Copilot Credit, exklusive licenser."
        />
      </div>
    </section>
  );
}
