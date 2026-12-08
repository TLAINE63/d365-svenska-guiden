import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ChevronDown, ClipboardCopy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useShortlist } from "@/contexts/ShortlistContext";
import PlanSummary from "@/components/PlanSummary";
import FitModel from "@/components/FitModel";
import UnderlagQuestionnaire from "@/components/underlag/UnderlagQuestionnaire";
import SendUnderlagForm from "@/components/underlag/SendUnderlagForm";
import { hasAnyAnswer, useBuyerProfile, viewApps, type BuyerProfile } from "@/lib/buyerProfile";
import { answerLabel, questionsFor, UNDERLAG_QUESTIONS, type UQuestion } from "@/data/underlagQuestions";
import { BC_TEST_URL, CRM_APP_LABEL, deriveCompareFilters, filtersToSearch, FSCM_LEVEL_TEXT, questionsToTakeForward, type FscmLevel } from "@/lib/underlag";
import { trackUnderlagEvent } from "@/utils/trackUnderlagEvent";
import { type PlanArea, usePlanMeta } from "@/lib/d365Plan";
import type { FitModelKey } from "@/data/fitModels";

const ids = (list: string[]) => UNDERLAG_QUESTIONS.filter((q) => list.includes(q.id));
const PARTS: { key: string; title: string; questions: UQuestion[] }[] = [
  { key: "verksamhet", title: "Verksamhet", questions: ids(["industry", "employees", "revenue", "legal_entities", "countries", "multi_currency", "apps"]) },
  { key: "situation", title: "Nuvarande situation", questions: ids(["erp", "crm_system", "contact_system", "contract_ends"]) },
  {
    key: "behov", title: "Behov",
    questions: ids(["production", "wms", "mrp", "intercompany", "localization", "sellers", "channels", "field_service", "marketing", "copilot", "cc_voice", "cc_multichannel", "cc_ai", "cc_sla", "cc_pbx", "integrations", "power_platform", "timeline", "budget"]),
  },
];
const BUDGET_LABEL: Record<string, string> = { lt1: "under 1 Mkr", "1-3": "1–3 Mkr", "3-10": "3–10 Mkr", "10+": "över 10 Mkr" };

function answeredIn(p: BuyerProfile, qs: UQuestion[]) {
  const vis = questionsFor(p, qs);
  return { answered: vis.filter((q) => p[q.section]?.[q.key] !== undefined), missing: vis.filter((q) => p[q.section]?.[q.key] === undefined) };
}

/** Samma textunderlag som tidigare gick att kopiera och skicka från Min plan. */
function buildText(p: BuyerProfile, savedNames: string[]): string {
  const lines: string[] = ["Ert Dynamics 365-underlag (d365.se)", ""];
  for (const part of PARTS) {
    const { answered } = answeredIn(p, part.questions);
    if (!answered.length) continue;
    lines.push(part.title.toUpperCase());
    for (const q of answered) lines.push(`- ${q.text} ${answerLabel(q, p[q.section][q.key])}`);
    lines.push("");
  }
  const lvl = p.assessment?.fscm_level as FscmLevel | undefined;
  const crm = (p.assessment?.crm_apps as string[]) || [];
  if (lvl || crm.length) {
    lines.push("BEDÖMNING");
    if (lvl) lines.push(`- Finance & Supply Chain Management: ${FSCM_LEVEL_TEXT[lvl].replace(/\u00A0/g, " ")}`);
    if (crm.length) lines.push(`- CRM-applikationer som verkar relevanta att utvärdera vidare: ${crm.map((c) => CRM_APP_LABEL[c].replace(/\u00A0/g, " ")).join(", ")}`);
    lines.push("");
  }
  const budget = p.project?.budget as string | undefined;
  lines.push("KOSTNADSBILD");
  lines.push(budget && BUDGET_LABEL[budget] ? `- Egen budgetram: ${BUDGET_LABEL[budget]}. Licens- och projektkostnad bör kontrolleras med partner.` : "- Licens- och projektkostnad bör kontrolleras med partner.");
  lines.push("");
  if (savedNames.length) lines.push("SPARADE PARTNERS", ...savedNames.map((n) => `- ${n}`), "");
  const qs = questionsToTakeForward(p);
  if (qs.length) lines.push("FRÅGOR ATT TA VIDARE", ...qs.map((q) => `- ${q.replace(/\u00A0/g, " ")}`));
  return lines.join("\n");
}

