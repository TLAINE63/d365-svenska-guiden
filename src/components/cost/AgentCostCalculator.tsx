import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Bot } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import SourceNote from "@/components/SourceNote";
import {
  AGENT_CREDITS_SOURCE, AGENT_PRODUCTS, AGENTS_NOT_IN_CALCULATOR, COMPLEXITIES, COMPLEXITY_LABEL, MCP_CREDITS_PER_CALL,
  agentsForProduct, isAgentProduct, type AgentProduct, type Complexity,
} from "@/data/agentCredits";
import { agentCost, cleanVolume, creditsPerTask, usdToSek } from "@/lib/agentCost";

const int = (n: number) => Math.round(n).toLocaleString("sv-SE");
const usd = (n: number) => { const d = n < 100 && !Number.isInteger(n) ? 2 : 0; return `${n.toLocaleString("sv-SE", { minimumFractionDigits: d, maximumFractionDigits: d })}\u00A0USD`; };
const span = (a: number, b: number, f: (n: number) => string) => (a === b ? f(a) : `${f(a)} – ${f(b)}`);

/**
 * Kalkyl för löpande agentkostnad på /kostnad/. Volymer börjar på noll och produkten
 * väljs i adressen (?agenter=), så produktsidor kan länka direkt till sin egen vy.
 */
