import { useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAdminAuth } from "@/hooks/useAdminAuth";
import { BUYER_CONTACT_LABELS, type BuyerContact, type BuyerContactStats, type BuyerContactType } from "../../supabase/functions/_shared/buyerContacts";

const TYPES = Object.keys(BUYER_CONTACT_LABELS) as BuyerContactType[];
const daysAgo = (n: number) => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);
const endpoint = (q: string) => `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/buyer-contacts?${q}`;

function Breakdown({ title, items }: { title: string; items: { key: string; count: number }[] }) {
  return (
    <Card>
      <CardHeader className="pb-2"><h2 className="text-base font-semibold">{title}</h2></CardHeader>
      <CardContent>
        {items.length === 0 ? <p className="text-sm text-muted-foreground">Inga inskick i perioden.</p> : (
          <ul className="divide-y divide-border text-sm">
            {items.map((i) => <li key={i.key} className="flex items-center justify-between gap-3 py-1.5"><span className="min-w-0 break-all">{i.key}</span><span className="shrink-0 font-semibold tabular-nums">{i.count}</span></li>)}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

export default function AdminKopare() {
  const { isAuthenticated, token, logout } = useAdminAuth();
  const [type, setType] = useState("");
  const [from, setFrom] = useState(daysAgo(90));
  const [to, setTo] = useState(daysAgo(0));
  const [busy, setBusy] = useState(false);
  const query = `from=${from}&to=${to}${type ? `&type=${type}` : ""}`;

  const { data, isLoading, error } = useQuery({
    queryKey: ["buyer-contacts", from, to, type],
    enabled: isAuthenticated && !!token && !!from && !!to,
    queryFn: async (): Promise<{ rows: BuyerContact[]; stats: BuyerContactStats }> => {
      const res = await fetch(endpoint(query), { headers: { Authorization: `Bearer ${token}` } });
      if (res.status === 401) { logout(); throw new Error("Sessionen har gått ut. Logga in igen."); }
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || "Kunde inte läsa köparkontakterna.");
      return body;
    },
  });

  const downloadCsv = async () => {
    setBusy(true);
    try {
      const res = await fetch(endpoint(`${query}&format=csv`), { headers: { Authorization: `Bearer ${token}` } });
      if (res.status === 401) return logout();
      if (!res.ok) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(await res.blob());
      a.download = `d365se-koparkontakter-${from}-${to}.csv`;
      a.click();
      URL.revokeObjectURL(a.href);
    } finally { setBusy(false); }
  };

  const stats = data?.stats;
  return (
    <div className="min-h-screen bg-background">
      <Helmet>
        <title>Köparkontakter | Admin</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <main className="mx-auto max-w-6xl px-4 py-12">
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
            <header className="space-y-2">
              <h1 className="text-2xl font-semibold">Köparkontakter</h1>
              <p className="max-w-3xl text-sm text-muted-foreground">Alla köpare som lämnat sin e-postadress, samlade från förfrågningar, frågor till Thomas, resultatmejl, nedladdningar, månadsbrevet och webinarier. Uppgifterna ligger kvar i sina vanliga listor, den här sidan visar dem bara tillsammans.</p>
            </header>

            <div className="flex flex-wrap items-end gap-4">
              <div><Label htmlFor="kc-from">Från</Label><Input id="kc-from" type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} className="w-40" /></div>
              <div><Label htmlFor="kc-to">Till</Label><Input id="kc-to" type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} className="w-40" /></div>
              <div>
                <Label htmlFor="kc-type">Typ</Label>
                <select id="kc-type" value={type} onChange={(e) => setType(e.target.value)} className="flex h-10 w-56 rounded-md border border-input bg-background px-3 text-sm">
                  <option value="">Alla typer</option>
                  {TYPES.map((t) => <option key={t} value={t}>{BUYER_CONTACT_LABELS[t]}</option>)}
                </select>
              </div>
              <Button onClick={downloadCsv} disabled={busy || !data?.rows.length}><Download className="mr-2 h-4 w-4" />Ladda ned CSV</Button>
            </div>

            {isLoading && <p className="text-sm text-muted-foreground">Hämtar köparkontakter…</p>}
            {error && <p role="alert" className="text-sm text-destructive">{(error as Error).message}</p>}

            {stats && (
              <>
                <section aria-label="Antal per typ" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                  <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Totalt i perioden</p><p className="text-2xl font-bold tabular-nums">{stats.total}</p></CardContent></Card>
                  {TYPES.map((t) => <Card key={t}><CardContent className="p-4"><p className="text-xs text-muted-foreground">{BUYER_CONTACT_LABELS[t]}</p><p className="text-2xl font-bold tabular-nums">{stats.byType[t] || 0}</p></CardContent></Card>)}
                </section>

                <Card>
                  <CardHeader className="pb-2"><h2 className="text-base font-semibold">Per vecka och typ</h2><CardDescription>Veckan anges med måndagens datum.</CardDescription></CardHeader>
                  <CardContent className="overflow-x-auto">
                    {stats.byWeek.length === 0 ? <p className="text-sm text-muted-foreground">Inga inskick i perioden.</p> : (
                      <table className="w-full min-w-[640px] text-sm">
                        <thead><tr className="border-b border-border text-left text-xs text-muted-foreground"><th className="py-2 pr-3 font-medium">Vecka</th>{TYPES.map((t) => <th key={t} className="px-2 py-2 text-right font-medium">{BUYER_CONTACT_LABELS[t]}</th>)}<th className="py-2 pl-2 text-right font-medium">Totalt</th></tr></thead>
                        <tbody>{stats.byWeek.map((w) => <tr key={w.week} className="border-b border-border/60"><td className="py-1.5 pr-3 tabular-nums">{w.week}</td>{TYPES.map((t) => <td key={t} className="px-2 py-1.5 text-right tabular-nums">{w.byType[t] || ""}</td>)}<td className="py-1.5 pl-2 text-right font-semibold tabular-nums">{w.total}</td></tr>)}</tbody>
                      </table>
                    )}
                  </CardContent>
                </Card>

                <div className="grid gap-4 md:grid-cols-2">
                  <Breakdown title="Per sida" items={stats.byPath} />
                  <Breakdown title="Per verktyg eller ingång" items={stats.byTool} />
                </div>
              </>
            )}

            {data && (
              <Card>
                <CardHeader className="pb-2"><h2 className="text-base font-semibold">Senaste inskick{type ? `: ${BUYER_CONTACT_LABELS[type as BuyerContactType]}` : ""}</h2><CardDescription>{data.rows.length} rader, nyast först.</CardDescription></CardHeader>
                <CardContent className="overflow-x-auto">
                  {data.rows.length === 0 ? <p className="text-sm text-muted-foreground">Inga inskick matchar urvalet.</p> : (
                    <table className="w-full min-w-[820px] text-sm">
                      <thead><tr className="border-b border-border text-left text-xs text-muted-foreground"><th className="py-2 pr-3 font-medium">Datum</th><th className="py-2 pr-3 font-medium">Typ</th><th className="py-2 pr-3 font-medium">E-post</th><th className="py-2 pr-3 font-medium">Namn och företag</th><th className="py-2 pr-3 font-medium">Sida</th><th className="py-2 font-medium">Sammanfattning</th></tr></thead>
                      <tbody>{data.rows.map((r) => (
                        <tr key={r.id} className="border-b border-border/60 align-top">
                          <td className="whitespace-nowrap py-1.5 pr-3 tabular-nums">{r.created_at.slice(0, 10)}</td>
                          <td className="whitespace-nowrap py-1.5 pr-3">{BUYER_CONTACT_LABELS[r.type]}</td>
                          <td className="py-1.5 pr-3"><a href={`mailto:${r.email}`} className="text-primary hover:underline">{r.email}</a></td>
                          <td className="py-1.5 pr-3">{[r.name, r.company].filter(Boolean).join(", ") || "–"}</td>
                          <td className="break-all py-1.5 pr-3 text-muted-foreground">{r.source_path || "–"}</td>
                          <td className="py-1.5 text-muted-foreground">{r.summary || "–"}</td>
                        </tr>
                      ))}</tbody>
                    </table>
                  )}
                </CardContent>
              </Card>
            )}
            <Link to="/admin" className="inline-block text-sm text-muted-foreground underline">Tillbaka till Admin</Link>
          </div>
        )}
      </main>
    </div>
  );
}
