/**
 * Tacksidor för köparformulär (Demand Engine, steg 2, 1.2). Varje lyckad inskickning
 * ger en egen adress under /tack/. Formulär med bekräftelse i dialogen behåller exakt
 * samma text: adressen byts med history.pushState medan dialogen visas och återställs
 * när dialogen stängs. Formulär som bara visar en toast går till tacksidan.
 */

import { ACTIVITY_STATE_MARK, BUYER_EVENT_TOOLS, signalBuyerActivity } from "@/lib/buyerEvents";

export const THANKS_KINDS = ["radgivning", "second-opinion", "partnermatchning", "kompetens", "skicka-underlag", "underlag", "kontakt"] as const;
export type ThanksKind = (typeof THANKS_KINDS)[number];

export function thanksPath(kind: ThanksKind): string {
  return `/tack/${kind}/`;
}

export function isThanksKind(v: string | undefined): v is ThanksKind {
  return !!v && (THANKS_KINDS as readonly string[]).includes(v);
}

/** Rådgivningsplacering till tacksida: second opinion och kompetensbehov får egna adresser. */
export function thanksKindForAdvisory(placement: string | null | undefined): ThanksKind {
  if (placement === "second_opinion") return "second-opinion";
  if (placement === "expert_requirement") return "kompetens";
  return "radgivning";
}

const MARK = "d365ThanksMarker";
const ACTIVITY_MARK = ACTIVITY_STATE_MARK;
const ACTIVITY_HOLD_MS = 2500;

/**
 * Byter in en tack- eller nedladdningsadress. Har en aktivitetsadress (köpresan F.6) nyss bytts in för samma
 * händelse får den ligga kvar en stund och ersätts sedan, så att det blir ett enda steg i webbläsarhistoriken.
 */
function pushMarked(path: string): void {
  if (window.location.pathname === path) return;
  const state = window.history.state || {};
  const activity = state[ACTIVITY_MARK];
  if (typeof activity === "string" && window.location.pathname === activity) {
    const { [ACTIVITY_MARK]: _a, ...rest } = state;
    // Märket för aktiviteten tas bort direkt, så att den egna återställningen inte hinner före.
    window.history.replaceState({ ...rest, [MARK]: true }, "", activity);
    window.setTimeout(() => {
      try {
        if (window.location.pathname === activity && window.history.state?.[MARK]) window.history.replaceState(window.history.state, "", path);
      } catch { /* tyst */ }
    }, ACTIVITY_HOLD_MS);
    return;
  }
  window.history.pushState({ ...state, [MARK]: true }, "", path);
}

/** Visar tacksidans adress medan bekräftelsen i dialogen visas. */
export function markThanksUrl(kind: ThanksKind): void {
  if (typeof window === "undefined") return;
  try {
    pushMarked(thanksPath(kind));
  } catch {
    /* adressen byts inte, bekräftelsen visas ändå */
  }
}

/** Återgår till sidan där formuläret skickades när dialogen stängs. */
export function leaveThanksUrl(): void {
  if (typeof window === "undefined") return;
  try {
    if (window.history.state && window.history.state[MARK]) window.history.back();
  } catch {
    /* tyst */
  }
}

export interface ThanksState {
  title?: string;
  description?: string;
  back?: string;
}

/** Formulärkrävda underlag (1.3): sourceType till slug i /hamtat/{slug}/. */
export function downloadSlug(sourceType: string): string {
  if (sourceType.startsWith("buyer_guide_")) return "kopparguide-2026";
  if (sourceType === "implementation_calculator_pdf") return "implementationskalkyl";
  if (sourceType === "partner_guide") return "partnerguide";
  if (sourceType === "ai_readiness") return "ai-mognad";
  if (sourceType.startsWith("roi_pdf_")) return `roi-${sourceType.slice(8).replace(/-roi$/, "")}`;
  return sourceType.replace(/[^a-z0-9-]/gi, "-").toLowerCase();
}

/** Visar /hamtat/{slug}/ efter nedladdning utan att lämna resultatvyn. */
export function markDownloadUrl(slug: string): void {
  if (typeof window === "undefined") return;
  try {
    // Köpresan F.6: nedladdad kravspecifikation får först sin egen adress.
    if (BUYER_EVENT_TOOLS[slug]?.paths.kravspec_downloaded) signalBuyerActivity("kravspec_downloaded", slug);
    pushMarked(`/hamtat/${slug}/`);
  } catch {
    /* tyst */
  }
}
