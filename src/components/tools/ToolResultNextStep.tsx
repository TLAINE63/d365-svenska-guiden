import { lazy, Suspense, useEffect, useState } from "react";
import { trackLeadStep } from "@/lib/leadSteps";
import { Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Download, ArrowRight, Check, Mail, MessageCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { supabase } from "@/integrations/supabase/client";
import { validateBusinessEmail } from "@/lib/validateBusinessEmail";
import { cleanSummaryLines } from "@/lib/resultSummary";
import { savePlanCalculation } from "@/lib/d365Plan";
import { inquiryHref } from "@/lib/inquirySelection";
import { findTool } from "@/lib/toolUnderlag";
import { recordTool, type ToolEntry } from "@/lib/toolContext";
import type { ToolPdfOptions } from "@/utils/generateToolUnderlagPdf";
import type { ContactSection } from "@/components/plan/PlanContactDialog";
import thomasPhoto from "@/assets/thomas-laine.jpeg";
import { trackFunnelEvent } from "@/utils/trackFunnelEvent";

const PlanContactDialog = lazy(() => import("@/components/plan/PlanContactDialog"));

interface Props { tool: string; product?: string; className?: string; entry?: Omit<ToolEntry, "at" | "tool">; pdf?: ToolPdfOptions; onDownloaded?: () => void }

/** Del 3: premium-PDF + Min plan och förfrågan med svaren förifyllda. */
export default function ToolResultNextStep({ tool, product, className = "", entry, pdf: pdfOptions, onDownloaded }: Props) {
  const { pathname } = useLocation();
  const [saved, setSaved] = useState(false);
  const [missing, setMissing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const [helpSections, setHelpSections] = useState<ContactSection[] | null>(null);

  useEffect(() => { trackLeadStep("verktyg_resultat", tool, { once: true }); }, [tool]);

  const resolve = (): ToolEntry | undefined => {
    if (!entry) return findTool(tool);
    const e = { ...entry, tool, values: Object.fromEntries(Object.entries(entry.values).filter(([, v]) => v)) };
    recordTool(e);
    return { ...e, at: new Date().toISOString() };
  };

  const save = async () => {
    const t = resolve();
    if (!t) { setMissing(true); return; }
    const date = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Stockholm" });
    setSaving(true); setFailed(false); setMissing(false);
    try {
      const { generateToolUnderlagPdf } = await import("@/utils/generateToolUnderlagPdf");
      await generateToolUnderlagPdf(t, date, pdfOptions);
      savePlanCalculation({ id: tool, product: t.label, url: pathname, rows: Object.entries(t.values).map(([label, value]) => ({ label, value })) });
      setSaved(true);
      onDownloaded?.();
      trackLeadStep("verktyg_sparat", tool);
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  };

  const [email, setEmail] = useState("");
  const [followUp, setFollowUp] = useState(false);
  const [mailing, setMailing] = useState(false);
  const [mailError, setMailError] = useState<string | null>(null);
  const [mailed, setMailed] = useState(false);

  const mail = async (ev: React.FormEvent) => {
    ev.preventDefault();
    const err = validateBusinessEmail(email);
    if (err) { setMailError(err); return; }
    const t = resolve();
    if (!t) { setMissing(true); return; }
    setMailError(null); setMailing(true);
    try {
      const date = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Stockholm" });
      const { toolUnderlagPdfBase64 } = await import("@/utils/generateToolUnderlagPdf");
      const pdf = await toolUnderlagPdfBase64(t, date, pdfOptions);
      const lines = cleanSummaryLines([t.label, ...(t.industry ? [`Bransch: ${t.industry}`] : []), ...Object.entries(t.values).map(([k, v]) => `${k}: ${v}`)]);
      const { data, error } = await supabase.functions.invoke("send-result-summary", {
        body: { email, tool: "underlag", lines, follow_up: followUp, source_page: pathname, pdf_base64: pdf },
      });
      if (error || !data?.ok) throw new Error(data?.error || "fel");
      setMailed(true);
      onDownloaded?.();
      trackLeadStep("verktyg_sparat", tool);
      trackFunnelEvent({ event_type: "engagement", event_name: "result_summary_emailed", metadata: { tool, follow_up: followUp, source_page: pathname } });
    } catch (x) {
      setMailError(x instanceof Error && x.message !== "fel" ? x.message : "Det gick inte att skicka. Försök igen.");
    }
    setMailing(false);
  };

  const href = () => {
    const t = resolve();
    return `${inquiryHref({ product, industry: t?.industry, source: pathname })}&underlag=${encodeURIComponent(tool)}`;
  };

  const aiCase = tool.includes("copilot") || tool.includes("agent");

  return (
    <section data-next-step-block data-tool-result-block className={`overflow-hidden rounded-2xl border border-border bg-card shadow-sm print:hidden ${className}`}>
      <div className="grid lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <div className="p-6 sm:p-8 lg:p-10">
          <p className="text-xs font-semibold uppercase tracking-wider text-accent">Ert underlag</p>
          <h2 className="mt-2 text-xl font-semibold leading-snug sm:text-2xl">Få underlaget som PDF till er e-post</h2>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">Ta med resultatet till ledningsgruppen eller projektgruppen. Ni bekräftar adressen via en länk, sedan kommer PDF:en direkt.</p>
          <ul className="mt-5 space-y-2.5 text-sm text-foreground">
            {["Era val och resultat samlade i ett dokument", "Lätt att dela internt inför nästa beslut", "Inga partners får era uppgifter"].map((b) => (
              <li key={b} className="flex items-start gap-2.5"><Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden />{b}</li>
            ))}
          </ul>
          <div className="mt-7">
            {mailed ? (
              <p className="flex items-start gap-3 rounded-xl border border-accent/30 bg-accent/5 p-4 text-sm leading-relaxed" role="status"><Check className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden /><span>Vi har skickat en bekräftelselänk till {email}. Klicka på länken så får ni PDF:en. {followUp ? "Thomas hör av sig när ni bekräftat." : "Ingen kommer att kontakta er."}</span></p>
            ) : (
              <form onSubmit={mail} className="space-y-4">
                <div>
                  <label htmlFor={`underlag-mejl-${tool}`} className="mb-2 block text-sm font-medium">Er jobbmejl</label>
                  <div className="flex flex-col gap-3 sm:flex-row">
                    <Input id={`underlag-mejl-${tool}`} type="email" required maxLength={255} autoComplete="email" placeholder="namn@foretag.se" value={email} onChange={(e) => setEmail(e.target.value)} className="h-12 bg-background text-base sm:flex-1" />
                    <Button type="submit" disabled={mailing} className="h-12 shrink-0 px-6 text-base"><Mail className="h-4 w-4" aria-hidden />{mailing ? "Skickar…" : "Mejla mig underlaget"}</Button>
                  </div>
                </div>
                <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-muted-foreground">
                  <Checkbox checked={followUp} onCheckedChange={(v) => setFollowUp(v === true)} className="mt-0.5 shrink-0" />
                  <span>Thomas Laine på d365.se får gärna höra av sig om underlaget (frivilligt).</span>
                </label>
                {mailError && <p role="alert" className="text-sm text-destructive">{mailError}</p>}
                <p className="text-xs leading-relaxed text-muted-foreground">Endast jobbmejl. Adressen används bara för att skicka underlaget. Läs mer i <a href="/dataskydd/" className="underline underline-offset-2">dataskyddspolicyn</a>.</p>
              </form>
            )}
            {missing && <p className="mt-3 text-sm text-muted-foreground">Ändra något i kalkylen först, så finns ett underlag att spara.</p>}
          </div>
        </div>

        <div className="flex flex-col gap-4 border-t border-border bg-secondary p-6 sm:p-8 lg:border-l lg:border-t-0 lg:p-10">
          <h3 className="text-base font-semibold">Hellre ladda ner direkt?</h3>
          <p className="text-sm leading-relaxed text-muted-foreground">Hämta samma PDF utan att lämna några uppgifter. Underlaget sparas också i Min D365-plan.</p>
          <div>
            <Button onClick={save} disabled={saving} variant="outline" className="h-11 bg-background">{saved ? <Check className="h-4 w-4" aria-hidden /> : <Download className="h-4 w-4" aria-hidden />}{saving ? "Skapar PDF…" : saved ? "Nedladdat och sparat" : "Ladda ner PDF"}</Button>
          </div>
          {failed && <p role="alert" className="text-sm text-destructive">PDF-filen kunde inte skapas. Försök igen.</p>}
          <div className="mt-auto border-t border-border pt-5">
            <Link to={href()} onClick={(e) => { (e.currentTarget as HTMLAnchorElement).href = href(); trackLeadStep("nasta_steg_klick", tool); }} className="inline-flex items-start gap-1.5 text-sm font-medium leading-relaxed text-primary underline-offset-4 hover:underline">
              Få förslag på partners utifrån underlaget <ArrowRight className="mt-1 h-4 w-4 shrink-0" aria-hidden />
            </Link>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-6 border-t border-border bg-muted/60 p-6 sm:flex-row sm:items-center sm:gap-8 sm:p-8 lg:p-10">
        <img src={thomasPhoto} alt="Thomas Laine" width={80} height={80} loading="lazy" className="h-20 w-20 shrink-0 rounded-full border-2 border-background object-cover object-top shadow-sm" />
        <div className="min-w-0 flex-1">
          <h3 className="text-lg font-semibold leading-snug">Osäker på något i resultatet? Fråga Thomas</h3>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">Thomas Laine har arbetat med Dynamics i 30 år och svarar personligen via e-post. Kostnadsfritt. Ni väljer vad som skickas och ingen partner kontaktas.</p>
        </div>
        <Button variant="outline" className="h-auto min-h-12 shrink-0 whitespace-normal bg-background px-6 text-base" onClick={() => {
          const t = resolve();
          setHelpSections(t ? [{ key: `tool:${tool}`, label: t.label, lines: [...(t.industry ? [`Bransch: ${t.industry}`] : []), ...Object.entries(t.values).map(([k, v]) => `${k}: ${v}`)] }] : []);
          trackLeadStep("nasta_steg_klick", tool);
        }}><MessageCircle className="h-4 w-4 shrink-0" aria-hidden />{aiCase ? "Diskutera ert AI-case i 20 minuter" : "Ställ en fråga om resultatet"}</Button>
      </div>
      {helpSections && <Suspense fallback={null}><PlanContactDialog mode="advisory" onClose={() => setHelpSections(null)} topic={{
        title: "Ställ en fråga om ert underlag", description: "Skriv vad ni vill kontrollera. Thomas svarar personligen, ingen partner kontaktas.",
        helpWith: "Fråga om verktygsresultat", startEvent: "tool_result_help_started", submitEvent: "tool_result_help_requested", hideFocus: true,
        messageLabel: "Vad vill ni få hjälp att bedöma?", extras: helpSections, metadata: { tool }, onlyOwnContext: true,
        advisory: { placement: "tool_result", cta: "Ställ en fråga om resultatet", pageType: "tool_result" },
        doneTitle: "Tack, Thomas har fått er fråga", showDoneSummary: true,
        doneNotes: ["Thomas går igenom er fråga och det underlag ni valt att dela.", "Ingen partner har kontaktats."],
      }} /></Suspense>}
    </section>
  );
}
