import { useEffect, useState } from "react";
import { Lock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CONFIDENTIALITY_ACTIVE_KEY, CONFIDENTIALITY_TEXT_KEY, INTAKE_QUESTIONS, agreementToHtml, agreementVersion, cleanOrgNumber, type IntakeInput } from "@/lib/advisoryIntake";

export interface IntakeState {
  on: boolean; answers: Record<string, string>; requested: boolean; accepted: boolean; authority: boolean; orgNumber: string; title: string;
  /** Avtalstexten, och om den kan godkännas digitalt. Hämtas från textbanken. */
  agreement: string | null; active: boolean; loadFailed?: boolean;
}
export const EMPTY_INTAKE: IntakeState = { on: false, answers: {}, requested: false, accepted: false, authority: false, orgNumber: "", title: "", agreement: null, active: false };

/** Klasser för avtalstexten där den visas (formulär och ärendevy). */
export const AGREEMENT_PROSE = "text-xs leading-relaxed [&_h3]:mb-1 [&_h3]:text-sm [&_h3]:font-semibold [&_h4]:mb-1 [&_h4]:mt-3 [&_h4]:font-semibold [&_h5]:mt-2 [&_h5]:font-semibold [&_p]:mb-2 [&_ul]:mb-2 [&_ul]:list-disc [&_ul]:pl-5";

/** Det som skickas till submit-inquiry, eller ett felmeddelande att visa. */
export function intakePayload(s: IntakeState): { intake: IntakeInput | null; error?: string } {
  if (!s.on) return { intake: null };
  if (INTAKE_QUESTIONS.some((q) => !s.answers[q.key])) return { intake: null, error: "Besvara de fyra frågorna om uppdraget." };
  if (!s.requested) return { intake: { ...s.answers, confidentiality: "none", version: null } };
  if (s.loadFailed) return { intake: null, error: "Sekretessavtalet kunde inte hämtas. Försök igen." };
  if (!(s.agreement && s.active)) return { intake: { ...s.answers, confidentiality: "requested", version: null } };
  if (!cleanOrgNumber(s.orgNumber)) return { intake: null, error: "Ange organisationsnummer med tio siffror." };
  if (!s.title.trim()) return { intake: null, error: "Ange er befattning." };
  if (!s.authority) return { intake: null, error: "Bekräfta att ni har behörighet att ingå avtalet för företaget." };
  if (!s.accepted) return { intake: null, error: "Godkänn sekretessavtalet innan ni skickar, eller avmarkera att ni önskar ett sekretessavtal." };
  return { intake: { ...s.answers, confidentiality: "accepted", version: agreementVersion(s.agreement), org_number: s.orgNumber, title: s.title.trim(), authority: true } };
}

/**
 * Frivilligt steg i "Ställ en fråga till Thomas": fyra frågor om uppdraget och sekretess.
 * Avtalstexten läses direkt från textbanken, så besökaren läser och godkänner alltid den aktuella texten.
 */
