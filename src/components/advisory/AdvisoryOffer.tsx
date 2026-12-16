import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { ArrowRight, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLocation } from "react-router-dom";
import { useBuyerAction } from "@/lib/useBuyerAction";
import AdvisorContactButtons from "@/components/advisory/AdvisorContactButtons";
import { nowrapBrand } from "@/lib/nowrapBrand";
import { trackFunnelEvent } from "@/utils/trackFunnelEvent";
import { ADVISOR_BOOKING_URL } from "@/data/organization";
import { trackConsultationLead } from "@/lib/siteIntelligence";
import advisorPhoto from "@/assets/thomas/thomas-laine-portratt.webp.asset.json";
import type { AdvisoryPlacement, ContactSection } from "@/components/plan/PlanContactDialog";

const PlanContactDialog = lazy(() => import("@/components/plan/PlanContactDialog"));

interface Props {
  /** compact = textrad med länk, inline = rådgivningskort, hero = ljus textrad på mörk bakgrund, card = rådgivningskort med foto på mörk bakgrund (startsidans inledning). */
  variant: "compact" | "inline" | "hero" | "card";
  placement: AdvisoryPlacement;
  /** CTA-text, styrd av beslutssituationen. */
  cta: string;
  pageType: string;
  heading?: string;
  text: string;
  /** Underlag från köpresan som visas och kan följa med (besökaren kan avmarkera i formuläret). */
  sections?: ContactSection[];
  dialogTitle?: string;
  dialogDescription?: string;
  metadata?: Record<string, unknown>;
  className?: string;
  /** Mätningens namn när formuläret skickats (standard advisory_booking_completed). */
  submitEvent?: string;
  /** Etikett för fritextfältet, t.ex. "Kort beskrivning av behovet (valfritt)". */
  messageLabel?: string;
  /** Mätningens namn när formuläret öppnas (standard advisory_form_opened). */
  startEvent?: string;
  /** Liten rubrik ovanför kortet (standard "Prata med d365.se"). */
  eyebrow?: string;
  /** Exempelfrågor (bara frågerutan): ett klick öppnar formuläret med frågan ifylld. */
  suggestions?: string[];
  /** Ämnesrad i mejlet till Thomas (standard knapptexten). */
  helpWith?: string;
  /** false = rutan räknas inte som sidans nästa steg, så sidans övriga vägar vidare visas som vanligt. */
  nextStepBlock?: boolean;
  /** Kort rad under knappen i compact-varianten (standard: kostnadsfritt, 20 minuter, ingen partner deltar). */
  note?: string;
}

/**
 * Gemensam rådgivningskomponent (WP1). Ett sekundärt, kontextuellt erbjudande vid en beslutspunkt.
 * Återanvänder befintligt rådgivningsflöde (PlanContactDialog advisory → submit-inquiry) och konkurrerar
 * aldrig med direktkontakt: knappen är alltid sekundär och inget öppnas automatiskt.
 */
