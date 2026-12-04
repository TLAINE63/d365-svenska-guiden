import { useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Save, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import AdminStageVersions, { type RemovedRule, type StageVersion } from "@/components/AdminStageVersions";
import { useAdminAuth } from "@/hooks/useAdminAuth";
import AdminInternalTraffic, { type InternalTraffic } from "@/components/AdminInternalTraffic";
import AdminTagRules, { type TagRule } from "@/components/AdminTagRules";
import AdminBuyerEvents, { type BuyerEventRow } from "@/components/AdminBuyerEvents";
import AdminSignalSettings, { type SignalSettingsData } from "@/components/AdminSignalSettings";
import AdminBehovsguide, { type GuidePeriodStats } from "@/components/AdminBehovsguide";
import { ASSIGNABLE_STAGES, PAGE_STAGES, PAGE_STAGE_LABELS, PAGE_STAGE_QUESTIONS, stageGroup, type PageStage } from "@/lib/pageStage";

interface Rule { id?: string; pattern: string; stage: string; priority: number; comment: string | null; active: boolean; existing_customer_context?: boolean; status?: "ny" | "andrad" | "oforandrad" }
interface StageData { guide_stats?: GuidePeriodStats[]; guide_rules?: unknown; guide_rules_updated_at?: string | null; signal_settings?: SignalSettingsData; tag_rules?: TagRule[]; tag_removed?: { id: string; pattern: string }[]; rules: Rule[]; removed: RemovedRule[]; draft_changes: number; versions: StageVersion[]; unmarked: { path: string; views: number }[]; distribution: { stage: string; views: number }[]; internal?: InternalTraffic; buyer_events?: BuyerEventRow[] }

const ENDPOINT = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/manage-page-stages`;
const selectClass = "h-9 rounded-md border border-input bg-background px-2 text-sm";

function RuleRow({ rule, onSave, onDelete, busy }: { rule: Rule; onSave: (r: Rule) => void; onDelete?: () => void; busy: boolean }) {
  const [draft, setDraft] = useState(rule);
  const dirty = JSON.stringify(draft) !== JSON.stringify(rule);
  const set = (patch: Partial<Rule>) => setDraft((d) => ({ ...d, ...patch }));
  const name = rule.id ?? "ny";
  return (
    <tr className={`border-b border-border align-top ${!rule.id ? "bg-accent/5" : ""}`}>
      <td className="py-1.5 pr-2"><Input aria-label={`Prioritet ${name}`} type="number" className="h-9 w-20" value={draft.priority} onChange={(e) => set({ priority: Number(e.target.value) || 0 })} /></td>
      <td className="py-1.5 pr-2">
        <Input aria-label={`Mönster ${name}`} className="h-9 min-w-[16rem] font-mono text-xs" value={draft.pattern} placeholder="/exempel/*" onChange={(e) => set({ pattern: e.target.value })} />
        {rule.status && rule.status !== "oforandrad" && <span className="mt-1 inline-block rounded bg-amber-100 px-1.5 py-0.5 text-xs font-medium text-amber-900">{rule.status === "ny" ? "Ny i utkastet" : "Ändrad i utkastet"}</span>}
      </td>
      <td className="py-1.5 pr-2">
        <select aria-label={`Stadium ${name}`} className={selectClass} value={draft.stage} onChange={(e) => set({ stage: e.target.value })}>
          {ASSIGNABLE_STAGES.map((s) => <option key={s} value={s}>{PAGE_STAGE_LABELS[s]}</option>)}
        </select>
      </td>
      <td className="py-1.5 pr-2"><Input aria-label={`Kommentar ${name}`} className="h-9 min-w-[10rem]" value={draft.comment ?? ""} onChange={(e) => set({ comment: e.target.value })} /></td>
      <td className="py-1.5 pr-2 text-center"><input aria-label={`Befintlig kund som sammanhang ${name}`} type="checkbox" className="mt-2.5 h-4 w-4" checked={draft.existing_customer_context === true} onChange={(e) => set({ existing_customer_context: e.target.checked })} /></td>
      <td className="py-1.5 pr-2 text-center"><input aria-label={`Aktiv ${name}`} type="checkbox" className="mt-2.5 h-4 w-4" checked={draft.active} onChange={(e) => set({ active: e.target.checked })} /></td>
      <td className="py-1.5 whitespace-nowrap">
        <Button size="sm" variant={dirty ? "default" : "outline"} disabled={busy || !dirty || !draft.pattern.trim()} onClick={() => onSave(draft)}>
          {rule.id ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}<span className="ml-1">{rule.id ? "Spara" : "Lägg till"}</span>
        </Button>
        {onDelete && <Button size="sm" variant="ghost" className="ml-1" disabled={busy} aria-label={`Ta bort regeln ${rule.pattern}`} onClick={onDelete}><Trash2 className="h-4 w-4" /></Button>}
      </td>
    </tr>
  );
}

/** Egen sida på /admin/stadier och flik i Redaktion (embedded, med redaktionens admin-token). */
export default function AdminStadier({ embedded = false, token: givenToken, onSessionExpired }: { embedded?: boolean; token?: string | null; onSessionExpired?: () => void } = {}) {
  const adminAuth = useAdminAuth();
  const token = givenToken ?? adminAuth.token;
  const isAuthenticated = givenToken ? true : adminAuth.isAuthenticated;
  const logout = onSessionExpired ?? adminAuth.logout;
  const qc = useQueryClient();
  const [message, setMessage] = useState("");
  const [newKey, setNewKey] = useState(0);
  const [includeInternal, setIncludeInternal] = useState(false);

  const { data, isLoading, error } = useQuery({
    queryKey: ["page-stages", includeInternal],
    enabled: isAuthenticated && !!token,
    queryFn: async (): Promise<StageData> => {
      const res = await fetch(includeInternal ? `${ENDPOINT}?internal=1` : ENDPOINT, { headers: { Authorization: `Bearer ${token}` } });
      if (res.status === 401) { logout(); throw new Error("Sessionen har gått ut. Logga in igen."); }
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || "Kunde inte läsa reglerna.");
      return body;
    },
  });

  const request = async (payload: unknown) => {
    const res = await fetch(ENDPOINT, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    if (res.status === 401) { logout(); throw new Error("Sessionen har gått ut. Logga in igen."); }
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body.error || "Ändringen kunde inte sparas.");
    return body;
  };

  const change = useMutation({
    mutationFn: async (payload: { action: "save"; rule: Rule } | { action: "delete"; id: string }) => {
      await request(payload);
      return payload;
    },
    onSuccess: (payload) => {
      setMessage(payload.action === "delete" ? "Regeln är borttagen ur utkastet." : "Regeln är sparad i utkastet. Den gäller först när utkastet aktiveras.");
      if (payload.action === "save" && !payload.rule.id) setNewKey((k) => k + 1);
      qc.invalidateQueries({ queryKey: ["page-stages"] });
    },
    onError: (e) => setMessage((e as Error).message),
  });

  const rules = data?.rules ?? [];
  const nextPriority = (rules.length ? Math.max(...rules.map((r) => r.priority)) : 0) + 10;
  // Andelen räknas bara på stadium 1–7. Navigation och omärkt visas separat; intern trafik, partneradministration och sidor för partners räknas inte med.
  const dist = data?.distribution ?? [];
  const views = (stage: PageStage) => Number(dist.find((d) => d.stage === stage)?.views ?? 0);
  const inGroup = (g: ReturnType<typeof stageGroup>) => PAGE_STAGES.filter((s) => stageGroup(s) === g && (g === "kopare" || views(s) > 0 || s === "neutral" || s === "omarkt"));
  const total = inGroup("kopare").reduce((s, st) => s + views(st), 0);

  const Wrap = embedded ? "div" : "main";
  const Title = embedded ? "h2" : "h1";

  return (
    <div className={embedded ? "" : "min-h-screen bg-background"}>
      {!embedded && <Helmet>
        <title>Stadier | Admin</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>}
      <Wrap className={embedded ? "" : "mx-auto max-w-6xl px-4 py-12"}>
        {!isAuthenticated ? (
          <Card className="mx-auto max-w-xl">
            <CardHeader>
              <h1 className="text-2xl font-semibold leading-none tracking-tight">Åtkomst nekad</h1>
              <CardDescription>Sidan är bara tillgänglig för inloggad admin.</CardDescription>
            </CardHeader>
            <CardContent><Button asChild><Link to="/admin">Logga in i Admin</Link></Button></CardContent>
          </Card>
        ) : (
          <div className="space-y-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <Title className={embedded ? "text-2xl font-semibold tracking-tight" : "text-3xl font-semibold tracking-tight"}>Stadier i köpresan</Title>
                <p className="mt-2 max-w-3xl text-muted-foreground">Varje sida får ett stadium av den första regel som matchar sökvägen. Tecknet * står för valfri text. Lägre prioritet prövas först.</p>
              </div>
              {!embedded && <Button asChild variant="outline"><Link to="/admin">Till Admin</Link></Button>}
            </div>
            {isLoading && <p className="text-muted-foreground">Läser in…</p>}
            {error && <p role="alert" className="text-destructive">{(error as Error).message}</p>}
            {message && <p role="status" className="rounded-md border border-border bg-muted px-3 py-2 text-sm">{message}</p>}

            {data && (
              <>
                <section aria-labelledby="fordelning">
                  <h2 id="fordelning" className="text-xl font-semibold">Sidvisningar per stadium, senaste 90 dagarna</h2>
                  <p className="mt-1 text-sm text-muted-foreground">Andelen gäller stadium 1–7, totalt {total.toLocaleString("sv-SE")} sidvisningar. Intern trafik, partneradministration och sidor för partners räknas inte med.</p>
                  <label className="mt-3 flex items-center gap-2 text-sm">
                    <input type="checkbox" className="h-4 w-4" checked={includeInternal} onChange={(e) => setIncludeInternal(e.target.checked)} />
                    Visa även intern trafik
                  </label>
                  <ul className="mt-4 space-y-2">
                    {inGroup("kopare").map((s) => {
                      const n = views(s);
                      const pct = total ? Math.round((n / total) * 100) : 0;
                      return (
                        <li key={s} className="grid grid-cols-[minmax(0,16rem)_minmax(0,1fr)_6rem] items-center gap-3 text-sm">
                          <span className="min-w-0"><span className="block truncate">{PAGE_STAGE_LABELS[s]}</span>{PAGE_STAGE_QUESTIONS[s] && <span className="block truncate text-xs text-muted-foreground">{PAGE_STAGE_QUESTIONS[s]}</span>}</span>
                          <span className="h-2.5 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full bg-accent" style={{ width: `${pct}%` }} /></span>
                          <span className="text-right tabular-nums">{n.toLocaleString("sv-SE")} ({pct} %)</span>
                        </li>
                      );
                    })}
                  </ul>
                  <div className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
                    <div>
                      <h3 className="font-semibold">Visas separat</h3>
                      <ul className="mt-1 space-y-0.5">{inGroup("separat").map((s) => <li key={s} className="flex justify-between gap-3"><span>{PAGE_STAGE_LABELS[s]}</span><span className="tabular-nums">{views(s).toLocaleString("sv-SE")}</span></li>)}</ul>
                    </div>
                    <div>
                      <h3 className="font-semibold">Räknas inte med</h3>
                      <ul className="mt-1 space-y-0.5 text-muted-foreground">{PAGE_STAGES.filter((s) => stageGroup(s) === "utesluten").map((s) => <li key={s} className="flex justify-between gap-3"><span>{PAGE_STAGE_LABELS[s]}</span><span className="tabular-nums">{views(s).toLocaleString("sv-SE")}</span></li>)}</ul>
                    </div>
                  </div>
                </section>

                {data.internal && <AdminInternalTraffic internal={data.internal} request={request} onMessage={setMessage} />}

                <AdminBuyerEvents events={data.buyer_events ?? []} />
                {data.guide_stats && <AdminBehovsguide key={JSON.stringify(data.guide_rules ?? null)} stats={data.guide_stats} rules={data.guide_rules ?? null} updatedAt={data.guide_rules_updated_at ?? null} request={request} onMessage={setMessage} />}
                {data.signal_settings && <AdminSignalSettings key={JSON.stringify(data.signal_settings)} settings={data.signal_settings} request={request} onMessage={setMessage} />}

                <section aria-labelledby="omarkta">
                  <h2 id="omarkta" className="text-xl font-semibold">Omärkta sökvägar, senaste 30 dagarna</h2>
                  <p className="mt-1 text-sm text-muted-foreground">Besökta sökvägar som ingen regel i den aktiva versionen matchar. Lägg till en regel i utkastet nedan för att ge dem ett stadium.</p>
                  {data.unmarked.length === 0 ? <p className="mt-3 text-sm">Inga omärkta sökvägar.</p> : (
                    <ul className="mt-3 max-h-80 divide-y divide-border overflow-auto rounded-md border border-border text-sm">
                      {data.unmarked.map((u) => <li key={u.path} className="flex items-center justify-between gap-3 px-3 py-1.5"><span className="min-w-0 break-all font-mono text-xs">{u.path}</span><span className="shrink-0 font-semibold tabular-nums">{u.views}</span></li>)}
                    </ul>
                  )}
                </section>

                <AdminStageVersions versions={data.versions ?? []} removed={data.removed ?? []} draftChanges={data.draft_changes ?? 0} request={request} onMessage={setMessage} />

                <section aria-labelledby="regler">
                  <h2 id="regler" className="text-xl font-semibold">Regler i utkastet ({rules.length})</h2>
                  <p className="mt-1 text-sm text-muted-foreground">Ändringar sparas i utkastet och påverkar ingenting förrän du väljer Aktivera och räkna om. Då gäller de för klassningen till CRM och för alla sidvisningar. Märkningen på själva sidorna uppdateras vid nästa publicering.</p>
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-border text-left text-muted-foreground">
                          <th className="py-2 pr-2 font-medium">Prioritet</th><th className="py-2 pr-2 font-medium">Mönster</th><th className="py-2 pr-2 font-medium">Stadium</th><th className="py-2 pr-2 font-medium">Kommentar</th><th className="py-2 pr-2 font-medium">Befintlig kund</th><th className="py-2 pr-2 font-medium">Aktiv</th><th className="py-2 font-medium"><span className="sr-only">Åtgärder</span></th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr className="bg-accent/5"><th colSpan={7} className="px-2 pt-3 pb-2 text-left text-sm font-semibold">Ny stadieregel</th></tr>
                        <RuleRow key={`ny-${newKey}`} rule={{ pattern: "", stage: "4", priority: nextPriority, comment: null, active: true, existing_customer_context: false }} busy={change.isPending} onSave={(rule) => change.mutate({ action: "save", rule })} />
                        {rules.map((r) => (
                          <RuleRow key={`${r.id}-${r.pattern}-${r.stage}-${r.priority}-${r.active}-${r.comment}-${r.existing_customer_context}`} rule={r} busy={change.isPending}
                            onSave={(rule) => change.mutate({ action: "save", rule })}
                            onDelete={() => { if (window.confirm(`Ta bort regeln ${r.pattern}?`)) change.mutate({ action: "delete", id: r.id! }); }} />
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>

                <AdminTagRules rules={data.tag_rules ?? []} removed={data.tag_removed ?? []} request={request} onMessage={setMessage} />
              </>
            )}
          </div>
        )}
      </Wrap>
    </div>
  );
}
