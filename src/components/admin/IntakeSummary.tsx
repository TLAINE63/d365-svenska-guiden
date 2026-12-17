import { INTAKE_QUESTIONS, confidentialityLabel, intakeLabel, type StoredIntake } from "@/lib/advisoryIntake";
import { formatDateYYYYMMDD } from "@/lib/utils";

/** Svaren från steget för större rådgivningsuppdrag och vad som godkänts om sekretess. Visas bara internt. */
export default function IntakeSummary({ intake }: { intake: StoredIntake | null | undefined }) {
  if (!intake) return null;
  const c = intake.confidentiality;
  return (
    <div className="rounded-md border border-border bg-background p-3 text-sm" data-testid="intake-summary">
      <p className="font-semibold">Större rådgivningsuppdrag</p>
      <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5">
        {INTAKE_QUESTIONS.map((q) => <div key={q.key} className="contents"><dt className="text-muted-foreground">{q.label}</dt><dd>{intakeLabel(q.key, intake[q.key])}</dd></div>)}
        <dt className="text-muted-foreground">Sekretess</dt>
        <dd>{confidentialityLabel(c)}{c?.at ? `, ${formatDateYYYYMMDD(c.at)}` : ""}</dd>
      </dl>
      {c?.text && <details className="mt-2"><summary className="cursor-pointer text-xs underline underline-offset-4">Visa den godkända avtalstexten</summary><p className="mt-2 max-h-48 overflow-y-auto whitespace-pre-line text-xs">{c.text}</p></details>}
    </div>
  );
}
