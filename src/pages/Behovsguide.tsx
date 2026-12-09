import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, RotateCcw } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEOHead from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";
import { nowrapBrand } from "@/lib/nowrapBrand";
import { useToolResultSignal } from "@/hooks/useToolResultSignal";
import { recordBuyerEvent } from "@/lib/buyerEvents";
import { isInternalBrowser } from "@/lib/internalTraffic";
import { trackFunnelEvent } from "@/utils/trackFunnelEvent";
import { trackSystemval } from "@/lib/systemval/analytics";
import { recordTool } from "@/lib/toolContext";
import { fillPlanFromGuide } from "@/lib/d365Plan";
import { getBuyerContext, updateBuyerContext } from "@/lib/buyerContext";
import { getBuyerProfile } from "@/lib/buyerProfile";
import { useIsvSolutions } from "@/hooks/useIsvSolutions";
import { standardIndustriesFor } from "@/lib/isvIndustries";
import { solutionKindOf } from "@/lib/isvSolutionKind";
import { Choice, SelectField } from "@/components/behovsguide/fields";
import GuideResult, { type AnswerRow } from "@/components/behovsguide/GuideResult";
import {
  AI_USES, AREA_LABEL, COMPANIES, EMPLOYEES, G1, G2, GUIDE_VERSION, IN_MIND, INDUSTRIES, NEED_CARDS, PHASE, PRODUCT_LABEL, PROBLEMS, SCOPE_CRM, SCOPE_ERP,
  SYS_CRM, SYS_ERP, SYS_PROJECT, SYS_SERVICE, TIMELINE, U1, U2, USERS, VET_INTE, WHY, labelOf, labelsOf, type Answers, type NeedCard, type Opt,
} from "@/lib/behovsguide/config";
import {
  STRENGTH_LABEL, deepScreens, engineData, evaluate, firstOpenScreen, level1Done, partnerRequestUrl, priorityOptions, pruneAnswers, s2Variant, screenComplete,
  screensFor, statedData, statedIndustry, sysRows, type GuideResult as Result, type SysRow,
} from "@/lib/behovsguide/engine";
import { DEFAULT_RULES, parseGuideRules } from "@/lib/behovsguide/rules";
import { CONFIRMED_INDUSTRY_NOTE, industryFromParam, knownFromAnswers, knownFromPlan, PLAN_INDUSTRY_NOTE, SUGGESTED_INDUSTRY_NOTE } from "@/lib/behovsguide/prefill";

const STORAGE_KEY = "d365_behovsguide_v2";
/** Sätts när guiden används i den här sessionen, så att frågan om att fortsätta eller börja om bara ställs vid ett nytt besök. */
const SESSION_KEY = "d365_behovsguide_active";
type Mode = "start" | "resume" | "questions" | "result" | "deep";
interface Stored { version: string; answers: Answers; known: string[]; savedAt?: string }
const todayIso = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Stockholm" });
const markActive = () => { try { sessionStorage.setItem(SESSION_KEY, "1"); } catch { /* guiden fungerar utan lagring */ } };
const WRAP = "mx-auto w-full max-w-6xl px-5 sm:px-8";
const CARD = "plan2027-card rounded-xl border border-border bg-card p-5 sm:p-8";
const STEPS = [
  { title: "Svara på några korta frågor", text: "Sex steg om vad ni vill göra, ert nuläge och er verksamhet. Vet ni inte, väljer ni Vet inte." },
  { title: "Få en första bedömning", text: "Guiden visar vilken väg som verkar passa, varför och vilka alternativ som finns." },
  { title: "Gå vidare när ni vill", text: "Mejla resultatet till er själva, spara det i Min plan eller ändra svaren. Ni kan alltid börja om." },
];

const load = (): Stored | null => {
  try {
    const v = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "null");
    return v && v.version === GUIDE_VERSION && v.answers && typeof v.answers === "object" ? { version: v.version, answers: v.answers, known: Array.isArray(v.known) ? v.known : [], savedAt: typeof v.savedAt === "string" ? v.savedAt : undefined } : null;
  } catch { return null; }
};

const SYS_FIELD: Record<SysRow, { label: string; options: Opt[] }> = {
  sysErp: { label: "Ekonomi och affärssystem", options: SYS_ERP },
  sysCrm: { label: "CRM och sälj", options: SYS_CRM },
  sysService: { label: "Kundservice", options: SYS_SERVICE },
  sysProject: { label: "Projekt", options: SYS_PROJECT },
};

