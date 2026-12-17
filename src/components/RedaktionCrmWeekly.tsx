import { useEffect, useState } from "react";
import { Download, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { crmLastDownload, defaultFromDate } from "@/lib/adminExports";
import { downloadCrmPackage, stockholmToday } from "@/lib/crmPackage";

/** Datum och klockslag i Stockholmstid, ÅÅÅÅ-MM-DD HH:MM. */
export function stockholmDateTime(iso: string): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Stockholm", dateStyle: "short", timeStyle: "short" }).format(new Date(iso));
}

interface Props {
  token: string;
  onUnauthorized: () => void;
}

/** Veckorutinen överst i Redaktionen: synka Snitcher, ladda sedan ned CRM-paketet. Endast admin. */
export default function RedaktionCrmWeekly({ token, onUnauthorized }: Props) {
  const [busy, setBusy] = useState<"sync" | "zip" | null>(null);
  const [synced, setSynced] = useState<string | null>(null);
  const [from, setFrom] = useState(defaultFromDate);
  const [lastDownloaded, setLastDownloaded] = useState(crmLastDownload);
  const [syncNote, setSyncNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [zipNote, setZipNote] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    void supabase.from("editor_news_import_state").select("last_completed_at").eq("id", "snitcher").maybeSingle()
      .then(({ data }) => setSynced(data?.last_completed_at ?? null));
  }, []);

  const sync = async () => {
    setBusy("sync");
    setSyncNote(null);
    try {
      const { data, error } = await supabase.functions.invoke("sync-snitcher-visits", { body: { token } });
      if (error) {
        const status = error.context instanceof Response ? error.context.status : 0;
        if (status === 401 || status === 403) { setSyncNote({ ok: false, text: "Synken kräver admininloggning." }); onUnauthorized(); return; }
        throw error;
      }
      if (data?.error || !data?.syncedAt) throw new Error("sync");
      setSynced(data.syncedAt);
      setSyncNote({ ok: true, text: "Snitcher är synkat." });
    } catch {
      setSyncNote({ ok: false, text: "Synken misslyckades. Försök igen om en stund." });
    } finally {
      setBusy(null);
    }
  };

  const download = async () => {
    setBusy("zip");
    setZipNote(null);
    try {
      const names = await downloadCrmPackage(token, from);
      setLastDownloaded(stockholmToday());
      setZipNote({ ok: true, text: `Paketet är nedladdat med ${names.length} filer.` });
    } catch (e) {
      if (String((e as Error)?.message) === "401") { setZipNote({ ok: false, text: "Nedladdningen kräver admininloggning." }); onUnauthorized(); }
      else setZipNote({ ok: false, text: "Nedladdningen misslyckades. Inget paket sparades." });
    } finally {
      setBusy(null);
    }
  };

  const gap = lastDownloaded && lastDownloaded < from ? lastDownloaded : null;
  const note = (n: { ok: boolean; text: string } | null) =>
    n && <p role={n.ok ? "status" : "alert"} className={`text-sm ${n.ok ? "text-muted-foreground" : "text-destructive"}`}>{n.text}</p>;

  return (
    <Card className="mb-6 border-border shadow-none" data-testid="crm-weekly">
      <CardHeader className="pb-4">
        <CardTitle as="h2" className="text-xl">Veckorutin för Claude CRM</CardTitle>
        <CardDescription className="max-w-prose">Kör dessa två steg en gång i veckan för att hålla CRM:et uppdaterat med nya företagsbesök, leads och efterfrågedata.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid gap-5 md:grid-cols-2">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="outline" disabled={!!busy} onClick={sync} className="gap-2">
                <RefreshCw className={`h-4 w-4 ${busy === "sync" ? "animate-spin" : ""}`} aria-hidden="true" />
                {busy === "sync" ? "Synkar…" : "1. Synka Snitcher"}
              </Button>
              <p className="text-sm text-muted-foreground" data-testid="crm-weekly-synced">
                {synced ? `Senaste lyckade synk: ${stockholmDateTime(synced)}` : "Ingen synk registrerad ännu"}
              </p>
            </div>
            <p className="text-sm text-muted-foreground">Hämtar in de senaste identifierade B2B-besökarna och deras sidvisningar till databasen.</p>
            {note(syncNote)}
          </div>
          <div className="space-y-2">
            <div className="flex flex-wrap items-end gap-3">
              <div className="w-full space-y-1.5 sm:w-44">
                <Label htmlFor="crm-weekly-from">Från datum</Label>
                <Input id="crm-weekly-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
              </div>
              <Button disabled={!!busy || !from} onClick={download} className="max-w-full gap-2 whitespace-normal">
                <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                {busy === "zip" ? "Hämtar…" : "2. Ladda ned CRM-paket (ZIP)"}
              </Button>
            </div>
            <p className="text-sm text-muted-foreground">Besök och händelser hämtas alltid minst 35 dagar bakåt och formulärsvar från 2026-07-01, så inget missas mellan två paket. Månadsstatistiken gäller innevarande och föregående månad. Välj ett tidigare datum om du behöver besök längre bakåt.</p>
            <p className="text-xs text-muted-foreground">
              {lastDownloaded ? `Senast nedladdat: ${lastDownloaded}.` : "Inte nedladdat ännu."}
              {gap && <> Det är mer än en vecka sedan. <button type="button" className="underline underline-offset-2" onClick={() => setFrom(gap)}>Hämta från {gap}</button></>}
            </p>
            {note(zipNote)}
          </div>
        </div>
        <div className="rounded-md border border-border bg-muted/40 p-4 text-sm">
          <p className="font-semibold">Så använder du filerna i Claude CRM:</p>
          <p className="mt-1 text-muted-foreground">Packa upp den nedladdade ZIP-filen och ladda upp CSV-filerna till Claude CRM. Köparstadier (1–7), köpvägar och intresseområden finns redan inbyggda som färdiga kolumner i besöksfilen (besok.csv). README.txt i paketet visar period och antal rader för varje fil.</p>
        </div>
      </CardContent>
    </Card>
  );
}
