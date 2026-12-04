import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2, FileJson, Loader2, RefreshCw, Send, TestTube2, Upload } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { LEVEL_CHOICES, LEVEL_LABELS, PARTNER_LEVELS, missingPersonalizationFields, renderNewsletterIssue, selectByLevels, TEST_UNSUBSCRIBE_URL, type LevelChoice, type NewsletterIssueRow, type PartnerLevel, type RecipientLevel } from "../../supabase/functions/_shared/newsletterIssue";
import { partnerMailGroups } from "../../supabase/functions/_shared/partnerNewsletterGroups";

type Issue = NewsletterIssueRow & { personalized_count: number };
type Recipient = { email: string; partner_slug: string | null; partner_name: string | null; audience?: string | null; company?: string | null; level: RecipientLevel; level_known: boolean; already_sent: boolean; delivered: boolean; partner_delivered?: boolean };
const levelNames: Record<RecipientLevel, string> = { premium: "Premium", prov: "Provavtal", grund: "Grundprofil", extern: "Microsoft/CSP" };
const LEVEL_ORDER: RecipientLevel[] = [...PARTNER_LEVELS, "extern"];
/** Preview and test without any partner, as Microsoft and CSP contacts get the letter. */
const NO_PARTNER = "__utan-partner";
type Audience = "microsoft" | "csp";
type ExternalContact = { email: string; first_name: string | null; company: string | null; audience: Audience; state: "aktiv" | "pausad" | "sparrad" };
const audienceNames: Record<Audience, string> = { microsoft: "Microsoft", csp: "Microsoft CSP" };
const stateNames: Record<ExternalContact["state"], string> = { aktiv: "Får brevet", pausad: "Borttagen", sparrad: "Har avregistrerat sig" };
const partnerCount = (rows: Recipient[]) => partnerMailGroups(rows.map((row) => ({ ...row, id: row.email }))).length;
type ListResponse = { issues: Issue[]; legacy_partner_confirmed: boolean };
const statusLabels: Record<Issue["status"], string> = { inlast: "Inlast", testad: "Testad", skickas: "Skickas", skickad: "Skickad" };
const typeLabels: Record<Issue["type"], string> = { kund: "Kundbrev", partner: "Partnerbrev", fpaa: "FPAA" };

