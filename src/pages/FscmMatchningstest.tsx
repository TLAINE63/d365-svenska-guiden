import ToolResultNextStep from "@/components/tools/ToolResultNextStep";
import BookingOffer from "@/components/advisory/BookingOffer";
import { useEffect, useMemo, useState } from "react";
import { useToolResultSignal } from "@/hooks/useToolResultSignal";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, CheckCircle2, RotateCcw } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEOHead from "@/components/SEOHead";
import SuggestedPartnersCTA from "@/components/SuggestedPartnersCTA";
import SendUnderlagToPartners from "@/components/SendUnderlagToPartners";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { BLOCKS, QUESTIONS, visibleQuestions, type Answers, type Question } from "@/data/fscmMatchningstest";
import { calculateScore, topProfiles, type ProfileKey, type ScoreResult } from "@/lib/fscmScoring";
import { supabase } from "@/integrations/supabase/client";
import { getBuyerProfile, saveProfile, setAnswer, suggestScopeApps } from "@/lib/buyerProfile";
import { BC_TEST_URL, deriveCompareFilters, filtersToSearch, FSCM_LEVEL_TEXT, type FscmLevel } from "@/lib/underlag";
import { trackUnderlagEvent } from "@/utils/trackUnderlagEvent";
import { trackFunnelEvent } from "@/utils/trackFunnelEvent";
import { fscmChainLinks } from "@/lib/fscmChainLinks";

// Koppling mellan testets frågor och det anonyma underlaget (båda riktningarna).
const INDUSTRY_TO_SLUG: Record<string, string> = { tillverkning: "tillverkning", grossist: "grossist-distribution", detaljhandel: "retail-ehandel" };
const SLUG_TO_INDUSTRY: Record<string, string> = Object.fromEntries(Object.entries(INDUSTRY_TO_SLUG).map(([k, v]) => [v, k]));
const INTL_TO_COUNTRIES: Record<string, string> = { "0": "1", "1-3": "europe", "4+": "global" };
const COUNTRIES_TO_INTL: Record<string, string> = { "1": "0", nordic: "1-3", europe: "1-3", global: "4+" };
const PROD_TO_PROFILE: Record<string, string> = { no: "none", discrete: "discrete", process: "process", mixed: "discrete" };
const LEVEL_MAP: Record<ScoreResult["level"], FscmLevel> = { strong: "relevant", partial: "analysis", oversized: "below" };

function syncAnswerToProfile(qid: string, v: string) {
  const yn = v === "yes" ? "yes" : v === "no" ? "no" : "unknown";
  switch (qid) {
    case "q3_industry": if (INDUSTRY_TO_SLUG[v]) setAnswer("company", "industry", INDUSTRY_TO_SLUG[v]); break;
    case "q2_revenue": setAnswer("company", "revenue", v); break;
    case "q4_legal_entities": setAnswer("company", "legal_entities", v); break;
    case "q5_intl_entities": setAnswer("company", "countries", INTL_TO_COUNTRIES[v]); break;
    case "q9_multicurrency": setAnswer("company", "multi_currency", yn); break;
    case "q8_intercompany": setAnswer("fscm", "intercompany", yn); break;
    case "q13_warehouse": setAnswer("fscm", "wms", yn); break;
    case "q15_manufacturing": setAnswer("fscm", "production", PROD_TO_PROFILE[v] ?? "none"); break;
    case "q16_purchasing": setAnswer("fscm", "mrp", v === "mrp" ? "yes" : "no"); break;
  }
}

function answersFromProfile(): Answers {
  const p = getBuyerProfile();
  const a: Answers = {};
  const ind = p.company.industry as string | undefined;
  if (ind && SLUG_TO_INDUSTRY[ind]) a.q3_industry = SLUG_TO_INDUSTRY[ind];
  if (typeof p.company.revenue === "string") a.q2_revenue = p.company.revenue;
  if (typeof p.company.legal_entities === "string") a.q4_legal_entities = p.company.legal_entities;
  const c = p.company.countries as string | undefined;
  if (c && COUNTRIES_TO_INTL[c]) a.q5_intl_entities = COUNTRIES_TO_INTL[c];
  for (const [qid, sec, key] of [["q9_multicurrency", "company", "multi_currency"], ["q8_intercompany", "fscm", "intercompany"], ["q13_warehouse", "fscm", "wms"]] as const) {
    const v = p[sec][key];
    if (v === "yes" || v === "no") a[qid] = v;
  }
  return a;
}

