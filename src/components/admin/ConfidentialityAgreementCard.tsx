import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { formatDateYYYYMMDD } from "@/lib/utils";
import { Switch } from "@/components/ui/switch";
import { CONFIDENTIALITY_ACTIVE_KEY, CONFIDENTIALITY_TEXT_KEY, agreementVersion } from "@/lib/advisoryIntake";

/** Thomas egen avtalstext för större rådgivningsuppdrag. Ingen standardtext finns: tomt betyder att avtalet väntar på hans text. */
export default function ConfidentialityAgreementCard({ token, onSessionExpired }: { token: string | null; onSessionExpired: () => void }) {
  const { toast } = useToast();
  const [saved, setSaved] = useState<{ value: string; updated_at: string | null; active: boolean } | null>(null);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);

  const call = async (payload: Record<string, unknown>) => {
    const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/site-texts`, {
      method: "POST",
      headers: { apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ token, ...payload }),
    });
    if (res.status === 401) { onSessionExpired(); throw new Error("Sessionen har gått ut"); }
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.error || "Något gick fel");
    return json;
  };

  const load = async () => {
    const texts: { key: string; value: string; updated_at?: string }[] = (await call({ action: "list" })).texts || [];
    const row = texts.find((t) => t.key === CONFIDENTIALITY_TEXT_KEY);
    const value = (row?.value || "").trim();
    setSaved({ value, updated_at: row?.updated_at ?? null, active: !!value && texts.find((t) => t.key === CONFIDENTIALITY_ACTIVE_KEY)?.value === "1" });
    setDraft(value);
  };
  useEffect(() => { if (token) load().catch(() => setSaved({ value: "", updated_at: null, active: false })); /* eslint-disable-next-line */ }, [token]);

  const save = async () => {
    setBusy(true);
    try {
      await call({ action: "save", key: CONFIDENTIALITY_TEXT_KEY, value: draft.trim() });
      await load();
      toast({ title: draft.trim() ? "Sekretessavtalet är sparat och gäller direkt" : "Sekretessavtalet är borttaget" });
    } catch (e: any) { toast({ title: "Kunde inte spara", description: e.message, variant: "destructive" }); }
    setBusy(false);
  };

  const setActive = async (on: boolean) => {
    setBusy(true);
    try {
      await call({ action: "save", key: CONFIDENTIALITY_ACTIVE_KEY, value: on ? "1" : "" });
      await load();
      toast({ title: on ? "Kunder kan nu godkänna avtalet digitalt" : "Digitalt godkännande är avstängt" });
    } catch (e: any) { toast({ title: "Kunde inte spara", description: e.message, variant: "destructive" }); }
    setBusy(false);
  };

  if (!saved) return null;
  const waiting = !saved.value;
  return (
    <section className={`rounded-md border p-4 text-sm ${waiting ? "border-amber-400 bg-amber-50" : "border-border"}`} data-testid="confidentiality-card">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="font-semibold">Sekretessavtal för större rådgivningsuppdrag</h3>
        {waiting ? <Badge className="bg-amber-500 text-black hover:bg-amber-500">Väntar på din text</Badge> : <Badge variant="outline">{saved.active ? "Digitalt godkännande på" : "Kan läsas och begäras"} · version {agreementVersion(saved.value)}{saved.updated_at ? ` · sparat ${formatDateYYYYMMDD(saved.updated_at)}` : ""}</Badge>}
      </div>
      <p className="mt-1 text-muted-foreground">
        {waiting
          ? "Ingen avtalstext är inlagd. Tills du lägger in din text kan besökare bara kryssa i att de vill ha ett sekretessavtal före mötet, ingen kan godkänna något."
          : "Besökare som anger ett större rådgivningsuppdrag kan läsa texten och be om ett sekretessavtal. Ändrar du texten får den en ny version, och tidigare godkännanden behåller sin text."}
      </p>
      <Textarea className="mt-3 bg-background" rows={waiting ? 5 : 10} maxLength={20000} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Klistra in din avtalstext här." aria-label="Avtalstext" />
      <Button size="sm" className="mt-2" onClick={save} disabled={busy || draft.trim() === saved.value}>{busy ? "Sparar…" : "Spara avtalstext"}</Button>
      {!waiting && (
        <label className="mt-4 flex items-start gap-3 border-t border-border pt-3">
          <Switch checked={saved.active} disabled={busy} onCheckedChange={setActive} aria-label="Digitalt godkännande" />
          <span><span className="font-medium">Digitalt godkännande</span><span className="block text-muted-foreground">{saved.active ? "Kunden godkänner avtalet i formuläret med organisationsnummer, befattning och behörighet. Avtalet gäller när du har godkänt det på ärendet." : "Avstängt. Slå på när avtalstexten är juridiskt granskad. Tills dess kan kunden bara be om avtalet, och du skickar det själv."}</span></span>
        </label>
      )}
    </section>
  );
}