export default function AdvisoryIntakeStep({ state, onChange, reload = 0 }: { state: IntakeState; /** Ökas när servern avvisat inskicket, så att den aktuella texten hämtas igen. */ reload?: number; onChange: (next: IntakeState | ((prev: IntakeState) => IntakeState)) => void }) {
  const [loading, setLoading] = useState(false);
  const [retry, setRetry] = useState(0);
  const set = (patch: Partial<IntakeState>) => onChange((prev) => ({ ...prev, ...patch }));

  useEffect(() => {
    if (!state.on) return;
    let live = true;
    setLoading(true);
    supabase.from("site_texts").select("key,value").in("key", [CONFIDENTIALITY_TEXT_KEY, CONFIDENTIALITY_ACTIVE_KEY]).then(({ data, error }) => {
      if (!live) return;
      if (error) { onChange((prev) => ({ ...prev, loadFailed: true, accepted: false })); setLoading(false); return; }
      const text = (data?.find((r) => r.key === CONFIDENTIALITY_TEXT_KEY)?.value || "").trim() || null;
      const active = !!text && data?.find((r) => r.key === CONFIDENTIALITY_ACTIVE_KEY)?.value === "1";
      onChange((prev) => (prev.agreement === text && prev.active === active && !prev.loadFailed ? prev : { ...prev, agreement: text, active, accepted: prev.agreement === text && prev.accepted, loadFailed: false }));
      setLoading(false);
    });
    return () => { live = false; };
  }, [state.on, reload, retry]); // eslint-disable-line react-hooks/exhaustive-deps

  const digital = !!state.agreement && state.active;
  return (
    <section className="rounded-md border border-border p-3 text-sm" data-testid="advisory-intake">
      <label className="flex items-start gap-2 cursor-pointer">
        <Checkbox checked={state.on} onCheckedChange={(v) => set({ on: v === true })} className="mt-0.5" />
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
          <div className="rounded-md bg-muted/40 p-3" data-testid="intake-confidentiality">
            <p className="flex items-center gap-2 font-semibold"><Lock className="h-4 w-4 text-accent" aria-hidden="true" />Trygg och konfidentiell rådgivning</p>
            <p className="mt-2 text-xs text-muted-foreground">Vi förstår att diskussioner om affärssystem, befintliga leverantörer, investeringsplaner och interna utmaningar kan vara affärskänsliga. Därför erbjuder vi ett kostnadsfritt, ömsesidigt sekretessavtal inför vår dialog.</p>
            <p className="mt-2 text-xs text-muted-foreground">Vi delar aldrig information om ert företag eller era planer med Microsoft, partners eller andra leverantörer utan ert godkännande, såvida vi inte är skyldiga enligt lag.</p>
            <label className="mt-3 flex items-start gap-2 cursor-pointer">
              <Checkbox checked={state.requested} onCheckedChange={(v) => set({ requested: v === true })} className="mt-0.5" />
              <span className="font-medium">Vi önskar ett sekretessavtal (NDA) före mötet.</span>
            </label>
            {loading ? <p className="mt-2 text-xs text-muted-foreground">Hämtar sekretessavtalet…</p> : state.loadFailed ? (
              <p className="mt-2 text-xs">Sekretessavtalet kunde inte hämtas. <button type="button" className="font-semibold underline underline-offset-4" onClick={() => setRetry((n) => n + 1)}>Försök igen</button></p>
            ) : state.agreement ? (
              <details className="mt-2">
                <summary className="cursor-pointer text-xs font-semibold underline underline-offset-4">Läs sekretessavtalet</summary>
                <div className={`mt-2 max-h-64 overflow-y-auto rounded-md border border-border bg-background p-3 ${AGREEMENT_PROSE}`} tabIndex={0} aria-label="Sekretessavtal" dangerouslySetInnerHTML={{ __html: agreementToHtml(state.agreement) }} />
              </details>
            ) : null}
            {state.requested && !loading && !state.loadFailed && (digital ? (
              <div className="mt-3 space-y-3 border-t border-border pt-3">
                <p className="text-xs text-muted-foreground">Ni kan godkänna avtalet direkt här. Det börjar gälla när Moveahead AB har godkänt samma version, och då får ni en kopia per e-post.</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div><Label htmlFor="intake-org">Organisationsnummer *</Label><Input id="intake-org" className="mt-1" inputMode="numeric" placeholder="556000-0000" maxLength={13} value={state.orgNumber} onChange={(e) => set({ orgNumber: e.target.value })} /></div>
                  <div><Label htmlFor="intake-title">Befattning *</Label><Input id="intake-title" className="mt-1" maxLength={120} value={state.title} onChange={(e) => set({ title: e.target.value })} /></div>
                </div>
                <label className="flex items-start gap-2 cursor-pointer">
                  <Checkbox checked={state.authority} onCheckedChange={(v) => set({ authority: v === true })} className="mt-0.5" />
                  <span>Jag bekräftar att jag har behörighet att ingå avtalet för företaget.</span>
                </label>
                <label className="flex items-start gap-2 cursor-pointer">
                  <Checkbox checked={state.accepted} onCheckedChange={(v) => set({ accepted: v === true })} className="mt-0.5" />
                  <span>Jag godkänner sekretessavtalet för vårt företags räkning (version {agreementVersion(state.agreement!)}).</span>
                </label>
              </div>
            ) : <p className="mt-2 text-xs text-muted-foreground">Thomas återkommer med avtalet före mötet.</p>)}
            <p className="mt-3 text-xs italic text-muted-foreground">Har ni ett eget sekretessavtal använder vi gärna det efter gemensam genomgång.</p>
          </div>
        </div>
      )}
    </section>
  );
}
