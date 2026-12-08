import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEOHead from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import PlanWorkspace2027 from "@/components/plan2027/PlanWorkspace2027";
import PlanBusinessDetails from "@/components/plan2027/PlanBusinessDetails";
import PlanHelpPanel from "@/components/plan2027/PlanHelpPanel";
import PlanContactDialog from "@/components/plan/PlanContactDialog";
import FitModel from "@/components/FitModel";
import type { PlanActions, PlanSystemView } from "@/components/plan2027/types";
import UnderlagEtapp3 from "./UnderlagEtapp3";
import { useShortlist } from "@/contexts/ShortlistContext";
import { resetBuyerState } from "@/lib/accountSync";
import { sizeLabel, useBuyerContext } from "@/lib/buyerContext";
import { hasAnyAnswer, useBuyerProfile } from "@/lib/buyerProfile";
import { hasPlanStarted, isPlanArea, removePlanCalculation, usePlanMeta } from "@/lib/d365Plan";
import { UNDERLAG_QUESTIONS, answerLabel } from "@/data/underlagQuestions";
import type { FitModelKey } from "@/data/fitModels";
import type { Initiative, SystemEntry } from "@/lib/plan2027/model";
import { PLAN_WORKSPACE_2027_LIVE } from "@/lib/plan2027/rollout";
import {
  createPlanInitiative, deletePlanInitiative, dismissPlanConflict, linkPlanArtifact, movePlanItem, removePlanItem, removePlanSystem, savePlanItem,
  updatePlanInitiative, updatePlanItem, upsertPlanSystem, usePlan2027,
} from "@/lib/plan2027/store";
import { useBuyerSignedIn } from "@/lib/useBuyerSignedIn";
import { trackFunnelEvent } from "@/utils/trackFunnelEvent";
import { trackUnderlagEvent } from "@/utils/trackUnderlagEvent";

/** Allt arbetsytan får göra går genom planens ordinarie sparfunktioner. Rensning tar även bort kontots kopia. */
const ACTIONS: PlanActions = {
  saveItem: savePlanItem,
  removeItem: removePlanItem,
  updateItem: updatePlanItem,
  moveItem: movePlanItem,
  createInitiative: createPlanInitiative,
  updateInitiative: updatePlanInitiative,
  deleteInitiative: deletePlanInitiative,
  removeArtifact: removePlanCalculation,
  linkArtifact: linkPlanArtifact,
  // Huvudsystemens namn kommer ur svaren om verksamheten och sparas inte en gång till här.
  upsertSystem: (entry) => { upsertPlanSystem(entry.id?.startsWith("profile:") ? { ...entry, name: undefined } : entry); },
  removeSystem: removePlanSystem,
  clear: () => { void resetBuyerState().then(() => window.location.reload()); },
  dismissConflict: dismissPlanConflict,
};

function InitiativeAdvice({ initiative }: { initiative: Initiative }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <p className="text-sm text-muted-foreground">Vill ni resonera med någon? Frågan gäller då bara det här initiativet. Andra initiativ följer bara med om ni själva väljer det.</p>
      <Button type="button" className="mt-3 h-auto min-h-10 whitespace-normal" onClick={() => setOpen(true)}>Få rådgivning om initiativet</Button>
      {open && <PlanContactDialog mode="advisory" initiativeId={initiative.id} onClose={() => setOpen(false)} />}
    </div>
  );
}