/** Huvudspåret som nyckel för mätningen: bara fasta värden, aldrig svar. */
const trackKey = (r: Result) => (r.kind === "product" || r.kind === "modernize" ? `${r.kind === "modernize" ? "modernisera_" : ""}${r.mainProducts.join("_") || "okant"}` : r.kind);

export default function Behovsguide() {
  const [answers, setAnswers] = useState<Answers>({});
  const [known, setKnown] = useState<string[]>([]);
  const [mode, setMode] = useState<Mode>("start");
  const [cursor, setCursor] = useState(0);
  const [deepCursor, setDeepCursor] = useState(0);
  const [preset, setPreset] = useState(false);
  const [loaded, setLoaded] = useState(false);
  // Dagen då svaren senast ändrades, så att den som kommer tillbaka ser hur gamla de är.
  const [savedAt, setSavedAt] = useState<string | undefined>();
  const [confirmRestart, setConfirmRestart] = useState(false);
  const fromResult = useRef(false);
  // Uppgifterna om nuläge och företag från en avbruten körning, så att de inte efterfrågas igen.
  const previous = useRef<Answers>({});
  // Bransch från sidan besökaren kom från (?bransch=). Ett förslag som inte sparas förrän besökaren bekräftar det.
  const [suggestedIndustry, setSuggestedIndustry] = useState<string | null>(null);
  // Branschen som kom ur Min plan när guiden startade, för att kunna säga varifrån uppgiften kommer.
  const [planIndustry, setPlanIndustry] = useState<string | null>(null);
  // Bekräftelsen gäller bara den här körningen; ursprung och tidpunkt sparas först i Min plan-projektet.
  const [planIndustryConfirmed, setPlanIndustryConfirmed] = useState(false);
  useEffect(() => { setSuggestedIndustry(industryFromParam(new URLSearchParams(window.location.search).get("bransch")) ?? null); }, []);

  // Reglerna är startvärden som kan ändras i admin. Går de inte att läsa gäller startvärdena.
  const { data: rules = DEFAULT_RULES } = useQuery({
    queryKey: ["behovsguide-rules"],
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data } = await supabase.from("site_settings").select("value").eq("key", "behovsguide_rules").maybeSingle();
      return parseGuideRules(data?.value ?? null);
    },
  });
  const isv = useIsvSolutions();
  const addonIndustries = useMemo(() => new Set(isv.filter((s) => solutionKindOf(s) === "bransch").flatMap((s) => standardIndustriesFor(s.industries ?? []).map((i) => i.slug))), [isv]);

  useEffect(() => {
    const stored = load();
    if (stored && Object.keys(stored.answers).length) {
      setAnswers(stored.answers); setKnown(stored.known); setSavedAt(stored.savedAt);
      let active = false;
      try { active = sessionStorage.getItem(SESSION_KEY) === "1"; } catch { /* ignore */ }
      // Vid ett nytt besök får besökaren först välja mellan att fortsätta och att börja om.
      if (!active) setMode("resume");
      else if (level1Done(stored.answers)) setMode("result");
      else { setMode("questions"); setCursor(firstOpenScreen(stored.answers)); }
    }
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (!loaded) return;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: GUIDE_VERSION, answers, known, savedAt } satisfies Stored)); } catch { /* guiden fungerar utan lagring */ }
  }, [answers, known, savedAt, loaded]);

  const screens = useMemo(() => screensFor(answers), [answers]);
  const pos = Math.min(cursor, screens.length - 1);
  const screen = screens[pos];
  const done = level1Done(answers);
  const result = useMemo(() => (done ? evaluate(answers, rules, { addonIndustries }) : null), [done, answers, rules, addonIndustries]);
  const deep = useMemo(() => (done ? deepScreens(answers, rules) : []), [done, answers, rules]);
  const showResult = done && (mode === "result" || mode === "deep");

  useToolResultSignal({ base: "/kom-igang", hasResult: showResult, object: "kom-igang", tool: "kom-igang", hasStarted: mode !== "start" && Object.keys(answers).length > 0 });

  // Varje stegbyte börjar högst upp.
  useEffect(() => { window.scrollTo({ top: 0, behavior: "auto" }); }, [mode, pos, deepCursor]);

  // Mätning (Del 6): visad skärm. Inga svar skickas, bara skärmens namn.
  const step = mode === "questions" ? screen?.step : mode === "deep" ? deep[deepCursor]?.[0]?.id.replace(/b$/, "").toUpperCase() : mode === "result" && result ? "resultat" : null;
  useEffect(() => { if (loaded && step) recordBuyerEvent("tool_step", "kom-igang", isInternalBrowser(), step); }, [step, loaded]);

  const resultKey = result && showResult ? `${trackKey(result)}|${result.strength}|${result.deepDone}` : "";
  useEffect(() => {
    if (!result || !resultKey) return;
    trackSystemval("solution_result_shown", { clarity: result.strength, primary: trackKey(result) });
    trackFunnelEvent({ event_type: "engagement", event_name: "behovsguide_result", metadata: { tool: "behovsguide", track: trackKey(result), strength: result.strength, deepened: result.deepDone } });
    // Min plan fylls med det besökaren uppgett och det guiden härlett, så att andra verktyg inte frågar igen.
    const stated = statedData(answers);
    fillPlanFromGuide({
      areaLabel: result.mainArea ? AREA_LABEL[result.mainArea] : "Behovsguiden",
      headline: result.title, strength: STRENGTH_LABEL[result.strength], existingCustomer: result.existingCustomerConfirmed, insufficient: result.kind === "unclear",
      primary: result.mainProducts[0] ? { label: PRODUCT_LABEL[result.mainProducts[0]], reason: result.why[0] ?? "" } : undefined,
      complements: [...result.complements.map((c) => ({ label: c.label, reason: c.reason })), ...result.alternatives.map((x) => ({ label: x.label, reason: "Alternativ att utvärdera" }))],
      explore: [], openQuestions: result.openQuestions, nextSteps: result.actionPlan.filter((s) => s.href).map((s) => ({ label: s.label, path: s.href! })),
      currentSystems: stated.stated_systems, companySize: [stated.stated_employees && `${stated.stated_employees} anställda`, stated.stated_users && `${stated.stated_users} användare`].filter(Boolean).join(", "),
      industry: statedIndustry(answers),
    }, labelsOf([...SCOPE_ERP, ...SCOPE_CRM, ...PROBLEMS], [...(answers.erpScope ?? []), ...(answers.crmScope ?? []), ...(answers.problems ?? []), ...(answers.u2 ?? [])].filter((x) => x !== VET_INTE)));
    const industry = statedIndustry(answers);
    // Branschen är besökarens eget svar och sparas. Guidens produktförslag är ett förslag och sparas inte som valt.
    if (industry) updateBuyerContext({ industry });
    // Underlaget som följer med när besökaren själv skickar resultatet eller begär partnerförslag (Del 5.5).
    recordTool({ tool: "behovsguide", label: "Behovsguiden, guidens bedömning", values: engineData(result) });
    recordTool({ tool: "behovsguide-svar", label: "Behovsguiden, era svar", ...(industry ? { industry } : {}), values: stated });
  }, [resultKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (id: string, value: string[]) => { markActive(); setSavedAt(todayIso()); setKnown((k) => k.filter((x) => x !== id)); setAnswers((a) => pruneAnswers({ ...a, [id]: value })); };
  const one = (id: string) => answers[id]?.[0];

  /** Kända svar från Min plan och tidigare körning, för fält som inte redan är besvarade. */
  const withKnown = (base: Answers, previous: Answers = {}): { answers: Answers; known: string[] } => {
    const profile = getBuyerProfile(), ctx = getBuyerContext();
    const fromPlan = knownFromPlan({ industry: ctx.industry || (profile.company?.industry as string | undefined), size: ctx.size, currentErp: profile.current_erp?.erp });
    const merged = { ...fromPlan, ...knownFromAnswers(previous) };
    setPlanIndustry(!knownFromAnswers(previous).industry && fromPlan.industry?.[0] ? fromPlan.industry[0] : null);
    const add = Object.fromEntries(Object.entries(merged).filter(([k]) => !base[k]));
    return { answers: { ...add, ...base }, known: Object.keys(add) };
  };
  const start = (card?: NeedCard) => {
    const base: Answers = card ? { ...(card.g1 ? { g1: [card.g1] } : {}), g2: [card.g2], ...(card.erpScope ? { erpScope: card.erpScope } : {}), ...(card.crmScope ? { crmScope: card.crmScope } : {}) } : {};
    const next = withKnown(base, previous.current);
    trackSystemval("guide_started");
    markActive(); setSavedAt(todayIso());
    setAnswers(next.answers); setKnown(next.known); setPreset(!!card?.g1);
    // Guiden börjar på första skärm som inte redan är besvarad. Kända svar visas och bekräftas på sin skärm.
    const screensNow = screensFor(next.answers);
    const open = screensNow.findIndex((s) => !screenComplete(base, s.id));
    setCursor(open === -1 ? 0 : open); setMode("questions");
  };
  // Börja om tömmer alla svar i guiden, även uppgifterna om nuläge och företag. Det som sparats i Min plan ligger kvar.
  const restart = () => {
    previous.current = {};
    markActive();
    setAnswers({}); setKnown([]); setSavedAt(undefined); setPreset(false); setCursor(0); setDeepCursor(0); setConfirmRestart(false); setMode("start");
  };
  const resume = () => {
    markActive();
    if (level1Done(answers)) setMode("result"); else { setCursor(firstOpenScreen(answers)); setMode("questions"); }
  };
  const forward = () => {
    if (!screen || !screenComplete(answers, screen.id)) return;
    setPreset(false);
    const all = screensFor(answers);
    if (fromResult.current && level1Done(answers)) { fromResult.current = false; setMode("result"); return; }
    if (pos + 1 >= all.length) { if (level1Done(answers)) setMode("result"); else setCursor(firstOpenScreen(answers)); }
    else setCursor(pos + 1);
  };
  const back = () => { if (pos === 0) setMode("start"); else setCursor(pos - 1); };

  const deepForward = () => {
    if (deepCursor + 1 < deep.length) { setDeepCursor(deepCursor + 1); return; }
    recordBuyerEvent("tool_deepened", "kom-igang", isInternalBrowser());
    trackSystemval("deep_completed");
    setMode("result");
  };

  const variant = s2Variant(answers);
  const rows = sysRows(answers);
  const sysFields = (list: SysRow[]) => (
    <div className="mt-4 grid gap-4 sm:grid-cols-2">
      {list.map((row) => (
        <SelectField key={row} id={`f-${row}`} label={SYS_FIELD[row].label} options={SYS_FIELD[row].options} value={one(row)} search={row === "sysErp"}
          known={known.includes(row)} onEditKnown={() => setKnown((k) => k.filter((x) => x !== row))} onChange={(v) => set(row, [v])} />
      ))}
    </div>
  );

  const answerRows: AnswerRow[] = useMemo(() => {
    const at = (id: string) => Math.max(0, screens.findIndex((s) => s.id === id));
    const rowsOut: (AnswerRow | null)[] = [
      { screen: 0, label: "Vad ni vill göra", value: labelOf(G1, one("g1")) },
      { screen: 0, label: "Vad det handlar om", value: labelOf(G2, one("g2")) },
      answers.inMind?.length ? { screen: 0, label: "Lösning i åtanke", value: labelsOf(IN_MIND, answers.inMind).join(", ") } : null,
      { screen: at("s2"), label: "Omfattning", value: [...labelsOf(SCOPE_ERP, answers.erpScope), ...labelsOf(SCOPE_CRM, answers.crmScope), ...labelsOf(PROBLEMS, answers.problems), ...labelsOf(AI_USES, answers.aiUses), ...labelsOf(U1, answers.u1), ...labelsOf(U2, answers.u2)].join(", ") },
      { screen: at(variant === "2E" ? "s2" : "s3"), label: "Nuläge", value: rows.map((r) => labelOf(SYS_FIELD[r].options, one(r))).filter(Boolean).join(", ") },
      one("priority") ? { screen: at("s4"), label: "Viktigast att börja med", value: one("priority") === "lika" ? "Flera är lika viktiga" : one("priority") === VET_INTE ? "Vet inte" : AREA_LABEL[one("priority") as keyof typeof AREA_LABEL] } : null,
      { screen: at("s5"), label: "Om er", value: [labelOf(INDUSTRIES, one("industry")), `${labelOf(EMPLOYEES, one("employees"))} anställda`, `${labelOf(USERS, one("users"))} användare`, labelOf(COMPANIES, one("companies"))].filter(Boolean).join(", ") },
      { screen: at("s6"), label: "Varför nu och var ni är", value: [...labelsOf(WHY, answers.why), labelOf(PHASE, one("phase")), labelOf(TIMELINE, one("timeline"))].filter(Boolean).join(", ") },
    ];
    return rowsOut.filter((r): r is AnswerRow => !!r && !!r.value);
  }, [answers, screens]); // eslint-disable-line react-hooks/exhaustive-deps

  const presetText = preset ? [labelOf(G1, one("g1")), labelOf(G2, one("g2")), ...labelsOf(SCOPE_ERP, answers.erpScope), ...labelsOf(SCOPE_CRM, answers.crmScope)].filter(Boolean).join(" · ") : "";
  const deepQs = deep[deepCursor] ?? [];
  const deepOk = deepQs.every((q) => (answers[q.id]?.length ?? 0) > 0);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SEOHead
        title="Behovsguiden: vad vill ni få hjälp med? | d365.se"
        description="Svara på några frågor om er verksamhet och ert nuläge, så får ni en första bedömning av vilken väg som passar. Ni behöver inte känna till Microsofts produkter."
        canonicalPath="/kom-igang/"
      />
      <Navbar />
      <main className="nav-offset flex-1">
        <div className="plan2027 min-h-full pb-16" data-guide-mode={mode}>
          <div className="plan2027-header">
            <div className={`${WRAP} py-8 sm:py-10`}>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-accent">{mode === "resume" ? "Behovsguiden · välkommen tillbaka" : mode === "deep" ? "Behovsguiden · fördjupning" : "Behovsguiden"}</p>
              {mode === "start" && <>
                <h1 id="guide-start-h" className="mt-2 text-3xl font-semibold leading-tight text-balance sm:text-4xl">Vad vill ni få hjälp med?</h1>
                <p className="mt-3 max-w-2xl text-lg text-muted-foreground">Svara på några frågor om er verksamhet och ert nuläge, så får ni en första bedömning av vilken väg som passar. Ni behöver inte känna till Microsofts produkter.</p>
                <Button size="lg" className="mt-6 h-auto min-h-11 whitespace-normal" onClick={() => start()}>Starta behovsguiden, cirka 3 minuter <ArrowRight className="h-4 w-4" aria-hidden /></Button>
                <p className="mt-3 text-sm text-muted-foreground">Ingen inloggning och ingen e-postadress krävs för att få resultatet.</p>
              </>}
              {mode === "resume" && <>
                <h1 id="guide-resume-h" className="mt-2 text-3xl font-semibold leading-tight text-balance sm:text-4xl">Ni har använt Behovsguiden tidigare</h1>
                <p className="mt-3 max-w-2xl text-lg text-muted-foreground">Era tidigare svar{savedAt ? ` från ${savedAt}` : ""} finns sparade i den här webbläsaren. Välj om ni vill fortsätta med dem eller börja om med tomma svar.</p>
              </>}
              {mode === "questions" && screen && <>
                <h1 id="guide-screen-h" className="mt-2 text-2xl font-semibold leading-tight text-balance sm:text-3xl">{screen.title}</h1>
                <div className="mt-5 max-w-xl">
                  <div className="flex items-center justify-between text-xs text-muted-foreground"><span>Steg {pos + 1} av {screens.length < 4 ? 6 : screens.length}</span><button type="button" className="inline-flex items-center gap-1.5 font-semibold text-foreground underline-offset-4 hover:underline" onClick={() => setConfirmRestart(true)}><RotateCcw className="h-3.5 w-3.5" aria-hidden />Börja om</button></div>
                  <Progress value={((pos + 1) / (screens.length < 4 ? 6 : screens.length)) * 100} className="mt-2 h-1.5 bg-foreground/15" aria-label="Förlopp" />
                </div>
              </>}
              {mode === "deep" && deepQs.length > 0 && <>
                <h1 id="guide-deep-h" className="mt-2 text-2xl font-semibold leading-tight text-balance sm:text-3xl">Gör rekommendationen säkrare</h1>
                <div className="mt-5 max-w-xl">
                  <div className="text-xs text-muted-foreground">Steg {deepCursor + 1} av {deep.length}</div>
                  <Progress value={((deepCursor + 1) / deep.length) * 100} className="mt-2 h-1.5 bg-foreground/15" aria-label="Förlopp" />
                </div>
              </>}
              {mode === "result" && result && <>
                <h1 id="resultat-h" className="mt-2 text-2xl font-semibold leading-tight text-balance sm:text-3xl">Er rekommenderade väg framåt</h1>
                <p className="mt-3 max-w-2xl text-muted-foreground">Bedömningen bygger på era egna svar{savedAt ? `, senast ändrade ${savedAt}` : ""}. Stämmer de inte längre kan ni ändra dem eller börja om.</p>
                <div className="mt-4 flex flex-wrap gap-3">
                  <Button asChild variant="outline" className="border-border bg-transparent text-foreground hover:bg-foreground/10 hover:text-foreground"><a href="#era-svar">Se och ändra era svar</a></Button>
                  <Button variant="outline" className="border-border bg-transparent text-foreground hover:bg-foreground/10 hover:text-foreground" onClick={() => setConfirmRestart(true)}><RotateCcw className="h-4 w-4" aria-hidden />Börja om</Button>
                </div>
              </>}
            </div>
          </div>

          <div className={`${WRAP} pt-8 sm:pt-10`}>
          {mode === "start" && (
            <section aria-labelledby="guide-start-h" className="space-y-10">
              <ol className="grid gap-4 sm:grid-cols-3">
                {STEPS.map((s, i) => (
                  <li key={s.title} className={`${CARD} sm:p-6`}>
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-accent/10 text-sm font-bold text-accent" aria-hidden>{i + 1}</span>
                    <p className="mt-3 font-semibold text-foreground">{s.title}</p>
                    <p className="mt-1 text-sm text-muted-foreground">{s.text}</p>
                  </li>
                ))}
              </ol>
              <div>
                <h2 className="text-xl font-semibold text-foreground">Eller börja med ett verksamhetsområde</h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {NEED_CARDS.map((card) => (
                    <button key={card.key} type="button" onClick={() => start(card)} className="plan2027-card flex w-full items-center justify-between gap-3 rounded-xl border border-border bg-card px-5 py-4 text-left transition-colors hover:border-primary/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                      <span className="font-medium text-foreground">{card.label}</span><ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                    </button>
                  ))}
                </div>
              </div>
            </section>
          )}

          {mode === "resume" && (
            <section aria-labelledby="guide-resume-h" data-testid="guide-resume" className="grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:items-start">
              <div className={CARD}>
                <h2 className="text-xl font-semibold text-foreground">Så här svarade ni</h2>
                {done && result
                  ? <p className="mt-2 text-sm text-muted-foreground">Guiden föreslog då: <span className="font-semibold text-foreground">{nowrapBrand(result.title)}</span>.</p>
                  : <p className="mt-2 text-sm text-muted-foreground">Ni blev inte klara förra gången. Svaren nedan är de ni hann ge.</p>}
                <dl className="mt-4 divide-y divide-border text-sm">
                  {answerRows.map((row) => (
                    <div key={row.label} className="py-2.5"><dt className="text-muted-foreground">{row.label}</dt><dd className="font-medium text-foreground">{nowrapBrand(row.value)}</dd></div>
                  ))}
                </dl>
              </div>
              <div className={`${CARD} space-y-6`}>
                <div>
                  <h2 className="text-lg font-semibold text-foreground">{done ? "Fortsätt med era tidigare svar" : "Fortsätt där ni slutade"}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">{done ? "Ni ser resultatet igen och kan ändra enskilda svar." : "Ni fortsätter på första frågan som saknar svar."}</p>
                  <Button className="mt-3 h-auto min-h-10 whitespace-normal" onClick={resume}>{done ? "Visa resultatet igen" : "Fortsätt guiden"} <ArrowRight className="h-4 w-4" aria-hidden /></Button>
                </div>
                <div className="border-t border-border pt-6">
                  <h2 className="text-lg font-semibold text-foreground">Börja om med tomma svar</h2>
                  <p className="mt-1 text-sm text-muted-foreground">Passar om svaren gavs i all hast, gällde en annan verksamhet eller om läget har ändrats. De tidigare svaren i guiden tas bort.</p>
                  <Button variant="outline" className="mt-3 h-auto min-h-10 whitespace-normal" onClick={restart}><RotateCcw className="h-4 w-4" aria-hidden />Börja om från början</Button>
                </div>
              </div>
            </section>
          )}

          {mode === "questions" && screen && (
            <section aria-labelledby="guide-screen-h" className={CARD}>
              {presetText && (
                <p className="mb-5 rounded-xl border border-accent/30 bg-accent/5 px-4 py-3 text-sm text-foreground" data-testid="guide-preset">
                  Ni har valt: <span className="font-medium">{presetText}</span>.{" "}
                  <button type="button" className="font-medium text-primary underline underline-offset-4" onClick={() => { setPreset(false); setCursor(0); }}>Ändra</button>
                </p>
              )}

              {screen.id === "s1" && <>
                <Choice id="g1" label="Vad vill ni framför allt göra?" options={G1} value={answers.g1 ?? []} onChange={(v) => set("g1", v)} />
                <Choice id="g2" label="Vad handlar det om?" options={G2} value={answers.g2 ?? []} onChange={(v) => set("g2", v)} />
                <details className="mt-6 rounded-xl border border-border bg-card px-4 py-3" open={(answers.inMind?.length ?? 0) > 0}>
                  <summary className="cursor-pointer text-sm font-medium text-foreground">Har ni redan en lösning i åtanke?</summary>
                  <div className="mt-3"><Choice id="inMind" label="Vilken?" hint="Valfritt. Svaret styr inte frågorna, men vägs in i resultatet." multi options={IN_MIND} value={answers.inMind ?? []} onChange={(v) => set("inMind", v)} /></div>
                </details>
              </>}

              {screen.id === "s2" && <>
                {(variant === "2A" || variant === "2AB") && <Choice id="erpScope" label="Vilka delar av verksamheten ska affärssystemet stödja?" multi options={SCOPE_ERP} value={answers.erpScope ?? []} onChange={(v) => set("erpScope", v)} />}
                {(variant === "2B" || variant === "2AB") && <Choice id="crmScope" label="Vilka delar av kundarbetet gäller det?" multi options={SCOPE_CRM} value={answers.crmScope ?? []} onChange={(v) => set("crmScope", v)} />}
                {variant === "2C" && <Choice id="problems" label="Markera det som stämmer" multi options={PROBLEMS} value={answers.problems ?? []} onChange={(v) => set("problems", v)} />}
                {variant === "2D" && <>
                  <Choice id="u1" label="Vad fungerar inte som ni vill med det ni har?" multi options={U1} value={answers.u1 ?? []} onChange={(v) => set("u1", v)} />
                  <Choice id="u2" label="Vilket område vill ni främst utveckla?" multi options={U2} value={answers.u2 ?? []} onChange={(v) => set("u2", v)} />
                </>}
                {variant === "2E" && <>
                  <Choice id="aiUses" label="Markera det som stämmer" multi options={AI_USES} value={answers.aiUses ?? []} onChange={(v) => set("aiUses", v)} />
                  <h2 className="mt-6 text-lg font-semibold text-foreground">I vilka system finns underlaget i dag?</h2>
                  {sysFields(["sysErp", "sysCrm"])}
                </>}
              </>}

              {screen.id === "s3" && <>
                <p className="text-sm text-muted-foreground">Välj det som ligger närmast. Vet ni inte, välj Vet inte.</p>
                {sysFields(rows)}
              </>}

              {screen.id === "s4" && (
                <Choice id="priority" label="Välj det område ni vill börja med" options={[...priorityOptions(answers).map((x) => ({ id: x, label: AREA_LABEL[x] })), { id: "lika", label: "Flera är lika viktiga", exclusive: true }, { id: VET_INTE, label: "Vet inte", exclusive: true }]} value={answers.priority ?? []} onChange={(v) => set("priority", v)} />
              )}

              {screen.id === "s5" && (
                <div className="grid gap-4 sm:grid-cols-2">
                  {([["industry", "Bransch", INDUSTRIES, true], ["employees", "Antal anställda", EMPLOYEES, false], ["users", "Ungefär hur många ska använda systemet?", USERS, false], ["companies", "Bolag och länder", COMPANIES, false]] as [string, string, Opt[], boolean][]).map(([id, label, options, search]) => (
                    <SelectField key={id} id={`f-${id}`} label={label} options={options} value={one(id)} search={search} known={known.includes(id)} onEditKnown={() => setKnown((k) => k.filter((x) => x !== id))} onChange={(v) => set(id, [v])}
                      knownNote={id === "industry" && planIndustry && planIndustry === one("industry") ? (planIndustryConfirmed ? CONFIRMED_INDUSTRY_NOTE : { ...PLAN_INDUSTRY_NOTE, onConfirm: () => setPlanIndustryConfirmed(true) }) : undefined}
                      suggestion={id === "industry" && suggestedIndustry ? { value: suggestedIndustry, ...SUGGESTED_INDUSTRY_NOTE, onConfirm: () => set("industry", [suggestedIndustry]), onDismiss: () => setSuggestedIndustry(null) } : undefined} />
                  ))}
                </div>
              )}

              {screen.id === "s6" && <>
                <Choice id="why" label="Varför tittar ni på det här nu?" multi options={WHY} value={answers.why ?? []} onChange={(v) => set("why", v)} />
                <Choice id="phase" label="Var befinner ni er?" options={PHASE} value={answers.phase ?? []} onChange={(v) => set("phase", v)} />
                {one("phase") && one("phase") !== "undersoker" && <Choice id="timeline" label="När vill ni ha något på plats?" options={TIMELINE} value={answers.timeline ?? []} onChange={(v) => set("timeline", v)} />}
              </>}

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Button variant="outline" onClick={back}><ArrowLeft className="h-4 w-4 mr-1" aria-hidden />Tillbaka</Button>
                <Button onClick={forward} disabled={!screenComplete(answers, screen.id)}>
                  {pos + 1 >= screens.length && screens.length >= 4 ? "Visa resultatet" : "Fortsätt"} <ArrowRight className="h-4 w-4" aria-hidden />
                </Button>
              </div>
              <p className="mt-3 text-xs text-muted-foreground">Svaren sparas i den här webbläsaren medan ni går vidare.</p>
            </section>
          )}

          {mode === "deep" && deepQs.length > 0 && (
            <section aria-labelledby="guide-deep-h" className={CARD}>
              {deepQs.map((q) => <Choice key={q.id} id={q.id} label={q.text} multi={q.type === "multi"} options={q.options} value={answers[q.id] ?? []} onChange={(v) => set(q.id, v)} />)}
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Button variant="outline" onClick={() => (deepCursor === 0 ? setMode("result") : setDeepCursor(deepCursor - 1))}><ArrowLeft className="h-4 w-4 mr-1" aria-hidden />Tillbaka</Button>
                <Button onClick={deepForward} disabled={!deepOk}>{deepCursor + 1 >= deep.length ? "Uppdatera resultatet" : "Fortsätt"} <ArrowRight className="h-4 w-4" aria-hidden /></Button>
              </div>
            </section>
          )}

          {mode === "result" && result && (
            <GuideResult
              result={result}
              answers={answerRows}
              partnerUrl={partnerRequestUrl(answers, result)}
              canDeepen={deep.length > 0 && !result.deepDone}
              onDeepen={() => { trackSystemval("deep_started"); setDeepCursor(0); setMode("deep"); }}
              onEdit={(i) => { fromResult.current = true; setCursor(i); setMode("questions"); }}
              onRestart={() => setConfirmRestart(true)}
              onNext={(kind) => {
                trackFunnelEvent({ event_type: "engagement", event_name: "behovsguide_next_step", metadata: { tool: "behovsguide", kind, track: trackKey(result) } });
                if (kind === "plan") trackSystemval("plan_started");
                if (kind === "partner") trackSystemval("partner_selection_started");
              }}
            />
          )}
          {/* Texten nedan gör att sidans första fråga finns i den förrenderade sidan för sökmotorer och kontroller. */}
          {mode === "start" && <p className="mt-10 text-sm text-muted-foreground">{nowrapBrand("Guiden börjar med två frågor: Vad vill ni framför allt göra? Vad handlar det om? Sedan frågar vi om omfattning, nuläge, er verksamhet och varför ni tittar på det här nu.")}</p>}
          </div>
        </div>
        <AlertDialog open={confirmRestart} onOpenChange={setConfirmRestart}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Börja om med tomma svar?</AlertDialogTitle>
              <AlertDialogDescription>Alla era svar i Behovsguiden tas bort och ni börjar på första frågan. Det ni har sparat i Min plan ligger kvar. Det går inte att ångra.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Avbryt, behåll svaren</AlertDialogCancel>
              <AlertDialogAction data-testid="guide-restart-confirm" onClick={restart}>Ta bort svaren och börja om</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </main>
      <Footer />
    </div>
  );
}
