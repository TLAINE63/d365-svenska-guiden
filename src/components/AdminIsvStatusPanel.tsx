import { SwedishDatePicker } from '@/components/ui/swedish-date-picker';
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Link, useSearchParams } from "react-router-dom";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { isvLevel, isvLevelFields, premiumProductAllowance, type PublicationLevel } from "@/lib/publicationLevel";
import { Building2, CheckCircle2, Circle, ExternalLink, Package, Search } from "lucide-react";
import { filterGroups, presenceSteps, vendorGroups, type IsvGroupFilter } from "@/lib/isvWorkspace";
import { isvVendorPath } from "@/lib/isvOffer";
import { isvProductPath } from "@/lib/isvPresentation";
import { useIsvProfileLaunch } from "@/components/isv/useIsvProfileLaunch";
import InformationStatusBadge from "@/components/partner/InformationStatusBadge";
import AdminIsvLogoContactDialog, { type LogoContactTarget } from "@/components/AdminIsvLogoContactDialog";
import IsvPresentationEditor from '@/components/isv/IsvPresentationEditor';

interface Props {
  token: string | null;
  onSessionExpired: () => void;
  /** Redaktionsläge: kommersiella fält (ISV Presence, avtal) visas bara som läsbar status. */
  editorMode?: boolean;
  /** Öppnar redigeringen av produktens texter, produktinriktning och återförsäljare. */
  onEditTexts?: (product: { solution_id: string; name: string; vendor?: string | null }) => void;
}

type Row = Record<string, any>;

const SOURCES: [string, string][] = [
  ["d365_research", "d365.se research"],
  ["d365_ai_research", "d365.se research med AI-stöd"],
  ["vendor_submitted", "Inskickat av leverantören"],
  ["mixed", "Blandat"],
];
const CONFIRM: [string, string][] = [["not_confirmed", "Ej bekräftad"], ["confirmed", "Bekräftad"]];
const VERIFY: [string, string][] = [
  ["not_reviewed", "Ej granskad"],
  ["reviewed", "Granskad"],
  ["partially_verified", "Delvis verifierad"],
  ["verified", "Verifierad"],
  ["verification_expired", "Verifiering utgången"],
];
const PUBLICATION: [string, string][] = [["draft", "Utkast"], ["submitted", "Inskickad"], ["published", "Publicerad"], ["hidden", "Dold"]];
const BOA: [string, string][] = [["none", "Inget"], ["offered", "Erbjudet"], ["signed", "Signerat"], ["ended", "Avslutat"]];
const OFFICE: [string, string][] = [["", "Kontor: okänt"], ["se", "Svenskt kontor"], ["nordic", "Nordiskt kontor"], ["hq", "Huvudkontor"]];
const GTM: [string, string][] = [["", "Försäljning: okänd"], ["direkt", "Säljer själv"], ["partner", "Via partners"], ["hybrid", "Hybrid"]];

const BC_USE_CASES: [string, string][] = [
  ["", "Härled från kategori"], ["wms", "Lager och WMS"], ["scanning", "Scanning och mobilt"], ["manufacturing", "Tillverkning"],
  ["planning", "Planering"], ["edi", "EDI och e-faktura"], ["ap-automation", "Leverantörsfakturor (AP)"], ["expense", "Utlägg"],
  ["payroll", "Lön och HR"], ["banking", "Bank och betalningar"], ["tax", "Skatt och moms"], ["document-management", "Dokumenthantering"],
  ["e-commerce", "E-handel"], ["shipping", "Frakt och logistik"], ["reporting-bi", "Rapportering och BI"], ["integration", "Integration"],
  ["localization", "Svensk lokalisering"], ["industry", "Branschlösning"], ["other", "Övrigt"],
];
const emptyBc = { bc_slug: "", bc_intro: "", bc_seo_title: "", bc_seo_description: "", bc_editorial_context: "", bc_use_case: "" };

const sel = "h-8 rounded-md border border-input bg-background px-2 text-xs";

function Select({ value, options, onChange, label }: { value: string; options: [string, string][]; onChange: (v: string) => void; label: string }) {
  return (
    <select aria-label={label} className={sel} value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  );
}

const LEVEL_LABEL: Record<PublicationLevel, string> = { premium: "Premium", basic: "Grundprofil", hidden: "Ej publicerad" };
const today = () => new Date().toISOString().slice(0, 10);

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

