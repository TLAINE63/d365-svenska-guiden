import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { Download, RefreshCw } from "lucide-react";
import { toast } from "sonner";

export default function RedaktionOperations({ token, isAdmin }: { token: string | null; isAdmin: boolean }) {
  const [busy, setBusy] = useState(false);
  const [synced, setSynced] = useState<string | null>(null);
  const [news, setNews] = useState<{ last_completed_at: string | null; last_error: string | null; imported: number } | null>(null);
  const [month, setMonth] = useState(() => { const d = new Date(); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - 1, 1)).toISOString().slice(0, 7); });
  useEffect(() => {
    void supabase.from("editor_news_import_state").select("last_completed_at").eq("id", "snitcher").maybeSingle().then(({ data }) => setSynced(data?.last_completed_at ?? null));
    void supabase.from("editor_news_import_state").select("last_completed_at,last_error,imported").eq("id", "microsoft").maybeSingle().then(({ data }) => setNews(data));
  }, []);
  async function run(kind: "sync" | "monthly" | "funnel") {
    if (!token || busy) return;
    setBusy(true);
    try {
      const name = kind === "sync" ? "sync-snitcher-visits" : kind === "monthly" ? "manage-partner-reports" : "funnel-stats";
      const body = kind === "sync" ? { token } : kind === "monthly" ? { token, action: "partner_monthly_stats", month } : { token, action: "journey_funnels", days: 30 };
      const { data, error } = await supabase.functions.invoke(name, { body });
      if (error) { const details = error.context instanceof Response ? await error.context.text() : error.message; throw new Error(details); }
      if (data?.error) throw new Error(data.error);
      if (kind === "sync") { setSynced(data.syncedAt); toast.success("Snitcher är synkat"); return; }
      const rows = kind === "monthly" ? (data.rows ?? []).map((r: Record<string, unknown>) => ({ month, name: r.name, slug: r.slug, ...(r.current as Record<string, unknown> ?? {}) })) : data.funnels ?? [];
      const keys: string[] = [...new Set<string>((rows as Record<string, unknown>[]).flatMap(r => Object.keys(r)))];
      const cell = (v: unknown) => { const text = v == null ? "" : typeof v === "object" ? JSON.stringify(v) : String(v); return '"' + (/^[=+@-]/.test(text) ? "'" : "") + text.replace(/"/g, '""') + '"'; };
      const csv = [keys.map(cell).join(";"), ...rows.map((r: Record<string, unknown>) => keys.map(k => cell(r[k])).join(";"))].join("\r\n");
      const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
      const a = document.createElement("a"); a.href = url; a.download = kind === "monthly" ? `d365-manadsrapport-${month}.csv` : "d365-funnel-30-dagar.csv"; a.click(); URL.revokeObjectURL(url);
    } catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
  }
  return <section className="border-y border-border py-5 mb-6 space-y-4">
    <h2 className="text-lg font-semibold">Drift &amp; Snabbåtgärder</h2>
    {isAdmin && <div className="space-y-2">
      <h3 className="text-sm font-semibold">Före CRM-nedladdning</h3>
      <p className="text-sm text-muted-foreground max-w-prose">Hämtar de senaste identifierade företagsbesöken från Snitcher. Gör detta innan du laddar ner CRM-paketet under Köpare &amp; ärenden, så kommer även de senaste besöken med.</p>
      <Button variant="outline" disabled={busy} onClick={() => run("sync")} className="gap-2"><RefreshCw className="h-4 w-4" />Synka Snitcher nu</Button>
      <p className="text-sm text-muted-foreground">{synced ? `Senaste lyckade synk: ${synced.slice(0, 10)} ${synced.slice(11, 16)} UTC` : "Ingen synk registrerad ännu"}</p>
    </div>}
    <div className="space-y-2">
      <h3 className="text-sm font-semibold">Intern statistik (ingår inte i CRM-paketet)</h3>
      <p className="text-sm text-muted-foreground max-w-prose">Två snabba CSV-filer för egen uppföljning. Partnerstatistiken visar visningar och klick per partner för vald månad. Köpresorna visar hur besökare gått från egna verktyg till kontakt med d365.se och partners.</p>
      <div className="flex flex-wrap items-end gap-3">
        <div><Label htmlFor="report-month">Månad</Label><Input id="report-month" type="month" value={month} onChange={e => setMonth(e.target.value)} className="w-44" /></div>
        <Button variant="outline" disabled={busy || !month} onClick={() => run("monthly")} className="gap-2 max-w-full whitespace-normal"><Download className="h-4 w-4 shrink-0" />Partnerstatistik för månaden</Button>
        <Button variant="outline" disabled={busy} onClick={() => run("funnel")} className="gap-2 max-w-full whitespace-normal"><Download className="h-4 w-4 shrink-0" />Köpresor, senaste 30 dagarna</Button>
      </div>
    </div>
    {news?.last_completed_at && <p className="text-sm text-muted-foreground">Microsoft-nyheter: senast hämtat {news.last_completed_at.slice(0, 10)} {news.last_completed_at.slice(11, 16)} UTC, {news.imported} nya förslag. Daglig hämtning 06:10 UTC.</p>}
    {news?.last_error && <p className="text-sm text-destructive">Nyhetshämtning: {news.last_error}</p>}
  </section>;
}