/** Hopfällbar del. Innehållet skrivs ut även när delen är hopfälld på skärmen, om den inte är ett formulär. */
function Fold({ id, title, hint, open: wanted, noPrint, children }: { id: string; title: string; hint?: string; open?: boolean; noPrint?: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(Boolean(wanted));
  useEffect(() => { if (wanted) setOpen(true); }, [wanted]);
  return (
    <section id={id} data-plan-fold={id} className={`scroll-mt-32 border-t border-border pt-5 ${noPrint ? "print:hidden" : ""}`}>
      <h3>
        <button type="button" aria-expanded={open} aria-controls={`${id}-innehall`} onClick={() => setOpen((v) => !v)} className="flex w-full items-center justify-between gap-4 text-left text-lg font-semibold text-foreground">
          <span>{title}{hint && <span className="mt-0.5 block text-sm font-normal text-muted-foreground">{hint}</span>}</span>
          <ChevronDown className={`h-5 w-5 shrink-0 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
        </button>
        <span className="hidden text-lg font-semibold print:block">{title}</span>
      </h3>
      <div id={`${id}-innehall`} className={`mt-4 ${open ? "" : "hidden print:block"}`}>{children}</div>
    </section>
  );
}

/**
 * Min verksamhet i arbetsytan 2027: sajtens befintliga uppgifter och frågor om verksamheten, hopfällda.
 * Samma källor som tidigare (verksamhetsprofilen och planens äldre del), så att det inte finns två frågebatterier.
 */
export default function PlanBusinessDetails({ viewArea, shownArea, showFit }: { viewArea?: PlanArea; shownArea?: PlanArea; showFit: boolean }) {
  const profile = useBuyerProfile();
  const meta = usePlanMeta();
  const { items } = useShortlist();
  const { toast } = useToast();
  const [edit, setEdit] = useState(false);
  const any = hasAnyAnswer(profile);
  const openQuestions = () => { setEdit(true); window.setTimeout(() => document.getElementById("komplettera")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50); };
  useEffect(() => { if (typeof window !== "undefined" && window.location.hash === "#komplettera") setEdit(true); }, []);

  const filters = useMemo(() => deriveCompareFilters(profile), [profile]);
  const lvl = profile.assessment?.fscm_level as FscmLevel | undefined;
  const crmApps = (profile.assessment?.crm_apps as string[]) || [];
  const budget = profile.project?.budget as string | undefined;
  const takeForward = questionsToTakeForward(profile);
  const apps = viewApps(profile);
  const hasPackage = !!profile.company?.industry && apps.length > 0 && (!!lvl || crmApps.length > 0);
  const parts = PARTS.map((pt) => ({ ...pt, ...answeredIn(profile, pt.questions) }));
  const answerCount = parts.reduce((n, p) => n + p.answered.length, 0);
  const text = useMemo(() => {
    const priorities = Object.entries(meta.dimensions).map(([key, priority]) => `- ${key.slice(key.indexOf(":") + 1)}: ${priority === "important" ? "Prioriterat behov" : "Behöver utredas"}`);
    return [buildText(profile, items.map((i) => i.name)), ...(meta.needs.length ? ["", "ANGIVNA MÅL", ...meta.needs.map((n) => `- ${n}`)] : []), ...(priorities.length ? ["", "EGNA PRIORITERINGAR (INTE EN PRODUKTBEDÖMNING)", ...priorities] : [])].join("\n");
  }, [profile, items, meta]);
  const testUrl = apps.some((a) => a === "finance" || a === "scm") || (!apps.length && shownArea !== "crm") ? "/finance-supply-chain-management/matchningstest" : "/crm/matchningstest";

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      toast({ title: "Underlaget är kopierat" });
      trackUnderlagEvent("decision_package_exported", { format: "copy" });
    } catch {
      toast({ title: "Kunde inte kopiera", variant: "destructive" });
    }
  };

  return (
    <div className="space-y-6">
      <PlanSummary embedded onEdit={openQuestions} viewArea={viewArea} />

      <Fold id="komplettera" title="Frågor om er verksamhet" hint="Frivilliga. Svaren används av verktygen på sajten, så att ni inte behöver svara igen." open={edit} noPrint>
        <UnderlagQuestionnaire questions={UNDERLAG_QUESTIONS} />
      </Fold>

      {any && <Fold id="svar" title={`Era svar och bedömningar (${answerCount})`}>
        <div className="mb-4 flex flex-wrap gap-2 print:hidden">
          <Button variant="outline" size="sm" onClick={copy}><ClipboardCopy className="mr-1 h-4 w-4" aria-hidden="true" />Kopiera som text</Button>
        </div>
        {parts.filter((p) => p.answered.length).map((p) => (
          <div key={p.key} className="mb-6">
            <h4 className="mb-2 font-semibold text-foreground">{p.title}</h4>
            <dl className="divide-y divide-border rounded-xl border border-border text-sm print:border-0">
              {p.answered.map((q) => (
                <div key={q.id} className="grid gap-1 px-4 py-3 sm:grid-cols-2 print:px-0 print:py-1">
                  <dt className="text-muted-foreground">{q.text}</dt>
                  <dd className="break-words font-medium text-foreground">{answerLabel(q, profile[q.section][q.key])}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
        {(lvl || crmApps.length > 0) && <div className="mb-6">
          <h4 className="mb-2 font-semibold text-foreground">Bedömning</h4>
          <ul className="grid gap-3 text-sm md:grid-cols-2">
            {lvl && <li className="rounded-xl border border-border border-l-4 border-l-accent p-4">
              <span className="font-medium">Finance &amp; Supply&nbsp;Chain&nbsp;Management:</span> {FSCM_LEVEL_TEXT[lvl]}.
              {lvl === "below" && <> <a href={BC_TEST_URL} className="text-primary underline" target="_blank" rel="noopener">Utvärdera Business Central på businesscentral.se</a></>}
            </li>}
            {crmApps.length > 0 && <li className="rounded-xl border border-border border-l-4 border-l-accent p-4">
              <span className="font-medium">CRM-applikationer som verkar relevanta att utvärdera vidare:</span> {crmApps.map((c) => CRM_APP_LABEL[c]).join(", ")}.
            </li>}
          </ul>
        </div>}
        <div className="mb-6">
          <h4 className="mb-2 font-semibold text-foreground">Kostnadsbild</h4>
          <p className="text-sm">{budget && BUDGET_LABEL[budget] ? <>Er egen budgetram: {BUDGET_LABEL[budget]}. </> : null}Licens- och projektkostnad bör kontrolleras med partner.</p>
        </div>
        {takeForward.length > 0 && <div className="mb-6">
          <h4 className="mb-2 font-semibold text-foreground">Frågor att ta vidare</h4>
          <ul className="list-disc space-y-1.5 pl-5 text-sm marker:text-primary">{takeForward.map((q) => <li key={q}>{q}</li>)}</ul>
        </div>}
        <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm print:hidden">
          {!lvl && !crmApps.length && <li><Link to={testUrl} className="inline-flex items-center gap-1 font-semibold text-foreground hover:text-primary">Gör ett kort bedömningstest<ArrowRight className="h-4 w-4" aria-hidden="true" /></Link></li>}
          <li><Link to={`/valjdynamics365partner/?${filtersToSearch(filters)}`} className="inline-flex items-center gap-1 font-semibold text-foreground hover:text-primary">Se partners förifyllda från era svar<ArrowRight className="h-4 w-4" aria-hidden="true" /></Link></li>
        </ul>
      </Fold>}

      {any && hasPackage && <Fold id="skicka" title="Skicka era svar till d365.se" hint="Vi bekräftar på e-post. Underlaget skickas inte vidare till någon partner utan ert godkännande." noPrint>
        <SendUnderlagForm text={text} profile={profile} />
      </Fold>}

      {showFit && (shownArea === "erp" || shownArea === "crm" || (any && shownArea === "partner")) && (
        <FitModel framed className="rounded-xl border border-border bg-card p-5 sm:p-6 print:hidden" model={shownArea as FitModelKey} heading="Vilka behov avgör ert val?" />
      )}
    </div>
  );
}
