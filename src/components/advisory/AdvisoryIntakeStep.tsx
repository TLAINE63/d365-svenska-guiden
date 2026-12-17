import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { CONFIDENTIALITY_TEXT_KEY, INTAKE_QUESTIONS, agreementVersion, type IntakeInput } from "@/lib/advisoryIntake";

export interface IntakeState { on: boolean; answers: Record<string, string>; accepted: boolean; requested: boolean; agreement: string | null; loadFailed?: boolean }
export const EMPTY_INTAKE: IntakeState = { on: false, answers: {}, accepted: false, requested: false, agreement: null };

/** Det som skickas till submit-inquiry, eller ett felmeddelande att visa. */
export function intakePayload(s: IntakeState): { intake: IntakeInput | null; error?: string } {
  if (!s.on) return { intake: null };
  if (INTAKE_QUESTIONS.some((q) => !s.answers[q.key])) return { intake: null, error: "Besvara de fyra frågorna om uppdraget." };
  if (s.loadFailed) return { intake: null, error: "Sekretessavtalet kunde inte hämtas. Försök igen." };
  if (s.agreement && !s.accepted) return { intake: null, error: "Godkänn sekretessavtalet innan ni skickar." };
  return { intake: { ...s.answers, confidentiality: s.agreement ? "accepted" : s.requested ? "requested" : "none", version: s.agreement ? agreementVersion(s.agreement) : null } };
}

/**
 * Frivilligt steg i "Ställ en fråga till Thomas": fyra frågor om uppdraget och sekretess.
 * Avtalstexten läses direkt från textbanken, så besökaren godkänner alltid den aktuella texten.
 */
export default function AdvisoryIntakeStep({ state, onChange, reload = 0 }: { state: IntakeState; /** Ökas när servern avvisat inskicket, så att den aktuella texten hämtas igen. */ reload?: number; onChange: (next: IntakeState | ((prev: IntakeState) => IntakeState)) => void }) {
  const [loading, setLoading] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (!state.on) return;
    let live = true;
    setLoading(true);
    supabase.from("site_texts").select("value").eq("key", CONFIDENTIALITY_TEXT_KEY).maybeSingle().then(({ data, error }) => {
      if (!live) return;
      if (error) { onChange((prev) => ({ ...prev, loadFailed: true, accepted: false })); setLoading(false); return; }
      const text = (data?.value || "").trim() || null;
      onChange((prev) => (prev.agreement === text && !prev.loadFailed ? prev : { ...prev, agreement: text, accepted: prev.agreement === text && prev.accepted, loadFailed: false }));
      setLoading(false);
    });
    return () => { live = false; };
  }, [state.on, reload, retry]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <section className="rounded-md border border-border p-3 text-sm" data-testid="advisory-intake">
      <label className="flex items-start gap-2 cursor-pointer">
        <Checkbox checked={state.on} onCheckedChange={(v) => onChange((prev) => ({ ...prev, on: v === true }))} className="mt-0.5" />
        <span><span className="font-semibold">Det gäller ett större rådgivningsuppdrag</span> <span className="block text-xs text-muted-foreground">Kryssa i om ni vill ha Thomas som rådgivare i ett större beslut eller projekt. Då svarar ni på fyra korta frågor och tar ställning till sekretess innan ni bokar tid.</span></span>
      </label>
      {state.on && (
        <div className="mt-4 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            {INTAKE_QUESTIONS.map((q) => (
              <div key={q.key}>
                <Label htmlFor={`intake-${q.key}`}>{q.label} *</Label>
                <select id={`intake-${q.key}`} className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={state.answers[q.key] || ""} onChange={(e) => onChange((prev) => ({ ...prev, answers: { ...prev.answers, [q.key]: e.target.value } }))}>
                  <option value="">Välj</option>
                  {q.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </div>
            ))}
          </div>
          <div>
            <p className="font-semibold">Sekretess</p>
            {loading ? <p className="mt-1 text-xs text-muted-foreground">Hämtar sekretessavtalet…</p> : state.loadFailed ? (
              <p className="mt-1 text-xs">Sekretessavtalet kunde inte hämtas. <button type="button" className="font-semibold underline underline-offset-4" onClick={() => setRetry((n) => n + 1)}>Försök igen</button></p>
            ) : state.agreement ? (
              <>
                <div className="mt-2 max-h-48 overflow-y-auto whitespace-pre-line rounded-md border border-border bg-muted/40 p-3 text-xs" tabIndex={0} aria-label="Sekretessavtal">{state.agreement}</div>
                <label className="mt-2 flex items-start gap-2 cursor-pointer">
                  <Checkbox checked={state.accepted} onCheckedChange={(v) => onChange((prev) => ({ ...prev, accepted: v === true }))} className="mt-0.5" />
                  <span>Jag godkänner sekretessavtalet ovan för vårt företags räkning (version {agreementVersion(state.agreement)}).</span>
                </label>
              </>
            ) : (
              <label className="mt-2 flex items-start gap-2 cursor-pointer">
                <Checkbox checked={state.requested} onCheckedChange={(v) => onChange((prev) => ({ ...prev, requested: v === true }))} className="mt-0.5" />
                <span>Vi vill ha ett sekretessavtal på plats innan vi delar detaljer. <span className="block text-xs text-muted-foreground">Thomas återkommer då med avtalet före mötet.</span></span>
              </label>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