const STORAGE_KEY = "fscm_matchningstest_answers_v1";
const TIME_PER_QUESTION_SEC = 22;

const PROFILE_STRONG_COPY: Record<ProfileKey, string> = {
 concern:
 "Koncernkonsolidering, flerbolagsstruktur och hantering av flera valutor och regelverk",
 supplyChain:
 "Avancerad lagerstyrning, tillverkning och spårbarhet genom hela leveranskedjan",
 project:
 "Projektförsäljning, tidrapportering, projektfakturering och resursplanering över projekt",
 commerce:
 "Omnikanal-handel med integrerad e-handel, kassa och realtidssynk mot lager och ekonomi",
};

const PROFILE_PARTNER_HINT: Record<ProfileKey, string> = {
 concern:
 "Här blir F&SCM:s globala finansmotor och konsolideringslager mest relevant. Project Operations och HR ligger nära till hands om verksamheten också är personalintensiv.",
 supplyChain:
 "F&SCM:s WMS-, MRP- och spårbarhetsfunktioner är kärnan i denna profil. Tilläggsmodulerna inom transport och kvalitet kan bli aktuella beroende på bransch.",
 project:
 "Här ligger Dynamics 365 Project Operations nära – ofta i kombination med Finance för projektredovisning. Många verksamheter klarar sig med Project Operations + Business Central om koncernen är liten.",
 commerce:
 "Dynamics 365 Commerce ger omnikanal-stöd ovanpå F&SCM. För renodlad e-handel utan komplex butiks- eller B2B-logik finns enklare integrationsalternativ.",
};

const FURTHER_READING: Record<ProfileKey, { label: string; to: string }[]> = {
 concern: [
 { label: "Business Central vs Finance & Supply Chain Management (F&O)", to: "/businesscentral/" },
 { label: "Finance & Supply Chain Management (F&O) – översikt", to: "/finance-supply-chain/" },
 ],
 supplyChain: [
 { label: "Finance & Supply Chain Management (F&O) – översikt", to: "/finance-supply-chain/" },
 { label: "Kunskapscenter: Finance & Supply Chain Management (F&O)", to: "/kunskapscenter/finance-supply-chain/" },
 ],
 project: [
 { label: "Dynamics 365 Project Operations", to: "/d365projectoperations/" },
 { label: "Business Central", to: "/businesscentral/" },
 ],
 commerce: [
 { label: "Dynamics 365 Commerce", to: "/d365commerce/" },
 { label: "Finance & Supply Chain Management (F&O) – översikt", to: "/finance-supply-chain/" },
 ],
};

const LEVEL_COPY: Record<
 ScoreResult["level"],
 { headline: string; body: string }
> = {
 strong: {
 headline: FSCM_LEVEL_TEXT.relevant,
 body:
 "Dina svar pekar på en verksamhet där Dynamics 365 Finance & Supply Chain Management och dess närliggande moduler täcker behov som mindre system har svårt att hantera samlat. Det är ett rimligt alternativ att utvärdera vidare, men kräver fortsatt analys tillsammans med partner.",
 },
 partial: {
 headline: FSCM_LEVEL_TEXT.analysis,
 body:
 "Vissa delar av er verksamhet talar för F&SCM, andra ligger närmare ett enklare system som Business Central. Det är värt att titta noggrant på vilka behov som faktiskt är dimensionerande och om de motiverar F&SCM:s högre komplexitet och kostnad.",
 },
 oversized: {
 headline: FSCM_LEVEL_TEXT.below,
 body:
 "Dina svar pekar på en verksamhet där ett enklare system, som Business Central, troligen täcker behoven väl idag. F&SCM:s styrkor inom flerbolagsstruktur och avancerad supply chain blir mest relevanta först om koncernen växer i komplexitet.",
 },
};

// ---- Wizard ----

