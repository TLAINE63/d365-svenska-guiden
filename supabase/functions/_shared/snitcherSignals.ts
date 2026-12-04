// Köpresestadium för ett identifierat företag i CRM-paketets Snitcher-fil. Samma sju stadier och namn som sajten
// (Etapp 1 Del A) och samma bedömning av indikerat stadium som classify-pages (Del G.4), via scoreVisits.
// Snitcher tidsstämplar inte varje sida, så en sida får besökets starttid.
import { activityStage, scoreVisits, type ObservedActivity, type SignalContext, type SignalVisit, type StageConfidence } from "./pageSignals.ts";
import { PAGE_STAGE_NAMES, type PageStage, type PageStageRule } from "./pageStage.ts";
import { BUYER_EVENT_TOOLS } from "./buyerEvents.ts";

export interface CompanySignal {
  indicated_stage: string | null;
  indicated_stage_label: string;
  stage_confidence: StageConfidence | null;
  highest_buyer_stage: string | null;
  highest_buyer_stage_label: string;
  signals: string[];
  last_signal_at: string | null;
  signal_score: number;
  signal_score_weighted: number;
  has_contact_signal: boolean;
}

const TOOL_NAMES: [RegExp, string][] = [
  [/^kom-igang$/, "Behovsguiden"], [/-behovsanalys$/, "Behovsanalys"], [/^kravspec-/, "Kravspecifikation"],
  [/^beslutsmognad$/, "Beslutsmognadsindex"], [/^befintlig-kund$/, "Diagnos för befintlig kund"], [/^kostnad$/, "Kostnadskalkyl"],
  [/^implementationskalkylator$/, "Implementationskalkyl"], [/^verksamhetsvardering$/, "Verksamhetsvärdering"],
  [/^roi-/, "ROI-kalkyl"], [/^matchningstest-/, "Matchningstest"],
];
const toolName = (tool: string) => TOOL_NAMES.find(([re]) => re.test(tool))?.[1] ?? tool;

/** Aktiviteten i klartext, t.ex. "Behovsguiden genomförd". */
export function activityLabel(a: Pick<ObservedActivity, "tool" | "event_type">): string {
  switch (a.event_type) {
    case "tool_started": return `${toolName(a.tool)} påbörjad`;
    case "tool_completed": return `${toolName(a.tool)} genomförd`;
    case "partner_compare": return "Partnerjämförelse genomförd";
    case "shortlist_created": return "Kortlista skapad";
    case "kravspec_downloaded": return "Kravspecifikation nedladdad";
    case "plan_saved": return "Plan sparad";
    case "send_result_submitted": return `Resultat mejlat (${toolName(a.tool)})`;
    case "request_submitted": return "Partnerförfrågan skickad";
    case "second_opinion_submitted": return "Second opinion skickad";
    case "contact_submitted": return "Kontaktformulär skickat";
    case "booking_click": return "Klick på bokningslänk";
    default: return a.event_type;
  }
}

const stageLabel = (stage: string | null) => (stage ? PAGE_STAGE_NAMES[stage as PageStage] ?? "" : "");

/** Sökväg ur en adress; frågesträng och värdnamn tas bort. Tom sträng när adressen inte går att tolka. */
export function visitPath(url: string): string {
  let p = String(url || "").trim();
  try { if (/^https?:\/\//i.test(p)) p = new URL(p).pathname; } catch { return ""; }
  return p.startsWith("/") ? p.split(/[?#]/)[0] : "";
}

/** Bedömningen för ett företag. Underlaget står först bland signalerna, så att CRM ser vad stadiet bygger på. */
export function companySignal(rules: PageStageRule[], visits: SignalVisit[], ctx: SignalContext): CompanySignal {
  const r = scoreVisits(rules, visits.slice(0, 500), ctx);
  const stage = r.indicated.indicated_stage;
  const acts = [...r.observed.contact_activities, ...r.observed.completed_activities, ...r.observed.started_activities];
  const inStage = acts.filter((a) => a.event_type !== "tool_started" && activityStage(rules, { path: a.path, base: BUYER_EVENT_TOOLS[a.tool]?.base ?? a.path }) === stage);
  const days = new Set(r.observed.pages.filter((p) => p.stage === stage && p.ts).map((p) => p.ts!.slice(0, 10))).size;
  const basis = !stage ? []
    : r.indicated.stage_confidence === "hög" && inStage.length ? []
    : [days >= 2 ? `Sidvisningar i stadiet under ${days} dagar` : "Sidvisningar i stadiet under en dag"];
  const first = [...inStage, ...acts.filter((a) => !inStage.includes(a))];
  return {
    indicated_stage: stage,
    indicated_stage_label: stageLabel(stage),
    stage_confidence: r.indicated.stage_confidence,
    highest_buyer_stage: r.highest_buyer_stage,
    highest_buyer_stage_label: stageLabel(r.highest_buyer_stage),
    signals: [...new Set([...basis, ...first.map(activityLabel)])].slice(0, 12),
    last_signal_at: r.last_signal_at,
    signal_score: r.indicated.signal_score,
    signal_score_weighted: r.indicated.signal_score_weighted,
    has_contact_signal: r.indicated.has_contact_signal,
  };
}