function Workspace() {
  const [params] = useSearchParams();
  const plan = usePlan2027();
  const profile = useBuyerProfile();
  const buyer = useBuyerContext();
  const meta = usePlanMeta();
  const { items: shortlist } = useShortlist();
  const signedIn = useBuyerSignedIn();
  // Området i adressen kommer från sidan besökaren lämnade. Det styr vad som visas men sparas inte i planen.
  const linkArea = params.get("area");
  const viewArea = isPlanArea(linkArea) ? linkArea : undefined;
  const shownArea = viewArea ?? meta.area;

  useEffect(() => {
    trackUnderlagEvent("underlag_viewed");
    try {
      if (!sessionStorage.getItem("plan_viewed_sent")) { sessionStorage.setItem("plan_viewed_sent", "1"); trackFunnelEvent({ event_type: "engagement", event_name: "plan_viewed", metadata: { shortlist: shortlist.length } }); }
    } catch { /* ignore */ }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Svaren om verksamheten är källan för huvudsystemen. Planen kompletterar dem bara med frivilliga uppgifter.
  const systems = useMemo<PlanSystemView[]>(() => {
    const answered = (["erp", "crm_system"] as const).flatMap((qid) => {
      const q = UNDERLAG_QUESTIONS.find((x) => x.id === qid);
      const v = q ? profile[q.section]?.[q.key] : undefined;
      if (!q || v === undefined) return [];
      const id = qid === "erp" ? "profile:erp" : "profile:crm";
      const entry: SystemEntry = plan.systems.find((x) => x.id === id) ?? { id, category: qid === "erp" ? "erp" : "crm", updatedAt: "" };
      return [{ entry, name: answerLabel(q, v), fromAnswer: true }];
    });
    return [...answered, ...plan.systems.filter((x) => !x.id.startsWith("profile:")).map((entry) => ({ entry, name: entry.name || "System" }))];
  }, [profile, plan.systems]);

  const compare = shortlist.length >= 2 ? `/jamfor-partners/?${new URLSearchParams(Object.fromEntries(shortlist.slice(0, 3).map((c, i) => [["a", "b", "c"][i], c.slug])))}` : null;
  const linkCls = "inline-flex items-center gap-1 font-semibold text-foreground hover:text-primary";

  return (
    <PlanWorkspace2027
      plan={plan}
      facts={{ industry: buyer.industry || undefined, size: sizeLabel(buyer.size) || undefined }}
      actions={ACTIONS}
      systems={systems}
      businessStarted={hasAnyAnswer(profile) || hasPlanStarted(meta)}
      businessSlot={<PlanBusinessDetails viewArea={viewArea} shownArea={shownArea} showFit={!viewArea} />}
      adviceSlot={(initiative) => <InitiativeAdvice initiative={initiative} />}
      overviewSlot={<>
        {viewArea && (viewArea === "erp" || viewArea === "crm") && <FitModel framed className="rounded-xl border border-border bg-card p-5 sm:p-6 print:hidden" model={viewArea as FitModelKey} heading="Vilka behov avgör ert val?" />}
        <PlanHelpPanel />
      </>}
      partnersSlot={shortlist.length > 0 && <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
        {compare && <li><Link to={compare} className={linkCls} onClick={() => trackFunnelEvent({ event_type: "cta_click", event_name: "partner_comparison_started", metadata: { source: "min-d365-plan", count: Math.min(shortlist.length, 3) } })}>Jämför partners i kortlistan<ArrowRight className="h-4 w-4" aria-hidden="true" /></Link></li>}
        <li><Link to="/kortlista/" className={linkCls}>Öppna kortlistan<ArrowRight className="h-4 w-4" aria-hidden="true" /></Link></li>
      </ul>}
      accountSlot={signedIn
        ? <p data-plan-account="signed-in">Planen sparas på ert konto, så att ni kan fortsätta på en annan dator eller mobil. <Link to="/konto/" className="font-semibold text-foreground underline underline-offset-4">Mitt konto</Link></p>
        : <div data-plan-account="offer">
            <p className="font-semibold text-foreground">Vill ni fortsätta på en annan enhet?</p>
            <p className="mt-1">Planen sparas i den här webbläsaren. Med ett kostnadsfritt konto kommer ni åt den även från en annan dator eller mobil. Det är frivilligt.</p>
            <Link to="/konto/" className="mt-2 inline-flex items-center gap-1 font-semibold text-foreground underline underline-offset-4">Skapa konto<ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
          </div>}
      onPrint={() => { trackUnderlagEvent("decision_package_exported", { format: "print" }); window.print(); }}
    />
  );
}

/** Min D365-plan: besökarens personliga arbetsyta (Etapp 4B). Visar bara det besökaren själv har sparat eller svarat. */
export default function Underlag() {
  if (!PLAN_WORKSPACE_2027_LIVE) return <UnderlagEtapp3 />;
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SEOHead title="Min D365-plan | d365.se" description="Samla era behov, sparade produkter, partners och beslutsunderlag i en egen arbetsyta, utan konto och utan kontaktkrav." canonicalPath="/underlag/" noIndex />
      <div className="print:hidden"><Navbar /></div>
      <main className="nav-offset flex-1"><Workspace /></main>
      <div className="print:hidden"><Footer /></div>
    </div>
  );
}
