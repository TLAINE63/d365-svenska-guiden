import { trackFunnelEvent } from "@/utils/trackFunnelEvent";
import { signalBuyerActivity } from "@/lib/buyerEvents";

/**
 * Sprint Conversion & Trust: tre kontaktnivåer som mäts likadant i alla formulär.
 * 1 fråga till d365.se, 2 rådgivning med d365.se, 3 direkt partnerkontakt.
 * Bara nivå, ingång och sidtyp följer med, aldrig namn, e-post eller fritext.
 */
export type ContactLevel = "question" | "advisory" | "partner";
export type ContactStage = "started" | "submitted";

export const CONTACT_LEVEL_EVENTS: Record<ContactStage, string> = {
  started: "contact_level_started",
  submitted: "contact_level_submitted",
};

/** Rådgivningsformulärets ingång avgör nivån; "question" är nivå 1, övriga ingångar nivå 2. */
export function contactLevelFor(advisoryPlacement: string | null | undefined): ContactLevel {
  if (!advisoryPlacement) return "partner";
  return advisoryPlacement === "question" ? "question" : "advisory";
}

/** Köpresan F.6: inskickade formulär som fast adress. Partnerförfrågan, second opinion och kontakt med d365.se hålls isär. */
export function contactActivityFor(level: ContactLevel, placement: string | null | undefined): { type: "request_submitted" | "second_opinion_submitted" | "contact_submitted"; tool: string } {
  if (level === "partner") return { type: "request_submitted", tool: "forfragan" };
  if (placement === "second_opinion") return { type: "second_opinion_submitted", tool: "second-opinion" };
  return { type: "contact_submitted", tool: "kontakt" };
}

export function trackContactLevel(stage: ContactStage, level: ContactLevel, meta: { placement?: string | null; page_type?: string | null; partner_count?: number } = {}) {
  if (stage === "submitted") {
    const activity = contactActivityFor(level, meta.placement);
    signalBuyerActivity(activity.type, activity.tool);
  }
  trackFunnelEvent({
    event_type: "engagement",
    event_name: CONTACT_LEVEL_EVENTS[stage],
    metadata: { level, placement: meta.placement ?? null, page_type: meta.page_type ?? null, ...(meta.partner_count != null ? { partner_count: meta.partner_count } : {}) },
  });
}
