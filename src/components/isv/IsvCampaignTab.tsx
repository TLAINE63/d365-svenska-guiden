import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Ban, CheckCircle2, Copy, Download, ExternalLink, Image as ImageIcon, Link2, Mail, RotateCcw, Send, Undo2, Upload, Users } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { isvProductPath } from "@/lib/isvPresentation";
import {
  CAMPAIGN_SEGMENTS, CAMPAIGN_STAGE_LABEL, CAMPAIGN_SUBJECTS, campaignCsv, campaignEmailHtml, campaignEmailText, campaignLogoLabel, campaignOrderSteps, campaignReadiness, LOGO_STATUS_LABEL, campaignSegments, campaignStage, parseContactImport,
  isvOfferKr, isvOfferPath, isvOfferPriceFacts, isvOfferUrl, type CampaignRow, type CampaignStage, type LogoStatus,
} from "@/lib/isvOffer";
import IsvContactQuickList from "@/components/isv/IsvContactQuickList";
import { blobToDataUrl, campaignImageFilename, downloadBlob, renderCampaignImage } from "@/lib/isvCampaignImage";

interface Props { token: string | null; onSessionExpired: () => void }
const STAGES: CampaignStage[] = ["ej_kontaktad", "utskickad", "besokt", "underlag", "paborjad", "bestalld", "aktiverad", "avbojt"];
const day = (v?: string | null) => (v ? v.slice(0, 10) : "");
const select = "h-10 rounded-md border border-input bg-background px-3 text-base sm:text-sm";

/**
 * Redaktionens arbetsyta för ISV Presence-kampanjen: en rad per leverantör ur befintliga register,
 * med personlig länk, mejl att kopiera och kampanjbild. Inget skickas härifrån.
 */
