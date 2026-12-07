import { track } from "@/lib/track";
import { trackFunnelEvent } from "@/utils/trackFunnelEvent";
import { Link } from "react-router-dom";
import { RefreshCw, ClipboardCheck, Scale, TrendingUp, Calculator, Users, UserSearch, Puzzle, Sparkles, ListChecks, ArrowRight, type LucideIcon } from "lucide-react";

/** Startsida 2.0 (Thomas 2026-12-07): fyra situationskort, ett huvudmål per kort (hela kortet klickbart). */
export const HERO_NODES: {
  icon: LucideIcon;
  title: string;
  text: string;
  cta: string;
  to: string;
  journey: string;
  /** Stabilt kort-id för mätning. */
  cardId: string;
  /** Intern klassificering, visas aldrig publikt. */
  intentType?: "BuyerProject" | "ExpertRequirement" | "PartnerSearch";
}[] = [
  { icon: RefreshCw, title: "Vi överväger ett nytt system", text: "Verksamheten förändras, växer eller behöver bättre systemstöd.", cta: "Utforska alternativen", to: "/kom-igang/", journey: "new_system", cardId: "hero_new_crm_erp", intentType: "BuyerProject" },
  { icon: ClipboardCheck, title: "Vi utvärderar olika lösningar", text: "Jämför funktionalitet, kostnader och möjligheter.", cta: "Få hjälp att utvärdera", to: "/upphandlingsguiden/", journey: "evaluation", cardId: "hero_evaluation", intentType: "BuyerProject" },
  { icon: Scale, title: "Vi närmar oss ett beslut", text: "Kvalitetssäkra produktval, investering, offert och partner.", cta: "Få stöd inför beslutet", to: "/second-opinion/?typ=fore-avtal", journey: "decision", cardId: "hero_decision", intentType: "BuyerProject" },
  { icon: TrendingUp, title: "Vi vill utveckla vår befintliga lösning", text: "Skapa mer affärsnytta genom ny funktionalitet, AI, tillägg och kompetens.", cta: "Se utvecklingsmöjligheterna", to: "/befintlig-kund/", journey: "existing_customer", cardId: "hero_existing_dynamics" },
];

/** Direktingångar för den som redan vet vad den söker. Ingen kräver att en guide gjorts först. */
export const DIRECT_ENTRIES: { icon: LucideIcon; label: string; to: string; entryId: string; needsAnalysis?: boolean }[] = [
  { icon: Calculator, label: "Vad kostar det?", to: "/kostnad/", entryId: "cost" },
  { icon: Users, label: "Hitta och jämför partners", to: "/valjdynamics365partner/", entryId: "partners" },
  { icon: UserSearch, label: "Hitta expert eller konsult", to: "/kompetens/", entryId: "expert" },
  { icon: Puzzle, label: "Hitta tilläggslösningar", to: "/kunskapscenter/dynamics-365-tillagg/", entryId: "isv" },
  { icon: Sparkles, label: "Utforska AI och agenter", to: "/ai/", entryId: "ai" },
  // Öppnar valet av behovsanalys (affärssystem, CRM eller kundservice); länken är reserv utan JavaScript.
  { icon: ListChecks, label: "Kartlägg era behov", to: "/upphandlingsguiden/", entryId: "needs", needsAnalysis: true },
];

const cardClass =
  "group flex h-full min-h-[44px] w-full flex-col items-start gap-2 rounded-lg border border-primary-foreground/20 bg-transparent p-3 text-left transition-colors hover:border-primary-foreground/70 hover:bg-primary-foreground/10 focus-visible:bg-primary-foreground/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--accent-dark-zone))]";

const entryClass =
  "group flex min-h-[48px] w-full items-center gap-3 rounded-lg border border-primary-foreground/20 px-4 py-2.5 text-left text-[14.5px] font-semibold text-primary-foreground transition-colors hover:border-primary-foreground/70 hover:bg-primary-foreground/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--accent-dark-zone))]";

export const homeSectionHeading = "mb-3 text-[18px] font-bold leading-tight text-primary-foreground sm:mb-4 sm:text-[21px]";

interface DecisionModelProps {
  /** Öppnar startsidans val av behovsanalys (affärssystem, CRM eller kundservice). */
  onStartNeedsAnalysis?: () => void;
}

/** Situationskort och direktingångar i startsidans mörka inledning. */
const DecisionModel = ({ onStartNeedsAnalysis }: DecisionModelProps) => (
  <>
    <nav aria-labelledby="situation-rubrik" id="situation" className="scroll-mt-24">
      <h2 id="situation-rubrik" className={homeSectionHeading}>Vilken situation befinner ni er i?</h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:gap-4">
        {HERO_NODES.map((n) => (
          <Link
            key={n.cardId}
            to={n.to}
            data-card-title={n.title}
            className={cardClass}
            onClick={() => {
              const meta = {
                source_page: typeof window !== "undefined" ? window.location.pathname : "/",
                card_id: n.cardId,
                intent_type: n.intentType ?? null,
                destination: n.to,
                timestamp: new Date().toISOString(),
              };
              // Deklarerad intressesignal: säger vad besökaren valde, inte hur långt köpet kommit.
              track("hero_intent_clicked", { card_id: n.cardId, source_page: meta.source_page, initial_intent: n.intentType ?? null, buyer_stage: null, destination: n.to, timestamp: meta.timestamp });
              track("home_path_click", { path: n.title, to: n.to, ...meta });
              trackFunnelEvent({ event_type: "journey", event_name: "homepage_journey_selected", metadata: { journey_type: n.journey, to: n.to, ...meta } });
            }}
          >
            <span className="flex items-start gap-2.5">
              <n.icon className="h-5 w-5 shrink-0 text-[hsl(var(--accent-dark-zone))]" aria-hidden="true" />
              <span className="text-[16px] font-bold leading-tight text-primary-foreground lg:text-[17px]">{n.title}</span>
            </span>
            <span className="text-[13.5px] leading-snug text-primary-foreground/70 lg:text-[14px]">{n.text}</span>
            <span className="mt-auto inline-flex items-center gap-1 pt-1.5 text-[13.5px] font-semibold text-primary-foreground underline-offset-4 group-hover:underline lg:text-[14px]">
              {n.cta} <span aria-hidden="true" className="inline-block transition-transform group-hover:translate-x-0.5">→</span>
            </span>
          </Link>
        ))}
      </div>
    </nav>

    <nav aria-labelledby="direkt-rubrik" className="mt-8 border-t border-[hsl(var(--line-dark))] pt-7 sm:mt-10 sm:pt-8">
      <h2 id="direkt-rubrik" className={homeSectionHeading}>Vet ni redan vad ni söker?</h2>
      <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {DIRECT_ENTRIES.map((e) => (
          <li key={e.entryId}>
            <Link
              to={e.to}
              className={entryClass}
              onClick={(ev) => {
                const opensPicker = !!(e.needsAnalysis && onStartNeedsAnalysis);
                track("home_direct_entry_click", { entry_id: e.entryId, to: opensPicker ? "needs_analysis_choice" : e.to });
                if (opensPicker && onStartNeedsAnalysis) {
                  ev.preventDefault();
                  onStartNeedsAnalysis();
                }
              }}
            >
              <e.icon className="h-[18px] w-[18px] shrink-0 text-[hsl(var(--accent-dark-zone))]" aria-hidden="true" />
              <span className="flex-1">{e.label}</span>
              <ArrowRight className="h-4 w-4 shrink-0 text-primary-foreground/60 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  </>
);

export default DecisionModel;
