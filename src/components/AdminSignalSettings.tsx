// Signalpoäng och aktualitetsviktning i Admin → Stadier (köpresan Del G). Värdena läses av sidklassningen för CRM.
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export interface SignalSettingsData { points: Record<string, number>; recency: { max_days: number; weight: number }[]; completionSince: string }
interface Props { settings: SignalSettingsData; request: (payload: unknown) => Promise<unknown>; onMessage: (text: string) => void }

/** Raderna i den ordning de står i poängtabellen. */
export const SIGNAL_POINT_LABELS: [string, string][] = [
  ["stage1", "Sidvisning stadium 1"],
  ["stage2or3", "Sidvisning stadium 2 eller 3"],
  ["productPage", "Produktsida eller produktartikel (stadium 4–5)"],
  ["repeatProductInterest", "Återkommande direkt produktintresse (samma tagg en annan dag)"],
  ["stage7", "Sidvisning stadium 7 utan genomförd aktivitet"],
  ["profile", "Partnerprofil eller ISV-profil"],
  ["toolStarted", "Påbörjat verktyg"],
  ["partnerCompare", "Genomförd partnerjämförelse"],
  ["calcCompleted", "Genomförd kalkyl, ROI eller matchningstest"],
  ["bookingClick", "Klick på bokningslänk"],
  ["analysisCompleted", "Genomförd behovsanalys, kravspec, beslutsmognad eller befintlig kund-diagnos"],
  ["kravspecDownloaded", "Nedladdad kravspec"],
  ["planSaved", "Plan sparad"],
  ["shortlistCreated", "Skapad kortlista"],
  ["resultSent", "Skickat resultat per mejl"],
  ["formSubmitted", "Inskickad förfrågan, second opinion eller kontaktformulär"],
  ["newsOverview", "Partnernytt, översikten"],
  ["news", "Partnernytt, inlägg"],
  ["caseWithProduct", "Partnernytt, kundcase med produktområde"],
  ["twoCasesSamePartner", "Två kundcase från samma partner inom 30 dagar"],
  ["caseThenProfile", "Kundcase följt av partnerns profil inom 7 dagar"],
];

const bandLabel = (bands: { max_days: number }[], i: number) => `${i === 0 ? 0 : bands[i - 1].max_days + 1}–${bands[i].max_days} dagar`;

export default function AdminSignalSettings({ settings, request, onMessage }: Props) {
  const qc = useQueryClient();
  const [points, setPoints] = useState(settings.points);
  const [recency, setRecency] = useState(settings.recency);
  const [since, setSince] = useState(settings.completionSince);
  const dirty = JSON.stringify({ points, recency, since }) !== JSON.stringify({ points: settings.points, recency: settings.recency, since: settings.completionSince });
  const save = useMutation({
    mutationFn: () => request({ action: "save-signal-settings", points, recency, completion_since: since }),
    onSuccess: () => { onMessage("Signalpoängen är sparad och gäller i nästa klassning."); qc.invalidateQueries({ queryKey: ["page-stages"] }); },
    onError: (e) => onMessage((e as Error).message),
  });
  const num = (v: string, max: number) => Math.min(max, Math.max(0, Math.round(Number(v) || 0)));

  return (
    <section aria-labelledby="signalpoang" className="rounded-lg border border-border bg-card p-5">
      <h2 id="signalpoang" className="text-xl font-semibold">Signalpoäng och aktualitet</h2>
      <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
        Poängen används när CRM frågar efter ett bolags sidvisningar. Samma adress räknas högst en gång per dag. Sidor utan egen rad, till exempel
        partnerlistor i stadium 6, ger 0 poäng. Bekräftad mötesbokning (25) registreras i CRM, inte här. Hög aktivitet betyder inte hög beslutsmognad.
      </p>
      <div className="mt-4 grid gap-x-8 gap-y-1.5 md:grid-cols-2">
        {SIGNAL_POINT_LABELS.map(([key, label]) => (
          <label key={key} className="flex items-center justify-between gap-3 text-sm">
            <span>{label}</span>
            <Input aria-label={label} inputMode="numeric" className="h-9 w-16 shrink-0 text-right tabular-nums" value={points[key] ?? 0}
              onChange={(e) => setPoints((p) => ({ ...p, [key]: num(e.target.value, 100) }))} />
          </label>
        ))}
      </div>
      <h3 className="mt-6 font-semibold">Aktualitetsviktning</h3>
      <p className="mt-1 max-w-3xl text-sm text-muted-foreground">Andel av poängen som räknas i den viktade poängen, efter signalens ålder. Äldre än sista raden ger 0 %. Historiken finns kvar.</p>
      <div className="mt-3 grid gap-x-8 gap-y-1.5 sm:grid-cols-2 md:grid-cols-3">
        {recency.map((b, i) => (
          <label key={b.max_days} className="flex items-center justify-between gap-3 text-sm">
            <span>{bandLabel(recency, i)}</span>
            <span className="flex items-center gap-1">
              <Input aria-label={`Vikt ${bandLabel(recency, i)}`} inputMode="numeric" className="h-9 w-16 text-right tabular-nums" value={Math.round(b.weight * 100)}
                onChange={(e) => setRecency((list) => list.map((x, j) => (j === i ? { ...x, weight: num(e.target.value, 100) / 100 } : x)))} />
              <span aria-hidden="true">%</span>
            </span>
          </label>
        ))}
      </div>
      <label className="mt-6 flex flex-wrap items-center gap-3 text-sm">
        <span className="max-w-xl">Resultatadresser räknas som genomförda aktiviteter från och med (ÅÅÅÅ-MM-DD). Äldre visningar av samma adresser räknas som vanliga sidvisningar.</span>
        <Input aria-label="Aktiveringsdatum för genomförda aktiviteter" className="h-9 w-36 tabular-nums" value={since} onChange={(e) => setSince(e.target.value.trim())} />
      </label>
      <Button className="mt-4" disabled={!dirty || save.isPending || !/^\d{4}-\d{2}-\d{2}$/.test(since)} onClick={() => save.mutate()}>
        <Save className="h-4 w-4" /><span className="ml-1">Spara signalpoäng</span>
      </Button>
    </section>
  );
}
