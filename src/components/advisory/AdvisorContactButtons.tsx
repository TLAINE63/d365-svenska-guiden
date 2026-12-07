import { lazy, Suspense, useState } from "react";
import { CalendarDays, MessageCircle } from "lucide-react";
import { ADVISOR_BOOKING_URL, ADVISOR_EMAIL_HREF } from "@/data/organization";
import { trackConsultationLead } from "@/lib/siteIntelligence";
import { trackFunnelEvent } from "@/utils/trackFunnelEvent";
import type { ContactTopic } from "@/components/plan/PlanContactDialog";

const PlanContactDialog = lazy(() => import("@/components/plan/PlanContactDialog"));

/** Ämnesrad i mejlet till Thomas. */
export const ADVISOR_EMAIL_SUBJECT = "Boka 20 minuters kostnadsfri rådgivning";
export const ADVISOR_EMAIL_WITH_SUBJECT = `${ADVISOR_EMAIL_HREF}?subject=${encodeURIComponent(ADVISOR_EMAIL_SUBJECT)}`;
/** Huvudvalet: frågan har lägst tröskel, bokningen ligger bredvid som snabbspår. */
export const QUESTION_CTA = "Ställ en fråga till Thomas";
export const BOOKING_LINK_LABEL = "eller boka 20 min direkt";

/** Förfrågan om 20-minutersmötet. Blir ett rådgivningsärende som Thomas svarar på. */
export const MEETING_TOPIC: ContactTopic = {
  title: "Boka 20 minuters kostnadsfri rådgivning",
  description: "Berätta kort vad ni vill prata om. Thomas Laine svarar personligen och föreslår en tid. Ingen partner deltar och inget skickas vidare.",
  helpWith: "20 minuters rådgivning",
  startEvent: "advisory_meeting_form_opened",
  submitEvent: "advisory_meeting_requested",
  advisory: { placement: "meeting_20min", cta: "Boka 20 min rådgivning", pageType: "advisor_buttons" },
  messageLabel: "Vad vill ni prata om? Föreslå gärna några tider som passar (valfritt)",
  doneTitle: "Tack, Thomas har fått er förfrågan",
  doneNotes: ["Thomas svarar personligen via e-post och föreslår en tid för mötet.", "Ingen partner har kontaktats."],
};

/** Fråga till Thomas: fokus på frågan, mötet erbjuds först efter inskick. */
export const QUESTION_TOPIC: ContactTopic = {
  title: "Ställ en fråga till Thomas Laine",
  description: "Skriv din fråga så svarar Thomas personligen via e-post. Ingen partner kontaktas.",
  helpWith: "Fråga till d365.se",
  startEvent: "question_started",
  submitEvent: "question_submitted",
  advisory: { placement: "question", cta: QUESTION_CTA, pageType: "advisor_buttons" },
  messageLabel: "Din fråga",
  hideFocus: true,
  doneTitle: "Tack, Thomas har tagit emot din fråga",
  doneNotes: ["Thomas svarar personligen via e-post.", "Ingen partner har kontaktats."],
};

interface Props {
  /** compact = kort text för smala ytor. */
  compact?: boolean;
  /** dark = ljus text på mörk bakgrund. */
  dark?: boolean;
  className?: string;
  /** Egen text för bokningslänken bredvid frågeknappen (t.ex. "Boka 20 min rådgivning"). */
  bookingLabel?: string;
  /** stacked = två knappar under varandra i full bredd (rådgivningskortet i startsidans inledning). */
  stacked?: boolean;
  /** Egen text på frågeknappen (standard "Ställ en fråga till Thomas"). */
  questionLabel?: string;
}

/** Vägar till Thomas: frågan först (formulär som blir ett ärende), kalenderbokningen som sekundär länk. */
export default function AdvisorContactButtons({ compact = false, dark = false, className = "", bookingLabel, stacked = false, questionLabel = QUESTION_CTA }: Props) {
  const [open, setOpen] = useState(false);
  const trackBooking = () => { trackConsultationLead("bookings_20min_thomas"); trackFunnelEvent({ event_type: "cta_click", event_name: "booking_click", metadata: { placement: "advisor_buttons", path: window.location.pathname } }); };
  if (stacked) return (
    <div className={className}>
      <div className="flex flex-col gap-2">
        <button type="button" onClick={() => setOpen(true)} className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-md bg-primary px-4 py-2 text-[15px] font-bold text-primary-foreground hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--accent-dark-zone))]">
          {questionLabel} <span aria-hidden="true">→</span>
        </button>
        <a href={ADVISOR_BOOKING_URL} target="_blank" rel="noopener noreferrer" onClick={trackBooking} className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-md border border-primary-foreground/35 px-4 py-2 text-[15px] font-semibold text-primary-foreground hover:border-primary-foreground/70 hover:bg-primary-foreground/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--accent-dark-zone))]">
          <CalendarDays className="h-4 w-4 shrink-0" aria-hidden />
          {bookingLabel || "Boka 20 minuter"}
        </a>
      </div>
      {open && (
        <Suspense fallback={null}>
          <PlanContactDialog mode="advisory" topic={QUESTION_TOPIC} onClose={() => setOpen(false)} />
        </Suspense>
      )}
    </div>
  );
  return (
    <div className={className}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={`inline-flex min-h-10 items-center justify-center gap-1.5 rounded-md bg-primary px-3 py-2 font-semibold text-primary-foreground hover:bg-primary/90 ${compact ? "text-xs" : "text-sm"}`}
        >
          <MessageCircle className="h-4 w-4 shrink-0" aria-hidden />
          {QUESTION_CTA}
        </button>
        <a
          href={ADVISOR_BOOKING_URL}
          target="_blank"
          rel="noopener noreferrer"
          onClick={trackBooking}
          className={`inline-flex min-h-10 items-center gap-1.5 px-1 font-medium underline underline-offset-4 ${compact ? "text-xs" : "text-sm"} ${dark ? "text-primary-foreground/85 hover:text-primary-foreground" : "text-muted-foreground hover:text-primary"}`}
        >
          <CalendarDays className="h-4 w-4 shrink-0" aria-hidden />
          {bookingLabel ? `eller ${bookingLabel.charAt(0).toLowerCase()}${bookingLabel.slice(1)}` : BOOKING_LINK_LABEL}
        </a>
      </div>
      {open && (
        <Suspense fallback={null}>
          <PlanContactDialog mode="advisory" topic={QUESTION_TOPIC} onClose={() => setOpen(false)} />
        </Suspense>
      )}
    </div>
  );
}