const FscmMatchningstest = () => {
 const navigate = useNavigate();
 const [answers, setAnswers] = useState<Answers>(() => {
 if (typeof window === "undefined") return {};
 try {
 const raw = window.localStorage.getItem(STORAGE_KEY);
 const own = raw ? JSON.parse(raw) : {};
 return { ...answersFromProfile(), ...own };
 } catch {
 return {};
 }
 });
 const [index, setIndex] = useState(0);
 const [showResult, setShowResult] = useState(false);
 const [submitted, setSubmitted] = useState(false);

 useEffect(() => {
 window.scrollTo(0, 0);
 trackUnderlagEvent("test_started", { track: "fscm" });
 // Börja på första obesvarade frågan; förifyllda svar från underlaget hoppas över.
 const vis = visibleQuestions(answers);
 const first = vis.findIndex((q) => answers[q.id] === undefined);
 if (first > 0) setIndex(first);
 // eslint-disable-next-line react-hooks/exhaustive-deps
 }, []);

 useEffect(() => {
 try {
 window.localStorage.setItem(STORAGE_KEY, JSON.stringify(answers));
 } catch {
 /* noop */
 }
 }, [answers]);

 const visible = useMemo(() => visibleQuestions(answers), [answers]);
 const safeIndex = Math.min(index, Math.max(0, visible.length - 1));
 const current: Question | undefined = visible[safeIndex];
 const answeredCount = visible.filter((q) => answers[q.id] !== undefined).length;
 const allAnswered = answeredCount === visible.length;
 const remainingSec = Math.max(0, (visible.length - answeredCount) * TIME_PER_QUESTION_SEC);
 const minutesLeft = Math.max(1, Math.round(remainingSec / 60));
 const progressPct = visible.length === 0 ? 0 : Math.round((answeredCount / visible.length) * 100);

 const score: ScoreResult | null = useMemo(
 () => (showResult ? calculateScore(answers) : null),
 [answers, showResult],
 );
 useToolResultSignal({ base: "/finance-supply-chain-management/matchningstest", hasResult: showResult && !!score, object: "fscm-matchningstest", tool: "matchningstest-fscm" });

 // Persist anonymously when results are first shown.
 useEffect(() => {
 if (!showResult || submitted || !score) return;
 setSubmitted(true);
 saveProfile({ assessment: { fscm_level: LEVEL_MAP[score.level], fscm_completed_at: new Date().toISOString().slice(0, 10) } });
 suggestScopeApps(["finance", "scm"]);
 trackUnderlagEvent("test_completed", { track: "fscm", level: LEVEL_MAP[score.level] });
 void supabase.from("assessments").insert([
 {
 contact_name: "anonymous",
 contact_email: "anonymous@d365.se",
 company: "anonymous",
 consent: false,
 background: {},
 responses: answers,
 dimension_scores: score as unknown as never,
 meta: { assessment_type: "fscm_matchningstest", version: 1 },
 },
 ]);
 }, [showResult, submitted, score, answers]);

 const handlePick = (qid: string, value: string) => {
 setAnswers((prev) => ({ ...prev, [qid]: value }));
 syncAnswerToProfile(qid, value);
 // Auto-advance for single-select & yes/no
 setTimeout(() => {
 const nextVisible = visibleQuestions({ ...answers, [qid]: value });
 const idx = nextVisible.findIndex((q) => q.id === qid);
 if (idx >= 0 && idx < nextVisible.length - 1) {
 setIndex(idx + 1);
 } else if (idx === nextVisible.length - 1) {
 // last question – go to result if all answered
 const done = nextVisible.every((q) => ({ ...answers, [qid]: value })[q.id] !== undefined);
 if (done) setShowResult(true);
 }
 }, 250);
 };

 const goPrev = () => setIndex((i) => Math.max(0, i - 1));
 const goNext = () => {
 if (safeIndex < visible.length - 1) setIndex(safeIndex + 1);
 else if (allAnswered) setShowResult(true);
 };

 const restart = () => {
 setAnswers({});
 setIndex(0);
 setShowResult(false);
 setSubmitted(false);
 try {
 window.localStorage.removeItem(STORAGE_KEY);
 } catch {
 /* noop */
 }
 };

 return (
 <div className="min-h-screen flex flex-col bg-background">
 <SEOHead
        breadcrumbs={[{ name: "Hem", url: "/" }, { name: "Finance & Supply Chain Management (F&O)", url: "/finance-supply-chain/" }, { name: "Matchningstest", url: "/finance-supply-chain-management/matchningstest/" }]}
 title="Matchar F&SCM dina behov? – Matchningstest | d365.se"
 description={`Cirka tio minuter, upp till ${QUESTIONS.length} frågor. Visar om Dynamics 365 Finance & Supply Chain är värt att utvärdera vidare eller om enklare alternativ räcker.`}
 canonicalPath="/finance-supply-chain-management/matchningstest"
 keywords="Dynamics 365 Finance matchningstest, F&SCM behovsanalys, ERP-test, Business Central vs F&SCM"
 ogImage="https://d365.se/og-finance-scm.png"
 />
 <Navbar />

 <main className="flex-1">
 <section className="bg-[hsl(var(--hero-dark))] border-b border-primary/20">
 <div className="container mx-auto px-4 sm:px-6 max-w-6xl page-top pb-8 sm:pb-10">
 <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/60">
 Finance & Supply Chain Management
 </span>
 <h1 className="text-2xl sm:text-3xl md:text-[40px] font-semibold leading-tight text-white mt-3 mb-3">
 Matchar F&SCM dina behov?
 </h1>
 <p className="text-white/70 text-base sm:text-lg max-w-3xl leading-relaxed">
 Ett funktionsorienterat matchningstest – inte ett mognadsbetyg. Vi tittar på vilka konkreta
 behov du har inom koncernekonomi, supply chain, projekt och handel, och visar ärligt om
 F&SCM matchar – eller om ett enklare system räcker.
 </p>
 </div>
 </section>

 <div className="container mx-auto px-4 sm:px-6 max-w-6xl py-8 sm:py-12">
 {!showResult ? (
 <WizardView
 current={current}
 answers={answers}
 index={safeIndex}
 totalVisible={visible.length}
 totalMax={QUESTIONS.length}
 minutesLeft={minutesLeft}
 progressPct={progressPct}
 allAnswered={allAnswered}
 onPick={handlePick}
 onPrev={goPrev}
 onNext={goNext}
 onFinish={() => setShowResult(true)}
 />
 ) : score ? (
 <ResultView score={score} answers={answers} onRestart={restart} onBack={() => setShowResult(false)} />
 ) : null}
 </div>
 </main>

 {score && showResult && <div className="container mx-auto max-w-6xl px-4 mb-6"><ToolResultNextStep tool="match_fscm" product="finance-supply-chain" entry={{ label: "Matchningstest Finance & Supply Chain", industry: typeof answers.q3_industry === "string" ? answers.q3_industry : undefined, values: { Matchning: `${score.total ?? ""}` } }} /></div>}
 {score && showResult && <BookingOffer placement="matchning-fscm" className="container mx-auto max-w-6xl px-4" />}
 {score && <SuggestedPartnersCTA product="fsc" />}
 <Footer />
 </div>
 );
};

