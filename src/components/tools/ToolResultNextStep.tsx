import { lazy, Suspense, useEffect, useState } from "react";
import { trackLeadStep } from "@/lib/leadSteps";
import { Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Download, ArrowRight, Check, MessageCircle } from "lucide-react";
import SendResultForm from "@/components/SendResultForm";
import { cleanSummaryLines } from "@/lib/resultSummary";
import { savePlanCalculation } from "@/lib/d365Plan";
import { inquiryHref } from "@/lib/inquirySelection";
import { findTool } from "@/lib/toolUnderlag";
import { recordTool, type ToolEntry } from "@/lib/toolContext";
import type { ToolPdfOptions } from "@/utils/generateToolUnderlagPdf";
import type { ContactSection } from "@/components/plan/PlanContactDialog";
import thomasPhotoAsset from "@/assets/thomas/thomas-laine-portratt.webp.asset.json";
const thomasPhoto = thomasPhotoAsset.url;
import { trackFunnelEvent } from "@/utils/trackFunnelEvent";
import { trackAdsBookingConversion } from "@/utils/googleAdsConversion";
import { signalBuyerActivity } from "@/lib/buyerEvents";
import { ADVISOR_BOOKING_URL } from "@/data/organization";

const PlanContactDialog = lazy(() => import("@/components/plan/PlanContactDialog"));

interface Props { tool: string; product?: string; className?: string; entry?: Omit<ToolEntry, "at" | "tool">; pdf?: ToolPdfOptions; onDownloaded?: () => void;
  /** Visar bokningslänken under frågeknappen, så sidan inte behöver en egen bokningsruta. */
  bookingPlacement?: string }

/** Del 3: premium-PDF + Min plan och förfrågan med svaren förifyllda. */
export default function ToolResultNextStep({ tool, product, className = "", entry, pdf: pdfOptions, onDownloaded, bookingPlacement }: Props) {
  const { pathname } = useLocation();
  const [saved, setSaved] = useState(false);
  const [inPlan, setInPlan] = useState(false);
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

  // Sparar underlaget i Min plan utan nedladdning. Varje sparning med nya uppgifter blir en egen version.
  const savePlanOnly = () => {
    const t = resolve();
    if (!t) { setMissing(true); return; }
    setMissing(false);
    savePlanCalculation({ id: tool, product: t.label, url: pathname, rows: Object.entries(t.values).map(([label, value]) => ({ label, value })) });
    setInPlan(true);
  };

  const buildMail = async () => {
    const t = resolve();
    if (!t) return null;
    const date = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Stockholm" });
    const { toolUnderlagPdfBase64 } = await import("@/utils/generateToolUnderlagPdf");
    const pdf = await toolUnderlagPdfBase64(t, date, pdfOptions);
    const lines = cleanSummaryLines([t.label, ...(t.industry ? [`Bransch: ${t.industry}`] : []), ...Object.entries(t.values).map(([k, v]) => `${k}: ${v}`)]);
    return { tool: "underlag", lines, pdf_base64: pdf };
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
          <p className="text-xs font-semibold uppercase tracking-wider text-accent">Ditt resultat</p>
          <h2 className="mt-2 text-xl font-semibold leading-snug sm:text-2xl">Vill du ha resultatet i din inkorg?</h2>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">Vi skickar en sammanfattning av ditt resultat som PDF, frågor som är bra att ställa till partners och förslag på nästa steg. Du kan ta med den till ledningsgruppen eller använda den när du pratar med leverantörer.</p>
          <div className="mt-6">
            <SendResultForm build={buildMail} sourcePage={pathname} trackTool={tool} onMissing={() => setMissing(true)} onSent={() => { onDownloaded?.(); trackLeadStep("verktyg_sparat", tool); }} />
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
          <div className="border-t border-border pt-4" data-tool-save-plan>
            {inPlan || saved
              ? <p role="status" className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-semibold"><span className="inline-flex items-center gap-1.5 text-accent"><Check className="h-4 w-4" aria-hidden />Sparad i Min plan</span><Link to="/underlag/?vy=underlag" className="inline-flex items-center gap-1 underline underline-offset-4">Öppna Min plan <ArrowRight className="h-4 w-4" aria-hidden /></Link></p>
              : <Button type="button" onClick={savePlanOnly} variant="outline" className="h-11 bg-background">Spara i Min plan</Button>}
            <p className="mt-2 text-xs text-muted-foreground">Utan nedladdning och utan uppgifter om er. Ändrar ni något senare kan ni spara en ny version.</p>
          </div>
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
        <div className="flex shrink-0 flex-col items-start gap-2 sm:items-center">
        <Button variant="outline" className="h-auto min-h-12 whitespace-normal bg-background px-6 text-base" onClick={() => {
          const t = resolve();
          setHelpSections(t ? [{ key: `tool:${tool}`, label: t.label, lines: [...(t.industry ? [`Bransch: ${t.industry}`] : []), ...Object.entries(t.values).map(([k, v]) => `${k}: ${v}`)] }] : []);
          trackLeadStep("nasta_steg_klick", tool);
        }}><MessageCircle className="h-4 w-4 shrink-0" aria-hidden />{aiCase ? "Diskutera ert AI-case i 20 minuter" : "Ställ en fråga om resultatet"}</Button>
        {bookingPlacement && <a href={ADVISOR_BOOKING_URL} target="_blank" rel="noopener noreferrer" data-booking-placement={bookingPlacement} className="text-sm font-medium text-primary underline-offset-4 hover:underline" onClick={() => { trackFunnelEvent({ event_type: "cta_click", event_name: "booking_click", metadata: { placement: bookingPlacement, path: window.location.pathname } }); trackAdsBookingConversion(); signalBuyerActivity("booking_click", "bokning"); }}>eller boka 20 minuter direkt</a>}
        </div>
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
