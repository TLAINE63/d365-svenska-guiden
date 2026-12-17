import { useState } from "react";
import { Button } from "@/components/ui/button";
import { INTAKE_QUESTIONS, NDA_STATES, agreementToHtml, confidentialityLabel, intakeLabel, ndaState, type NdaState, type StoredIntake } from "@/lib/advisoryIntake";
import { AGREEMENT_PROSE } from "@/components/advisory/AdvisoryIntakeStep";
import { formatDateYYYYMMDD } from "@/lib/utils";

const TONE: Record<NdaState, string> = { requested: "bg-orange-100 text-orange-900", pending: "bg-blue-100 text-blue-900", valid: "bg-green-100 text-green-900" };

/** Svaren från steget för större rådgivningsuppdrag, sekretessavtalets läge och nästa steg för det. Visas bara internt. */
export default function IntakeSummary({ intake, onNdaState }: { intake: StoredIntake | null | undefined; /** Flyttar avtalet ett steg framåt. */ onNdaState?: (state: NdaState) => Promise<unknown> }) {
  const [busy, setBusy] = useState(false);
  if (!intake) return null;
  const c = intake.confidentiality;
  const state = ndaState(c);
  const digital = c?.status === "accepted";
  const next: { to: NdaState; label: string; help: string } | null =
    state === "requested" ? { to: "pending", label: "Avtalet är skickat till kunden", help: "Kunden har bett om ett sekretessavtal. Skicka avtalet och markera det här." }
    : state === "pending" ? (digital
      ? { to: "valid", label: "Godkänn för Moveahead AB", help: "Kunden har godkänt avtalet digitalt. När du godkänner gäller avtalet och kunden får en kopia per e-post." }
      : { to: "valid", label: "Båda parter har godkänt", help: "Avtalet är skickat till kunden. Markera här när båda har godkänt samma version." })
    : null;
  const move = async () => { if (!next || !onNdaState) return; setBusy(true); try { await onNdaState(next.to); } finally { setBusy(false); } };
  return (
    <div className="rounded-md border border-border bg-background p-3 text-sm" data-testid="intake-summary">
      <p className="font-semibold">Större rådgivningsuppdrag</p>
      <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5">
        {INTAKE_QUESTIONS.map((q) => <div key={q.key} className="contents"><dt className="text-muted-foreground">{q.label}</dt><dd>{intakeLabel(q.key, intake[q.key])}</dd></div>)}
        <dt className="text-muted-foreground">Sekretess</dt>
        <dd>{confidentialityLabel(c)}{c?.at ? `, ${formatDateYYYYMMDD(c.at)}` : ""}</dd>
        {digital && <><dt className="text-muted-foreground">Organisationsnummer</dt><dd>{c.org_number || "–"}</dd><dt className="text-muted-foreground">Befattning</dt><dd>{c.title || "–"}</dd></>}
      </dl>
      {state && (
        <div className="mt-3 border-t border-border pt-3" data-testid="nda-state">
          <p className="flex flex-wrap items-center gap-2"><span className="font-medium">Sekretessavtal:</span><span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${TONE[state]}`}>{NDA_STATES[state]}</span>{c?.state_at && <span className="text-xs text-muted-foreground">sedan {formatDateYYYYMMDD(c.state_at)}</span>}</p>
          {next && onNdaState && <><p className="mt-1 text-xs text-muted-foreground">{next.help}</p><Button size="sm" variant="outline" className="mt-2" disabled={busy} onClick={move}>{busy ? "Sparar…" : next.label}</Button></>}
        </div>
      )}
      {c?.text && <details className="mt-2"><summary className="cursor-pointer text-xs underline underline-offset-4">Visa den godkända avtalstexten</summary><div className={`mt-2 max-h-64 overflow-y-auto ${AGREEMENT_PROSE}`} dangerouslySetInnerHTML={{ __html: agreementToHtml(c.text) }} /></details>}
    </div>
  );
}