// ---- Sub-views ----

interface WizardViewProps {
 current?: Question;
 answers: Answers;
 index: number;
 totalVisible: number;
 totalMax: number;
 minutesLeft: number;
 progressPct: number;
 allAnswered: boolean;
 onPick: (qid: string, value: string) => void;
 onPrev: () => void;
 onNext: () => void;
 onFinish: () => void;
}

const WizardView = ({
 current,
 answers,
 index,
 totalVisible,
 totalMax,
 minutesLeft,
 progressPct,
 allAnswered,
 onPick,
 onPrev,
 onNext,
 onFinish,
}: WizardViewProps) => {
 if (!current) return null;
 const block = BLOCKS[current.block];
 const selected = answers[current.id];

 return (
 <div>
 <div className="mb-6">
 <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
 <span>
 Fråga {index + 1} av upp till {totalMax} · cirka {minutesLeft} min kvar
 </span>
 <span>Block {current.block} av 6</span>
 </div>
 <Progress value={progressPct} className="h-2" aria-label="Framsteg" />
 </div>

 <Card className="">
 <CardContent className="p-6 sm:p-8">
 <p className="text-xs uppercase tracking-wider text-muted-foreground mb-2">
 {block.title}
 </p>
 <h2 className="text-xl sm:text-2xl font-semibold text-foreground leading-snug mb-2">
 {current.text}
 </h2>
 {current.help && (
 <p className="text-sm text-muted-foreground mb-4">{current.help}</p>
 )}

 <div className="flex flex-col gap-2 mt-6">
 {current.options.map((opt) => {
 const isSelected = selected === opt.value;
 return (
 <button
 key={opt.value}
 type="button"
 onClick={() => onPick(current.id, opt.value)}
 className={`w-full text-left rounded-lg border px-4 py-3 transition-all flex items-center justify-between gap-3 ${
 isSelected
 ? "border-primary bg-primary/5 text-foreground"
 : "border-border bg-card hover:border-primary/40 hover:bg-secondary/40 text-foreground"
 }`}
 aria-pressed={isSelected}
 >
 <span className="text-sm sm:text-base">{opt.label}</span>
 {isSelected && <CheckCircle2 className="w-5 h-5 text-primary shrink-0" />}
 </button>
 );
 })}
 </div>
 </CardContent>
 </Card>

 <div className="flex items-center justify-between mt-6">
 <Button variant="ghost" onClick={onPrev} disabled={index === 0}>
 <ArrowLeft className="w-4 h-4 mr-1" />
 Föregående
 </Button>
 {index === totalVisible - 1 ? (
 <Button
 onClick={onFinish}
 disabled={!allAnswered}
 className="bg-[hsl(var(--cta-orange))] text-white hover:bg-[hsl(var(--cta-orange-hover))]"
 >
 Visa resultat
 <ArrowRight className="w-4 h-4 ml-1" />
 </Button>
 ) : (
 <Button onClick={onNext} disabled={selected === undefined}>
 Nästa
 <ArrowRight className="w-4 h-4 ml-1" />
 </Button>
 )}
 </div>
 </div>
 );
};