export default function AdvisoryOffer({ variant, placement, cta, pageType, heading, text, sections = [], dialogTitle, dialogDescription, metadata = {}, className = "", submitEvent = "advisory_booking_completed", messageLabel, startEvent = "advisory_form_opened", eyebrow = "Prata med d365.se", suggestions = [], helpWith, nextStepBlock = true, note }: Props) {
  const [open, setOpen] = useState(false);
  const [prefill, setPrefill] = useState("");
  const { pathname } = useLocation();
  const { action } = useBuyerAction(pathname);
  const adaptive = ["next_step_help", "cost_help", "tool_result", "solution_assessment"].includes(placement);
  const resolvedCta = adaptive ? action.help : cta;
  const ref = useRef<HTMLDivElement>(null);
  const seen = useRef(false);
  const meta = { placement, cta: resolvedCta, page_type: pageType, variant, context_sections: sections.length, ...(adaptive ? { buyer_state: action.state, evidence_level: action.basis } : {}), ...metadata };

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((entries) => {
      if (seen.current || !entries.some((e) => e.isIntersecting)) return;
      seen.current = true;
      trackFunnelEvent({ event_type: "advisory", event_name: "advisory_cta_view", metadata: meta });
      io.disconnect();
    }, { threshold: 0.5 });
    io.observe(el);
    return () => io.disconnect();
  }, [placement, cta]); // eslint-disable-line react-hooks/exhaustive-deps

  const start = (suggestion = -1) => {
    trackFunnelEvent({ event_type: "advisory", event_name: "advisory_cta_click", metadata: { ...meta, ...(suggestion >= 0 ? { suggestion: suggestion + 1 } : {}) } });
    setPrefill(suggestion >= 0 ? suggestions[suggestion] : "");
    setOpen(true);
  };

  const carried = sections.map((s) => s.label);
  const carriedNote = carried.length
    ? `Följer med om ni vill: ${carried.join(", ").toLowerCase()}. Ni ser och kan avmarkera allt innan ni skickar.`
    : "Ni ser exakt vad som skickas innan ni skickar.";

  return (
    <div ref={ref} className={`print:hidden ${className}`} data-advisory-placement={placement} {...(nextStepBlock ? { "data-next-step-block": "" } : {})}>
      {variant === "inline" ? (
        <aside aria-label={eyebrow} className="flex flex-col gap-5 rounded-lg border border-border bg-card p-5 sm:flex-row sm:items-start sm:p-6">
          <figure className="flex shrink-0 items-center gap-3 sm:flex-col sm:items-center sm:text-center">
            <img src={advisorPhoto.url} alt="Thomas Laine, rådgivare på d365.se" loading="lazy" width={112} height={112} className="h-20 w-20 rounded-full object-cover object-[50%_0%] ring-2 ring-border sm:h-28 sm:w-28" />
            <figcaption className="text-xs leading-tight text-muted-foreground"><span className="block font-semibold text-foreground">Thomas Laine</span>Grundare, d365.se</figcaption>
          </figure>
          <div className="min-w-0">
          <p className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.12em] text-accent">
            <MessageCircle className="h-4 w-4" aria-hidden />
            {eyebrow}
          </p>
          {heading && <h3 className="mb-1.5 text-lg font-bold leading-snug text-foreground">{nowrapBrand(heading)}</h3>}
          <p className="mb-4 max-w-2xl text-sm leading-relaxed text-muted-foreground">{nowrapBrand(text)}</p>
          {placement === "question" && suggestions.length > 0 && (
            <div className="mb-5">
              <p className="mb-2 text-xs font-semibold text-foreground">Vanliga frågor, välj en eller skriv er egen:</p>
              <ul className="flex flex-col gap-2">
                {suggestions.map((q, i) => (
                  <li key={q}>
                    <button type="button" onClick={() => start(i)} className="flex w-full items-center justify-between gap-3 rounded-md border border-border bg-background px-3.5 py-2.5 text-left text-sm font-medium text-foreground transition-colors hover:border-primary hover:bg-primary/5">
                      <span>{nowrapBrand(q)}</span>
                      <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {placement === "question" ? (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <Button type="button" onClick={() => start()} className="h-auto min-h-10 whitespace-normal text-left">
                {resolvedCta}
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Button>
              <a href={ADVISOR_BOOKING_URL} target="_blank" rel="noopener noreferrer" onClick={() => { trackConsultationLead("bookings_20min_thomas"); trackFunnelEvent({ event_type: "cta_click", event_name: "booking_click", metadata: { placement, path: window.location.pathname } }); }} className="inline-flex min-h-10 items-center px-1 text-sm font-medium text-muted-foreground underline underline-offset-4 hover:text-primary">eller boka 20 min direkt</a>
            </div>
          ) : <Button variant="outline" onClick={() => start()} className="h-auto min-h-10 whitespace-normal text-left">{resolvedCta}<ArrowRight className="h-4 w-4 shrink-0" aria-hidden /></Button>}
          <p className="mt-3 pr-16 text-xs text-muted-foreground sm:pr-0">{placement === "question" ? "Thomas Laine svarar personligen via e-post. Inga partners kontaktar er utan ert uttryckliga godkännande." : <>Kostnadsfritt, ca 20 minuter med Thomas Laine, inga säljare inblandade. {carriedNote} Inga partners kontaktar er utan ert uttryckliga godkännande.</>}</p>
          </div>
        </aside>
      ) : variant === "card" ? (
        <aside aria-label="Personlig vägledning" className="rounded-lg border border-primary-foreground/20 bg-primary-foreground/[0.06] p-3">
          <div className="mb-2 flex items-center gap-3">
            <img src={advisorPhoto.url} alt="Thomas Laine, rådgivare på d365.se" width={44} height={44} className="h-11 w-11 shrink-0 rounded-full object-cover object-[50%_0%] ring-2 ring-primary-foreground/25" />
            <p className="text-[13.5px] leading-tight text-primary-foreground/70"><span className="block text-[15px] font-bold text-primary-foreground">Thomas Laine</span>Personlig vägledning</p>
          </div>
          {heading && <h2 className="mb-1.5 text-[17px] font-bold leading-snug text-primary-foreground">{nowrapBrand(heading)}</h2>}
          <p className="mb-2 text-[14px] leading-snug text-primary-foreground/85">{nowrapBrand(text)}</p>
          <p className="mb-2 text-[12.5px] leading-snug text-primary-foreground/65">Över 30 år i branschen, 13 år på Microsoft.</p>
          <AdvisorContactButtons stacked questionLabel={cta || "Ställ en fråga"} />
          <p className="mt-2 text-[12.5px] leading-snug text-primary-foreground/65">Kostnadsfritt och utan förbindelser.</p>
        </aside>
      ) : variant === "hero" ? (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-[13.5px] sm:text-[14.5px] text-primary-foreground/70">
          <img src={advisorPhoto.url} alt="Thomas Laine, rådgivare på d365.se" width={40} height={40} loading="lazy" className="h-10 w-10 shrink-0 rounded-full object-cover object-[50%_0%] ring-2 ring-primary-foreground/20" />
          <span>{nowrapBrand(text)} <span className="text-primary-foreground/55">Thomas Laine svarar personligen, kostnadsfritt och utan säljare.</span></span>
          <AdvisorContactButtons compact dark />
        </div>
      ) : (
        <div className="text-sm text-muted-foreground">
          <p className="mb-2">{nowrapBrand(text)}</p>
          {placement === "home" ? <AdvisorContactButtons compact /> : <Button variant="outline" onClick={() => start()} className="h-auto min-h-10 whitespace-normal text-left">{resolvedCta}<ArrowRight className="h-4 w-4 shrink-0" aria-hidden /></Button>}
          <span className="block mt-1 text-xs">{placement === "home" ? "Thomas Laine svarar personligen via e-post. Ingen partner kontaktas utan ert godkännande." : note || "Kostnadsfritt, ca 20 minuter med Thomas Laine, ingen partner deltar."}{" "}
            {placement === "home" && <Button type="button" variant="link" onClick={() => start()} className="h-auto p-0 text-xs">Eller använd formuläret</Button>}
          </span>
        </div>
      )}
      {open && (
        <Suspense fallback={null}>
          <PlanContactDialog
            mode="advisory"
            onClose={() => setOpen(false)}
            topic={{
              title: dialogTitle || resolvedCta,
              description: dialogDescription || "Resonera med oss om lösning, partner eller kompetens utifrån er situation. Kostnadsfritt och utan förpliktelser. Ingen partner deltar och ingen kontaktas utan ert godkännande.",
              helpWith: helpWith || resolvedCta,
              initialMessage: prefill,
              startEvent,
              submitEvent,
              messageLabel,
              onlyOwnContext: sections.length > 0,
              extras: sections,
              metadata: { variant, ...metadata },
              advisory: { placement, cta: resolvedCta, pageType },
              hideFocus: placement === "question",
              ...(placement === "question" ? { doneTitle: "Tack, Thomas har tagit emot din fråga", doneNotes: ["Thomas svarar personligen via e-post.", "Ingen partner har kontaktats."] } : {}),
            }}
          />
        </Suspense>
      )}
    </div>
  );
}
