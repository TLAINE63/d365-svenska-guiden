// Produkttaggar per sida (Admin → Stadier). Alla regler som matchar en sökväg kombineras.
// Ändringar sparas i utkastet och aktiveras tillsammans med stadiereglerna.
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Save, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PAGE_TAGS, PAGE_TAG_LABELS, type PageTag } from "@/lib/pageTags";

export interface TagRule { id?: string; pattern: string; tags: string[]; comment: string | null; active: boolean; status?: "ny" | "andrad" | "oforandrad" }
interface Props { rules: TagRule[]; removed: { id: string; pattern: string }[]; request: (payload: unknown) => Promise<any>; onMessage: (text: string) => void }

const tagLabel = (t: string) => PAGE_TAG_LABELS[t as PageTag] ?? t;

function TagRuleRow({ rule, onSave, onDelete, busy }: { rule: TagRule; onSave: (r: TagRule) => void; onDelete?: () => void; busy: boolean }) {
  const [draft, setDraft] = useState(rule);
  const dirty = JSON.stringify(draft) !== JSON.stringify(rule);
  const set = (patch: Partial<TagRule>) => setDraft((d) => ({ ...d, ...patch }));
  const name = rule.id ?? "ny";
  const toggle = (tag: string, on: boolean) => set({ tags: PAGE_TAGS.filter((t) => (t === tag ? on : draft.tags.includes(t))) });
  return (
    <tr className={`border-b border-border align-top ${!rule.id ? "bg-accent/5" : ""}`}>
      <td className="py-1.5 pr-2">
        <Input aria-label={`Taggmönster ${name}`} className="h-9 min-w-[16rem] font-mono text-xs" value={draft.pattern} placeholder="/exempel/* eller *ord*" onChange={(e) => set({ pattern: e.target.value })} />
        {rule.status && rule.status !== "oforandrad" && <span className="mt-1 inline-block rounded bg-amber-100 px-1.5 py-0.5 text-xs font-medium text-amber-900">{rule.status === "ny" ? "Ny i utkastet" : "Ändrad i utkastet"}</span>}
      </td>
      <td className="py-1.5 pr-2">
        <details className="min-w-[14rem]" open={!rule.id}>
          <summary className="cursor-pointer text-sm">
            {draft.tags.length === 0 ? <span className="text-muted-foreground">Välj taggar</span> : draft.tags.map((t) => (
              <span key={t} className="mb-1 mr-1 inline-block whitespace-nowrap rounded-full bg-accent/15 px-2 py-0.5 text-xs font-medium">{tagLabel(t)}</span>
            ))}
          </summary>
          <div className="mt-2 grid min-w-[38rem] grid-cols-[repeat(2,minmax(max-content,1fr))] gap-x-6 gap-y-2 rounded-md border border-border p-4">
            {PAGE_TAGS.map((t) => (
              <label key={t} className="flex items-center gap-2 whitespace-nowrap text-xs">
                <input type="checkbox" className="h-4 w-4 shrink-0" aria-label={`${PAGE_TAG_LABELS[t]} ${name}`} checked={draft.tags.includes(t)} onChange={(e) => toggle(t, e.target.checked)} />
                {PAGE_TAG_LABELS[t]}
              </label>
            ))}
          </div>
        </details>
      </td>
      <td className="py-1.5 pr-2"><Input aria-label={`Taggkommentar ${name}`} className="h-9 min-w-[8rem]" value={draft.comment ?? ""} onChange={(e) => set({ comment: e.target.value })} /></td>
      <td className="py-1.5 pr-2 text-center"><input aria-label={`Taggregel aktiv ${name}`} type="checkbox" className="mt-2.5 h-4 w-4" checked={draft.active} onChange={(e) => set({ active: e.target.checked })} /></td>
      <td className="whitespace-nowrap py-1.5">
        <Button size="sm" variant={dirty ? "default" : "outline"} disabled={busy || !dirty || !draft.pattern.trim() || draft.tags.length === 0} onClick={() => onSave(draft)}>
          {rule.id ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}<span className="ml-1">{rule.id ? "Spara" : "Lägg till"}</span>
        </Button>
        {onDelete && <Button size="sm" variant="ghost" className="ml-1" disabled={busy} aria-label={`Ta bort taggregeln ${rule.pattern}`} onClick={onDelete}><Trash2 className="h-4 w-4" /></Button>}
      </td>
    </tr>
  );
}

export default function AdminTagRules({ rules, removed, request, onMessage }: Props) {
  const qc = useQueryClient();
  const [newKey, setNewKey] = useState(0);
  const change = useMutation({
    mutationFn: async (payload: { action: "save-tag"; rule: TagRule } | { action: "delete-tag"; id: string }) => { await request(payload); return payload; },
    onSuccess: (payload) => {
      onMessage(payload.action === "delete-tag" ? "Taggregeln är borttagen ur utkastet." : "Taggregeln är sparad i utkastet. Den gäller först när utkastet aktiveras.");
      if (payload.action === "save-tag" && !payload.rule.id) setNewKey((k) => k + 1);
      qc.invalidateQueries({ queryKey: ["page-stages"] });
    },
    onError: (e) => onMessage((e as Error).message),
  });
  const clean = ({ status: _status, ...rule }: TagRule) => rule;

  return (
    <section aria-labelledby="taggregler">
      <h2 id="taggregler" className="text-xl font-semibold">Produkttaggar i utkastet ({rules.length})</h2>
      <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
        Taggarna säger vilka produktområden en sida handlar om. Alla regler som matchar en sökväg läggs ihop, så en sida kan få flera taggar. Mönstret får börja med / eller *.
        Partnerprofiler taggas inte här: partnerns produktområden räknas som indirekt intresse. Taggreglerna aktiveras tillsammans med stadiereglerna.
      </p>
      {removed.length > 0 && <p className="mt-2 text-sm">Borttagna i utkastet: {removed.map((r) => <span key={r.id} className="mr-2 inline-block font-mono text-xs">{r.pattern}</span>)}</p>}
      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-muted-foreground">
              <th className="py-2 pr-2 font-medium">Mönster</th><th className="py-2 pr-2 font-medium">Taggar</th><th className="py-2 pr-2 font-medium">Kommentar</th><th className="py-2 pr-2 font-medium">Aktiv</th><th className="py-2 font-medium"><span className="sr-only">Åtgärder</span></th>
            </tr>
          </thead>
          <tbody>
            <tr className="bg-accent/5"><th colSpan={5} className="px-2 pt-3 pb-2 text-left text-sm font-semibold">Ny taggregel</th></tr>
            <TagRuleRow key={`ny-${newKey}`} rule={{ pattern: "", tags: [], comment: null, active: true }} busy={change.isPending} onSave={(rule) => change.mutate({ action: "save-tag", rule })} />
            {rules.map((r) => (
              <TagRuleRow key={`${r.id}-${r.pattern}-${r.tags.join(",")}-${r.active}-${r.comment}-${r.status}`} rule={r} busy={change.isPending}
                onSave={(rule) => change.mutate({ action: "save-tag", rule: clean(rule) })}
                onDelete={() => { if (window.confirm(`Ta bort taggregeln ${r.pattern}?`)) change.mutate({ action: "delete-tag", id: r.id! }); }} />
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
