import { useEffect, useState } from "react";
import BookingClicksTable from "@/components/admin/BookingClicksTable";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CRM_LAST_DOWNLOAD_KEY, crmFromDate, crmLastDownload, previousMonth } from "@/lib/adminExports";
import { supabase } from "@/integrations/supabase/client";
import { zipSync, strToU8 } from "fflate";
import { INSIDE_NEWSLETTER_RULES } from "../../supabase/functions/_shared/insideExport.ts";
import { focusAreas, journeyStepCells, observedStageCell, JOURNEY_STEP_COLUMNS, type CompanySignalCells } from "@/lib/snitcherJourney";

const stockholmToday = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Stockholm" }).format(new Date());

interface SnitcherCompany {
  company_name: string | null;
  company_domain: string | null;
  company_industry: string | null;
  company_size: string | null;
  company_country: string | null;
  company_city?: string | null;
  company_revenue?: string | null;
  urls?: string[];
  signal?: CompanySignalCells | null;
  session_count: number;
  url_count: number;
  partner_slugs: string[];
  first_seen: string | null;
  last_seen: string | null;
}

function snitcherCsv(companies: SnitcherCompany[]): string {
      const header = ["Företag", "Domän", "Bransch", "Storlek", "Omsättning", "Ort", "Land", "Först sedd", "Senast sedd", "Besök", "Sidvisningar", "Besökta sidor", "Partner-besök", "Köpresesteg (observerat)", "Fokusområden", ...JOURNEY_STEP_COLUMNS];
      const toPath = (u: string) => { try { const x = new URL(u); return x.pathname + x.search; } catch { return u; } };
      return [header.join(";")].concat(companies.map((r) => [
        r.company_name ?? "",
        r.company_domain ?? "",
        r.company_industry ?? "",
        r.company_size ?? "",
        r.company_revenue ?? "",
        r.company_city ?? "",
        r.company_country ?? "",
        (r.first_seen ?? "").slice(0, 10),
        (r.last_seen ?? "").slice(0, 10),
        r.session_count,
        r.url_count,
        [...new Set((r.urls ?? []).map(toPath))].slice(0, 150).join(" | "),
        r.partner_slugs.join("|"),
        observedStageCell(r.urls ?? [], r.signal),
        focusAreas(r.urls ?? []).join(" | "),
        ...journeyStepCells(r.urls ?? [], r.signal),
      ].map((v) => { const t = String(v); return `"${(/^[=+\-@]/.test(t) ? "'" + t : t).replace(/"/g, '""')}"`; }).join(";"))).join("\n");
}

/** CSV-exporter (admin). Nyckeln finns bara på servern; panelen skickar inloggningstoken. */
const DATE_EXPORTS = [
  { id: "leads", label: "Förfrågningar", fn: "export-demand-leads", extra: "", file: "d365se-forfragningar" },
  { id: "events", label: "Händelser", fn: "export-demand-events", extra: "&company=1", file: "d365se-handelser-foretag" },
] as const;

interface Props {
  token: string;
  onUnauthorized: () => void;
}

