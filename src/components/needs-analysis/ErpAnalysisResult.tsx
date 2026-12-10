import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BrainCircuit, Check, Compass, Gauge, Layers, ListChecks, Puzzle, Target, Users } from "lucide-react";
import { nowrapBrand } from "@/lib/nowrapBrand";
import {
  COMPLEXITY_LABELS, COMPLEXITY_TEXT, FOCUS_AREAS, dimensionLevel, focusColumns, nextSteps, outcomeHeadline,
  partnerTypes, timelineNote, type ErpOutcome,
} from "@/lib/erpAnalysisResult";

export interface ErpAnalysisResultProps {
  outcome: ErpOutcome;
  isCloseCall: boolean;
  securityLevel: string;
  reasons: string[];
  indicationBasis: string[];
  addonTriggers: string[];
  complexityLevel: number;
  riskLevel: string;
  scores: { structure: number; operative: number; maturity: number; growth: number };
  factors: { structure: string[]; operative: string[]; maturity: string[]; growth: string[] };
  businessModel: string;
  employees: string;
  industry: string;
  geography: string;
  timeline: string;
  situationReason: string;
  /** Challenge areas the visitor rated, in their own wording. */
  challenges: { title: string; level: string }[];
  aiInterest: string;
  aiAmbitions: string[];
  aiAreas: string[];
  aiNextSteps: string[];
  /** Only passed when the optional deepening questions were answered. */
  aiMaturity?: { level: string; summary: string };
}

const card = "plan2027-card rounded-xl border border-border bg-card p-5 sm:p-7";

function SectionTitle({ icon: Icon, eyebrow, children }: { icon: typeof Gauge; eyebrow: string; children: ReactNode }) {
  return (
    <div className="mb-5 flex items-start gap-3">
      <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted text-accent" aria-hidden>
        <Icon className="h-5 w-5" />
      </span>
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">{eyebrow}</p>
        <h3 className="text-lg font-semibold leading-snug text-foreground sm:text-xl">{children}</h3>
      </div>
    </div>
  );
}

function CheckList({ items }: { items: string[] }) {
  return (
    <ul className="space-y-2">
      {items.map((item) => (
        <li key={item} className="flex items-start gap-2.5 text-sm leading-relaxed text-foreground">
          <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden />
          <span>{nowrapBrand(item)}</span>
        </li>
      ))}
    </ul>
  );
}

function Chips({ items }: { items: string[] }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {items.map((item) => (
        <li key={item} className="rounded-full border border-border bg-muted px-3 py-1 text-xs font-medium text-foreground">{nowrapBrand(item)}</li>
      ))}
    </ul>
  );
}

