import { useMemo, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { ChevronDown, ExternalLink, UserCog } from "lucide-react";
import { useIsvSolutions, useIsvVendors } from "@/hooks/useIsvSolutions";
import { ORGANIZATION } from "@/data/organization";

interface Props { token: string | null; onSessionExpired: () => void }
interface Invitation { solution_id: string; email: string; status: string; expires_at: string; token: string }

/**
 * Redaktionens genväg till ISV-profileringen: klicka på en leverantör eller produkt och fyll i samma
 * formulär som leverantören själv får via sin profileringslänk. Återanvänder en giltig redaktionell länk
 * när den finns, skickar aldrig mejl, och det som skickas in granskas i kön precis som leverantörens eget.
 */
export default function IsvProfileLauncher({ token, onSessionExpired }: Props) {
  const { toast } = useToast();
  const vendors = useIsvVendors();
  const solutions = useIsvSolutions();
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const rows = useMemo(() => {
    const map = new Map<string, { key: string; slug?: string; name: string; products: typeof solutions }>();
    for (const s of solutions) {
      const slug = s.vendorSlug && vendors[s.vendorSlug] ? s.vendorSlug : undefined;
      const name = (slug ? vendors[slug].name : s.vendor).trim() || "Okänd leverantör";
      const key = slug || `namn:${name.toLowerCase()}`;
      const row = map.get(key) || { key, slug, name, products: [] };
      row.products.push(s);
      map.set(key, row);
    }
    const q = search.trim().toLowerCase();
    return [...map.values()]
      .filter((r) => !q || r.name.toLowerCase().includes(q) || r.products.some((p) => p.name.toLowerCase().includes(q)))
      .sort((a, b) => a.name.localeCompare(b.name, "sv"));
  }, [solutions, vendors, search]);

  const baseUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/manage-isv-invitations`;
  const headers = () => ({ Authorization: `Bearer ${token}`, apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY, "Content-Type": "application/json" });

  const launch = async (id: string, body: Record<string, unknown>) => {
    if (!token) return;
    // Fönstret öppnas direkt vid klicket, annars stoppas det av webbläsarens popup-skydd.
    const tab = window.open("", "_blank");
    setBusy(id);
    try {
      const email = ORGANIZATION.email;
      const list = await fetch(`${baseUrl}?action=list`, { headers: headers() });
      if (list.status === 401) { tab?.close(); return onSessionExpired(); }
      const data = await list.json();
      const existing = ((data.invitations || []) as Invitation[]).find(
        (i) => i.solution_id === id && i.email === email && i.status !== "submitted" && new Date(i.expires_at).getTime() > Date.now(),
      );
      let linkToken = existing?.token;
      if (!linkToken) {
        const res = await fetch(`${baseUrl}?action=create`, { method: "POST", headers: headers(), body: JSON.stringify({ ...body, email, send_email: false }) });
        if (res.status === 401) { tab?.close(); return onSessionExpired(); }
        const created = await res.json();
        if (!res.ok) throw new Error(created?.error || "Kunde inte öppna profileringen");
        linkToken = created.invitation?.token;
      }
      if (!linkToken) throw new Error("Kunde inte öppna profileringen");
      const url = `${window.location.origin}/isv-profil/${linkToken}`;
      if (tab) tab.location.href = url; else window.location.href = url;
    } catch (e) {
      tab?.close();
      toast({ title: "Fel", description: (e as Error).message, variant: "destructive" });
    } finally {
      setBusy(null);
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div>
          <CardTitle className="flex items-center gap-2"><UserCog className="h-5 w-5 text-[hsl(var(--cta-orange))]" />Profilera ISV</CardTitle>
          <CardDescription>
            Klicka på en leverantör eller produkt för att fylla i samma profilering som leverantören själv får via sin länk, med återförsäljare, bilder och video. Det ni skickar in hamnar under inskickade ändringar här nedanför och publiceras när det godkänns.
          </CardDescription>
        </div>
        <Input placeholder="Sök leverantör eller produkt…" aria-label="Sök leverantör eller produkt att profilera" value={search} onChange={(e) => setSearch(e.target.value)} className="max-w-xs" />
      </CardHeader>
      <CardContent>
        <p className="text-xs text-muted-foreground mb-3">{rows.length} leverantörer</p>
        <ul className="max-h-[32rem] overflow-y-auto rounded-md border divide-y">
          {rows.map((r) => {
            const expanded = open === r.key || (!!search.trim() && rows.length <= 5);
            return (
              <li key={r.key}>
                <div className="flex flex-wrap items-center gap-3 px-3 py-2.5">
                  <button type="button" onClick={() => setOpen(expanded ? null : r.key)} aria-expanded={expanded} className="flex flex-1 min-w-0 items-center gap-2 text-left font-medium hover:text-primary">
                    <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${expanded ? "rotate-180" : ""}`} />
                    <span className="truncate">{r.name}</span>
                    <Badge variant="outline" className="shrink-0 text-[11px]">{r.products.length} {r.products.length === 1 ? "produkt" : "produkter"}</Badge>
                  </button>
                  {r.slug ? (
                    <Button size="sm" disabled={busy !== null} onClick={() => launch(`vendor:${r.slug}`, { scope: "vendor", vendor_slug: r.slug })}>
                      Profilera leverantören<ExternalLink className="h-4 w-4" />
                    </Button>
                  ) : <span className="text-xs text-muted-foreground">Ingen leverantörsprofil registrerad</span>}
                </div>
                {expanded && (
                  <ul className="bg-muted/30 px-3 pb-3 pt-1 space-y-1.5">
                    {r.products.map((p) => (
                      <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 pl-6 text-sm">
                        <span>{p.name} <span className="text-xs text-muted-foreground">{(p.products?.length ? p.products : ["Business Central"]).join(", ")}</span></span>
                        <Button size="sm" variant="outline" disabled={busy !== null} onClick={() => launch(p.id, { solution_id: p.id, solution_name: p.name, vendor_name: r.name })}>
                          Profilera produkten<ExternalLink className="h-4 w-4" />
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
          {rows.length === 0 && <li className="p-4 text-sm text-muted-foreground">Ingen leverantör eller produkt matchar sökningen.</li>}
        </ul>
      </CardContent>
    </Card>
  );
}