/**
 * Redaktionens samlade ISV-vy: välj en leverantör till vänster och hantera leverantören och alla dess
 * produkter på ett ställe (nivå, verifiering, texter, återförsäljare, logotyp, kontakt och media).
 * Sprint 1.9: redaktionens manuella status för ISV-leverantörer och ISV-produkter.
 * Leverantör och produkt sätts var för sig. Premium och avtal påverkar aldrig informationsstatus eller ordning.
 */
export default function AdminIsvStatusPanel({ token, onSessionExpired, editorMode = false, onEditTexts }: Props) {
  const { toast } = useToast();
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [vendors, setVendors] = useState<Row[]>([]);
  const [products, setProducts] = useState<Row[]>([]);
  const [q, setQ] = useState("");
  const [levelFilter, setLevelFilter] = useState<IsvGroupFilter>("all");
  const [params, setParams] = useSearchParams();
  const { launch, busy } = useIsvProfileLaunch(token, onSessionExpired);
  const [loading, setLoading] = useState(false);
  const [lc, setLc] = useState<LogoContactTarget | null>(null);
  const [presentation, setPresentation] = useState<Row | null>(null);
  const [bcEdit, setBcEdit] = useState<{ id: string; name: string; form: typeof emptyBc } | null>(null);

  const baseUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/manage-isv-solutions`;
  const headers = () => ({ Authorization: `Bearer ${token}`, apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY, "Content-Type": "application/json" });

  const load = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await fetch(`${baseUrl}?action=list_status`, { headers: headers() });
      if (res.status === 401) return onSessionExpired();
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Kunde inte hämta status");
      setVendors(data.vendors || []);
      setProducts(data.products || []);
    } catch (e) {
      toast({ title: "Fel", description: (e as Error).message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [token]);

  const save = async (kind: "vendor" | "product", key: string, fields: Record<string, unknown>) => {
    setSavingKey(key);
    try {
    const action = kind === "vendor" ? "set_vendor_status" : "set_product_status";
    const body = kind === "vendor" ? { slug: key, ...fields } : { solution_id: key, ...fields };
    const res = await fetch(`${baseUrl}?action=${action}`, { method: "POST", headers: headers(), body: JSON.stringify(body) });
    if (res.status === 401) return onSessionExpired();
    const data = await res.json();
    if (!res.ok) {
      toast({ title: "Kunde inte spara", description: data?.error, variant: "destructive" });
      return;
    }
    await load();
    } catch {
      toast({ title: "Kunde inte spara", variant: "destructive" });
    } finally { setSavingKey(null); }
  };

  const saveBc = async () => {
    if (!bcEdit) return;
    const res = await fetch(`${baseUrl}?action=set_bc_presentation`, { method: "POST", headers: headers(), body: JSON.stringify({ solution_id: bcEdit.id, ...bcEdit.form }) });
    if (res.status === 401) return onSessionExpired();
    const data = await res.json();
    if (!res.ok) {
      toast({ title: "Kunde inte spara", description: data?.error, variant: "destructive" });
      return;
    }
    toast({ title: "Sparat för businesscentral.se" });
    setBcEdit(null);
    await load();
  };

  const groups = useMemo(() => vendorGroups(vendors, products), [vendors, products]);
  const shown = useMemo(() => filterGroups(groups, q, levelFilter), [groups, q, levelFilter]);
  const selectedKey = params.get("leverantor");
  const group = groups.find((g) => g.key === selectedKey) ?? null;
  const select = (key: string) => {
    const next = new URLSearchParams(params);
    next.set("leverantor", key);
    setParams(next, { replace: true });
  };

  const levelSelect = (r: Row, kind: "vendor" | "product", key: string) => (
    <Select
      label={`Nivå på d365.se för ${r.name}`}
      value={isvLevel(r, kind)}
      options={[["premium", kind === "vendor" ? "ISV Presence (Premium)" : "Premiumprodukt"], ["basic", "Grundprofil"], ["hidden", "Ej publicerad"]]}
      onChange={(v) => save(kind, key, isvLevelFields(v as PublicationLevel, kind))}
    />
  );

  const verification = (r: Row, kind: "vendor" | "product", key: string) => {
    const isVerified = r.verification_status === "verified";
    return (
      <div className="flex flex-wrap items-center gap-2">
        <InformationStatusBadge kind="isv" isvProduct={kind === "product"} showDate partner={{ information_status: r.information_status, information_verified_at: r.last_verified_date }} />
        {isVerified
          ? <Button variant="ghost" size="sm" disabled={savingKey === key} onClick={() => save(kind, key, { verification_status: "not_reviewed" })}>Ta bort verifiering</Button>
          : <Button variant="outline" size="sm" disabled={savingKey === key} onClick={() => save(kind, key, { verification_status: "verified", last_verified_date: today() })}>Verifiera idag</Button>}
      </div>
    );
  };

  const more = (r: Row, kind: "vendor" | "product", key: string) => (
    <details className="rounded-md border border-border bg-muted/30 px-3 py-2 text-sm">
      <summary className="cursor-pointer font-medium">Fler inställningar</summary>
      <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Uppgifternas källa"><Select label="Källa" value={r[kind === "vendor" ? "profile_source" : "product_source"]} options={SOURCES} onChange={(v) => save(kind, key, { [kind === "vendor" ? "profile_source" : "product_source"]: v })} /></Field>
        <Field label="Leverantörens bekräftelse"><Select label="Bekräftelse" value={r.confirmation_status} options={CONFIRM} onChange={(v) => save(kind, key, { confirmation_status: v })} /></Field>
        <Field label="Verifieringsdatum"><SwedishDatePicker value={r.last_verified_date} placeholder="Verifieringsdatum" onChange={(value) => save(kind, key, { last_verified_date: value })} /></Field>
        <Field label="Visas på">
          <div className="flex flex-col gap-1 text-xs">
            {([["publish_d365", "d365.se"], ["publish_businesscentral", "businesscentral.se"], ["publish_d365guide", "d365guide.com"]] as const).map(([f, l]) => (
              <label key={f} className="flex items-center gap-1.5 whitespace-nowrap">
                <Checkbox checked={!!r[f]} onCheckedChange={(v) => save(kind, key, { [f]: !!v })} /> {l}
              </label>
            ))}
          </div>
        </Field>
        {kind === "vendor" && <>
          <Field label="Kontor">
            <div className="flex flex-col gap-1">
              <Select label="Kontor" value={r.office_scope || ""} options={OFFICE} onChange={(x) => save("vendor", key, { office_scope: x })} />
              <input aria-label="Ort" placeholder="Ort" defaultValue={r.office_city || ""} className={sel} onBlur={(e) => e.target.value !== (r.office_city || "") && save("vendor", key, { office_city: e.target.value })} />
              <input aria-label="Land" placeholder="Land" defaultValue={r.office_country || ""} className={sel} onBlur={(e) => e.target.value !== (r.office_country || "") && save("vendor", key, { office_country: e.target.value })} />
            </div>
          </Field>
          {!editorMode && <Field label="Avtal och försäljning">
            <div className="flex flex-col gap-1">
              <Select label="Buyer Opportunity Agreement" value={r.buyer_opportunity_agreement_status} options={BOA} onChange={(x) => save("vendor", key, { buyer_opportunity_agreement_status: x })} />
              <Select label="Försäljningsmodell" value={r.gtm_model || ""} options={GTM} onChange={(x) => save("vendor", key, { gtm_model: x })} />
            </div>
          </Field>}
        </>}
      </div>
    </details>
  );

  const editDemo = (p: Row) => {
    const video = window.prompt("Länk till demo eller video (https://, lämna tomt för att ta bort)", p.demo_video_url || "");
    if (video === null) return;
    const current = (Array.isArray(p.customer_cases) ? p.customer_cases : [])
      .map((c: Row) => [c.title, c.text, c.url].filter(Boolean).join(" | ")).join("\n");
    const raw = window.prompt("Kundcase, ett per rad: Titel | kort text | https://länk (valfri). Lämna tomt för inga.", current);
    if (raw === null) return;
    const customer_cases = raw.split(/\n|;;/).map((l) => l.split("|").map((x) => x.trim())).filter((x) => x[0])
      .map(([title, text, url]) => ({ title, text: text || null, url: url || null }));
    save("product", p.solution_id, { demo_video_url: video.trim(), customer_cases });
  };

  const levelBadge = (level: PublicationLevel) => (
    <Badge variant={level === "premium" ? "default" : "outline"} className={`shrink-0 text-[11px] ${level === "hidden" ? "text-muted-foreground" : ""}`}>{LEVEL_LABEL[level]}</Badge>
  );

  const v = group?.vendor ?? null;
  const steps = group ? presenceSteps(group) : [];
  const chosen = group ? group.products.filter((p) => p.premium_product).length : 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Building2 className="h-5 w-5 text-accent" /> Leverantörer och produkter
        </CardTitle>
        <CardDescription>
          Välj en leverantör för att hantera den och alla dess produkter på ett ställe: nivå, verifiering, texter, återförsäljare, logotyp, kontakt och media.
          Premium och avtal påverkar aldrig verifiering eller ordning i katalogen.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid gap-6 lg:grid-cols-[19rem_minmax(0,1fr)]">
          <div className="space-y-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Input className="pl-9" placeholder="Sök leverantör eller produkt…" aria-label="Sök leverantör eller produkt" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
            <Select label="Filtrera leverantörer" value={levelFilter} options={[["all", "Alla leverantörer"], ["premium", "Med ISV Presence"], ["basic", "Grundprofil"], ["hidden", "Ej publicerade"], ["verified", "Verifierade"]]} onChange={(x) => setLevelFilter(x as IsvGroupFilter)} />
            <p className="text-xs text-muted-foreground">{loading ? "Laddar…" : `${shown.length} av ${groups.length} leverantörer`}</p>
            <ul className="max-h-64 divide-y overflow-y-auto rounded-md border lg:max-h-[70vh]" aria-label="Leverantörer">
              {shown.map((g) => {
                const active = g.key === selectedKey;
                return (
                  <li key={g.key}>
                    <button type="button" aria-current={active ? "true" : undefined} onClick={() => select(g.key)} className={`flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-sm hover:bg-muted ${active ? "bg-muted font-semibold" : ""}`}>
                      <span className="min-w-0">
                        <span className="block truncate">{g.name}</span>
                        <span className="block text-xs font-normal text-muted-foreground">{g.products.length} {g.products.length === 1 ? "produkt" : "produkter"}</span>
                      </span>
                      {g.vendor ? levelBadge(isvLevel(g.vendor, "vendor")) : <Badge variant="outline" className="shrink-0 text-[11px] text-muted-foreground">Ingen profil</Badge>}
                    </button>
                  </li>
                );
              })}
              {!loading && shown.length === 0 && <li className="p-3 text-sm text-muted-foreground">Ingen leverantör eller produkt matchar.</li>}
            </ul>
          </div>

          {!group ? (
            <div className="rounded-lg border border-dashed p-8 text-sm text-muted-foreground">
              <p className="text-base font-semibold text-foreground">Välj en leverantör i listan</p>
              <p className="mt-2 max-w-xl">Sök på leverantörens eller produktens namn, till exempel Aimplan eller Document Capture. Här hanterar du sedan leverantören och dess produkter i tre steg: leverantören, produkterna och innehållet per produkt.</p>
            </div>
          ) : (
            <div className="min-w-0 space-y-6" data-isv-vendor={group.key}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-2xl font-semibold">{group.name}</h3>
                  {v?.website && <a href={v.website} target="_blank" rel="noopener noreferrer" className="text-sm text-primary hover:underline">{String(v.website).replace(/^https?:\/\//, "")}</a>}
                </div>
                {v && isvLevel(v, "vendor") === "premium" && group.products.length > 0 && (
                  <Button asChild variant="outline" size="sm"><Link to={isvVendorPath(v.slug)} target="_blank">Visa leverantörssidan<ExternalLink className="h-4 w-4" /></Link></Button>
                )}
              </div>

              {v && (
                <div className="rounded-lg border bg-muted/30 p-4">
                  <p className="text-sm font-semibold">Så långt har {group.name} kommit mot ISV Presence</p>
                  <ul className="mt-2 grid gap-1.5 text-sm sm:grid-cols-2">
                    {steps.map((s) => (
                      <li key={s.id} className="flex items-start gap-2">
                        {s.done ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" /> : <Circle className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />}
                        <span className={s.done ? "" : "text-muted-foreground"}>{s.label}<span className="sr-only">{s.done ? " (klart)" : " (återstår)"}</span></span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-3 text-xs text-muted-foreground">Logotyp, webbplats och kontakt visas för besökare först när både ISV Presence och verifiering finns. Betalning verifierar aldrig en leverantör eller produkt.</p>
                </div>
              )}

              <section aria-labelledby="isv-ws-vendor" className="space-y-4 rounded-lg border p-4">
                <h4 id="isv-ws-vendor" className="flex items-center gap-2 text-lg font-semibold"><Building2 className="h-4 w-4" aria-hidden="true" />1. Leverantören</h4>
                {v ? <>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Nivå på d365.se" hint="ISV Presence ger leverantörssida och tre Premiumprodukter.">{levelSelect(v, "vendor", v.slug)}</Field>
                    <Field label="Verifiering">{verification(v, "vendor", v.slug)}</Field>
                    <Field label="Köpta extra Premiumprodukter" hint={`${chosen} valda av ${premiumProductAllowance(v.extra_premium_products || 0)} möjliga (3 ingår)`}>
                      <Input type="number" min={0} className="h-9 max-w-[8rem]" aria-label="Köpta extra Premiumprodukter" key={`${v.slug}-${v.extra_premium_products}`} defaultValue={v.extra_premium_products || 0} onBlur={(e) => { const n = Number(e.target.value); if (Number.isInteger(n) && n >= 0 && n !== (v.extra_premium_products || 0)) save("vendor", v.slug, { extra_premium_products: n }); }} />
                    </Field>
                    <Field label="Kontakt hos leverantören">
                      <p className="text-sm">{v.contact?.contact_name || v.contact?.contact_email ? [v.contact?.contact_name, v.contact?.contact_email].filter(Boolean).join(", ") : <span className="text-muted-foreground">Ingen kontakt registrerad</span>}</p>
                    </Field>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button variant="outline" size="sm" onClick={() => setLc({ kind: "vendor", key: v.slug, name: v.name, logo_url: v.logo_url, contact: v.contact, verified: v.information_status === "verified" })}>Logotyp och kontakt{v.logo_url ? " ✓" : ""}</Button>
                    <Button variant="outline" size="sm" disabled={busy !== null} onClick={() => launch(`vendor:${v.slug}`, { scope: "vendor", vendor_slug: v.slug })}>Öppna leverantörens profilering<ExternalLink className="h-4 w-4" /></Button>
                  </div>
                  {more(v, "vendor", v.slug)}
                </> : <p className="text-sm text-muted-foreground">Den här leverantören har ingen egen profil i registret ännu. Produkterna hanteras var för sig här nedanför, och ISV Presence kan väljas först när leverantören har en profil.</p>}
              </section>

              <section aria-labelledby="isv-ws-products" className="space-y-4">
                <h4 id="isv-ws-products" className="flex items-center gap-2 text-lg font-semibold"><Package className="h-4 w-4" aria-hidden="true" />2. Produkter ({group.products.length})</h4>
                {group.products.length === 0 && <p className="text-sm text-muted-foreground">Inga produkter är registrerade för leverantören. Lägg till en under Produktregister.</p>}
                <ul className="space-y-4">
                  {group.products.map((p) => {
                    const level = isvLevel(p, "product");
                    return (
                      <li key={p.solution_id} className="space-y-4 rounded-lg border p-4" data-isv-product={p.solution_id}>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex min-w-0 flex-wrap items-center gap-2">
                            <p className="text-base font-semibold">{p.name}</p>
                            {levelBadge(level)}
                          </div>
                          {level !== "hidden" && <Button asChild variant="ghost" size="sm"><Link to={isvProductPath(p.solution_id)} target="_blank">Visa produktsidan<ExternalLink className="h-4 w-4" /></Link></Button>}
                        </div>
                        <div className="grid gap-4 sm:grid-cols-2">
                          <Field label="Nivå på d365.se" hint={v && isvLevel(v, "vendor") === "hidden" ? "Dold på d365.se eftersom leverantören är ej publicerad." : level !== "premium" && v && isvLevel(v, "vendor") !== "premium" ? "Premiumprodukt kräver att leverantören har ISV Presence." : undefined}>{levelSelect(p, "product", p.solution_id)}</Field>
                          <Field label="Verifiering">{verification(p, "product", p.solution_id)}</Field>
                        </div>
                        <div>
                          <p className="mb-1.5 text-xs font-medium text-muted-foreground">Innehåll på produktsidan</p>
                          <div className="flex flex-wrap gap-2">
                            {onEditTexts && <Button variant="outline" size="sm" onClick={() => onEditTexts({ solution_id: p.solution_id, name: p.name, vendor: p.vendor })}>Texter och återförsäljare</Button>}
                            <Button variant="outline" size="sm" onClick={() => setPresentation(p)}>Bilder, funktioner och belägg</Button>
                            <Button variant="outline" size="sm" onClick={() => setLc({ kind: "product", key: p.solution_id, name: p.name, logo_url: p.logo_url, contact: p.contact, inherited: p.vendor_contact, verified: p.information_status === "verified" })}>Logotyp och säljkontakt{p.logo_url ? " ✓" : ""}</Button>
                            <Button variant="outline" size="sm" onClick={() => editDemo(p)}>Demo och kundcase{p.demo_video_url || (p.customer_cases?.length ?? 0) > 0 ? " ✓" : ""}</Button>
                            {p.publish_businesscentral && <Button variant="outline" size="sm" onClick={() => setBcEdit({ id: p.solution_id, name: p.name, form: { ...emptyBc, ...Object.fromEntries(Object.entries(p.bc_presentation || {}).filter(([k]) => k in emptyBc).map(([k, x]) => [k, x ?? ""])) } })}>Text för businesscentral.se</Button>}
                            <Button variant="outline" size="sm" disabled={busy !== null} onClick={() => launch(p.solution_id, { solution_id: p.solution_id, solution_name: p.name, vendor_name: group.name })}>Öppna produktens profilering<ExternalLink className="h-4 w-4" /></Button>
                          </div>
                          {p.publish_businesscentral && (p.information_status !== "verified" || !p.premium_product) && <p className="mt-1.5 text-xs text-muted-foreground">Texten för businesscentral.se visas först när produkten är verifierad och Premiumprodukt.</p>}
                        </div>
                        {p.premium_product && <p className="text-xs text-muted-foreground">Visningar: {p.statistics?.views ?? 0} · Vidareklick: {p.statistics?.clicks ?? 0} (senaste 30 dagar)</p>}
                        {more(p, "product", p.solution_id)}
                      </li>
                    );
                  })}
                </ul>
              </section>
            </div>
          )}
        </div>
      </CardContent>

      <AdminIsvLogoContactDialog target={lc} onClose={() => setLc(null)} onSaved={load} baseUrl={baseUrl} headers={headers} onSessionExpired={onSessionExpired} />
      {presentation && <IsvPresentationEditor product={presentation} onClose={() => setPresentation(null)} onSaved={load} baseUrl={baseUrl} headers={headers} onSessionExpired={onSessionExpired} />}

      <Dialog open={!!bcEdit} onOpenChange={(o) => !o && setBcEdit(null)}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{bcEdit?.name} på businesscentral.se</DialogTitle>
          </DialogHeader>
          {bcEdit && (
            <div className="space-y-3 text-sm">
              <p className="text-xs text-muted-foreground">
                Bara presentationen på businesscentral.se. Produktdata, kompatibilitet och status hämtas från samma produkt som på d365.se.
              </p>
              <div>
                <Label htmlFor="bc-slug">Adress (lämna tomt för produktens id)</Label>
                <Input id="bc-slug" value={bcEdit.form.bc_slug} onChange={(e) => setBcEdit({ ...bcEdit, form: { ...bcEdit.form, bc_slug: e.target.value } })} />
              </div>
              <div>
                <Label htmlFor="bc-use">Use case</Label>
                <select id="bc-use" className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm" value={bcEdit.form.bc_use_case} onChange={(e) => setBcEdit({ ...bcEdit, form: { ...bcEdit.form, bc_use_case: e.target.value } })}>
                  {BC_USE_CASES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </div>
              <div>
                <Label htmlFor="bc-intro">Ingress</Label>
                <Textarea id="bc-intro" rows={3} maxLength={1000} value={bcEdit.form.bc_intro} onChange={(e) => setBcEdit({ ...bcEdit, form: { ...bcEdit.form, bc_intro: e.target.value } })} />
              </div>
              <div>
                <Label htmlFor="bc-title">SEO-titel ({bcEdit.form.bc_seo_title.length}/60)</Label>
                <Input id="bc-title" maxLength={70} value={bcEdit.form.bc_seo_title} onChange={(e) => setBcEdit({ ...bcEdit, form: { ...bcEdit.form, bc_seo_title: e.target.value } })} />
              </div>
              <div>
                <Label htmlFor="bc-desc">Metabeskrivning ({bcEdit.form.bc_seo_description.length}/160)</Label>
                <Textarea id="bc-desc" rows={2} maxLength={160} value={bcEdit.form.bc_seo_description} onChange={(e) => setBcEdit({ ...bcEdit, form: { ...bcEdit.form, bc_seo_description: e.target.value } })} />
              </div>
              <div>
                <Label htmlFor="bc-ctx">Redaktionell kontext</Label>
                <Textarea id="bc-ctx" rows={5} maxLength={4000} value={bcEdit.form.bc_editorial_context} onChange={(e) => setBcEdit({ ...bcEdit, form: { ...bcEdit.form, bc_editorial_context: e.target.value } })} />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setBcEdit(null)}>Avbryt</Button>
            <Button onClick={saveBc}>Spara</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