const ErpAnalysisResult = (p: ErpAnalysisResultProps) => {
  const headline = outcomeHeadline(p.outcome);
  const level = Math.min(4, Math.max(1, p.complexityLevel));
  const levelText = COMPLEXITY_TEXT[level];
  const columns = focusColumns(p.outcome);
  const product = columns.length === 1 ? columns[0] : null;
  const partners = partnerTypes({ product, complexityLevel: level, riskLevel: p.riskLevel, businessModel: p.businessModel, industry: p.industry });
  const steps = nextSteps(p.outcome, p.addonTriggers.length > 0);
  const note = timelineNote(p.timeline);
  const dimensions = [
    { name: "Struktur", hint: "Bolag, länder, internhandel och konsolidering", ...dimensionLevel(p.scores.structure, 100), factors: p.factors.structure },
    { name: "Verksamhet och flöden", hint: "Det operativa djupet i er affärsmodell", ...dimensionLevel(p.scores.operative, 100), factors: p.factors.operative },
    { name: "IT och integrationer", hint: "Egen IT-organisation och affärskritiska kopplingar", ...dimensionLevel(p.scores.maturity, 50), factors: p.factors.maturity },
    { name: "Tillväxt och förändringstryck", hint: "Storlek, nuvarande system och det som skaver idag", ...dimensionLevel(p.scores.growth, 100), factors: p.factors.growth },
  ];
  const significant = p.challenges.filter((c) => /betydande/i.test(c.level));
  const some = p.challenges.filter((c) => /viss/i.test(c.level));
  const facts = [
    { label: "Komplexitet", value: `Nivå ${level} av 4`, sub: COMPLEXITY_LABELS[level] },
    { label: "Projektrisk", value: p.riskLevel, sub: "Bedömd utifrån komplexitet och egen IT" },
    { label: "Underlagets säkerhet", value: p.securityLevel, sub: "Hur mycket av analysen ni har besvarat" },
    { label: "Tidplan", value: p.timeline || "Ej angiven", sub: "Er egen bedömning" },
  ];
  const profile = [
    ["Verksamhetsmodell", p.businessModel], ["Bransch", p.industry], ["Storlek", p.employees], ["Geografi", p.geography],
  ].filter(([, v]) => v);
  const hasAi = !!p.aiInterest || p.aiAmbitions.length > 0 || p.aiAreas.length > 0;

  return (
    <div className="plan2027 space-y-5 rounded-2xl p-3 sm:space-y-6 sm:p-6" data-erp-analysis-result>
      <header className="plan2027-header rounded-xl p-6 sm:p-10">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">Vägledande ERP-analys</p>
        <h2 data-heading className="mt-3 max-w-3xl text-2xl font-bold leading-tight sm:text-4xl">{nowrapBrand(headline.title)}</h2>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground">{nowrapBrand(headline.lead)}</p>
        <dl className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {facts.map((f) => (
            <div key={f.label} className="rounded-lg border border-border bg-white/5 p-4">
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{f.label}</dt>
              <dd className="mt-1.5 text-lg font-semibold leading-snug">{f.value}</dd>
              <dd className="mt-1 text-xs leading-snug text-muted-foreground">{f.sub}</dd>
            </div>
          ))}
        </dl>
        {profile.length > 0 && (
          <p className="mt-6 text-sm text-muted-foreground">
            {profile.map(([k, v], i) => (
              <span key={k}>{i > 0 && " · "}<span className="text-foreground">{v}</span></span>
            ))}
          </p>
        )}
      </header>

      <section className={card}>
        <SectionTitle icon={Compass} eyebrow="Systemindikation">Därför pekar svaren dit</SectionTitle>
        {p.reasons.length > 0 ? <CheckList items={p.reasons.slice(0, 6)} /> : (
          <p className="text-sm text-muted-foreground">Svaren ger ännu inga tydliga skäl åt något håll.</p>
        )}
        {p.isCloseCall && p.outcome !== "För tidigt att avgöra" && (
          <p className="mt-4 rounded-lg border border-border bg-muted p-4 text-sm leading-relaxed text-foreground">
            <strong>Gränsland:</strong> {nowrapBrand("svaren väger nästan lika för Business Central och Finance & Supply Chain Management. Båda kan vara aktuella.")}
          </p>
        )}
        {p.indicationBasis.length > 0 && (
          <div className="mt-6 border-t border-border pt-5">
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">Indikationen bygger främst på</p>
            <Chips items={p.indicationBasis} />
          </div>
        )}
      </section>

      <section className={card}>
        <SectionTitle icon={Gauge} eyebrow="Komplexitetsprofil">Nivå {level} av 4: {COMPLEXITY_LABELS[level]}</SectionTitle>
        <p className="max-w-3xl text-sm leading-relaxed text-foreground">{levelText.text}</p>
        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          {dimensions.map((d) => (
            <div key={d.name} className="rounded-lg border border-border p-4">
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-sm font-semibold text-foreground">{d.name}</p>
                <p className="text-sm font-semibold text-foreground">{d.level}</p>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted" role="presentation">
                <div className="h-full rounded-full bg-accent" style={{ width: `${Math.max(6, d.percent)}%` }} />
              </div>
              <p className="mt-2 text-xs text-muted-foreground">{d.hint}</p>
              {d.factors.length > 0 && (
                <ul className="mt-3 space-y-1 text-xs text-foreground">
                  {d.factors.slice(0, 4).map((f) => <li key={f} className="flex gap-2"><span aria-hidden className="text-accent">•</span>{f}</li>)}
                </ul>
              )}
            </div>
          ))}
        </div>
        <div className="mt-6 grid gap-5 border-t border-border pt-6 sm:grid-cols-2">
          <div>
            <p className="mb-3 text-sm font-semibold text-foreground">Det talar för er</p>
            <CheckList items={levelText.strengths} />
          </div>
          <div>
            <p className="mb-3 text-sm font-semibold text-foreground">Att tänka på</p>
            <ul className="space-y-2">
              {levelText.gaps.map((g) => (
                <li key={g} className="flex items-start gap-2.5 text-sm leading-relaxed text-foreground"><span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-muted-foreground" />{g}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {(p.challenges.length > 0 || p.situationReason.trim()) && (
        <section className={card}>
          <SectionTitle icon={Target} eyebrow="Era utmaningar">Det här behöver lösningen klara</SectionTitle>
          {p.situationReason.trim() && (
            <blockquote className="mb-5 border-l-2 border-accent pl-4 text-sm italic leading-relaxed text-foreground">{p.situationReason.trim()}</blockquote>
          )}
          <div className="grid gap-5 sm:grid-cols-2">
            {significant.length > 0 && (
              <div>
                <p className="mb-3 text-sm font-semibold text-foreground">Betydande utmaningar</p>
                <CheckList items={significant.map((c) => c.title)} />
              </div>
            )}
            {some.length > 0 && (
              <div>
                <p className="mb-3 text-sm font-semibold text-foreground">Vissa utmaningar</p>
                <CheckList items={some.map((c) => c.title)} />
              </div>
            )}
          </div>
          {significant.length > 0 && (
            <p className="mt-5 text-sm leading-relaxed text-muted-foreground">Gör de betydande utmaningarna till skallkrav i kravspecifikationen och be varje partner visa hur de har löst dem hos en liknande kund.</p>
          )}
        </section>
      )}

      {(columns.length > 0 || p.addonTriggers.length > 0) && (
        <section className={card}>
          <SectionTitle icon={Layers} eyebrow="Trolig omfattning">Det här bör lösningen täcka</SectionTitle>
          {columns.length > 0 && (
            <div className={`grid gap-5 ${columns.length > 1 ? "sm:grid-cols-2" : ""}`}>
              {columns.map((key) => (
                <div key={key}>
                  <p className="mb-3 text-sm font-semibold text-foreground">{nowrapBrand(FOCUS_AREAS[key].name)}</p>
                  <CheckList items={FOCUS_AREAS[key].items} />
                </div>
              ))}
            </div>
          )}
          {p.addonTriggers.length > 0 && (
            <div className={columns.length > 0 ? "mt-6 border-t border-border pt-5" : ""}>
              <p className="mb-1 flex items-center gap-2 text-sm font-semibold text-foreground"><Puzzle className="h-4 w-4 text-accent" aria-hidden />Tillägg och kompletteringar att utreda</p>
              <p className="mb-3 text-sm text-muted-foreground">De här behoven löses ofta med tilläggslösningar eller andra Dynamics 365-appar utöver standardsystemet.</p>
              <Chips items={p.addonTriggers} />
            </div>
          )}
        </section>
      )}

      <section className={card}>
        <SectionTitle icon={BrainCircuit} eyebrow="AI och automation">Era prioriteringar för AI</SectionTitle>
        {hasAi ? (
          <div className="space-y-5">
            {p.aiMaturity && (
              <div className="rounded-lg border border-border bg-muted p-4">
                <p className="text-sm font-semibold text-foreground">AI-mognad: {p.aiMaturity.level}</p>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{p.aiMaturity.summary}</p>
              </div>
            )}
            {p.aiInterest && <p className="text-sm text-foreground"><span className="text-muted-foreground">Intresse: </span><strong>{p.aiInterest}</strong></p>}
            {p.aiAmbitions.length > 0 && (
              <div>
                <p className="mb-3 text-sm font-semibold text-foreground">Det här vill ni uppnå</p>
                <CheckList items={p.aiAmbitions} />
              </div>
            )}
            {p.aiAreas.length > 0 && (
              <div>
                <p className="mb-3 text-sm font-semibold text-foreground">Områden ni vill utforska</p>
                <Chips items={p.aiAreas} />
              </div>
            )}
            {p.aiNextSteps.length > 0 && (
              <div className="border-t border-border pt-5">
                <p className="mb-3 text-sm font-semibold text-foreground">Så tar ni det vidare</p>
                <CheckList items={p.aiNextSteps} />
              </div>
            )}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Ni har inte angett några prioriteringar för AI. Det påverkar inte systemindikationen.</p>
        )}
      </section>

      <section className={card}>
        <SectionTitle icon={Users} eyebrow="Partnerval">Partner att leta efter</SectionTitle>
        <ul className="grid gap-3 sm:grid-cols-2">
          {partners.map((partner) => (
            <li key={partner.label} className="rounded-lg border border-border p-4">
              <p className="text-sm font-semibold text-foreground">{nowrapBrand(partner.label)}</p>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{nowrapBrand(partner.description)}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className={`${card} print:hidden`}>
        <SectionTitle icon={ListChecks} eyebrow="Vägen framåt">Rekommenderade nästa steg</SectionTitle>
        {note && <p className="mb-5 text-sm leading-relaxed text-foreground">{note}</p>}
        <ol className="space-y-3">
          {steps.map((s, i) => (
            <li key={s.title} className="flex flex-col gap-3 rounded-lg border border-border p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-foreground text-xs font-semibold text-background" aria-hidden>{i + 1}</span>
                <div>
                  <p className="text-sm font-semibold text-foreground">{s.title}</p>
                  <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">{s.text}</p>
                </div>
              </div>
              {s.to && s.cta && (
                <Link to={s.to} className="inline-flex shrink-0 items-center gap-1.5 self-start text-sm font-semibold text-primary hover:underline sm:self-center">
                  {s.cta}<ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              )}
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
};

export default ErpAnalysisResult;
