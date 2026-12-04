import { useId, useState } from "react";
import { Check, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { supabase } from "@/integrations/supabase/client";
import { formContextBody } from "@/lib/sessionPages";
import { trackFunnelEvent } from "@/utils/trackFunnelEvent";
import { signalBuyerActivityForPath } from "@/lib/buyerEvents";

export const SEND_RESULT_CONSENT = "Jag godkänner att d365.se sparar mina uppgifter för att skicka resultatet.";
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface SendResultPayload { tool: string; lines: string[]; pdf_base64?: string }

interface Props {
  /** Bygger det som ska mejlas när besökaren skickar; null = inget resultat att skicka ännu. */
  build: () => Promise<SendResultPayload | null> | SendResultPayload | null;
  sourcePage: string;
  /** Verktygets namn i mätningen. */
  trackTool: string;
  onSent?: () => void;
  onMissing?: () => void;
}

/**
 * "Skicka resultatet till mig": e-post plus valfritt namn och företag. Resultatet skickas direkt (Thomas beslut 2026-12-03),
 * privata adresser godtas och månadsbrevet är ett eget frivilligt val med egen bekräftelse.
 */
export default function SendResultForm({ build, sourcePage, trackTool, onSent, onMissing }: Props) {
  const id = useId();
  const [f, setF] = useState({ email: "", name: "", company: "" });
  const [consent, setConsent] = useState(false);
  const [newsletter, setNewsletter] = useState(false);
  const [followUp, setFollowUp] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF((s) => ({ ...s, [k]: e.target.value }));

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    const email = f.email.trim().toLowerCase();
    if (!EMAIL.test(email)) return setError("Ange en giltig e-postadress.");
    if (!consent) return setError("Godkänn att vi sparar uppgifterna för att kunna skicka resultatet.");
    setError(null); setSending(true);
    try {
      const payload = await build();
      if (!payload) { onMissing?.(); setSending(false); return; }
      const { data, error: fnErr } = await supabase.functions.invoke("send-result-summary", {
        body: { ...payload, email, name: f.name.trim(), company: f.company.trim(), consent: true, consent_text: SEND_RESULT_CONSENT, newsletter_optin: newsletter, follow_up: followUp, source_page: sourcePage, tool_context: formContextBody().tool_context },
      });
      if (fnErr || !data?.ok) throw new Error(data?.error || "fel");
      if (newsletter) {
        // Månadsbrevet har egen bekräftelse; misslyckas anmälan ska resultatet ändå räknas som skickat.
        await supabase.functions.invoke("newsletter-subscribe", { body: { email, first_name: f.name.trim(), company: f.company.trim(), source_page: (formContextBody().source_page as string | undefined) ?? sourcePage, consent_text_version: "nl-2026-11" } }).catch(() => {});
      }
      trackFunnelEvent({ event_type: "engagement", event_name: "send_result_submit", metadata: { tool: trackTool, follow_up: followUp, newsletter, source_page: sourcePage } });
      if (newsletter) trackFunnelEvent({ event_type: "engagement", event_name: "newsletter_submit", metadata: { placement: "send_result", source_page: sourcePage } });
      signalBuyerActivityForPath("send_result_submitted", window.location.pathname);
      setDone(true);
      onSent?.();
    } catch (x) {
      setError(x instanceof Error && x.message !== "fel" ? x.message : "Det gick inte att skicka. Försök igen.");
    }
    setSending(false);
  };

  if (done) {
    return (
      <p className="flex items-start gap-3 rounded-xl border border-accent/30 bg-accent/5 p-4 text-sm leading-relaxed" role="status">
        <Check className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden />
        <span>Resultatet är skickat till {f.email.trim()}. Hittar du det inte inom några minuter, titta i skräpposten.{newsletter ? " Månadsbrevet bekräftar du via en länk i ett separat mejl." : ""}</span>
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="sm:col-span-3">
          <label htmlFor={`${id}-email`} className="mb-1.5 block text-sm font-medium">E-post</label>
          <Input id={`${id}-email`} type="email" required maxLength={255} autoComplete="email" placeholder="namn@foretag.se" value={f.email} onChange={set("email")} className="h-12 bg-background text-base" />
        </div>
        <div className="sm:col-span-3 grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor={`${id}-name`} className="mb-1.5 block text-sm font-medium">Namn <span className="font-normal text-muted-foreground">(valfritt)</span></label>
            <Input id={`${id}-name`} maxLength={100} autoComplete="name" value={f.name} onChange={set("name")} className="h-11 bg-background" />
          </div>
          <div>
            <label htmlFor={`${id}-company`} className="mb-1.5 block text-sm font-medium">Företag <span className="font-normal text-muted-foreground">(valfritt)</span></label>
            <Input id={`${id}-company`} maxLength={200} autoComplete="organization" value={f.company} onChange={set("company")} className="h-11 bg-background" />
          </div>
        </div>
      </div>
      <div className="space-y-2.5">
        <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-foreground">
          <Checkbox checked={consent} onCheckedChange={(v) => setConsent(v === true)} className="mt-0.5 shrink-0" aria-required />
          <span>{SEND_RESULT_CONSENT} Läs mer i vår <a href="/dataskydd/" className="underline underline-offset-2">dataskyddspolicy</a>.</span>
        </label>
        <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-muted-foreground">
          <Checkbox checked={newsletter} onCheckedChange={(v) => setNewsletter(v === true)} className="mt-0.5 shrink-0" />
          <span>Skicka även månadsbrevet med prisuppdateringar och nya jämförelser.</span>
        </label>
        <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-muted-foreground">
          <Checkbox checked={followUp} onCheckedChange={(v) => setFollowUp(v === true)} className="mt-0.5 shrink-0" />
          <span>Thomas Laine på d365.se får gärna höra av sig om resultatet.</span>
        </label>
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <div>
        <Button type="submit" disabled={sending} className="h-12 px-6 text-base"><Mail className="h-4 w-4" aria-hidden />{sending ? "Skickar…" : "Skicka resultatet"}</Button>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">Dina uppgifter lämnas inte till någon partner.</p>
      </div>
    </form>
  );
}
