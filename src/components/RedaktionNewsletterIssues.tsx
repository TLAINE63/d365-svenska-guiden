import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2, FileJson, Loader2, RefreshCw, Send, TestTube2, Upload } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { missingPersonalizationFields, renderNewsletterIssue, TEST_UNSUBSCRIBE_URL, type NewsletterIssueRow } from "../../supabase/functions/_shared/newsletterIssue";

type Issue = NewsletterIssueRow & { personalized_count: number };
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

  const partnerSlugs = useMemo(() => issue?.type === "partner"
    ? [...new Set([...Object.keys(issue.partner_names || {}), ...Object.keys(issue.partner_sections || {}), ...Object.keys(issue.bc_partner || {}), ...Object.keys(issue.partner_badges || {}), ...Object.keys(issue.lead_texts || {})])]
      .sort((a, b) => (issue.partner_names[a] || a).localeCompare(issue.partner_names[b] || b, "sv"))
    : [], [issue]);
  useEffect(() => {
    if (issue?.type === "partner" && !partnerSlugs.includes(partnerSlug)) setPartnerSlug(partnerSlugs[0] || "");
    if (issue?.type !== "partner") setPartnerSlug("");
  }, [issue?.id, issue?.type, partnerSlugs, partnerSlug]);

  const preview = useMemo(() => {
    if (!issue) return null;
    try {
      return renderNewsletterIssue(issue, { firstName: "Förnamn", partnerSlug, unsubscribeUrl: TEST_UNSUBSCRIBE_URL });
    } catch (cause) {
      return { subject: issue.subject, html: "", error: cause instanceof Error ? cause.message : "Förhandsvisningen misslyckades." };
    }
  }, [issue, partnerSlug]);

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
        method: "POST", body: JSON.stringify({ issue_id: issue.id, email: testEmail, partner_slug: issue.type === "partner" ? partnerSlug || null : null }),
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
      await request("newsletter-issue-send", { method: "POST", body: JSON.stringify({ issue_id: issue.id }) });
      setNotice("Utskicket har startat. Sidan uppdateras medan mottagarna behandlas.");
      await load(true);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Utskicket kunde inte startas."); }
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
          <div className="rounded-md border border-border p-4"><p className="text-xs text-muted-foreground">Resultat</p><p className="font-semibold mt-1">{issue.sent_count} skickade · {issue.failed_count} misslyckade</p></div>
        </div>

        {issue.type === "partner" && <div className="max-w-md"><Label htmlFor="issue-partner">Partner i förhandsvisning och test</Label><p className="text-xs text-muted-foreground mt-1">Märken i sidhuvudet, inledning och partnersektion visas för den valda partnern.</p><Select value={partnerSlug} onValueChange={setPartnerSlug}><SelectTrigger id="issue-partner" className="mt-1"><SelectValue placeholder="Välj partner" /></SelectTrigger><SelectContent>{partnerSlugs.map((slug) => <SelectItem key={slug} value={slug}>{issue.partner_names[slug] || slug}</SelectItem>)}</SelectContent></Select></div>}
        {fieldWarnings.map((warning) => <p key={warning} role="alert" className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{warning}</p>)}
        <div><p className="text-sm font-medium break-words">Ämne: {preview.subject}</p><p className="text-sm text-muted-foreground mt-1 break-words">Förhandstext: {issue.preheader}</p></div>
        {"error" in preview ? <p role="alert" className="text-sm text-destructive">{preview.error}</p> : <iframe title="Förhandsvisning av månadsbrev" className="w-full min-h-[620px] rounded-md border border-border bg-card" sandbox="" srcDoc={preview.html} />}

        <div className="rounded-lg border border-border bg-card p-5 space-y-4">
          <div><h3 className="font-semibold flex items-center gap-2"><TestTube2 className="h-4 w-4" /> Testa innan utskick</h3><p className="text-sm text-muted-foreground mt-1">Testmejlet får prefixet [TEST]. För partnerbrev används den valda partnerns märken, inledning, sektion och BC-block.</p></div>
          <div className="flex flex-col sm:flex-row gap-3 sm:items-end"><div className="flex-1"><Label htmlFor="test-email">Testadress</Label><Input id="test-email" type="email" value={testEmail} onChange={(event) => setTestEmail(event.target.value)} /></div><Button variant="outline" onClick={sendTest} disabled={!!busy || !testEmail || (issue.type === "partner" && partnerSlugs.length > 0 && !partnerSlug)}>{busy === "test" ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <TestTube2 className="h-4 w-4 mr-2" />}Skicka test</Button></div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between border-t border-border pt-5">
          <p className="text-sm text-muted-foreground">{issue.status === "inlast" ? "Ett lyckat test krävs innan utskick." : issue.status === "testad" ? "Godkänn testmejlet i inkorgen innan du fortsätter." : issue.status === "skickas" ? "Utskicket pågår i bakgrunden och statusen uppdateras automatiskt." : `Utskicket slutfördes ${issue.sent_at?.slice(0, 10) || ""}.`}</p>
          <Button onClick={() => setConfirmOpen(true)} disabled={!!busy || issue.status !== "testad"}><Send className="h-4 w-4 mr-2" />Skicka till {issue.recipients} mottagare</Button>
        </div>
        {issue.type === "partner" && issue.status === "skickad" && !legacyConfirmed && <div className="rounded-md border border-primary/30 bg-primary/5 p-4"><p className="text-sm mb-3">Det nya partnerbrevet har skickats. Bekräfta först när du har kontrollerat resultatet. Då stängs det gamla partnerbrevet.</p><Button variant="outline" onClick={confirmLegacy} disabled={!!busy}><CheckCircle2 className="h-4 w-4 mr-2" />Bekräfta byte av partnerbrev</Button></div>}
      </>}

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Starta det riktiga utskicket?</AlertDialogTitle><AlertDialogDescription>{issue?.recipients || 0} aktiva mottagare får brevet med ämnet “{preview?.subject || issue?.subject}”. Kontrollera att du har godkänt testmejlet. Den här åtgärden kan inte ångras.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Avbryt</AlertDialogCancel><AlertDialogAction onClick={sendIssue}>Ja, starta utskicket</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
    </div>
  );
}