export default function AgentCostCalculator() {
  const [params, setParams] = useSearchParams();
  const raw = params.get("agenter");
  const product: AgentProduct = isAgentProduct(raw) ? raw : "bc";
  const [volumes, setVolumes] = useState<Record<string, string>>({});
  const [levels, setLevels] = useState<Record<string, Complexity>>({});
  const [rate, setRate] = useState("");

  const agents = agentsForProduct(product);
  const meta = AGENT_PRODUCTS.find((p) => p.key === product)!;
  const result = useMemo(
    () => agentCost(agents.map((a) => ({ key: a.key, perMonth: cleanVolume(volumes[a.key]), complexity: levels[a.key] ?? "light" }))),
    [agents, volumes, levels],
  );
  const sekRate = Number(rate.replace(",", ".")) || null;
  const sekMin = usdToSek(result.minUsdYear, sekRate);
  const sekMax = usdToSek(result.maxUsdYear, sekRate);
  const hasVolume = result.lines.length > 0;

  const choose = (key: AgentProduct) =>
    setParams((prev) => { const next = new URLSearchParams(prev); next.set("agenter", key); return next; }, { replace: true, preventScrollReset: true });

  return (
    <section id="agentkostnad" className="scroll-mt-24 border-t border-border bg-background py-10 sm:py-14" aria-labelledby="agentkostnad-heading">
      <div className="container mx-auto max-w-6xl px-4 sm:px-6">
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-accent"><Bot className="h-4 w-4" aria-hidden /> Löpande AI-kostnad</p>
        <h2 id="agentkostnad-heading" className="mt-2 text-2xl font-bold text-foreground sm:text-3xl">Vad kostar AI-agenterna i Dynamics{"\u00A0"}365 per månad?</h2>
        <p className="mt-3 max-w-3xl text-muted-foreground">
          Från 2027 debiterar Microsoft sina färdigbyggda agenter efter hur komplex varje uppgift är, inte med en fast förbrukning per åtgärd. Det är en rörlig kostnad utöver användarlicenserna. Ange era volymer så ser ni spannet enligt Microsofts egna uppskattningar.
        </p>

        <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Välj produkt">
          {AGENT_PRODUCTS.map((p) => (
            <button
              key={p.key} type="button" onClick={() => choose(p.key)} aria-pressed={p.key === product}
              className={`rounded border px-3 py-1.5 text-sm font-medium transition-colors ${p.key === product ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground hover:bg-secondary/60"}`}
            >
              {p.label}
            </button>
          ))}
        </div>
        <p className="mt-3 text-sm text-muted-foreground">Kräver {meta.license}. Ny debitering från {meta.phase}.</p>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
          <div className="space-y-4">
            {agents.map((a) => {
              const level = levels[a.key] ?? "light";
              const [min, max] = creditsPerTask(a, level);
              return (
                <div key={a.key} className="rounded-xl border border-border bg-card p-4 sm:p-5">
                  <h3 className="font-semibold text-card-foreground">{a.name}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{a.what}</p>
                  <div className="mt-4 grid gap-4 sm:grid-cols-[minmax(0,13rem)_1fr]">
                    <div>
                      <Label htmlFor={`vol-${a.key}`} className="text-sm">Antal {a.unitPlural} per månad</Label>
                      <Input
                        id={`vol-${a.key}`} type="number" inputMode="numeric" min={0} step={1} placeholder="0"
                        value={volumes[a.key] ?? ""} onFocus={(e) => e.currentTarget.select()}
                        onChange={(e) => setVolumes((v) => ({ ...v, [a.key]: e.target.value }))}
                        className="mt-1 text-base"
                      />
                    </div>
                    {!a.flat && (
                      <fieldset>
                        <legend className="text-sm font-medium text-foreground">Komplexitet</legend>
                        <div className="mt-1 flex flex-wrap gap-2">
                          {COMPLEXITIES.map((c) => (
                            <button
                              key={c} type="button" aria-pressed={c === level} onClick={() => setLevels((l) => ({ ...l, [a.key]: c }))}
                              className={`rounded border px-3 py-2 text-sm transition-colors ${c === level ? "border-accent bg-accent/10 font-semibold text-foreground" : "border-border bg-background text-muted-foreground hover:text-foreground"}`}
                            >
                              {COMPLEXITY_LABEL[c]}
                            </button>
                          ))}
                        </div>
                        {a.levels && <p className="mt-2 text-xs text-muted-foreground">{a.levels[level]}</p>}
                      </fieldset>
                    )}
                  </div>
                  <p className="mt-3 text-sm text-foreground">
                    Microsofts uppskattning: <strong className="whitespace-nowrap">{span(min, max, int)} credits</strong> {a.per}
                    <span className="text-muted-foreground"> ({span(min * 0.01, max * 0.01, usd)})</span>
                  </p>
                  {a.note && <p className="mt-1 text-xs text-muted-foreground">{a.note}</p>}
                </div>
              );
            })}
            {AGENTS_NOT_IN_CALCULATOR[product] && <p className="text-sm text-muted-foreground">{AGENTS_NOT_IN_CALCULATOR[product]}</p>}
          </div>

          <div className="h-fit rounded-xl border border-primary/40 bg-card p-5 sm:p-6 lg:sticky lg:top-28" aria-live="polite">
            <h3 className="text-lg font-semibold text-card-foreground">Uppskattad agentkostnad för {meta.label}</h3>
            {hasVolume ? (
              <dl className="mt-4 space-y-4">
                <div>
                  <dt className="text-sm text-muted-foreground">Copilot Credits per månad</dt>
                  <dd className="text-xl font-bold text-foreground" data-testid="agent-credits">{span(result.minCredits, result.maxCredits, int)}</dd>
                </div>
                <div>
                  <dt className="text-sm text-muted-foreground">Kostnad per månad</dt>
                  <dd className="text-xl font-bold text-foreground" data-testid="agent-usd-month">{span(result.minUsdMonth, result.maxUsdMonth, usd)}</dd>
                </div>
                <div>
                  <dt className="text-sm text-muted-foreground">Kostnad per år</dt>
                  <dd className="text-2xl font-bold text-foreground" data-testid="agent-usd-year">{span(result.minUsdYear, result.maxUsdYear, usd)}</dd>
                  {sekMin !== null && sekMax !== null && (
                    <dd className="mt-1 text-sm text-foreground" data-testid="agent-sek-year">Cirka {span(sekMin, sekMax, (n) => `${int(n)}\u00A0kr`)} per år med er kurs</dd>
                  )}
                </div>
              </dl>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">Ange minst en volym så visas spannet här.</p>
            )}
            <div className="mt-5 border-t border-border pt-4">
              <Label htmlFor="agent-kurs" className="text-sm">Växelkurs, kronor per USD (valfritt)</Label>
              <Input id="agent-kurs" type="text" inputMode="decimal" placeholder="Ange aktuell kurs" value={rate} onChange={(e) => setRate(e.target.value)} className="mt-1 text-base" />
              <p className="mt-1 text-xs text-muted-foreground">Microsoft anger priset i USD. Vi räknar om till kronor först när ni anger en kurs.</p>
            </div>
            <ul className="mt-5 list-disc space-y-1.5 pl-5 text-xs text-muted-foreground">
              <li>Räknat på Microsofts listpris 0,01 USD per Copilot Credit vid löpande betalning. Förköpt kapacitet och avtalspris kan avvika.</li>
              <li>Användarlicenser, införande och förvaltning ingår inte.</li>
              <li>Anrop till MCP-verktyg i Business{"\u00A0"}Central, Finance & Operations och Commerce kostar {String(MCP_CREDITS_PER_CALL).replace(".", ",")} credits per anrop och ingår inte.</li>
              <li>Microsoft kallar samtliga värden uppskattningar. Faktisk förbrukning beror på era dokument och er datakvalitet.</li>
            </ul>
          </div>
        </div>

        <SourceNote
          className="mt-6" source={AGENT_CREDITS_SOURCE.name} href={AGENT_CREDITS_SOURCE.url} updated={AGENT_CREDITS_SOURCE.checked}
          method={`Microsofts besked är publicerat ${AGENT_CREDITS_SOURCE.published}. Kalkylen multiplicerar er volym med Microsofts uppskattade intervall, utan egna påslag.`}
        />
      </div>
    </section>
  );
}
