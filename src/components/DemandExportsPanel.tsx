import { useEffect, useState } from "react";
import BookingClicksTable from "@/components/admin/BookingClicksTable";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { crmFromDate, crmLastDownload, defaultFromDate, previousMonth } from "@/lib/adminExports";
import { supabase } from "@/integrations/supabase/client";
import { downloadCrmPackage, snitcherCsv, stockholmToday } from "@/lib/crmPackage";

/** CSV-exporter (admin). Nyckeln finns bara på servern; panelen skickar inloggningstoken. */
const DATE_EXPORTS = [
  { id: "leads", label: "Förfrågningar", fn: "export-demand-leads", extra: "", file: "d365se-forfragningar" },
  { id: "events", label: "Händelser", fn: "export-demand-events", extra: "&company=1", file: "d365se-handelser-foretag" },
] as const;

interface Props {
  token: string;
  /** Redaktionen: paketknappen ligger i veckorutinen överst, här visas bara enskilda filer. */
  packageAbove?: boolean;
  onUnauthorized: () => void;
}

export default function DemandExportsPanel({ token, onUnauthorized, packageAbove = false }: Props) {
  const [month, setMonth] = useState(previousMonth());
  const [busy, setBusy] = useState<string | null>(null);
  const [allFrom, setAllFrom] = useState(() => (packageAbove ? defaultFromDate() : crmFromDate()));
  const [lastDownloaded, setLastDownloaded] = useState(crmLastDownload);
  const [allNote, setAllNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [synced, setSynced] = useState<string | null>(null);
  useEffect(() => {
    void supabase.from("editor_news_import_state").select("last_completed_at").eq("id", "snitcher").maybeSingle().then(({ data }) => setSynced(data?.last_completed_at ?? null));
  }, []);

  const downloadSnitcher = async () => {
    setBusy("snitcher");
    setError(null);
    try {
      const { data, error: fnError } = await supabase.functions.invoke("manage-partner-reports", {
        body: { action: "list_all_visitors", token, period_start: allFrom, period_end: stockholmToday() },
      });
      if (fnError || data?.error) {
        if (data?.error === "Unauthorized" || /401/.test(String(fnError?.message))) {
          setError("Exporterna kräver admininloggning.");
          onUnauthorized();
        } else {
          setError("Exporten misslyckades.");
        }
        return;
      }
      const csv = snitcherCsv(data.companies || []);
      const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `d365se-snitcher-besokare-${allFrom}-${stockholmToday()}.csv`;
      a.click();
      URL.revokeObjectURL(a.href);
    } catch {
      setError("Exporten misslyckades.");
    } finally {
      setBusy(null);
    }
  };

  const download = async (id: string, query: string, file: string) => {
    setBusy(id);
    setError(null);
    try {
      const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/${query}`, { headers: { Authorization: `Bearer ${token}` } });
      if (res.status === 401) {
        setError("Exporterna kräver admininloggning.");
        onUnauthorized();
        return;
      }
      if (!res.ok) {
        setError(res.status === 400 ? "Ogiltigt datum eller månad." : "Exporten misslyckades.");
        return;
      }
      const blob = await res.blob();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `${file}.csv`;
      a.click();
      URL.revokeObjectURL(a.href);
    } catch {
      setError("Exporten misslyckades.");
    } finally {
      setBusy(null);
    }
  };

  /** En zip med alla CRM-filer, se downloadCrmPackage. */
  const downloadAll = async () => {
    setBusy("all");
    setError(null);
    setAllNote(null);
    try {
      const names = await downloadCrmPackage(token, allFrom);
      setLastDownloaded(stockholmToday());
      setAllNote(`Med i paketet: ${names.join(", ")}.`);
    } catch (e) {
      if (String((e as Error)?.message) === "401") { setError("Exporterna kräver admininloggning."); onUnauthorized(); }
      else setError("Exporten misslyckades.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-6">
      {packageAbove ? (
        <div className="space-y-2">
          <h2 className="text-xl font-semibold">Export till CRM</h2>
          <p className="text-sm text-muted-foreground max-w-prose">Hela CRM-paketet laddar du ned i Veckorutin för Claude CRM högst upp på sidan. Här finns de enskilda filerna, om du bara behöver en av dem.</p>
        </div>
      ) : (<>
      <div className="space-y-2">
        <h2 className="text-xl font-semibold">CRM-paket</h2>
        <p className="text-sm text-muted-foreground max-w-prose">En zip-fil med allt ditt CRM behöver: förfrågningar, händelser, Snitcher-besökare, partnersegment, partnerstatistik, trafik, toppsidor, köpresor, stadier, sökprestanda, filterstatistik, ISV-produkter, ISV-statistik, Vaam-händelser, samtycke, artiklar och prenumeranter.</p>
        <p className="text-sm text-muted-foreground max-w-prose">Snitcher-besökarna hämtas från den senaste synken. {synced ? `Senaste synk: ${synced.slice(0, 10)} ${synced.slice(11, 16)} UTC.` : "Ingen synk är registrerad."} Varje företag får ett observerat köpresesteg och fokusområden utifrån besökta sidor; det är en signal att följa upp, inte en bekräftad projektavsikt. Vill du ha med nyare besök, kör 1. Synka Snitcher i veckorutinen överst i Redaktion först.</p>
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-1.5 w-full sm:w-52">
          <Label htmlFor="all-from">Från datum</Label>
          <Input id="all-from" type="date" value={allFrom} onChange={(e) => setAllFrom(e.target.value)} />
        </div>
        <Button className="max-w-full whitespace-normal" disabled={!!busy || !allFrom} onClick={downloadAll}>
          <Download className="w-4 h-4 mr-2 shrink-0" aria-hidden="true" />
          {busy === "all" ? "Hämtar…" : "Ladda ner allt för CRM"}
        </Button>
      </div>
      {allNote && <p role="status" className="text-sm text-muted-foreground break-words">{allNote}</p>}
      </>)}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <details className="border-y border-border py-4">
        <summary className="cursor-pointer font-medium">{packageAbove ? "Enskilda filer vid behov" : "Enskilda filer (behövs normalt inte)"}</summary>
        <div className="flex flex-col items-start gap-3 pt-4">
          {packageAbove && (
            <div className="space-y-1.5 w-full sm:w-52">
              <Label htmlFor="single-from">Från datum</Label>
              <Input id="single-from" type="date" value={allFrom} onChange={(e) => setAllFrom(e.target.value)} />
            </div>
          )}
          <Button variant="secondary" disabled={!!busy} onClick={() => download("subscribers", "newsletter-subscription?action=csv", "prenumeranter")}><Download className="w-4 h-4 mr-2" />Prenumeranter</Button>
          {DATE_EXPORTS.map((e) => (
            <Button key={e.id} variant="secondary" disabled={!!busy || !allFrom}
              onClick={() => download(e.id, `${e.fn}?from=${encodeURIComponent(allFrom)}${e.extra}`, `${e.file}-${allFrom}`)}>
              <Download className="w-4 h-4 mr-2" aria-hidden="true" />
              {busy === e.id ? "Hämtar…" : e.label}
            </Button>
          ))}
          <Button variant="secondary" disabled={!!busy || !allFrom} onClick={downloadSnitcher}>
            <Download className="w-4 h-4 mr-2" aria-hidden="true" />
            {busy === "snitcher" ? "Hämtar…" : "Snitcher-besökare"}
          </Button>
          <Button variant="secondary" disabled={!!busy} onClick={() => download("segments", "admin-partner-segments", `d365se-partnersegment-${stockholmToday()}`)}>
            <Download className="w-4 h-4 mr-2" aria-hidden="true" />
            {busy === "segments" ? "Hämtar…" : "Partnersegment"}
          </Button>
          <div className="flex flex-wrap items-end gap-3">
            <Button variant="secondary" disabled={!!busy || !month}
              onClick={() => download("partners", `export-partner-stats?month=${encodeURIComponent(month)}`, `d365se-partnerstatistik-${month}`)}>
              <Download className="w-4 h-4 mr-2" aria-hidden="true" />
              {busy === "partners" ? "Hämtar…" : "Partnerstatistik"}
            </Button>
            <div className="space-y-1.5">
              <Label htmlFor="export-month">Månad</Label>
              <Input id="export-month" type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
            </div>
          </div>
          <Button variant="secondary" disabled={!!busy} onClick={() => download("traffic", "export-traffic-stats?file=trafik.csv", "trafik")}>
            <Download className="w-4 h-4 mr-2" aria-hidden="true" />
            {busy === "traffic" ? "Hämtar…" : "Trafik per månad"}
          </Button>
          <Button variant="secondary" disabled={!!busy} onClick={() => download("toppages", "export-traffic-stats?file=toppsidor.csv", "toppsidor")}>
            <Download className="w-4 h-4 mr-2" aria-hidden="true" />
            {busy === "toppages" ? "Hämtar…" : "Toppsidor per månad"}
          </Button>
          <Button variant="secondary" disabled={!!busy} onClick={() => download("journeys", "export-journey-stats", "kopresor")}>
            <Download className="w-4 h-4 mr-2" aria-hidden="true" />
            {busy === "journeys" ? "Hämtar…" : "Köpresor per månad"}
          </Button>
          <Button variant="secondary" disabled={!!busy} onClick={() => download("stages", "export-stage-stats", "stadier")}>
            <Download className="w-4 h-4 mr-2" aria-hidden="true" />
            {busy === "stages" ? "Hämtar…" : "Stadier i köpresan per månad"}
          </Button>
          <Button variant="secondary" disabled={!!busy} onClick={() => download("search", "export-search-stats", "sokprestanda")}>
            <Download className="w-4 h-4 mr-2" aria-hidden="true" />
            {busy === "search" ? "Hämtar…" : "Sökprestanda per månad"}
          </Button>
          <Button variant="secondary" disabled={!!busy} onClick={() => download("consent", "export-consent-stats?file=samtycke.csv", "samtycke")}>
            <Download className="w-4 h-4 mr-2" aria-hidden="true" />
            {busy === "consent" ? "Hämtar…" : "Samtycke per månad"}
          </Button>
          <Button variant="secondary" disabled={!!busy} onClick={() => download("articles", "export-articles?file=artiklar.csv", "artiklar")}>
            <Download className="w-4 h-4 mr-2" aria-hidden="true" />
            {busy === "articles" ? "Hämtar…" : "Artiklar (12 månader)"}
          </Button>
          <Button variant="secondary" disabled={!!busy} onClick={() => download("inside", "export-articles?file=inside-intervjuer.csv", "inside-intervjuer")}>
            <Download className="w-4 h-4 mr-2" aria-hidden="true" />
            {busy === "inside" ? "Hämtar…" : "INSIDE-intervjuer"}
          </Button>
          <Button variant="secondary" disabled={!!busy} onClick={() => download("filters", "export-filter-stats", "d365se-filterstatistik")}>
            <Download className="w-4 h-4 mr-2" />
            {busy === "filters" ? "Hämtar…" : "Filterstatistik (12 månader)"}
          </Button>
          <Button variant="secondary" disabled={!!busy} onClick={() => download("isv", "export-isv-products", "d365se-isv-produkter")}>
            <Download className="w-4 h-4 mr-2" aria-hidden="true" />
            {busy === "isv" ? "Hämtar…" : "ISV-produkter"}
          </Button>
          <Button variant="secondary" disabled={!!busy} onClick={() => download("isvstats", "export-isv-stats?days=90", `d365se-isv-statistik-${stockholmToday()}`)}>
            <Download className="w-4 h-4 mr-2" aria-hidden="true" />
            {busy === "isvstats" ? "Hämtar…" : "ISV-statistik (90 dagar)"}
          </Button>
        </div>
      </details>
      {!packageAbove && <p className="text-xs text-muted-foreground">{lastDownloaded ? `Senast nedladdat: ${lastDownloaded}` : "Inte nedladdat ännu"}</p>}
      <section className="pt-2">
        <h2 className="text-xl font-semibold mb-4">Statistik</h2>
        <BookingClicksTable token={token} onUnauthorized={onUnauthorized} />
      </section>
    </div>
  );
}