export default function DemandExportsPanel({ token, onUnauthorized }: Props) {
  const [month, setMonth] = useState(previousMonth());
  const [busy, setBusy] = useState<string | null>(null);
  const [allFrom, setAllFrom] = useState(crmFromDate);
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

  /** En zip med alla CRM-filer. Filer som misslyckas utelämnas och listas i meddelandet. */
  const downloadAll = async () => {
    setBusy("all");
    setError(null);
    setAllNote(null);
    try {
      const to = stockholmToday();
      const f = encodeURIComponent(allFrom), t = encodeURIComponent(to);
      const files: Record<string, Uint8Array> = {};
      const get = async (name: string, query: string) => {
        const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/${query}`, { headers: { Authorization: `Bearer ${token}` } });
        if (res.status === 401) throw new Error("401");
        if (res.ok) files[name] = new Uint8Array(await res.arrayBuffer());
      };
      await get("demand-leads.csv", `export-demand-leads?from=${f}&to=${t}`);
      await get("demand-events.csv", `export-demand-events?from=${f}&to=${t}&company=1`);
      const { data, error: sErr } = await supabase.functions.invoke("manage-partner-reports", {
        body: { action: "list_all_visitors", token, period_start: allFrom, period_end: to },
      });
      if (!sErr && !data?.error) files["snitcher-besokare.csv"] = strToU8("\uFEFF" + snitcherCsv(data.companies || []));
      await get("partnersegment.csv", "admin-partner-segments");
      await get("isv-produkter.csv", "export-isv-products");
      await get("isv-statistik.csv", "export-isv-stats?days=90");
      await get("partnerstatistik.csv", "export-partner-stats");
      await get("trafik.csv", "export-traffic-stats?file=trafik.csv");
      await get("toppsidor.csv", "export-traffic-stats?file=toppsidor.csv");
      await get("kopresor.csv", "export-journey-stats");
      await get("stadier.csv", "export-stage-stats");
      await get("sokprestanda.csv", "export-search-stats");
      await get("filterstatistik.csv", "export-filter-stats");
      await get("vaam-handelser.csv", "export-vaam-events");
      await get("samtycke.csv", "export-consent-stats?file=samtycke.csv");
      await get("artiklar.csv", "export-articles?file=artiklar.csv");
      await get("inside-intervjuer.csv", "export-articles?file=inside-intervjuer.csv");
      if (!files["inside-intervjuer.csv"]) throw new Error("inside_export_failed");
      files["kundbrev-inside-instruktion.txt"] = strToU8(INSIDE_NEWSLETTER_RULES);
      await get("prenumeranter.csv", "newsletter-subscription?action=csv");
      if (!files["prenumeranter.csv"]) throw new Error("Prenumerantlistan kunde inte hämtas. CRM-paketet avbröts för att inte missa avregistreringar.");
      const names = Object.keys(files);
      if (names.length === 0) { setError("Exporten misslyckades."); return; }
      const zip = zipSync(files);
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([zip], { type: "application/zip" }));
      a.download = `d365se-crm-paket-${to}.zip`;
      a.click();
      URL.revokeObjectURL(a.href);
      try { localStorage.setItem(CRM_LAST_DOWNLOAD_KEY, to); } catch { /* ignore */ }
      setLastDownloaded(to);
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
      <div className="space-y-2">
        <h2 className="text-xl font-semibold">CRM-paket</h2>
        <p className="text-sm text-muted-foreground max-w-prose">En zip-fil med allt ditt CRM behöver: förfrågningar, händelser, Snitcher-besökare, partnersegment, partnerstatistik, trafik, toppsidor, köpresor, stadier, sökprestanda, filterstatistik, ISV-produkter, ISV-statistik, Vaam-händelser, samtycke, artiklar och prenumeranter.</p>
        <p className="text-sm text-muted-foreground max-w-prose">Snitcher-besökarna hämtas från den senaste synken. {synced ? `Senaste synk: ${synced.slice(0, 10)} ${synced.slice(11, 16)} UTC.` : "Ingen synk är registrerad."} Varje företag får ett observerat köpresesteg och fokusområden utifrån besökta sidor; det är en signal att följa upp, inte en bekräftad projektavsikt. Vill du ha med nyare besök, kör Synka Snitcher nu under Drift &amp; Snabbåtgärder i Redaktion först.</p>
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
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <details className="border-y border-border py-4">
        <summary className="cursor-pointer font-medium">Enskilda filer (behövs normalt inte)</summary>
        <div className="flex flex-col items-start gap-3 pt-4">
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
      <p className="text-xs text-muted-foreground">{lastDownloaded ? `Senast nedladdat: ${lastDownloaded}` : "Inte nedladdat ännu"}</p>
      <section className="pt-2">
        <h2 className="text-xl font-semibold mb-4">Statistik</h2>
        <BookingClicksTable token={token} onUnauthorized={onUnauthorized} />
      </section>
    </div>
  );
}