interface ResultViewProps {
 score: ScoreResult;
 onRestart: () => void;
 onBack: () => void;
}

const ResultView = ({ score, answers, onRestart, onBack }: ResultViewProps & { answers: Answers }) => {
 const level = LEVEL_COPY[score.level];
 const tops = topProfiles(score, 3);
 const strongest = tops[0]?.key;
 const reading = strongest ? FURTHER_READING[strongest] : FURTHER_READING.concern;

 const futureNote =
 score.maturity > 60
 ? "Givet dina svar om tillväxt och AI-relevans är skalbarhet och inbyggda AI-funktioner extra viktiga i utvärderingen framöver."
 : score.maturity < 40
 ? "Dina svar pekar mer på dagens behov än ett tydligt framtida AI-tryck – fokusera utvärderingen på vad du behöver lösa nu."
 : "AI och skalbarhet är värda att ha med i utvärderingen, men inget som ensamt bör styra valet.";


 return (
 <div className="space-y-8">
 <div>
 <p className="text-xs uppercase tracking-wider text-muted-foreground mb-2">
 Resultat
 </p>
 <h2 className="text-2xl sm:text-3xl font-semibold text-foreground mb-2">
 {level.headline}
 </h2>
 <p className="text-foreground/85 leading-relaxed">{level.body}</p>
 </div>

 {tops.length > 0 && (
 <Card>
 <CardContent className="p-6 sm:p-8">
 <h3 className="text-lg font-semibold text-foreground mb-3">
 Områden där F&SCM sannolikt ger störst nytta
 </h3>
 <p className="text-sm text-muted-foreground mb-4">
 Baserat på dina svar är dessa områden där F&SCM och tillhörande moduler matchar starkast:
 </p>
 <ul className="space-y-3">
 {tops.map((t) => (
 <li key={t.key} className="flex gap-3">
 <span className="mt-1 w-2 h-2 rounded bg-primary shrink-0" />
 <div>
 <p className="font-medium text-foreground">{PROFILE_STRONG_COPY[t.key]}</p>
 <p className="text-sm text-muted-foreground mt-1">{PROFILE_PARTNER_HINT[t.key]}</p>
 </div>
 </li>
 ))}
 </ul>
 <p className="text-sm text-muted-foreground mt-6 pt-4 border-t border-border">{futureNote}</p>
 </CardContent>
 </Card>
 )}

 {score.level === "oversized" && (
 <Card className="border-amber-200/60 bg-amber-50/40 dark:bg-amber-950/10">
 <CardContent className="p-6 sm:p-8">
 <h3 className="text-lg font-semibold text-foreground mb-2">
 Är Business Central ett bättre alternativ?
 </h3>
 <p className="text-foreground/85 leading-relaxed mb-4">
 Dina svar pekar på att F&SCM:s funktioner för flerbolagsstruktur, avancerad lagerstyrning och
 global compliance sannolikt är överdimensionerade för dig i dag. Business Central täcker
 ofta motsvarande behov med ett mindre omfattande projekt. Kostnad och tidplan bör kontrolleras med partner.
 </p>
 <Button asChild variant="outline">
 <a href={BC_TEST_URL} target="_blank" rel="noopener">Utvärdera Business Central på businesscentral.se</a>
 </Button>
 </CardContent>
 </Card>
 )}

 {score.level !== "oversized" && (() => { const chain = fscmChainLinks(answers, score.level, getBuyerProfile()); return (
 <Card className="border-primary/40">
 <CardContent className="p-6 sm:p-8">
 <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1">Steg 1 klart: matcha produkt</p>
 <h3 className="text-lg font-semibold text-foreground mb-4">Nästa steg i utvärderingen</h3>
 <ol className="grid gap-3 sm:grid-cols-3">
 {[
 { step: 2, title: "Uppskatta investering och licenser", desc: "TCO/ROI-kalkyl, förifylld med omsättning och komplexitet från testet.", to: chain.roi },
 { step: 3, title: "Ta fram en kravbild", desc: "Kravspecifikation, förifylld med bransch, storlek och de områden era svar pekar på.", to: chain.kravspec },
 { step: 4, title: "Välj ut passande partners", desc: "Partnerlistan förifylls med era svar.", to: chain.partners },
 ].map((s) => (
 <li key={s.step}>
 <Link
 to={s.to}
 onClick={() => trackFunnelEvent({ event_type: "journey", event_name: "fscm_chain_click", metadata: { tool: "fscm-chain", chain_step: s.step, from: "matchningstest", level: LEVEL_MAP[score.level] } })}
 className="group flex h-full flex-col rounded-lg border border-border bg-card p-4 hover:bg-secondary/50 transition-colors"
 >
 <span className="text-xs font-medium text-muted-foreground mb-1">Steg {s.step}</span>
 <span className="font-semibold text-foreground inline-flex items-center gap-1.5">{s.title} <ArrowRight className="h-4 w-4" aria-hidden /></span>
 <span className="text-sm text-muted-foreground mt-1">{s.desc}</span>
 </Link>
 </li>
 ))}
 </ol>
 </CardContent>
 </Card>
 ); })()}

 <Card>
 <CardContent className="p-6 sm:p-8">
 <h3 className="text-lg font-semibold text-foreground mb-3">Vidare läsning på d365.se</h3>
 <ul className="space-y-2">
 {reading.map((r) => (
 <li key={r.to}>
 <Link to={r.to} className="text-primary hover:underline">
 {r.label}
 </Link>
 </li>
 ))}
 <li>
 <Link to="/valjdynamics365partner/" className="text-primary hover:underline">
 Se Microsoft-partners som arbetar med Finance & Supply Chain Management (F&O)
 </Link>
 </li>
 </ul>
 </CardContent>
 </Card>

 <SendUnderlagToPartners
   sourcePage="/fscm-matchningstest"
   assessmentType="fscm_matching"
   products={["fsc"]}
   underlagSummary={`F&SCM matchningstest – ${level.headline}\n\n${level.body}\n\nStarkaste områden: ${tops.map((t) => PROFILE_STRONG_COPY[t.key]).join("; ") || "–"}`}
   resultUrl={typeof window !== "undefined" ? window.location.href : undefined}
 />


 <div className="flex flex-wrap gap-3">
 <Button asChild><Link to="/underlag/">Se ert underlag<ArrowRight className="w-4 h-4 ml-1" /></Link></Button>
 <Button asChild variant="outline"><Link to={`/valjdynamics365partner/?${filtersToSearch(deriveCompareFilters(getBuyerProfile()))}`}>Se partners förifyllda från underlaget</Link></Button>
 </div>

 <div className="flex flex-wrap gap-3 pt-2">
 <Button variant="ghost" onClick={onBack}>
 <ArrowLeft className="w-4 h-4 mr-1" />
 Tillbaka till frågorna
 </Button>
 <Button variant="outline" onClick={onRestart}>
 <RotateCcw className="w-4 h-4 mr-1" />
 Börja om
 </Button>
 </div>
 </div>
 );
};

export default FscmMatchningstest;
