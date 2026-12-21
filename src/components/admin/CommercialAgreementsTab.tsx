import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { defaultAnnualEnd, periodError, presenceProductCount } from "@/lib/commercialAgreements";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

type Row = Record<string, any>;
interface Props { token: string | null; onSessionExpired: () => void; onRefresh?: () => void }
const partnerKeys = ["agreement_signed", "billing_interval", "monthly_fee", "annual_fee", "annual_start_date", "annual_end_date", "has_finders_fee", "finders_fee_signed_at", "finders_fee_notes"];
const isvKeys = ["presence_agreement_signed", "presence_annual_fee", "presence_start_date", "presence_end_date", "presence_extra_products", "presence_notes"];
const kr = (value: unknown) => value === null || value === undefined ? "Avgift ej angiven" : `${Number(value).toLocaleString("sv-SE")} kr`;

export default function CommercialAgreementsTab({ token, onSessionExpired, onRefresh }: Props) {
  const client = useQueryClient();
  const [kind, setKind] = useState<"partner" | "isv">("partner");
  const [search, setSearch] = useState("");
  const [onlySigned, setOnlySigned] = useState(false);
  const [editing, setEditing] = useState<Row | null>(null);
  const [form, setForm] = useState<Row>({});
  async function call(body: Row) {
    const { data, error } = await supabase.functions.invoke("manage-commercial-agreements", { body, headers: { Authorization: `Bearer ${token}` } });
    if (error) {
      if ((error as any).context?.status === 401) onSessionExpired();
      let message = "Kunde inte hantera avtalsuppgifterna.";
      try { message = (await (error as any).context?.json())?.error || message; } catch { /* retain safe message */ }
      throw new Error(message);
    }
    if (data?.error) throw new Error(data.error);
    return data;
  }
  const query = useQuery<{ partners: Row[]; vendors: Row[] }>({ queryKey: ["commercial-agreements", token], queryFn: () => call({ action: "list" }), enabled: !!token });
  const save = useMutation({ mutationFn: () => call(kind === "partner" ? { action: "save_partner", id: editing!.id, fields: form } : { action: "save_isv", slug: editing!.slug, fields: form }),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ["commercial-agreements"] });
      await client.invalidateQueries({ queryKey: ["admin-partners"] });
      onRefresh?.(); setEditing(null); toast.success("Avtalsuppgifterna är sparade.");
    }, onError: (error: Error) => toast.error(error.message),
  });
  const open = (row: Row) => {
    const f = Object.fromEntries((kind === "partner" ? partnerKeys : isvKeys).map(key => [key, row[key] ?? (key === "billing_interval" ? "month" : key === "presence_extra_products" ? 0 : key.endsWith("signed") || key === "has_finders_fee" ? false : null)]));
    setForm(f); setEditing(row);
  };
  const set = (key: string, value: any) => setForm(f => ({ ...f, [key]: value }));
  const dateField = (key: string, label: string) => <div><Label htmlFor={key}>{label}</Label><Input id={key} type="date" value={form[key] || ""} onChange={e => set(key, e.target.value || null)} /></div>;
  const numberField = (key: string, label: string, integer = false) => <div><Label htmlFor={key}>{label}</Label><Input id={key} type="number" min={0} step={integer ? 1 : "0.01"} value={form[key] ?? ""} onChange={e => set(key, e.target.value === "" ? integer ? 0 : null : Number(e.target.value))} /></div>;
  const checkField = (key: string, label: string) => <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!form[key]} onChange={e => set(key, e.target.checked)} />{label}</label>;
  const rows = (kind === "partner" ? query.data?.partners : query.data?.vendors) || [];
  const filtered = rows.filter(row => row.name.toLowerCase().includes(search.toLowerCase()) && (!onlySigned || (kind === "partner" ? row.agreement_signed || row.has_finders_fee : row.presence_agreement_signed))).sort((a,b) => a.name.localeCompare(b.name, "sv"));
  const startKey = kind === "partner" ? "annual_start_date" : "presence_start_date";
  const endKey = kind === "partner" ? "annual_end_date" : "presence_end_date";
  const error = periodError(form[startKey], form[endKey]);
  return <section className="space-y-5 rounded-lg border border-border bg-card p-5">
    <div><h2 className="text-xl font-semibold">Avtal och betalning</h2><p className="mt-2 text-sm text-muted-foreground">Intern registrering av avgifter och avtal. Månadsavgift löpande i efterskott eller årsavgift i förskott. Årsperiodens slut kan förlängas när extra månader ingår utan kostnad. Belopp anges exklusive moms.</p></div>
    <div className="flex flex-wrap gap-2"><Button variant={kind === "partner" ? "default" : "outline"} onClick={() => { setKind("partner"); setSearch(""); }}>Partneravtal</Button><Button variant={kind === "isv" ? "default" : "outline"} onClick={() => { setKind("isv"); setSearch(""); }}>ISV Presence-avtal</Button></div>
    <Input aria-label="Sök avtalsföretag" placeholder="Sök företag" value={search} onChange={e => setSearch(e.target.value)} />
    <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={onlySigned} onChange={e => setOnlySigned(e.target.checked)} />Visa endast tecknade avtal</label>
    {query.isPending ? <p>Laddar avtalsuppgifter...</p> : query.isError ? <div role="alert">{query.error.message}<Button variant="outline" onClick={() => query.refetch()}>Försök igen</Button></div> : <ul className="divide-y divide-border">
      {filtered.map(row => <li key={row.id || row.slug} className="flex flex-wrap items-center justify-between gap-3 py-4">
        <div className="min-w-0"><p className="font-semibold">{row.name}</p>
          {kind === "partner" ? <><p className="text-sm">{row.agreement_signed ? "Premiumavtal tecknat" : "Premiumavtal ej registrerat"} · {row.billing_interval === "year" ? `${kr(row.annual_fee)}/år, i förskott` : `${kr(row.monthly_fee)}/mån, i efterskott`}</p><p className="text-sm text-muted-foreground">Affärsförmedling: {row.has_finders_fee ? "tecknat" : "ej registrerat"}{row.finders_fee_signed_at ? ` (${row.finders_fee_signed_at})` : ""}</p>{row.annual_start_date && <p className="text-sm text-muted-foreground">Årsperiod: {row.annual_start_date} till {row.annual_end_date || defaultAnnualEnd(row.annual_start_date)}{!row.annual_end_date ? " (12 månader, slutdatum ej sparat)" : ""}</p>}</> : <><p className="text-sm">{row.presence_agreement_signed ? "Presence-årsavtal tecknat" : "Presence-årsavtal ej registrerat"} · {kr(row.presence_annual_fee)}/år, i förskott</p><p className="text-sm text-muted-foreground">{row.presence_agreement_signed ? `3 ingår + ${row.presence_extra_products || 0} extra = ${presenceProductCount(row.presence_extra_products || 0)} avtalade produkter` : "Antal produkter i avtalet ej bekräftat"} · Publik Presence: {row.premium_vendor ? "aktiv" : "ej aktiv"}</p>{row.presence_start_date && <p className="text-sm text-muted-foreground">Period: {row.presence_start_date} till {row.presence_end_date || "slutdatum ej angivet"}</p>}</>}
        </div><Button variant="outline" onClick={() => open(row)} aria-label={`Redigera avtal för ${row.name}`}>Redigera avtal</Button>
      </li>)}{!filtered.length && <li className="py-4 text-muted-foreground">Inga företag matchar urvalet.</li>}
    </ul>}
    <Dialog open={!!editing} onOpenChange={value => { if (!value && !save.isPending) setEditing(null); }}><DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl"><DialogHeader><DialogTitle>Avtal för {editing?.name}</DialogTitle><DialogDescription>Ändrar bara interna avtalsuppgifter, inte publicering, verifiering eller valda Premiumprodukter.</DialogDescription></DialogHeader>
      <div className="space-y-4">
        {kind === "partner" ? <>
          {checkField("agreement_signed", "Premiumavtal tecknat")}
          <div><Label>Betalningsform</Label><Select value={form.billing_interval} onValueChange={v => set("billing_interval", v)}><SelectTrigger aria-label="Betalningsform"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="month">Månadsavgift löpande i efterskott</SelectItem><SelectItem value="year">Årsavgift i förskott</SelectItem></SelectContent></Select></div>
          {form.billing_interval === "month" ? numberField("monthly_fee", "Månadsavgift (kr)") : <>{numberField("annual_fee", "Årsavgift för hela perioden (kr)")}<div className="grid gap-3 sm:grid-cols-2">{dateField(startKey, "Årsperiodens startdatum")}{dateField(endKey, "Årsperiodens slutdatum")}</div></>}
          {checkField("has_finders_fee", "Affärsförmedlingsavtal tecknat")}
          {dateField("finders_fee_signed_at", "Affärsförmedlingens avtalsdatum")}
          <div><Label htmlFor="finders_fee_notes">Kommentar om Affärsförmedling</Label><Input id="finders_fee_notes" value={form.finders_fee_notes || ""} onChange={e => set("finders_fee_notes", e.target.value || null)} /></div>
        </> : <>
          {checkField("presence_agreement_signed", "ISV Presence-årsavtal tecknat")}
          {numberField("presence_annual_fee", "Avtalad årsavgift för hela perioden (kr)")}
          <div className="grid gap-3 sm:grid-cols-2">{dateField(startKey, "Presence-periodens startdatum")}{dateField(endKey, "Presence-periodens slutdatum")}</div>
          {numberField("presence_extra_products", "Extra tilläggsprodukter utöver de 3 som ingår", true)}
          <p className="text-sm">3 inkluderade + {form.presence_extra_products || 0} extra. Antalet i avtalet ändrar inte automatiskt vilka produkter som visas med Presence.</p>
          <div><Label htmlFor="presence_notes">Avtalsanteckning, exempelvis kostnadsfria månader</Label><Input id="presence_notes" value={form.presence_notes || ""} onChange={e => set("presence_notes", e.target.value || null)} /></div>
        </>}
        {(kind === "isv" || form.billing_interval === "year") && <Button variant="outline" disabled={!form[startKey]} onClick={() => set(endKey, defaultAnnualEnd(form[startKey]))}>Föreslå slutdatum efter 12 månader</Button>}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      </div><DialogFooter><Button variant="outline" disabled={save.isPending} onClick={() => setEditing(null)}>Avbryt</Button><Button disabled={save.isPending || !!error || kind === "isv" && (!Number.isInteger(form.presence_extra_products) || form.presence_extra_products < 0)} onClick={() => save.mutate()}>{save.isPending ? "Sparar..." : "Spara avtalsuppgifter"}</Button></DialogFooter>
    </DialogContent></Dialog>
  </section>;
}