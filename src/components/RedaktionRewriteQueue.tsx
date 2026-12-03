import { useCallback, useEffect, useState } from "react";
import { Check, ExternalLink, RotateCcw, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";

type Rewrite = {
  id: string;
  source_id: string;
  old_title: string | null;
  proposed_title: string;
  proposed_ingress: string | null;
  needs_review: boolean;
  note: string | null;
  status: "forslag" | "godkand" | "avvisad";
  news: { editorial_title: string; news_type: string; status: string; source_url: string | null; partners: { name: string } | null } | null;
};

const STATUS_LABEL: Record<Rewrite["status"], string> = { forslag: "Väntar", godkand: "Godkänd", avvisad: "Avvisad" };

/** Granskningslista för nya rubriker och ingresser i Partnernytt. Inget ändras publikt förrän
 *  redaktören godkänner ett förslag; texterna kan justeras före godkännandet. */
export default function RedaktionRewriteQueue({ token, onSessionExpired }: { token: string; onSessionExpired: () => void }) {
  const { toast } = useToast();
  const [items, setItems] = useState<Rewrite[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [showDone, setShowDone] = useState(false);
  const [edits, setEdits] = useState<Record<string, { title: string; ingress: string }>>({});
  const [busy, setBusy] = useState<string | null>(null);

  const invoke = useCallback(async (action: string, extra: Record<string, unknown> = {}) => {
    const { data, error } = await supabase.functions.invoke("manage-partner-news", { body: { action, token, ...extra } });
    if (error) throw error;
    if (data?.error) {
      if (String(data.error).includes("gått ut") || String(data.error).includes("Ogiltig")) onSessionExpired();
      throw new Error(data.error);
    }
    return data;
  }, [token, onSessionExpired]);

  const load = useCallback(async () => {
    try {
      const data = await invoke("list-rewrites");
      setItems(data.items ?? []);
    } catch (e) {
      toast({ title: "Kunde inte hämta rubrikförslagen", description: (e as Error).message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [invoke, toast]);

  useEffect(() => { if (token) void load(); }, [token, load]);

  const valueOf = (r: Rewrite) => edits[r.id] ?? { title: r.proposed_title, ingress: r.proposed_ingress ?? "" };
  const setValue = (r: Rewrite, patch: Partial<{ title: string; ingress: string }>) => setEdits((e) => ({ ...e, [r.id]: { ...valueOf(r), ...patch } }));

  const decide = async (r: Rewrite, decision: Rewrite["status"]) => {
    setBusy(r.id);
    try {
      const v = valueOf(r);
      await invoke("decide-rewrite", { id: r.id, decision, title: v.title, ingress: v.ingress });
      toast({ title: decision === "godkand" ? "Rubrik och ingress publicerade" : decision === "avvisad" ? "Förslaget avvisat" : "Förslaget väntar igen" });
      await load();
    } catch (e) {
      toast({ title: "Kunde inte spara", description: (e as Error).message, variant: "destructive" });
    } finally {
      setBusy(null);
    }
  };

  const pending = items.filter((r) => r.status === "forslag");
  const done = items.filter((r) => r.status !== "forslag");
  if (loading || items.length === 0) return null;
  const shown = showDone ? done : pending;

  return (
    <section className="mb-6 rounded-lg border border-border bg-card p-4 sm:p-5" aria-labelledby="rubrikforslag-rubrik">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="rubrikforslag-rubrik" className="text-lg font-semibold text-foreground">Rubrikförslag att granska</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {pending.length} förslag väntar, {done.length} är avgjorda. Inget ändras i Partnernytt förrän du godkänner. Partnerns egen text ligger kvar under den nya ingressen.
          </p>
        </div>
        <Button variant="outline" onClick={() => setOpen((v) => !v)}>{open ? "Dölj listan" : "Visa listan"}</Button>
      </div>

      {open && (
        <div className="mt-4">
          <div className="mb-4 flex gap-2">
            <Button size="sm" variant={showDone ? "outline" : "default"} onClick={() => setShowDone(false)}>Väntar ({pending.length})</Button>
            <Button size="sm" variant={showDone ? "default" : "outline"} onClick={() => setShowDone(true)}>Avgjorda ({done.length})</Button>
          </div>
          {shown.length === 0 && <p className="text-sm text-muted-foreground">Inget att visa här.</p>}
          <ul className="space-y-4">
            {shown.map((r) => {
              const v = valueOf(r);
              return (
                <li key={r.id} className="rounded-md border border-border p-4">
                  <div className="mb-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <span className="font-semibold text-foreground">{r.news?.partners?.name ?? "Microsoft"}</span>
                    <span>{r.news?.news_type}</span>
                    {r.news?.status !== "published" && <Badge variant="outline">Ej publicerat inlägg</Badge>}
                    {r.needs_review && <Badge className="bg-amber-100 text-amber-900 hover:bg-amber-100">Granska extra</Badge>}
                    {r.status !== "forslag" && <Badge variant="outline">{STATUS_LABEL[r.status]}</Badge>}
                    {r.news?.source_url && (
                      <a href={r.news.source_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-primary underline underline-offset-2">
                        Öppna källan <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                  <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Före</p>
                  <p className="mb-3 whitespace-pre-line break-words text-sm text-muted-foreground line-clamp-3">{r.old_title}</p>
                  {r.note && <p className="mb-3 rounded bg-secondary/60 px-3 py-2 text-sm text-foreground">{r.note}</p>}
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted-foreground" htmlFor={`rubrik-${r.id}`}>Ny rubrik</label>
                  <Input id={`rubrik-${r.id}`} value={v.title} maxLength={200} disabled={r.status !== "forslag"} onChange={(e) => setValue(r, { title: e.target.value })} className="mb-3" />
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted-foreground" htmlFor={`ingress-${r.id}`}>Ny ingress</label>
                  <Textarea id={`ingress-${r.id}`} value={v.ingress} maxLength={600} rows={3} disabled={r.status !== "forslag"} onChange={(e) => setValue(r, { ingress: e.target.value })} />
                  <div className="mt-3 flex flex-wrap gap-2">
                    {r.status === "forslag" ? (
                      <>
                        <Button size="sm" disabled={busy === r.id || v.title.trim().length < 5} onClick={() => decide(r, "godkand")}><Check className="mr-1 h-4 w-4" aria-hidden="true" />Godkänn och publicera</Button>
                        <Button size="sm" variant="outline" disabled={busy === r.id} onClick={() => decide(r, "avvisad")}><X className="mr-1 h-4 w-4" aria-hidden="true" />Avvisa</Button>
                      </>
                    ) : r.status === "avvisad" ? (
                      <Button size="sm" variant="outline" disabled={busy === r.id} onClick={() => decide(r, "forslag")}><RotateCcw className="mr-1 h-4 w-4" aria-hidden="true" />Ta upp igen</Button>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
