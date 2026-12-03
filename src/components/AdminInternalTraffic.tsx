// Intern trafik i Admin → Stadier: vad som räknas som internt, senaste interna sidvisningar och listan med IP-adresser.
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export interface InternalTraffic {
  views_90: number;
  recent: { visited_at: string; page_path: string }[];
  ips: { ip: string; note: string | null; created_at: string }[];
}

interface Props { internal: InternalTraffic; request: (payload: unknown) => Promise<unknown>; onMessage: (text: string) => void }

const when = (iso: string) => `${iso.slice(0, 10)} ${iso.slice(11, 16)}`;

export default function AdminInternalTraffic({ internal, request, onMessage }: Props) {
  const qc = useQueryClient();
  const [ip, setIp] = useState("");
  const [note, setNote] = useState("");
  const change = useMutation({
    mutationFn: async (payload: { action: "add-ip"; ip: string; note: string } | { action: "remove-ip"; ip: string }) => { await request(payload); return payload; },
    onSuccess: (payload) => {
      onMessage(payload.action === "add-ip" ? `IP-adressen ${payload.ip} räknas nu som intern.` : `IP-adressen ${payload.ip} är borttagen.`);
      setIp(""); setNote("");
      qc.invalidateQueries({ queryKey: ["page-stages"] });
    },
    onError: (e) => onMessage((e as Error).message),
  });

  return (
    <section aria-labelledby="intern-trafik" className="rounded-lg border border-border bg-card p-5">
      <h2 id="intern-trafik" className="text-xl font-semibold">Intern trafik</h2>
      <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
        En webbläsare som har loggat in i Admin eller Redaktion räknas som intern i 365 dagar, även efter utloggning. Det gäller också IP-adresserna nedan.
        Interna sidvisningar räknas inte i stadier och köpsignaler. Månadsrapporter och partnerstatistik räknar alla besök som förut.
      </p>
      <p className="mt-3 text-sm"><span className="font-semibold tabular-nums">{Number(internal.views_90).toLocaleString("sv-SE")}</span> interna sidvisningar de senaste 90 dagarna.</p>

      <div className="mt-4 grid gap-6 lg:grid-cols-2">
        <div>
          <h3 className="font-semibold">Senaste interna sidvisningar</h3>
          {internal.recent.length === 0 ? <p className="mt-2 text-sm">Inga sidvisningar är markerade som interna ännu.</p> : (
            <ul className="mt-2 divide-y divide-border rounded-md border border-border text-sm">
              {internal.recent.map((r, i) => (
                <li key={`${r.visited_at}-${i}`} className="flex items-center justify-between gap-3 px-3 py-1.5">
                  <span className="min-w-0 break-all font-mono text-xs">{r.page_path}</span>
                  <span className="shrink-0 whitespace-nowrap tabular-nums text-muted-foreground">{when(r.visited_at)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div>
          <h3 className="font-semibold">IP-adresser som alltid räknas som interna</h3>
          {internal.ips.length === 0 ? <p className="mt-2 text-sm">Inga IP-adresser är tillagda.</p> : (
            <ul className="mt-2 divide-y divide-border rounded-md border border-border text-sm">
              {internal.ips.map((row) => (
                <li key={row.ip} className="flex items-center justify-between gap-3 px-3 py-1.5">
                  <span className="min-w-0"><span className="font-mono text-xs">{row.ip}</span>{row.note && <span className="ml-2 text-muted-foreground">{row.note}</span>}</span>
                  <Button size="sm" variant="ghost" disabled={change.isPending} aria-label={`Ta bort IP-adressen ${row.ip}`} onClick={() => change.mutate({ action: "remove-ip", ip: row.ip })}><Trash2 className="h-4 w-4" /></Button>
                </li>
              ))}
            </ul>
          )}
          <form className="mt-3 flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); if (ip.trim()) change.mutate({ action: "add-ip", ip: ip.trim(), note: note.trim() }); }}>
            <label className="text-sm"><span className="mb-1 block text-muted-foreground">IP-adress</span><Input className="h-9 w-44 font-mono text-xs" value={ip} placeholder="203.0.113.10" onChange={(e) => setIp(e.target.value)} /></label>
            <label className="min-w-[10rem] flex-1 text-sm"><span className="mb-1 block text-muted-foreground">Anteckning</span><Input className="h-9" value={note} maxLength={100} placeholder="Kontoret" onChange={(e) => setNote(e.target.value)} /></label>
            <Button type="submit" size="sm" disabled={change.isPending || !ip.trim()}><Plus className="mr-1 h-4 w-4" />Lägg till</Button>
          </form>
        </div>
      </div>
    </section>
  );
}
