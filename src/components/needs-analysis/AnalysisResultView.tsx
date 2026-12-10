import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, Compass, Gauge, Layers, ListChecks, Users, type LucideIcon } from "lucide-react";
import { nowrapBrand } from "@/lib/nowrapBrand";

// Shared premium result view for the CRM and customer service needs analyses.
// Display only: every value comes from the page's own scoring.

export interface AnalysisSection {
  icon?: LucideIcon;
  eyebrow: string;
  title: string;
  intro?: string;
  /** Check-marked lines, optionally in titled groups shown side by side. */
  groups?: { title?: string; items: string[] }[];
  chipsTitle?: string;
  chips?: string[];
  note?: string;
  warning?: { title: string; text: string };
}

export interface AnalysisResultViewProps {
  eyebrow: string;
  title: string;
  lead: string;
  facts: { label: string; value: string; sub?: string }[];
  /** Maturity level 1–4, drawn as four segments in the opening. */
  level: number;
  sections: AnalysisSection[];
  partners: { label: string; description: string }[];
  steps: { title: string; text: string; to?: string; cta?: string }[];
  children?: ReactNode;
}

const card = "plan2027-card rounded-xl border border-border bg-card p-5 sm:p-7";

function Title({ icon: Icon, eyebrow, children }: { icon: LucideIcon; eyebrow: string; children: ReactNode }) {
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

const DEFAULT_ICONS = [Compass, Gauge, Layers];

const AnalysisResultView = (p: AnalysisResultViewProps) => {
  const level = Math.min(4, Math.max(1, p.level));
  return (
    <div className="plan2027 space-y-5 rounded-2xl p-3 sm:space-y-6 sm:p-6" data-analysis-result>
      <header className="plan2027-header rounded-xl p-6 sm:p-10">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">{p.eyebrow}</p>
        <h2 data-heading className="mt-3 max-w-3xl text-2xl font-bold leading-tight sm:text-4xl">{nowrapBrand(p.title)}</h2>
        <div className="mt-4 flex gap-1.5" role="img" aria-label={`Nivå ${level} av 4`}>
          {[1, 2, 3, 4].map((i) => (
            <span key={i} className={`h-1.5 w-12 rounded-full ${i <= level ? "bg-accent" : "bg-white/15"}`} />
          ))}
        </div>
        <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground">{nowrapBrand(p.lead)}</p>
        <dl className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {p.facts.map((f) => (
            <div key={f.label} className="rounded-lg border border-border bg-white/5 p-4">
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{f.label}</dt>
              <dd className="mt-1.5 text-lg font-semibold leading-snug">{f.value}</dd>
              {f.sub && <dd className="mt-1 text-xs leading-snug text-muted-foreground">{f.sub}</dd>}
            </div>
          ))}
        </dl>
      </header>

      {p.sections.map((s, index) => {
        const groups = (s.groups || []).filter((g) => g.items.length > 0);
        return (
          <section key={s.title} className={card}>
            <Title icon={s.icon || DEFAULT_ICONS[index % DEFAULT_ICONS.length]} eyebrow={s.eyebrow}>{nowrapBrand(s.title)}</Title>
            {s.intro && <p className="mb-5 max-w-3xl text-sm leading-relaxed text-foreground">{nowrapBrand(s.intro)}</p>}
            {groups.length > 0 && (
              <div className={`grid gap-5 ${groups.length > 1 ? "sm:grid-cols-2" : ""}`}>
                {groups.map((g, gi) => (
                  <div key={g.title || gi}>
                    {g.title && <p className="mb-3 text-sm font-semibold text-foreground">{nowrapBrand(g.title)}</p>}
                    <ul className="space-y-2">
                      {g.items.map((item) => (
                        <li key={item} className="flex items-start gap-2.5 text-sm leading-relaxed text-foreground">
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden />
                          <span>{nowrapBrand(item)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
            {s.warning && (
              <p className="mt-5 rounded-lg border border-border bg-muted p-4 text-sm leading-relaxed text-foreground">
                <strong>{s.warning.title}:</strong> {s.warning.text}
              </p>
            )}
            {s.chips && s.chips.length > 0 && (
              <div className={groups.length > 0 || s.intro ? "mt-6 border-t border-border pt-5" : ""}>
                {s.chipsTitle && <p className="mb-3 text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">{s.chipsTitle}</p>}
                <ul className="flex flex-wrap gap-2">
                  {s.chips.map((c) => (
                    <li key={c} className="rounded-full border border-border bg-muted px-3 py-1 text-xs font-medium text-foreground">{nowrapBrand(c)}</li>
                  ))}
                </ul>
              </div>
            )}
            {s.note && <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{s.note}</p>}
          </section>
        );
      })}

      <section className={card}>
        <Title icon={Users} eyebrow="Partnerval">Partner att leta efter</Title>
        <ul className="grid gap-3 sm:grid-cols-2">
          {p.partners.map((partner) => (
            <li key={partner.label} className="rounded-lg border border-border p-4">
              <p className="text-sm font-semibold text-foreground">{nowrapBrand(partner.label)}</p>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{nowrapBrand(partner.description)}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className={`${card} print:hidden`}>
        <Title icon={ListChecks} eyebrow="Vägen framåt">Rekommenderade nästa steg</Title>
        <ol className="space-y-3">
          {p.steps.map((s, i) => (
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
      {p.children}
    </div>
  );
};

export default AnalysisResultView;