export default function IsvCampaignTab({ token, onSessionExpired }: Props) {
  const qc = useQueryClient();
  const [search, setSearch] = useState(""), [segment, setSegment] = useState(""), [stage, setStage] = useState(""), [onlyEmail, setOnlyEmail] = useState(false), [showActive, setShowActive] = useState(false);
  const [subject, setSubject] = useState<string>("A");
  const [lead, setLead] = useState<Record<string, string>>({});
  const [editing, setEditing] = useState<{ slug: string; name: string; email: string; title: string; linkedin: string; website: string; logoUrl: string; logoSource: string; logoStatus: LogoStatus } | null>(null);
  const [busy, setBusy] = useState("");
  const [onlyReady, setOnlyReady] = useState(false);
  const [view, setView] = useState<"kampanj" | "kontakter">("kampanj");
  const [importOpen, setImportOpen] = useState(false), [importText, setImportText] = useState("");
  const [importResult, setImportResult] = useState<{ saved: string[]; kept: string[]; unmatched: string[]; skipped: string[] } | null>(null);

  const call = async (body: Record<string, unknown>) => {
    const { data, error } = await supabase.functions.invoke("manage-isv-offers", { body: { ...body, token } });
    const ctx = (error as { context?: Response } | null)?.context;
    if (ctx?.status === 401) { onSessionExpired(); throw new Error("401"); }
    if (error) { let message = ""; try { message = (await ctx?.json())?.error ?? ""; } catch { message = ""; } throw new Error(message || "Kunde inte sparas."); }
    if (data?.error) throw new Error(data.error);
    return data;
  };
  const { data, isLoading, isError } = useQuery({ queryKey: ["isv-campaign", token], enabled: !!token, queryFn: () => call({ action: "list" }) as Promise<{ rows: CampaignRow[]; vendors_without_products: string[] }> });
  const rows = useMemo(() => data?.rows ?? [], [data]);
  const change = async (body: Record<string, unknown>, done?: string) => {
    try { await call(body); await qc.invalidateQueries({ queryKey: ["isv-campaign"] }); if (done) toast.success(done); } catch (e) { if ((e as Error).message !== "401") toast.error((e as Error).message); }
  };

  const prospects = rows.filter((r) => !r.presence_active);
  const counts = Object.fromEntries(STAGES.map((s) => [s, rows.filter((r) => campaignStage(r) === s).length])) as Record<CampaignStage, number>;
  const withEmail = prospects.filter((r) => r.contact?.email).length;
  const readyCount = prospects.filter((r) => campaignReadiness(r).ready).length;
  const withLogo = prospects.filter((r) => r.logo_url).length;
  const parsedImport = parseContactImport(importText);
  async function importContacts() {
    if (!parsedImport.rows.length) return;
    setBusy("import");
    try {
      const res = await call({ action: "import_contacts", rows: parsedImport.rows }) as { saved: string[]; kept: string[]; unmatched: string[] };
      setImportResult({ ...res, skipped: parsedImport.skipped }); setImportText("");
      await qc.invalidateQueries({ queryKey: ["isv-campaign"] });
      toast.success(`${res.saved.length} kontakter sparade.`);
    } catch (e) { if ((e as Error).message !== "401") toast.error((e as Error).message); } finally { setBusy(""); }
  }
  const shown = rows.filter((r) => (showActive || !r.presence_active)
    && (!segment || campaignSegments(r).includes(segment as never))
    && (!stage || campaignStage(r) === stage)
    && (!onlyEmail || !!r.contact?.email)
    && (!onlyReady || campaignReadiness(r).ready)
    && (!search || `${r.vendor_name} ${r.products.map((p) => p.name).join(" ")}`.toLowerCase().includes(search.toLowerCase())));

  const editOf = (r: CampaignRow) => ({ slug: r.vendor_slug, name: r.contact?.name ?? "", email: r.contact?.email ?? "", title: r.details?.contact_title ?? "", linkedin: r.details?.contact_linkedin ?? "", website: r.website ?? "", logoUrl: r.details?.logo_candidate_url ?? "", logoSource: r.details?.logo_source ?? "", logoStatus: r.details?.logo_status ?? "saknas" as LogoStatus });
  const leadOf = (r: CampaignRow) => r.products.find((p) => p.id === lead[r.vendor_slug]) ?? r.products[0];
  const urlOf = (r: CampaignRow) => { const p = leadOf(r); const base = isvOfferUrl(r.offer!.token, r.vendor_slug); return p && p.id !== r.products[0]?.id ? `${base}?produkt=${encodeURIComponent(p.id)}` : base; };
  const subjectOf = (r: CampaignRow) => (CAMPAIGN_SUBJECTS.find((s) => s.id === subject) ?? CAMPAIGN_SUBJECTS[0]).build({ product: leadOf(r)?.name ?? r.vendor_name, company: r.vendor_name });
  const imageOf = (r: CampaignRow) => { const p = leadOf(r); return renderCampaignImage({ vendor: r.vendor_name, vendorSlug: r.vendor_slug, product: p?.name ?? r.vendor_name, category: p?.category, description: p?.short_description, apps: p?.apps ?? [], logoUrl: r.logo_url }); };
  const copy = async (text: string, done: string) => { try { await navigator.clipboard.writeText(text); toast.success(done); } catch { toast.error("Kunde inte kopiera. Markera och kopiera texten själv."); } };

  async function copyEmail(r: CampaignRow, to?: { name: string | null }) {
    const input = { contactName: to ? to.name : r.contact?.name, product: leadOf(r)?.name ?? r.vendor_name, url: urlOf(r) };
    setBusy(`mail-${r.vendor_slug}`);
    try {
      let image: string | undefined; try { image = await blobToDataUrl(await imageOf(r)); } catch { image = undefined; }
      const text = campaignEmailText(input);
      if (typeof ClipboardItem !== "undefined" && navigator.clipboard.write) {
        await navigator.clipboard.write([new ClipboardItem({ "text/html": new Blob([campaignEmailHtml({ ...input, image })], { type: "text/html" }), "text/plain": new Blob([text], { type: "text/plain" }) })]);
        toast.success(image ? "Mejlet är kopierat med klickbar bild. Klistra in i ett nytt mejl." : "Mejlet är kopierat utan bild. Lägg till kampanjbilden själv.");
      } else { await navigator.clipboard.writeText(text); toast.success("Mejltexten är kopierad. Lägg till kampanjbilden själv."); }
    } catch { toast.error("Mejlet kunde inte kopieras."); } finally { setBusy(""); }
  }
  async function downloadImage(r: CampaignRow) {
    setBusy(`img-${r.vendor_slug}`);
    try { downloadBlob(await imageOf(r), campaignImageFilename(r.vendor_slug)); } catch { toast.error("Bilden kunde inte skapas."); } finally { setBusy(""); }
  }
  async function downloadAll() {
    setBusy("zip");
    try {
      const { default: JSZip } = await import("jszip"); const zip = new JSZip();
      for (const r of shown) zip.file(campaignImageFilename(r.vendor_slug), await imageOf(r));
      downloadBlob(await zip.generateAsync({ type: "blob" }), "isv-presence-kampanjbilder.zip");
    } catch { toast.error("Bilderna kunde inte skapas."); } finally { setBusy(""); }
  }
  const exportCsv = () => downloadBlob(new Blob([campaignCsv(shown)], { type: "text/csv;charset=utf-8" }), `isv-kampanj-${new Date().toISOString().slice(0, 10)}.csv`);
  const price = isvOfferKr(isvOfferPriceFacts().intro);

  if (isLoading) return <p className="text-muted-foreground">Hämtar kampanjen…</p>;
  if (isError || !data) return <p className="text-destructive">Kampanjvyn kunde inte hämtas.</p>;

  return (
    <Card data-isv-campaign>
      <CardHeader>
        <CardTitle>ISV-kampanj 2027</CardTitle>
        <CardDescription>Personliga erbjudanden om ISV Presence. Inget skickas härifrån: kopiera mejlet, skicka från din egen adress och markera det som utskickat. Aktuellt pris: {price} exkl. moms första avtalsåret.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-8">
          {STAGES.map((s) => (
            <button key={s} type="button" onClick={() => { setStage(stage === s ? "" : s); if (s === "aktiverad") setShowActive(true); }} aria-pressed={stage === s}
              className={`rounded-md border p-3 text-left ${stage === s ? "border-primary bg-primary/10" : "border-border bg-card hover:bg-muted"}`}>
              <dt className="text-xs text-muted-foreground">{CAMPAIGN_STAGE_LABEL[s]}</dt><dd className="text-2xl font-semibold">{counts[s]}</dd>
            </button>
          ))}
        </dl>
        <p className="text-sm text-muted-foreground">
          {prospects.length} leverantörer att bearbeta. <strong className="text-foreground">{readyCount} är redo för utskick.</strong> {withEmail} har e-postadress, {prospects.length - withEmail} saknar kontaktuppgift. {withLogo} har godkänd logotyp, för övriga visas företagsnamnet i text.
          {data.vendors_without_products.length > 0 && ` Utan publicerad produkt och därför utan erbjudande: ${data.vendors_without_products.join(", ")}.`}
        </p>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Vy">
          <Button variant={view === "kampanj" ? "default" : "outline"} aria-pressed={view === "kampanj"} onClick={() => setView("kampanj")}><Send className="w-4 h-4" />Kampanj och utskick</Button>
          <Button variant={view === "kontakter" ? "default" : "outline"} aria-pressed={view === "kontakter"} onClick={() => setView("kontakter")}><Users className="w-4 h-4" />Snabbregistrera kontakter</Button>
        </div>
        {view === "kontakter" && <IsvContactQuickList rows={prospects} call={call} onChanged={() => qc.invalidateQueries({ queryKey: ["isv-campaign"] })} />}

        {view === "kampanj" && <>
        <div className="flex flex-wrap items-end gap-3">
          <label className="grid gap-1 text-sm">Sök<Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Företag eller produkt" className="w-56" /></label>
          <label className="grid gap-1 text-sm">Produktområde<select className={select} value={segment} onChange={(e) => setSegment(e.target.value)}><option value="">Alla</option>{CAMPAIGN_SEGMENTS.map((s) => <option key={s}>{s}</option>)}</select></label>
          <label className="grid gap-1 text-sm">Status<select className={select} value={stage} onChange={(e) => setStage(e.target.value)}><option value="">Alla</option>{STAGES.map((s) => <option key={s} value={s}>{CAMPAIGN_STAGE_LABEL[s]}</option>)}</select></label>
          <label className="grid gap-1 text-sm">Ämnesrad<select className={select} value={subject} onChange={(e) => setSubject(e.target.value)}>{CAMPAIGN_SUBJECTS.map((s) => <option key={s.id} value={s.id}>{s.id} · {s.label}</option>)}</select></label>
          <label className="flex items-center gap-2 text-sm h-10"><input type="checkbox" checked={onlyEmail} onChange={(e) => setOnlyEmail(e.target.checked)} />Bara med e-post</label>
          <label className="flex items-center gap-2 text-sm h-10"><input type="checkbox" checked={onlyReady} onChange={(e) => setOnlyReady(e.target.checked)} />Bara redo för utskick</label>
          <label className="flex items-center gap-2 text-sm h-10"><input type="checkbox" checked={showActive} onChange={(e) => setShowActive(e.target.checked)} />Visa redan aktiva</label>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" onClick={exportCsv}><Download className="w-4 h-4" />Exportera CSV ({shown.length})</Button>
          <Button variant="outline" onClick={downloadAll} disabled={busy === "zip" || !shown.length}><ImageIcon className="w-4 h-4" />{busy === "zip" ? "Skapar bilder…" : `Ladda ner kampanjbilder (${shown.length})`}</Button>
          <Button variant="outline" onClick={() => setImportOpen(!importOpen)} aria-expanded={importOpen}><Upload className="w-4 h-4" />Lägg in kontakter från lista</Button>
        </div>
        {importOpen && (
          <div className="rounded-lg border border-border bg-muted/40 p-4 space-y-3" data-contact-import>
            <h3 className="font-semibold">Lägg in kontakter från CRM eller kalkylblad</h3>
            <p className="text-sm text-muted-foreground">Klistra in en rad per kontakt: företag, namn och e-post, åtskilda av semikolon eller tabb. Företagsnamnet måste stämma med leverantörens namn i registret. En leverantör som redan har en kontakt behåller den.</p>
            <textarea value={importText} onChange={(e) => setImportText(e.target.value)} rows={6} aria-label="Kontakter att lägga in" placeholder={"Företag;Namn;E-post"} className="w-full rounded-md border border-input bg-background p-3 text-base sm:text-sm font-mono" />
            <div className="flex flex-wrap items-center gap-3">
              <Button onClick={importContacts} disabled={!parsedImport.rows.length || busy === "import"}>{busy === "import" ? "Sparar…" : `Spara ${parsedImport.rows.length} kontakter`}</Button>
              {parsedImport.skipped.length > 0 && <span className="text-sm text-destructive">{parsedImport.skipped.length} rader saknar giltig e-post och hoppas över.</span>}
            </div>
            {importResult && (
              <div className="text-sm space-y-1" role="status">
                <p><strong>{importResult.saved.length} sparade.</strong>{importResult.kept.length > 0 && ` ${importResult.kept.length} hade redan en kontakt och lämnades orörda: ${importResult.kept.join(", ")}.`}</p>
                {importResult.unmatched.length > 0 && <p className="text-destructive">Hittades inte i registret ({importResult.unmatched.length}): {importResult.unmatched.join(", ")}.</p>}
                {importResult.skipped.length > 0 && <p className="text-destructive">Utan giltig e-post ({importResult.skipped.length}): {importResult.skipped.join(" | ")}</p>}
              </div>
            )}
          </div>
        )}

        <ul className="space-y-3">
          {shown.map((r) => {
            const st = campaignStage(r); const o = r.offer; const p = leadOf(r); const live = o && !o.revoked_at;
            const apps = [...new Set(r.products.flatMap((x) => x.apps))];
            const ready = campaignReadiness(r); const open = ready.checks.filter((c) => !c.ok);
            return (
              <li key={r.vendor_slug} data-campaign-row={r.vendor_slug} className="rounded-lg border border-border bg-card p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-semibold text-lg">{r.vendor_name}</h3>
                    <p className="text-sm text-muted-foreground">{r.products.length} {r.products.length === 1 ? "produkt" : "produkter"} · {apps.join(", ") || "Ingen app angiven"}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {ready.ready ? <Badge className="bg-accent text-accent-foreground hover:bg-accent"><CheckCircle2 className="w-3.5 h-3.5 mr-1" />Redo för utskick</Badge> : !r.presence_active && <Badge variant="outline">Inte redo</Badge>}
                    <Badge variant="outline">{campaignLogoLabel(r)}</Badge>
                    <Badge variant={st === "avbojt" ? "destructive" : st === "ej_kontaktad" ? "outline" : "secondary"}>{CAMPAIGN_STAGE_LABEL[st]}</Badge>
                  </div>
                </div>
                {open.length > 0 && !r.presence_active && <p className="mt-2 text-sm text-muted-foreground">Återstår: {open.map((c) => c.label).join(", ")}.</p>}

                <div className="mt-3 grid gap-3 md:grid-cols-2 text-sm">
                  <div>
                    {editing?.slug === r.vendor_slug ? (
                      <form className="grid gap-3 sm:grid-cols-2" onSubmit={async (e) => { e.preventDefault(); await change({ action: "save_contact", vendor_slug: r.vendor_slug, contact_name: editing.name, contact_email: editing.email, contact_title: editing.title, contact_linkedin: editing.linkedin.trim(), ...(editing.website.trim() !== (r.website ?? "") ? { website: editing.website.trim() } : {}), logo_candidate_url: editing.logoUrl.trim(), logo_source: editing.logoSource, logo_status: editing.logoStatus }, "Uppgifterna är sparade."); setEditing(null); }}>
                        <label className="grid gap-1">Kontaktperson<Input value={editing.name} maxLength={120} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></label>
                        <label className="grid gap-1">Befattning<Input value={editing.title} maxLength={120} onChange={(e) => setEditing({ ...editing, title: e.target.value })} /></label>
                        <label className="grid gap-1">E-post<Input type="email" value={editing.email} onChange={(e) => setEditing({ ...editing, email: e.target.value })} /></label>
                        <label className="grid gap-1">LinkedIn<Input type="url" placeholder="https://www.linkedin.com/in/..." value={editing.linkedin} onChange={(e) => setEditing({ ...editing, linkedin: e.target.value })} /></label>
                        <label className="grid gap-1 sm:col-span-2">Officiell webbplats<Input type="url" placeholder="https://" value={editing.website} onChange={(e) => setEditing({ ...editing, website: e.target.value })} /></label>
                        <label className="grid gap-1">Logotyp, länk till förslaget<Input type="url" placeholder="https://" value={editing.logoUrl} onChange={(e) => setEditing({ ...editing, logoUrl: e.target.value })} /></label>
                        <label className="grid gap-1">Logotypens källa<Input placeholder="Till exempel leverantörens presskit" maxLength={300} value={editing.logoSource} onChange={(e) => setEditing({ ...editing, logoSource: e.target.value })} /></label>
                        <label className="grid gap-1">Logotypens granskning
                          <select className={select} value={editing.logoStatus} onChange={(e) => setEditing({ ...editing, logoStatus: e.target.value as LogoStatus })}>{(Object.keys(LOGO_STATUS_LABEL) as LogoStatus[]).map((k) => <option key={k} value={k}>{LOGO_STATUS_LABEL[k]}</option>)}</select>
                        </label>
                        <p className="text-muted-foreground sm:col-span-2">Uppgifterna är interna. En logotyp visas publikt först när den är uppladdad i ISV-registret efter leverantörens godkännande.</p>
                        <div className="flex gap-2 sm:col-span-2"><Button type="submit" size="sm">Spara</Button><Button type="button" size="sm" variant="ghost" onClick={() => setEditing(null)}>Avbryt</Button></div>
                      </form>
                    ) : (<>
                      {r.contact
                        ? <p><span className="font-medium">{r.contact.name || "Namn saknas"}</span>{r.details?.contact_title ? `, ${r.details.contact_title}` : ""} · {r.contact.email} <span className="text-muted-foreground">({r.contact.source})</span></p>
                        : <Badge variant="destructive">Kontaktuppgift saknas</Badge>}
                      {(r.extra_contacts?.length ?? 0) > 0 && (
                        <ul className="mt-1 space-y-0.5" data-extra-contacts>
                          {r.extra_contacts!.map((c) => (
                            <li key={c.id}>{c.name || "Namn saknas"}{c.title ? `, ${c.title}` : ""}{c.email ? ` · ${c.email}` : ""}
                              {live && c.email && <> · <button type="button" className="underline text-primary" onClick={() => copyEmail(r, { name: c.name })}>Kopiera mejl till {c.name?.trim().split(/\s+/)[0] || "kontakten"}</button></>}
                            </li>
                          ))}
                        </ul>
                      )}
                      <p className="mt-1 text-muted-foreground">{r.website ? <a className="underline" href={r.website} target="_blank" rel="noopener noreferrer">{r.website.replace(/^https?:\/\//, "").replace(/\/$/, "")}</a> : "Webbplats saknas"}{r.details?.contact_linkedin && <> · <a className="underline" href={r.details.contact_linkedin} target="_blank" rel="noopener noreferrer">LinkedIn</a></>}{r.details?.logo_candidate_url && <> · <a className="underline" href={r.details.logo_candidate_url} target="_blank" rel="noopener noreferrer">Logotypförslag</a></>}{r.details?.logo_source ? ` · Källa: ${r.details.logo_source}` : ""}</p>
                      <button type="button" className="mt-1 underline text-primary" onClick={() => setEditing(editOf(r))}>{r.contact ? "Ändra uppgifter" : "Lägg till kontakt och uppgifter"}</button>
                    </>)}
                    {r.products.length > 1 && (
                      <label className="mt-3 grid gap-1">Produkt i mejl och bild
                        <select className={`${select} max-w-sm`} value={p?.id} onChange={(e) => setLead({ ...lead, [r.vendor_slug]: e.target.value })}>{r.products.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
                      </label>
                    )}
                  </div>
                  <div className="text-muted-foreground space-y-1">
                    <p>{[o?.sent_at && `Utskickat ${day(o.sent_at)}`, o?.first_viewed_at && `Besökt ${day(o.first_viewed_at)} (${o.view_count} gånger)`, o?.pdf_downloaded_at && `Underlag ${day(o.pdf_downloaded_at)}`, o?.order_started_at && `Beställning påbörjad ${day(o.order_started_at)}`, o?.ordered_at && `Beställt ${day(o.ordered_at)}`, o?.declined_at && `Avböjt ${day(o.declined_at)}`].filter(Boolean).join(" · ") || "Inga händelser ännu"}</p>
                    {o?.revoked_at && <p className="text-destructive">Länken är återkallad {day(o.revoked_at)}.</p>}
                    <Input defaultValue={o?.note ?? ""} key={o?.note ?? ""} placeholder="Anteckning för uppföljning" aria-label={`Anteckning för ${r.vendor_name}`} maxLength={1000}
                      onBlur={(e) => { if (e.target.value.trim() !== (o?.note ?? "")) void change({ action: "note", vendor_slug: r.vendor_slug, note: e.target.value }, "Anteckningen är sparad."); }} />
                  </div>
                </div>

                {o?.ordered_at && (
                  <div className="mt-4 rounded-md border border-border bg-muted/40 p-3 text-sm" data-order-handling>
                    <p className="font-semibold">Orderhantering</p>
                    <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
                      {campaignOrderSteps(r).map((step) => {
                        const editable = step.id === "company" || step.id === "contact";
                        return <li key={step.id} className="flex items-center gap-2">
                          {editable
                            ? <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" className="h-4 w-4" checked={step.done} onChange={(e) => void change({ action: "order_check", vendor_slug: r.vendor_slug, check: step.id, done: e.target.checked }, "Kontrollen är sparad.")} />{step.label}</label>
                            : <><CheckCircle2 className={`w-4 h-4 shrink-0 ${step.done ? "text-accent" : "text-muted-foreground/40"}`} aria-hidden="true" /><span className={step.done ? "" : "text-muted-foreground"}>{step.label}{step.done ? "" : ": återstår"}</span></>}
                        </li>;
                      })}
                    </ul>
                    <p className="mt-2 text-muted-foreground">Verifiering och ISV Presence sätts i ISV-registret när kontrollen är klar. Beställning eller betalning ger aldrig verifiering automatiskt. Kontaktvägar visas publikt först när båda är satta.</p>
                  </div>
                )}

                <div className="mt-4 flex flex-wrap gap-2">
                  {live && <>
                    <Button size="sm" variant="outline" onClick={() => copy(subjectOf(r), "Ämnesraden är kopierad.")}><Copy className="w-4 h-4" />Kopiera ämnesrad</Button>
                    <Button size="sm" onClick={() => copyEmail(r)} disabled={busy === `mail-${r.vendor_slug}`}><Mail className="w-4 h-4" />Kopiera mejl</Button>
                    <Button size="sm" variant="outline" onClick={() => downloadImage(r)} disabled={busy === `img-${r.vendor_slug}`}><ImageIcon className="w-4 h-4" />Kampanjbild</Button>
                    <Button size="sm" variant="outline" asChild><a href={`${isvOfferPath(o.token, r.vendor_slug)}?intern=1${p ? `&produkt=${encodeURIComponent(p.id)}` : ""}`} target="_blank" rel="noopener noreferrer"><ExternalLink className="w-4 h-4" />Öppna erbjudande</a></Button>
                    <Button size="sm" variant="ghost" onClick={() => copy(urlOf(r), "Länken är kopierad.")}><Link2 className="w-4 h-4" />Kopiera länk</Button>
                  </>}
                  {p && <Button size="sm" variant="ghost" asChild><a href={isvProductPath(p.id)} target="_blank" rel="noopener noreferrer"><ExternalLink className="w-4 h-4" />Grundprofil</a></Button>}
                  {o && (o.sent_at
                    ? <Button size="sm" variant="ghost" onClick={() => change({ action: "mark_sent", vendor_slug: r.vendor_slug, sent: false }, "Markeringen är borttagen.")}><Undo2 className="w-4 h-4" />Ångra utskickat</Button>
                    : <Button size="sm" variant="secondary" onClick={() => change({ action: "mark_sent", vendor_slug: r.vendor_slug, sent: true }, "Markerat som utskickat.")}><Send className="w-4 h-4" />Markera utskickat</Button>)}
                  {o && (o.declined_at
                    ? <Button size="sm" variant="ghost" onClick={() => change({ action: "decline", vendor_slug: r.vendor_slug, declined: false }, "Markeringen är borttagen.")}><Undo2 className="w-4 h-4" />Ångra avböjt</Button>
                    : <Button size="sm" variant="ghost" onClick={() => change({ action: "decline", vendor_slug: r.vendor_slug, declined: true }, "Markerat: inga fler mejl.")}><Ban className="w-4 h-4" />Har avböjt fler mejl</Button>)}
                  {o && (live
                    ? <Button size="sm" variant="ghost" onClick={() => { if (window.confirm(`Återkalla länken till ${r.vendor_name}? Den slutar fungera direkt.`)) void change({ action: "revoke", vendor_slug: r.vendor_slug }, "Länken är återkallad."); }}>Återkalla länk</Button>
                    : <Button size="sm" variant="outline" onClick={() => change({ action: "renew", vendor_slug: r.vendor_slug }, "En ny länk är skapad.")}><RotateCcw className="w-4 h-4" />Skapa ny länk</Button>)}
                </div>
              </li>
            );
          })}
          {!shown.length && <li className="text-muted-foreground">Inga leverantörer matchar urvalet.</li>}
        </ul>
        </>}
      </CardContent>
    </Card>
  );
}