export default function RedaktionNewsletterIssues({ token, isAdmin, onSessionExpired, onLegacyConfirmed }: {
  token: string | null;
  isAdmin: boolean;
  onSessionExpired: () => void;
  onLegacyConfirmed: (confirmed: boolean) => void;
}) {
  const [issues, setIssues] = useState<Issue[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [partnerSlug, setPartnerSlug] = useState("");
  const [testEmail, setTestEmail] = useState("thomas.laine@dynamicfactory.se");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [legacyConfirmed, setLegacyConfirmed] = useState(false);
  const [recipients, setRecipients] = useState<Recipient[]>([]);
  const [choices, setChoices] = useState<LevelChoice[]>(["premium"]);
  const [contactEmail, setContactEmail] = useState("");
  const [contactName, setContactName] = useState("");
  const [businessContact, setBusinessContact] = useState(false);
  const [externals, setExternals] = useState<ExternalContact[]>([]);
  const [extEmail, setExtEmail] = useState("");
  const [extName, setExtName] = useState("");
  const [extCompany, setExtCompany] = useState("");
  const [extAudience, setExtAudience] = useState<Audience>("microsoft");
  const [extConfirmed, setExtConfirmed] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const base = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1`;

  const request = useCallback(async <T,>(path: string, init?: RequestInit): Promise<T> => {
    const response = await fetch(`${base}/${path}`, {
      ...init,
      headers: { Authorization: `Bearer ${token || ""}`, ...(init?.body ? { "Content-Type": "application/json" } : {}), ...init?.headers },
    });
    if (response.status === 401) { onSessionExpired(); throw new Error("Inloggningen har gått ut."); }
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "Åtgärden kunde inte genomföras.");
    return data as T;
  }, [base, token, onSessionExpired]);

  const load = useCallback(async (quiet = false) => {
    if (!token || !isAdmin) return;
    if (!quiet) setBusy("load");
    setError(null);
    try {
      const data = await request<ListResponse>("newsletter-issue-upload");
      setIssues(data.issues || []);
      setLegacyConfirmed(data.legacy_partner_confirmed);
      onLegacyConfirmed(data.legacy_partner_confirmed);
      if (!selectedId && data.issues?.length) setSelectedId(data.issues[0].id);
    } catch (cause) {
      if (!quiet) setError(cause instanceof Error ? cause.message : "Numren kunde inte hämtas.");
    } finally {
      if (!quiet) setBusy(null);
    }
  }, [token, isAdmin, request, selectedId, onLegacyConfirmed]);

  useEffect(() => { load(); }, [token, isAdmin]);
  const issue = issues.find((item) => item.id === selectedId) || null;
  useEffect(() => {
    if (issue?.status === "skickas") {
      const timer = window.setInterval(() => load(true), 5000);
      return () => window.clearInterval(timer);
    }
  }, [issue?.status, load]);

  const isPartner = issue?.type === "partner";
  const loadRecipients = useCallback(async () => {
    if (!issue || issue.type !== "partner") { setRecipients([]); return; }
    try {
      setRecipients(await request<Recipient[]>(`newsletter-issue-recipients?issue=${issue.issue}&type=partner&levels=all&include_sent=1`));
    } catch { setRecipients([]); }
  }, [issue?.id, issue?.issue, issue?.type, request]);
  useEffect(() => { loadRecipients(); }, [issue?.id, issue?.status, issue?.sent_count, issue?.uploaded_at]);
  const loadExternals = useCallback(async () => {
    try { setExternals(await request<ExternalContact[]>("newsletter-issue-recipients?external=1")); } catch { setExternals([]); }
  }, [request]);
  useEffect(() => { if (isPartner) loadExternals(); }, [isPartner, issue?.id]);

  const selection = useMemo(() => selectByLevels(recipients, choices), [recipients, choices]);
  const choiceCounts = useMemo(() => Object.fromEntries(LEVEL_CHOICES.map((choice) => {
    const rows = selectByLevels(recipients, [choice]).send;
    return [choice, { people: rows.length, partners: partnerCount(rows) }];
  })) as Record<LevelChoice, { people: number; partners: number }>, [recipients]);
  const selectedPartners = useMemo(() => {
    const groups = new Map<string, { name: string; level: RecipientLevel; count: number; emails: string[] }>();
    for (const row of selection.send) {
      const key = row.partner_slug || row.email;
      const group = groups.get(key) || { name: row.partner_name || (row.level === "extern" ? row.company || audienceNames[row.audience as Audience] || "Microsoft" : "Utan kopplad partner"), level: row.level, count: 0, emails: [] };
      group.count += 1;
      group.emails.push(row.email);
      groups.set(key, group);
    }
    return [...groups.values()].sort((a, b) => LEVEL_ORDER.indexOf(a.level) - LEVEL_ORDER.indexOf(b.level) || a.name.localeCompare(b.name, "sv"));
  }, [selection]);
  const progress = useMemo(() => PARTNER_LEVELS.map((level) => {
    const rows = recipients.filter((row) => row.level === level);
    return { level, total: partnerCount(rows), sent: partnerCount(rows.filter((row) => row.delivered || row.partner_delivered)) };
  }), [recipients]);
  const externProgress = useMemo(() => {
    const rows = recipients.filter((row) => row.level === "extern");
    return { total: rows.length, sent: rows.filter((row) => row.delivered).length };
  }, [recipients]);
  const withoutLevel = useMemo(() => new Set(recipients.filter((row) => row.partner_slug && !row.level_known).map((row) => row.partner_slug)).size, [recipients]);
  const toggleChoice = (choice: LevelChoice, checked: boolean) => setChoices((current) => checked ? [...new Set([...current, choice])] : current.filter((item) => item !== choice));
  const sendCount = isPartner ? selection.send.length : issue?.recipients || 0;
  const canSend = !!issue && (issue.status === "testad" || (isPartner && issue.status === "skickad")) && sendCount > 0;

  const partnerSlugs = useMemo(() => issue?.type === "partner"
    ? [...new Set([...Object.keys(issue.partner_names || {}), ...Object.keys(issue.partner_sections || {}), ...Object.keys(issue.bc_partner || {}), ...Object.keys(issue.partner_badges || {}), ...Object.keys(issue.lead_texts || {})])]
      .sort((a, b) => (issue.partner_names[a] || a).localeCompare(issue.partner_names[b] || b, "sv"))
    : [], [issue]);
  useEffect(() => {
    if (issue?.type === "partner" && partnerSlug !== NO_PARTNER && !partnerSlugs.includes(partnerSlug)) setPartnerSlug(partnerSlugs[0] || "");
    if (issue?.type !== "partner") setPartnerSlug("");
  }, [issue?.id, issue?.type, partnerSlugs, partnerSlug]);

  const realSlug = partnerSlug === NO_PARTNER ? "" : partnerSlug;
  const preview = useMemo(() => {
    if (!issue) return null;
    try {
      return renderNewsletterIssue(issue, { firstName: issue.type === "partner" ? null : "Förnamn", partnerSlug: realSlug, unsubscribeUrl: TEST_UNSUBSCRIBE_URL });
    } catch (cause) {
      return { subject: issue.subject, html: "", error: cause instanceof Error ? cause.message : "Förhandsvisningen misslyckades." };
    }
  }, [issue, realSlug]);

  const fieldWarnings = useMemo(() => (issue?.type === "partner" ? missingPersonalizationFields(issue) : []), [issue]);

  const upload = async (file: File | undefined) => {
    if (!file) return;
    setBusy("upload"); setError(null); setNotice(null);
    try {
      if (file.size > 5_000_000) throw new Error("JSON-filen får vara högst 5 MB.");
      const pack = JSON.parse(await file.text());
      const data = await request<{ issue: Issue }>("newsletter-issue-upload", { method: "POST", body: JSON.stringify(pack) });
      setSelectedId(data.issue.id);
      setNotice(`Nummer ${data.issue.issue} är inlast. Granska brevet och skicka ett test innan utskick.`);
      await load(true);
    } catch (cause) {
      setError(cause instanceof SyntaxError ? "Filen innehåller inte giltig JSON." : cause instanceof Error ? cause.message : "Uppladdningen misslyckades.");
    } finally {
      setBusy(null);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const sendTest = async () => {
    if (!issue) return;
    setBusy("test"); setError(null); setNotice(null);
    try {
      const data = await request<{ test_unsubscribe: boolean }>("newsletter-issue-test", {
        method: "POST", body: JSON.stringify({ issue_id: issue.id, email: testEmail, partner_slug: issue.type === "partner" ? realSlug || null : null }),
      });
      setNotice(`Testmejlet har skickats till ${testEmail}.${data.test_unsubscribe ? " Testadressen saknar prenumeration, så testlänken ändrar ingen prenumeration." : " Kontrollera mejlet innan du skickar."}`);
      await load(true);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Testutskicket misslyckades."); }
    finally { setBusy(null); }
  };

  const sendIssue = async () => {
    if (!issue) return;
    setConfirmOpen(false); setBusy("send"); setError(null); setNotice(null);
    try {
      const data = await request<{ recipients: number; emails?: number; skipped: number }>("newsletter-issue-send", { method: "POST", body: JSON.stringify({ issue_id: issue.id, ...(issue.type === "partner" ? { levels: choices } : {}) }) });
      const skipped = data.skipped ? ` ${data.skipped} mottagare hoppades över eftersom de redan har fått det här numret.` : "";
      setNotice(data.recipients ? `Utskicket med ${data.emails ?? data.recipients} mejl till ${data.recipients} mottagare har startat.${skipped}` : `Inget skickades.${skipped}`);
      await load(true);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Utskicket kunde inte startas."); }
    finally { setBusy(null); }
  };

  const addContact = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!realSlug) return;
    setBusy("contact"); setError(null); setNotice(null);
    try {
      const data = await request<{ active: boolean }>("newsletter-issue-recipients", { method: "POST", body: JSON.stringify({ email: contactEmail, first_name: contactName, partner_slug: realSlug, business_contact_confirmed: businessContact }) });
      setNotice(data.active ? "Mottagaren finns nu på partnerns Till-rad för kommande utskick." : "Kontakten finns redan men är avregistrerad eller har tackat nej till kontakt. Den tidigare spärren behålls.");
      setContactEmail(""); setContactName(""); setBusinessContact(false);
      await loadRecipients(); await load(true);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Mottagaren kunde inte sparas."); }
    finally { setBusy(null); }
  };

  const addExternal = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy("external"); setError(null); setNotice(null);
    try {
      const data = await request<{ active: boolean }>("newsletter-issue-recipients", { method: "POST", body: JSON.stringify({ audience: extAudience, email: extEmail, first_name: extName, company: extAudience === "csp" ? extCompany : undefined, business_contact_confirmed: extConfirmed }) });
      setNotice(data.active ? `${extEmail} får nu månadsbrevet i ett eget mejl.` : "Personen har själv avregistrerat sig eller tackat nej till kontakt. Spärren behålls.");
      setExtEmail(""); setExtName(""); setExtCompany(""); setExtConfirmed(false);
      await Promise.all([loadExternals(), loadRecipients()]); await load(true);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Kontakten kunde inte sparas."); }
    finally { setBusy(null); }
  };

  const removeExternal = async (email: string) => {
    setBusy("external"); setError(null); setNotice(null);
    try {
      await request("newsletter-issue-recipients", { method: "POST", body: JSON.stringify({ action: "remove", email }) });
      setNotice(`${email} får inte längre månadsbrevet.`);
      await Promise.all([loadExternals(), loadRecipients()]); await load(true);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Kontakten kunde inte tas bort."); }
    finally { setBusy(null); }
  };

  const confirmLegacy = async () => {
    if (!issue) return;
    setBusy("legacy"); setError(null);
    try {
      await request("newsletter-issue-upload", { method: "POST", body: JSON.stringify({ action: "confirm-legacy", issue_id: issue.id }) });
      setLegacyConfirmed(true); onLegacyConfirmed(true);
      setNotice("Det nya partnerbrevet används nu. Det gamla utskicksformuläret är avstängt.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Bytet kunde inte bekräftas."); }
    finally { setBusy(null); }
  };

  if (!isAdmin) return <p className="rounded-md border border-border bg-card p-5 text-sm text-muted-foreground">Paketuppladdning och utskick kräver administratörsinloggning. Prenumerantlistorna är fortfarande tillgängliga för redaktörer.</p>;

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-border bg-card p-5 space-y-4">
        <div><h3 className="text-lg font-semibold flex items-center gap-2"><FileJson className="h-5 w-5" /> Ladda upp månadsbrev från Claude CRM</h3><p className="text-sm text-muted-foreground mt-1">Texten och designen behålls som de är i JSON-paketet. Samma typ och nummer kan ersättas fram till dess att utskicket startar.</p></div>
        <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
          <Input ref={fileRef} type="file" accept="application/json,.json" aria-label="Välj nyhetsbrevspaket" onChange={(event) => upload(event.target.files?.[0])} disabled={!!busy} />
          <Button type="button" variant="outline" disabled={!!busy} onClick={() => fileRef.current?.click()}><Upload className="h-4 w-4 mr-2" /> Välj JSON-fil</Button>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="w-full sm:max-w-md"><Label htmlFor="newsletter-issue">Nyhetsbrevsnummer</Label>
          <Select value={selectedId} onValueChange={setSelectedId}><SelectTrigger id="newsletter-issue" className="mt-1"><SelectValue placeholder="Inga uppladdade nummer" /></SelectTrigger><SelectContent>{issues.map((item) => <SelectItem key={item.id} value={item.id}>{typeLabels[item.type]} {item.issue} · {statusLabels[item.status]}</SelectItem>)}</SelectContent></Select>
        </div>
        <Button variant="outline" size="icon" onClick={() => load()} disabled={!!busy} aria-label="Uppdatera nyhetsbrevsnummer"><RefreshCw className="h-4 w-4" /></Button>
      </div>
      {busy === "load" && <p className="text-sm text-muted-foreground"><Loader2 className="inline h-4 w-4 animate-spin mr-2" />Hämtar nummer…</p>}
      {error && <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{error}</p>}
      {notice && <p role="status" className="rounded-md border border-primary/30 bg-primary/5 p-3 text-sm">{notice}</p>}
      {!issue && busy !== "load" && <p className="text-sm text-muted-foreground">Ladda upp ett kund- eller partnerpaket för att börja.</p>}

      {issue && preview && <>
        <div className="grid gap-3 sm:grid-cols-4">
          <div className="rounded-md border border-border p-4"><p className="text-xs text-muted-foreground">Status</p><p className="font-semibold mt-1">{statusLabels[issue.status]}</p></div>
          <div className="rounded-md border border-border p-4"><p className="text-xs text-muted-foreground">Aktiva mottagare</p><p className="font-semibold mt-1">{issue.recipients}</p></div>
          <div className="rounded-md border border-border p-4"><p className="text-xs text-muted-foreground">Egna partnersektioner</p><p className="font-semibold mt-1">{issue.type === "partner" ? issue.personalized_count : "Ej partnerbrev"}</p></div>
          <div className="rounded-md border border-border p-4"><p className="text-xs text-muted-foreground">Resultat</p><p className="font-semibold mt-1">Skickat till {issue.sent_count} mottagare · {issue.failed_count} misslyckade</p></div>
        </div>

        {issue.type === "partner" && <div className="max-w-md"><Label htmlFor="issue-partner">Partner i förhandsvisning och test</Label><p className="text-xs text-muted-foreground mt-1">Märken i sidhuvudet, inledning och partnersektion visas för den valda partnern.</p><Select value={partnerSlug} onValueChange={setPartnerSlug}><SelectTrigger id="issue-partner" className="mt-1"><SelectValue placeholder="Välj partner" /></SelectTrigger><SelectContent><SelectItem value={NO_PARTNER}>Microsoft och CSP (utan partnerdel)</SelectItem>{partnerSlugs.map((slug) => <SelectItem key={slug} value={slug}>{issue.partner_names[slug] || slug}</SelectItem>)}</SelectContent></Select></div>}
        {fieldWarnings.map((warning) => <p key={warning} role="alert" className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{warning}</p>)}
        <div><p className="text-sm font-medium break-words">Ämne: {preview.subject}</p><p className="text-sm text-muted-foreground mt-1 break-words">Förhandstext: {issue.preheader}</p></div>
        {"error" in preview ? <p role="alert" className="text-sm text-destructive">{preview.error}</p> : <iframe title="Förhandsvisning av månadsbrev" className="w-full min-h-[620px] rounded-md border border-border bg-card" sandbox="" srcDoc={preview.html} />}

        <div className="rounded-lg border border-border bg-card p-5 space-y-4">
          <div><h3 className="font-semibold flex items-center gap-2"><TestTube2 className="h-4 w-4" /> Testa innan utskick</h3><p className="text-sm text-muted-foreground mt-1">Testmejlet får prefixet [TEST]. För partnerbrev används den valda partnerns märken, inledning, sektion och BC-block.</p></div>
          <div className="flex flex-col sm:flex-row gap-3 sm:items-end"><div className="flex-1"><Label htmlFor="test-email">Testadress</Label><Input id="test-email" type="email" value={testEmail} onChange={(event) => setTestEmail(event.target.value)} /></div><Button variant="outline" onClick={sendTest} disabled={!!busy || !testEmail || (issue.type === "partner" && partnerSlugs.length > 0 && !partnerSlug)}>{busy === "test" ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <TestTube2 className="h-4 w-4 mr-2" />}Skicka test</Button></div>
        </div>

        {isPartner && <div className="rounded-lg border border-border bg-card p-5 space-y-4">
          <div><h3 className="font-semibold">Välj mottagare</h3><p className="text-sm text-muted-foreground mt-1">Ett mejl per partnerföretag, med alla aktiva mottagare på samma Till-rad. Kontakter hos Microsoft och Microsoft CSP får varsitt eget mejl. Ingen får det här numret mer än en gång.</p></div>
          <form onSubmit={addContact} className="space-y-3 border-b border-border pb-4">
            <h4 className="font-medium">Lägg till mottagare hos {issue.partner_names[realSlug] || realSlug || "en partner (välj partner ovan)"}</h4>
            <div className="grid gap-3 sm:grid-cols-2"><div><Label htmlFor="partner-contact-email">E-postadress</Label><Input id="partner-contact-email" type="email" required value={contactEmail} onChange={(event) => setContactEmail(event.target.value)} /></div><div><Label htmlFor="partner-contact-name">Förnamn (valfritt)</Label><Input id="partner-contact-name" value={contactName} onChange={(event) => setContactName(event.target.value)} /></div></div>
            <label className="flex items-start gap-2 text-sm"><Checkbox checked={businessContact} onCheckedChange={(checked) => setBusinessContact(checked === true)} /><span>Jag bekräftar att personen är en befintlig företagskontakt hos den valda partnern.</span></label>
            <Button type="submit" variant="outline" disabled={!!busy || !realSlug || !contactEmail || !businessContact}>Lägg till mottagare</Button>
          </form>
          <div className="space-y-3 border-b border-border pb-4">
            <div><h4 className="font-medium">Kontakter hos Microsoft och Microsoft CSP</h4><p className="text-sm text-muted-foreground mt-1">De får samma månadsbrev i varsitt mejl, utan någon partners egna siffror. Välj gruppen "Microsoft och Microsoft CSP" nedan när du skickar.</p></div>
            <form onSubmit={addExternal} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div><Label htmlFor="ext-audience">Tillhör</Label><Select value={extAudience} onValueChange={(value) => setExtAudience(value as Audience)}><SelectTrigger id="ext-audience" className="mt-1"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="microsoft">Microsoft</SelectItem><SelectItem value="csp">Microsoft CSP</SelectItem></SelectContent></Select></div>
                <div><Label htmlFor="ext-email">E-postadress</Label><Input id="ext-email" type="email" required value={extEmail} onChange={(event) => setExtEmail(event.target.value)} /></div>
                <div><Label htmlFor="ext-name">Förnamn (valfritt)</Label><Input id="ext-name" value={extName} onChange={(event) => setExtName(event.target.value)} /></div>
                {extAudience === "csp" && <div><Label htmlFor="ext-company">CSP-företag (valfritt)</Label><Input id="ext-company" value={extCompany} onChange={(event) => setExtCompany(event.target.value)} /></div>}
              </div>
              <label className="flex items-start gap-2 text-sm"><Checkbox checked={extConfirmed} onCheckedChange={(checked) => setExtConfirmed(checked === true)} /><span>Jag bekräftar att personen är en befintlig affärskontakt som kan ta emot månadsbrevet.</span></label>
              <Button type="submit" variant="outline" disabled={!!busy || !extEmail || !extConfirmed}>Lägg till kontakt</Button>
            </form>
            {externals.length > 0 && <div className="max-h-64 overflow-auto rounded-md border border-border" data-testid="external-contacts"><table className="w-full text-sm"><thead className="bg-muted/50 text-left"><tr><th className="p-2 font-medium">Kontakt</th><th className="p-2 font-medium">Tillhör</th><th className="p-2 font-medium">Status</th><th className="p-2" /></tr></thead><tbody>{externals.map((contact) => <tr key={contact.email} className="border-t border-border"><td className="p-2 break-all">{contact.first_name ? `${contact.first_name}, ` : ""}{contact.email}</td><td className="p-2">{contact.audience === "csp" && contact.company && contact.company !== "Microsoft CSP" ? `${audienceNames.csp}: ${contact.company}` : audienceNames[contact.audience]}</td><td className="p-2">{stateNames[contact.state]}</td><td className="p-2 text-right">{contact.state === "aktiv" && <Button type="button" variant="ghost" size="sm" disabled={!!busy} onClick={() => removeExternal(contact.email)} aria-label={`Ta bort ${contact.email}`}>Ta bort</Button>}</td></tr>)}</tbody></table></div>}
          </div>
          <p className="text-sm font-medium" data-testid="level-progress">Skickat till {progress.reduce((sum, item) => sum + item.sent, 0)} av {progress.reduce((sum, item) => sum + item.total, 0)} partners ({progress.map((item) => `${levelNames[item.level]} ${item.sent} av ${item.total}`).join(", ")}){externProgress.total > 0 ? `. Microsoft och CSP: ${externProgress.sent} av ${externProgress.total} personer.` : ""}</p>
          {withoutLevel > 0 && <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{withoutLevel} {withoutLevel === 1 ? "partner saknar" : "partners saknar"} nivå i paketet och behandlas som Grundprofil.</p>}
          <div className="grid gap-2 sm:grid-cols-2">
            {LEVEL_CHOICES.map((choice) => <label key={choice} className="flex items-start gap-3 rounded-md border border-border p-3 text-sm cursor-pointer">
              <Checkbox className="mt-0.5" checked={choices.includes(choice)} onCheckedChange={(checked) => toggleChoice(choice, checked === true)} aria-label={LEVEL_LABELS[choice]} />
              <span><span className="font-medium block">{LEVEL_LABELS[choice]}</span><span className="text-muted-foreground">{choiceCounts[choice].people} mottagare · {choiceCounts[choice].partners} mejl</span></span>
            </label>)}
          </div>
          <div>
            <p className="text-sm font-medium">Valt nu: {selectedPartners.length} mejl till {selection.send.length} mottagare{selection.skipped.length ? `. ${selection.skipped.length} hoppas över eftersom partnern redan har fått numret.` : ""}</p>
            {selectedPartners.length > 0 && <div className="mt-2 max-h-64 overflow-auto rounded-md border border-border"><table className="w-full text-sm"><thead className="bg-muted/50 text-left"><tr><th className="p-2 font-medium">Mottagare</th><th className="p-2 font-medium">Grupp</th><th className="p-2 font-medium">Till</th><th className="p-2 font-medium text-right">Antal</th></tr></thead><tbody>{selectedPartners.map((partner) => <tr key={`${partner.name}-${partner.level}-${partner.emails[0]}`} className="border-t border-border"><td className="p-2 break-words">{partner.name}</td><td className="p-2">{levelNames[partner.level]}</td><td className="p-2 break-all">{partner.emails.join(", ")}</td><td className="p-2 text-right">{partner.count}</td></tr>)}</tbody></table></div>}
          </div>
        </div>}

        <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between border-t border-border pt-5">
          <p className="text-sm text-muted-foreground">{issue.status === "inlast" ? "Ett lyckat test krävs innan utskick." : issue.status === "testad" ? "Godkänn testmejlet i inkorgen innan du fortsätter." : issue.status === "skickas" ? "Utskicket pågår i bakgrunden och statusen uppdateras automatiskt." : isPartner ? `Senaste utskicket slutfördes ${issue.sent_at?.slice(0, 10) || ""}. Du kan skicka till fler mottagare ovan.` : `Utskicket slutfördes ${issue.sent_at?.slice(0, 10) || ""}.`}</p>
          <Button onClick={() => setConfirmOpen(true)} disabled={!!busy || !canSend}><Send className="h-4 w-4 mr-2" />{isPartner ? `Skicka ${selectedPartners.length} mejl` : `Skicka till ${sendCount} mottagare`}</Button>
        </div>
        {issue.type === "partner" && issue.status === "skickad" && !legacyConfirmed && <div className="rounded-md border border-primary/30 bg-primary/5 p-4"><p className="text-sm mb-3">Det nya partnerbrevet har skickats. Bekräfta först när du har kontrollerat resultatet. Då stängs det gamla partnerbrevet.</p><Button variant="outline" onClick={confirmLegacy} disabled={!!busy}><CheckCircle2 className="h-4 w-4 mr-2" />Bekräfta byte av partnerbrev</Button></div>}
      </>}

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Starta det riktiga utskicket?</AlertDialogTitle><AlertDialogDescription>{isPartner ? `${selectedPartners.length} mejl skickas till ${sendCount} aktiva mottagare. Adresserna hos samma partner syns för varandra på Till-raden.` : `${sendCount} aktiva mottagare får brevet.`} Kontrollera att du har godkänt testmejlet. Den här åtgärden kan inte ångras.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Avbryt</AlertDialogCancel><AlertDialogAction onClick={sendIssue}>Ja, starta utskicket</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
    </div>
  );
}
