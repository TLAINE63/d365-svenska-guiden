// Utkast, förhandsgranskning, aktivering och versionshistorik för stadiereglerna (Admin → Stadier).
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Eye, History, RotateCcw, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PAGE_STAGE_LABELS, stageGroup, type PageStage, type StagePreview } from "@/lib/pageStage";
import { PAGE_TAG_LABELS, type TagPreviewRow } from "@/lib/pageTags";

export interface StageVersion { version: number; created_at: string; comment: string | null; kind: string; restored_from: number | null; changed_views: number; rule_count: number; tag_rule_count?: number | null }
export interface RemovedRule { id: string; pattern: string; stage: string }
type Action = { action: "preview" } | { action: "discard" } | { action: "activate"; comment: string } | { action: "restore"; version: number };

const KIND: Record<string, string> = { utgangslage: "Utgångsläge", aktivering: "Aktivering", aterstallning: "Återställning" };
const nf = (n: number) => Number(n).toLocaleString("sv-SE");
const label = (s: string) => PAGE_STAGE_LABELS[s as PageStage] ?? s;

interface Props {
  versions: StageVersion[];
  removed: RemovedRule[];
  draftChanges: number;
  request: (payload: unknown) => Promise<any>;
  onMessage: (text: string) => void;
}

export default function AdminStageVersions({ versions, removed, draftChanges, request, onMessage }: Props) {
  const qc = useQueryClient();
  const [comment, setComment] = useState("");
  const [preview, setPreview] = useState<StagePreview | null>(null);
  const [tagPreview, setTagPreview] = useState<TagPreviewRow[]>([]);
  const current = versions[0];

  const run = useMutation({
    mutationFn: async (payload: Action) => ({ payload, body: await request(payload) }),
    onSuccess: ({ payload, body }) => {
      if (payload.action === "preview") { setPreview(body.preview); setTagPreview(body.tags ?? []); onMessage(""); return; }
      setPreview(null);
      setComment("");
      onMessage(
        payload.action === "discard" ? "Utkastet är återställt till den aktiva versionen."
          : `Version ${body.version} är aktiv. ${nf(body.changed_views)} sidvisningar fick nytt stadium.`,
      );
      qc.invalidateQueries({ queryKey: ["page-stages"] });
    },
    onError: (e) => onMessage((e as Error).message),
  });
  const busy = run.isPending;

  return (
    <section aria-labelledby="versioner" className="rounded-lg border border-border bg-card p-5">
      <h2 id="versioner" className="text-xl font-semibold">Utkast och versioner</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {current ? `Aktiv version: ${current.version} (${current.created_at.slice(0, 10)}). ` : ""}
        {draftChanges > 0
          ? `Utkastet har ${draftChanges} ${draftChanges === 1 ? "ändring" : "ändringar"} som inte gäller ännu.`
          : "Utkastet är lika med den aktiva versionen."}
      </p>
      {removed.length > 0 && (
        <p className="mt-2 text-sm">Borttagna i utkastet: {removed.map((r) => <span key={r.id} className="mr-2 inline-block font-mono text-xs">{r.pattern}</span>)}</p>
      )}

      <div className="mt-4 flex flex-wrap items-end gap-3">
        <Button variant="outline" disabled={busy} onClick={() => run.mutate({ action: "preview" })}><Eye className="mr-1 h-4 w-4" />Förhandsgranska</Button>
        <label className="min-w-[14rem] flex-1 text-sm">
          <span className="mb-1 block text-muted-foreground">Kommentar till versionen</span>
          <Input value={comment} maxLength={300} placeholder="Vad ändrades och varför?" onChange={(e) => setComment(e.target.value)} />
        </label>
        <Button disabled={busy} onClick={() => { if (window.confirm("Aktivera utkastet (stadieregler och produkttaggar) och räkna om alla sidvisningar? Tidigare stadium sparas per sidvisning.")) run.mutate({ action: "activate", comment }); }}>
          Aktivera och räkna om
        </Button>
        {draftChanges > 0 && (
          <Button variant="ghost" disabled={busy} onClick={() => { if (window.confirm("Kasta alla ändringar i utkastet?")) run.mutate({ action: "discard" }); }}><Undo2 className="mr-1 h-4 w-4" />Kasta utkastet</Button>
        )}
      </div>

      {preview && (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <div>
            <h3 className="font-semibold">Sidvisningar per stadium, senaste 90 dagarna</h3>
            <p className="mt-1 text-sm text-muted-foreground">Intern trafik är borttagen. Andelen gäller stadium 1–7; partneradministration och sidor för partners räknas inte med.</p>
            <table className="mt-2 w-full text-sm">
              <thead><tr className="border-b border-border text-left text-muted-foreground"><th className="py-1.5 font-medium">Stadium</th><th className="py-1.5 text-right font-medium">Aktiv version</th><th className="py-1.5 text-right font-medium">Utkast</th><th className="py-1.5 text-right font-medium">Skillnad</th></tr></thead>
              <tbody>
                {preview.distribution.map((d) => {
                  const diff = d.draft - d.active;
                  const group = stageGroup(d.stage);
                  const share = (n: number, total?: number) => (group === "kopare" && total ? ` (${Math.round((n / total) * 100)} %)` : "");
                  return (
                    <tr key={d.stage} className={`border-b border-border ${group === "utesluten" ? "text-muted-foreground" : ""}`}>
                      <td className="py-1.5">{label(d.stage)}{group === "utesluten" && <span className="block text-xs">Räknas inte med</span>}</td>
                      <td className="py-1.5 text-right tabular-nums">{nf(d.active)}{share(d.active, preview.buyer_views?.active)}</td>
                      <td className="py-1.5 text-right tabular-nums">{nf(d.draft)}{share(d.draft, preview.buyer_views?.draft)}</td>
                      <td className={`py-1.5 text-right tabular-nums ${diff ? "font-semibold" : "text-muted-foreground"}`}>{diff > 0 ? `+${nf(diff)}` : nf(diff)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div>
            <h3 className="font-semibold">Sökvägar som byter stadium mest</h3>
            {preview.changes.length === 0 ? <p className="mt-2 text-sm">Ingen besökt sökväg byter stadium med utkastet.</p> : (
              <>
                <p className="mt-1 text-sm text-muted-foreground">{nf(preview.changed_paths)} sökvägar och {nf(preview.changed_views)} av {nf(preview.total_views)} sidvisningar byter stadium. Här visas de {preview.changes.length} största.</p>
                <ul className="mt-2 divide-y divide-border rounded-md border border-border text-sm">
                  {preview.changes.map((c, i) => (
                    <li key={`${c.path}-${i}`} className="px-3 py-1.5">
                      <span className="flex items-center justify-between gap-3"><span className="min-w-0 break-all font-mono text-xs">{c.path}</span><span className="shrink-0 font-semibold tabular-nums">{nf(c.views)}</span></span>
                      <span className="block text-xs text-muted-foreground">{label(c.from)} → {label(c.to)}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
          <div className="lg:col-span-2">
            <h3 className="font-semibold">Sidvisningar per produkttagg, senaste 90 dagarna</h3>
            <p className="mt-1 text-sm text-muted-foreground">En sida med flera taggar räknas en gång per tagg. Partnerprofiler ingår inte, deras produktområden räknas som indirekt intresse.</p>
            {tagPreview.length === 0 ? <p className="mt-2 text-sm">Inga besökta sidor får någon tagg.</p> : (
              <table className="mt-2 w-full max-w-2xl text-sm">
                <thead><tr className="border-b border-border text-left text-muted-foreground"><th className="py-1.5 font-medium">Tagg</th><th className="py-1.5 text-right font-medium">Aktiv version</th><th className="py-1.5 text-right font-medium">Utkast</th></tr></thead>
                <tbody>
                  {tagPreview.map((t) => (
                    <tr key={t.tag} className="border-b border-border"><td className="whitespace-nowrap py-1.5">{PAGE_TAG_LABELS[t.tag] ?? t.tag}</td><td className="py-1.5 text-right tabular-nums">{nf(t.active)}</td><td className={`py-1.5 text-right tabular-nums ${t.draft !== t.active ? "font-semibold" : ""}`}>{nf(t.draft)}</td></tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      <h3 className="mt-6 flex items-center gap-2 font-semibold"><History className="h-4 w-4" />Versionshistorik</h3>
      <div className="mt-2 overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="border-b border-border text-left text-muted-foreground"><th className="py-1.5 pr-3 font-medium">Version</th><th className="py-1.5 pr-3 font-medium">Datum</th><th className="py-1.5 pr-3 font-medium">Typ</th><th className="py-1.5 pr-3 font-medium">Kommentar</th><th className="py-1.5 pr-3 text-right font-medium">Stadieregler</th><th className="py-1.5 pr-3 text-right font-medium">Taggregler</th><th className="py-1.5 pr-3 text-right font-medium">Omräknade sidvisningar</th><th className="py-1.5 font-medium"><span className="sr-only">Åtgärder</span></th></tr></thead>
          <tbody>
            {versions.map((v) => (
              <tr key={v.version} className="border-b border-border align-top">
                <td className="py-1.5 pr-3 font-semibold tabular-nums">{v.version}{v.version === current?.version && <span className="ml-2 rounded bg-accent/15 px-1.5 py-0.5 text-xs font-medium">Aktiv</span>}</td>
                <td className="py-1.5 pr-3 whitespace-nowrap tabular-nums">{v.created_at.slice(0, 10)}</td>
                <td className="py-1.5 pr-3 whitespace-nowrap">{KIND[v.kind] ?? v.kind}{v.restored_from ? ` av version ${v.restored_from}` : ""}</td>
                <td className="py-1.5 pr-3">{v.comment || "–"}</td>
                <td className="py-1.5 pr-3 text-right tabular-nums">{v.rule_count}</td><td className="py-1.5 pr-3 text-right tabular-nums">{v.tag_rule_count ?? "–"}</td>
                <td className="py-1.5 pr-3 text-right tabular-nums">{nf(v.changed_views)}</td>
                <td className="py-1.5 whitespace-nowrap">
                  {v.version !== current?.version && (
                    <Button size="sm" variant="outline" disabled={busy} aria-label={`Återställ version ${v.version}`}
                      onClick={() => { if (window.confirm(`Återställa reglerna från version ${v.version} och räkna om alla sidvisningar?${draftChanges > 0 ? " Ändringarna i utkastet försvinner." : ""}`)) run.mutate({ action: "restore", version: v.version }); }}>
                      <RotateCcw className="mr-1 h-4 w-4" />Återställ
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
