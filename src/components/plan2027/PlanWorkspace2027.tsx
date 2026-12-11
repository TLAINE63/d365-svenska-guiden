import { useEffect, useState, type ReactNode } from "react";
import planSymbol from "@/assets/min-plan-symbol.webp.asset.json";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Bookmark, Building2, FileText, Plus, RotateCcw, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { SYSTEM_NAMES } from "@/components/plan/PlanWorkspace";
import { nowrapBrand } from "@/lib/nowrapBrand";
import {
  ARTIFACT_KINDS, INITIATIVE_TYPES, INTENTIONS, KORTLISTA_MAX, NEED_MAX, PHASES, SATISFACTION, artifactKindLabel, isEmptyPlan, shortlistedPartners,
  type Artifact, type Initiative, type InitiativeType, type Intention, type Phase, type PlanItem, type Satisfaction, type SystemCategory, type SystemEntry,
} from "@/lib/plan2027/model";
import { planNextSteps } from "@/lib/plan2027/planNextSteps";
import PlanItemCard, { KIND_LABEL } from "./PlanItemCard";
import { PLAN_VIEWS, type PlanActions, type PlanSystemView, type PlanView, type PlanWorkspaceProps } from "./types";

const WRAP = "mx-auto w-full max-w-6xl px-5 sm:px-8";
const sel = "min-h-10 w-full max-w-full rounded-md border border-input bg-card px-2 py-1.5 text-base text-foreground sm:text-sm";
const quiet = "text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline";
const panel = "plan2027-card rounded-xl border border-border bg-card p-5 sm:p-6 print:border-0 print:p-0";
const h2 = "text-xl font-semibold text-foreground sm:text-2xl";
const eyebrow = "text-[11px] font-bold uppercase tracking-[0.18em] text-accent";
const cardGrid = "grid gap-5 sm:grid-cols-2 lg:grid-cols-3 print:block print:space-y-1";
const fieldLabel = "flex min-w-0 flex-col gap-1 text-xs text-muted-foreground";
const CATEGORY: { value: SystemCategory; label: string }[] = [{ value: "erp", label: "Affärssystem" }, { value: "crm", label: "CRM" }, { value: "other", label: "Annat system" }];
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const label = <T extends string>(list: { value: T; label: string }[], v?: T) => list.find((x) => x.value === v)?.label;

function Pick<T extends string>({ title, value, options, empty, onChange }: { title: string; value: T | undefined; options: { value: T; label: string }[]; empty: string; onChange: (v: T | undefined) => void }) {
  return (
    <label className={fieldLabel}>{title}
      <select className={sel} value={value ?? ""} onChange={(e) => onChange((e.target.value || undefined) as T | undefined)}>
        <option value="">{empty}</option>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}

/** Skapar ett initiativ. Bara namnet behövs. Utan <form>, eftersom förhandsvisningar stoppar alla formulär på sidan. */
function NewInitiative({ onCreate, cta = "Skapa initiativ" }: { onCreate: (title: string, type?: InitiativeType, need?: string) => void; cta?: string }) {
  const [title, setTitle] = useState("");
  const [type, setType] = useState<InitiativeType | undefined>();
  const [need, setNeed] = useState("");
  const create = () => { if (!title.trim()) return; onCreate(title, type, need); setTitle(""); setType(undefined); setNeed(""); };
  return (
    <div className="grid gap-3 print:hidden" data-plan-new-initiative>
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <label className={fieldLabel}>Vad vill ni utveckla?
          <input className={sel} value={title} maxLength={80} placeholder="Till exempel Modernare budget och prognos" onChange={(e) => setTitle(e.target.value)} onKeyDown={(e) => e.key === "Enter" && create()} />
        </label>
        <Pick<InitiativeType> title="Område (frivilligt)" value={type} options={INITIATIVE_TYPES} empty="Inte angivet" onChange={setType} />
      </div>
      <label className={fieldLabel}>Vilket behov vill ni lösa? (frivilligt)
        <textarea className={`${sel} min-h-20`} value={need} maxLength={NEED_MAX} rows={2} placeholder="Beskriv med egna ord vad ni vill förändra" onChange={(e) => setNeed(e.target.value)} />
      </label>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Button type="button" variant="outline" disabled={!title.trim()} onClick={create}><Plus className="h-4 w-4" aria-hidden="true" />{cta}</Button>
        <span className="text-xs text-muted-foreground">Ni kan komplettera uppgifterna senare.</span>
      </div>
    </div>
  );
}

/** Namn och behov för ett öppet initiativ. Sparas när besökaren lämnar fältet. */
function InitiativeFields({ initiative: i, actions }: { initiative: Initiative; actions: PlanActions }) {
  const [title, setTitle] = useState(i.title);
  const [need, setNeed] = useState(i.need ?? "");
  useEffect(() => { setTitle(i.title); setNeed(i.need ?? ""); }, [i.title, i.need]);
  return (
    <div className="mt-4 grid max-w-3xl gap-3 print:hidden">
      <label className={fieldLabel}>Vilket behov vill ni lösa? (frivilligt)
        <textarea className={`${sel} min-h-24`} value={need} maxLength={NEED_MAX} rows={3} placeholder="Beskriv med egna ord vad ni vill förändra" data-plan-need
          onChange={(e) => setNeed(e.target.value)} onBlur={() => need.trim() !== (i.need ?? "") && actions.updateInitiative(i.id, { need })} />
        <span>Texten stannar i er plan. Den delas bara om ni själva väljer det när ni ber om rådgivning.</span>
      </label>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className={fieldLabel}>Namn på initiativet
          <input className={sel} value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
            onBlur={() => { if (title.trim() && title.trim() !== i.title) actions.updateInitiative(i.id, { title }); else setTitle(i.title); }} />
        </label>
        <Pick<InitiativeType> title="Område (frivilligt)" value={i.type} options={INITIATIVE_TYPES} empty="Inte angivet" onChange={(v) => actions.updateInitiative(i.id, { type: v })} />
        <Pick<Phase> title="Var är ni just nu? (frivilligt)" value={i.phase} options={PHASES} empty="Inte angivet" onChange={(v) => actions.updateInitiative(i.id, { phase: v })} />
      </div>
    </div>
  );
}

function ArtifactRow({ artifact: a, initiatives, onLink, onRemove, className = "" }: { artifact: Artifact; initiatives: Initiative[]; onLink?: (ids: string[]) => void; onRemove?: () => void; className?: string }) {
  const [open, setOpen] = useState(false);
  const more = a.rows.length > 3;
  const rows = (list: Artifact["rows"]) => list.map((r, n) => <div key={n} className="flex gap-1.5"><dt className="text-muted-foreground">{r.label}:</dt><dd className="font-medium text-foreground">{nowrapBrand(r.value)}</dd></div>);
  return (
    <li className={`flex flex-wrap items-start justify-between gap-x-6 gap-y-3 p-4 print:px-0 ${className}`} data-plan-artifact={a.id}>
      <div className="min-w-0 flex-1 basis-64">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{artifactKindLabel(a.kind)}</p>
        <p className="mt-0.5 font-semibold text-foreground">{nowrapBrand(a.title)}</p>
        <p className="mt-0.5 text-xs text-muted-foreground">Sparad {a.savedAt}{a.origin === "legacy" ? ", från tidigare version av Min plan" : ""}</p>
        <dl className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm print:hidden">{rows(open ? a.rows : a.rows.slice(0, 3))}</dl>
        {/* Utskriften visar alltid alla uppgifter, även när raden är hopfälld på skärmen. */}
        <dl className="mt-2 hidden gap-x-6 gap-y-0.5 text-sm print:grid print:grid-cols-2">{rows(a.rows)}</dl>
        {more && <button type="button" className={`${quiet} mt-2`} aria-expanded={open} onClick={() => setOpen((v) => !v)}>{open ? "Visa färre uppgifter" : `Visa alla ${a.rows.length} uppgifter`}</button>}
      </div>
      <div className="flex w-full flex-wrap items-end gap-3 sm:w-auto print:hidden">
        {onLink && initiatives.length > 0 && <label className={`${fieldLabel} flex-1 sm:w-56 sm:flex-none`}>Hör till initiativ
          <select className={sel} value={a.initiativeIds[0] ?? ""} aria-label={`Initiativ för ${a.title}`} onChange={(e) => onLink(e.target.value ? [e.target.value] : [])}>
            <option value="">Inte kopplat</option>
            {initiatives.map((i) => <option key={i.id} value={i.id}>{i.title}</option>)}
          </select>
        </label>}
        {a.url && <Link to={a.url} className="inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-foreground hover:text-primary">Öppna verktyget<ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>}
        {onRemove && <button type="button" className={`${quiet} min-h-10`} onClick={onRemove} aria-label={`Ta bort ${a.title}, sparad ${a.savedAt}`}>Ta bort</button>}
      </div>
    </li>
  );
}

const ADD_ICON: Record<string, ReactNode> = { verksamhet: <Building2 className="h-5 w-5" />, initiativ: <Target className="h-5 w-5" />, sparat: <Bookmark className="h-5 w-5" />, underlag: <FileText className="h-5 w-5" /> };

const EXPLORE = [
  { to: "/affarssystem/", title: "Affärssystem (ERP)", text: "Business Central och Finance & Supply Chain Management." },
  { to: "/crm/", title: "CRM-lösningar", text: "Säljstöd, marknadsföring och kundservice." },
  { to: "/tillagg/", title: "Tilläggslösningar", text: "Katalogen över kompletterande produkter." },
  { to: "/valjdynamics365partner/", title: "Partners", text: "Sök efter produkt, bransch och storlek." },
];

export default function PlanWorkspace2027({ plan, facts, actions, adviceSlot, questionsSlot, businessSlot, businessStarted, systems, overviewSlot, partnersSlot, accountSlot, onPrint }: PlanWorkspaceProps) {
  const [params] = useSearchParams();
  const [sys, setSys] = useState<{ category: SystemCategory; name: string }>({ category: "erp", name: "" });
  const [confirmClear, setConfirmClear] = useState(false);
  const [today, setToday] = useState("");
  useEffect(() => { setToday(new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Stockholm" })); }, []);
  const print = onPrint ?? (() => window.print());
  const hasFacts = Boolean(facts.industry || facts.size);
  const systemList: PlanSystemView[] = systems ?? plan.systems.map((entry) => ({ entry, name: entry.name || "System" }));
  const started = !isEmptyPlan(plan) || hasFacts || Boolean(businessStarted) || systemList.length > 0;
  const openInitiative = plan.initiatives.find((i) => i.id === params.get("initiativ"));
  const requested = PLAN_VIEWS.find((v) => v.value === params.get("vy"))?.value;
  const view: PlanView = openInitiative ? "initiativ" : requested ?? "oversikt";
  // En tom plan visar inledningen, utom när besökaren själv har öppnat en del där något går att lägga till.
  const intro = !started && view !== "verksamhet" && view !== "initiativ";
  const href = (v: PlanView, initiativeId?: string) => {
    const next = new URLSearchParams(params);
    if (v === "oversikt") next.delete("vy"); else next.set("vy", v);
    if (initiativeId) next.set("initiativ", initiativeId); else next.delete("initiativ");
    const q = next.toString();
    return { search: q ? `?${q}` : "" };
  };

  const legacyItems = plan.items.filter((i) => i.origin === "legacy");
  const legacyArtifacts = plan.artifacts.filter((a) => a.origin === "legacy");
  const items = plan.items.filter((i) => i.origin !== "legacy");
  const artifacts = plan.artifacts.filter((a) => a.origin !== "legacy");
  const unsorted = items.filter((i) => !i.initiativeId);
  const shortlistFull = shortlistedPartners(plan).length >= KORTLISTA_MAX;
  const savedPartners = [...new Map(plan.items.filter((i) => i.kind === "partner").map((p) => [p.ref, p.label])).entries()];
  const card = (item: PlanItem, compact?: boolean, className?: string) => <PlanItemCard key={item.id} item={item} initiatives={plan.initiatives} actions={actions} shortlistFull={shortlistFull} compact={compact} className={className} />;
  const uniqueOptions = new Set(plan.items.map((i) => `${i.kind}:${i.ref}`)).size;

  // En ingång syns först när den har innehåll, så att den som sparat en enda sak inte möter tomma avsnitt.
  // Översikten ger alltid en väg in till de delar som ännu är tomma, och en öppnad del visar sin flik.
  const visible: Record<PlanView, boolean> = {
    oversikt: true,
    verksamhet: hasFacts || Boolean(businessStarted) || systemList.length > 0,
    initiativ: plan.initiatives.length > 0,
    sparat: plan.items.length > 0,
    underlag: plan.artifacts.length > 0,
  };
  const tabs = PLAN_VIEWS.filter((v) => visible[v.value] || v.value === view);
  const counts = [
    plan.initiatives.length > 0 && { n: plan.initiatives.length, text: "initiativ", to: href("initiativ") },
    uniqueOptions > 0 && { n: uniqueOptions, text: uniqueOptions === 1 ? "sparat alternativ" : "sparade alternativ", to: href("sparat") },
    plan.artifacts.length > 0 && { n: plan.artifacts.length, text: "underlag", to: href("underlag") },
  ].filter(Boolean) as { n: number; text: string; to: { search: string } }[];

  const systemLine = (s: SystemEntry) => [
    s.satisfaction && `Nöjdhet: ${label(SATISFACTION, s.satisfaction)?.toLowerCase()}`,
    s.intention && `Avsikt: ${label(INTENTIONS, s.intention)?.toLowerCase()}`,
    s.partnerSlug && `Partner: ${s.partnerSlug === "other" ? "annan leverantör" : s.partnerName ?? s.partnerSlug}`,
    s.partnerSlug && s.partnerSatisfaction && `Nöjdhet med partnern: ${label(SATISFACTION, s.partnerSatisfaction)?.toLowerCase()}`,
  ].filter(Boolean).join(" · ");
  const patchSystem = (entry: SystemEntry, patch: Partial<SystemEntry>) => { const { updatedAt: _t, ...rest } = { ...entry, ...patch }; actions.upsertSystem(rest); };

  const initiativeCard = (i: Initiative) => {
    const own = items.filter((x) => x.initiativeId === i.id);
    const products = own.filter((x) => x.kind !== "partner").length, partners = own.filter((x) => x.kind === "partner").length;
    const docs = artifacts.filter((a) => a.initiativeIds.includes(i.id)).length;
    const summary = [products && plural(products, "produktalternativ", "produktalternativ"), partners && plural(partners, "partner", "partners"), docs && plural(docs, "underlag", "underlag")].filter(Boolean).join(" · ");
    return (
      <li key={i.id}>
        <Link to={href("initiativ", i.id)} data-plan-initiative={i.id} className="group flex h-full flex-col rounded-xl border border-border bg-card p-5 transition-transform duration-300 hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          {i.type && <p className={eyebrow}>{label(INITIATIVE_TYPES, i.type)}</p>}
          <h3 className="mt-1.5 text-lg font-bold leading-snug text-foreground group-hover:text-primary">{nowrapBrand(i.title)}</h3>
          {i.phase && <p className="mt-1 text-sm text-muted-foreground">{label(PHASES, i.phase)}</p>}
          {i.need && <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{i.need}</p>}
          <p className="mt-3 text-sm text-foreground">{summary || "Inga alternativ sparade än"}</p>
          <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-semibold text-foreground">Öppna initiativet<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" /></span>
        </Link>
      </li>
    );
  };

  const legacyBox = (key: string) => (legacyItems.length > 0 || legacyArtifacts.length > 0) && (
    <section aria-labelledby={`plan-legacy-${key}`} className="rounded-xl bg-muted/70 p-5 sm:p-6 print:bg-transparent print:p-0">
      <h2 id={`plan-legacy-${key}`} className="text-lg font-semibold text-foreground">Tidigare sparat i Min plan</h2>
      <p className="mt-1 max-w-3xl text-sm text-muted-foreground">Ni har tidigare sparat följande. Behåll det som sparade alternativ eller koppla det till ett initiativ. Vi har inte tolkat det som val eller beslut.</p>
      <ul className="mt-4 divide-y divide-border rounded-xl border border-border bg-card print:border-0">
        {legacyItems.map((i) => <li key={i.id} className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm print:px-0">
          <div className="min-w-0"><p className="font-semibold text-foreground">{i.url ? <Link to={i.url} className="hover:underline">{nowrapBrand(i.label)}</Link> : nowrapBrand(i.label)}</p><p className="text-xs text-muted-foreground">Tidigare sparad: {KIND_LABEL[i.kind].toLowerCase()}</p></div>
          <div className="flex flex-wrap items-center gap-3 print:hidden">
            <Button type="button" size="sm" variant="outline" onClick={() => actions.updateItem(i.id, { origin: "explicit" })}>Behåll som sparat alternativ</Button>
            <button type="button" className={quiet} onClick={() => actions.removeItem(i.id)} aria-label={`Ta bort ${i.label}`}>Ta bort</button>
          </div>
        </li>)}
        {legacyArtifacts.map((a) => <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm print:px-0">
          <div className="min-w-0"><p className="font-semibold text-foreground">{nowrapBrand(a.title)}</p><p className="text-xs text-muted-foreground">Tidigare underlag, sparat {a.savedAt}</p></div>
          <div className="flex flex-wrap items-center gap-3 print:hidden">
            <Button type="button" size="sm" variant="outline" onClick={() => actions.linkArtifact(a.id, [])}>Behåll som underlag</Button>
            <button type="button" className={quiet} onClick={() => actions.removeArtifact(a.id)} aria-label={`Ta bort ${a.title}`}>Ta bort</button>
          </div>
        </li>)}
      </ul>
    </section>
  );

  const conflicts = plan.conflicts.length > 0 && actions.dismissConflict && (
    <div role="status" className="rounded-xl border-l-4 border-primary bg-card p-4 text-sm print:hidden">
      <p className="font-semibold text-foreground">Uppgifter som skilde sig mellan era enheter</p>
      <ul className="mt-2 space-y-2">
        {plan.conflicts.map((c) => <li key={c.id} className="flex flex-wrap items-center justify-between gap-2">
          <span>{c.label}: vi behöll <strong>{c.kept}</strong>. På en annan enhet stod <strong>{c.other}</strong>. Ändra uppgiften i planen om det andra värdet är rätt.</span>
          <button type="button" className={quiet} onClick={() => actions.dismissConflict?.(c.id)}>Stämmer, dölj</button>
        </li>)}
      </ul>
    </div>
  );

  // Sammanfattningen säger att uppgifterna är besökarens egna val, inte ett påstående om vems verksamhet det gäller.
  const chosen = [
    facts.industry && { key: "bransch", title: "Vald bransch", value: facts.industry, note: "" },
    facts.size && { key: "storlek", title: "Vald storlek", value: facts.size, note: "" },
    ...systemList.map(({ entry: s, name }) => ({ key: s.id, title: `${label(CATEGORY, s.category)} som används idag`, value: name, note: systemLine(s) })),
  ].filter(Boolean) as { key: string; title: string; value: string; note: string }[];
  const businessSummary = visible.verksamhet && (
    <section aria-labelledby="plan-business-summary" className={`${panel} border-l-4 border-l-accent`} data-plan-chosen>
      <p className={eyebrow}>Era val hittills</p>
      <h2 id="plan-business-summary" className="mt-1.5 text-xl font-semibold text-foreground">Det här har du valt</h2>
      <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground print:hidden">Uppgifterna kommer från era egna val och svar på d365.se, till exempel i Behovsguiden eller en kalkyl. De används för att visa innehåll som passar. Stämmer de inte längre, eller gällde de en annan verksamhet? Ändra dem eller börja om från början.</p>
      {chosen.length > 0
        ? <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {chosen.map((c) => <div key={c.key} className="rounded-lg bg-muted/60 p-4 print:p-0">
              <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{c.title}</dt>
              <dd className="mt-1 font-semibold text-foreground">{nowrapBrand(c.value)}</dd>
              {c.note && <dd className="mt-1 text-xs text-muted-foreground">{c.note}</dd>}
            </div>)}
          </dl>
        : <p className="mt-3 text-sm text-foreground">Ni har svarat på frågor om verksamheten.</p>}
      <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3 print:hidden">
        <Button asChild variant="outline" size="sm"><Link to={href("verksamhet")}>Visa och ändra valen<ArrowRight className="h-4 w-4" aria-hidden="true" /></Link></Button>
        <button type="button" className="inline-flex min-h-9 items-center gap-1.5 text-sm font-semibold text-foreground underline-offset-4 hover:underline" onClick={() => setConfirmClear(true)}><RotateCcw className="h-4 w-4" aria-hidden="true" />Börja om från början</button>
      </div>
    </section>
  );

  // Vägar in till de delar som ännu är tomma, så att en dold flik aldrig blir en återvändsgränd.
  const missing = [
    !visible.verksamhet && { key: "verksamhet", to: href("verksamhet"), title: "Bransch, storlek och nuvarande system", text: "Ange vilken verksamhet planen gäller och vad som används idag." },
    !visible.initiativ && items.length === 0 && { key: "initiativ", to: href("initiativ"), title: "Skapa ett initiativ", text: "Samla allt som hör till en och samma fråga." },
    !visible.sparat && { key: "sparat", to: "/tillagg/", title: "Spara produkter och partners", text: "Tryck på Spara i Min plan på en produkt- eller partnersida." },
    !visible.underlag && { key: "underlag", to: "/kom-igang/", title: "Spara ett beslutsunderlag", text: "Resultat från Behovsguiden, en kalkyl eller en kravspecifikation." },
  ].filter(Boolean) as { key: string; to: string | { search: string }; title: string; text: string }[];
  const addMore = missing.length > 0 && (
    <section aria-labelledby="ov-add" className="print:hidden" data-plan-add>
      <h2 id="ov-add" className="text-lg font-semibold text-foreground">Komplettera när ni vill</h2>
      <p className="mt-1 text-sm text-muted-foreground">Inget av detta behövs för att använda planen.</p>
      <ul className={`mt-4 grid gap-4 sm:grid-cols-2 ${missing.length === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
        {missing.map((m) => <li key={m.key}>
          <Link to={m.to} data-plan-add-link={m.key} className="plan2027-card group flex h-full flex-col rounded-xl border border-border bg-card p-5 transition-transform duration-300 hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <span className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-full bg-accent/10 text-accent" aria-hidden="true">{ADD_ICON[m.key]}</span>
            <span className="font-semibold text-foreground">{m.title}</span>
            <span className="mt-1 text-sm text-muted-foreground">{m.text}</span>
            <ArrowRight className="mt-3 h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </Link>
        </li>)}
      </ul>
    </section>
  );

  const introView = (
    <section aria-labelledby="plan-empty" data-plan-view="tom" className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-start">
      <div className={panel}>
        <h2 id="plan-empty" className={h2}>Så använder ni planen</h2>
        <p className="mt-3 max-w-xl leading-relaxed text-muted-foreground">När ni hittar en produkt, tilläggslösning eller partner som verkar intressant trycker ni på <strong className="font-semibold text-foreground">Spara i Min plan</strong>. Då samlas det här, så att ni kan fortsätta när det passar er.</p>
        <ul className="mt-4 space-y-1.5 text-sm text-foreground">
          <li>Ni behöver inget konto och inga företagsuppgifter.</li>
          <li>Att spara något kontaktar ingen.</li>
          <li>Ni bestämmer själva vad som ska finnas här och kan ta bort det när som helst.</li>
        </ul>
        <Button asChild className="mt-6"><Link to="/kom-igang/">Börja med Behovsguiden<ArrowRight className="h-4 w-4" aria-hidden="true" /></Link></Button>
        <p className="mt-5 flex flex-wrap gap-x-5 gap-y-2 border-t border-border pt-4 text-sm">
          <span className="text-muted-foreground">Eller börja här:</span>
          <Link to={href("verksamhet")} data-plan-add-link="verksamhet" className="font-semibold text-foreground underline underline-offset-4">Ange vad ni använder idag</Link>
          <Link to={href("initiativ")} data-plan-add-link="initiativ" className="font-semibold text-foreground underline underline-offset-4">Skapa ett initiativ</Link>
        </p>
      </div>
      <ul className="grid gap-3">
        {EXPLORE.map((e) => <li key={e.to}>
          <Link to={e.to} className="group flex items-center justify-between gap-4 rounded-xl border border-border bg-card p-4 transition-colors hover:border-foreground/40">
            <span><span className="block font-semibold text-foreground">{nowrapBrand(e.title)}</span><span className="block text-sm text-muted-foreground">{nowrapBrand(e.text)}</span></span>
            <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </Link>
        </li>)}
      </ul>
    </section>
  );

  const initiativeView = (i: Initiative) => {
    const own = items.filter((x) => x.initiativeId === i.id);
    const products = own.filter((x) => x.kind !== "partner"), partners = own.filter((x) => x.kind === "partner");
    const docs = artifacts.filter((a) => a.initiativeIds.includes(i.id));
    const steps = planNextSteps(i, plan.items, plan.artifacts);
    return (
      <article data-plan-view="initiativ-oppet" data-plan-open={i.id} className="space-y-8 print:space-y-4">
        <div>
          <Link to={href("initiativ")} className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground print:hidden"><ArrowLeft className="h-4 w-4" aria-hidden="true" />Alla initiativ</Link>
          <p className={`${eyebrow} mt-4`}>Initiativ</p>
          <h2 className="mt-1.5 text-2xl font-semibold text-foreground sm:text-3xl">{nowrapBrand(i.title)}</h2>
          <InitiativeFields initiative={i} actions={actions} />
          <p className="mt-2 hidden text-sm text-muted-foreground print:block">{[label(INITIATIVE_TYPES, i.type), label(PHASES, i.phase)].filter(Boolean).join(" · ")}</p>
          {i.need && <p className="mt-2 hidden max-w-3xl text-sm text-foreground print:block"><strong className="font-semibold">Behov:</strong> {i.need}</p>}
        </div>

        {products.length > 0 && <section aria-label={`Produkter i ${i.title}`}>
          <h3 className="text-lg font-semibold text-foreground">Produkter i initiativet</h3>
          <ul className={`${cardGrid} mt-4`}>{products.map((x) => card(x, true))}</ul>
        </section>}
        {partners.length > 0 && <section aria-label={`Partners i ${i.title}`}>
          <h3 className="text-lg font-semibold text-foreground">Era sparade partneralternativ</h3>
          <ul className={`${cardGrid} mt-4`}>{partners.map((x) => card(x, true))}</ul>
        </section>}
        {own.length === 0 && <p className={`${panel} text-sm text-muted-foreground print:hidden`}>Inga alternativ är kopplade till initiativet än. {plan.items.length > 0 ? <>Under <Link to={href("sparat")} className="font-semibold text-foreground underline underline-offset-4">Sparat</Link> väljer ni vilka som hör hit. </> : null}Nya alternativ sparar ni från <Link to="/tillagg/" className="font-semibold text-foreground underline underline-offset-4">produktsidorna</Link> och <Link to="/valjdynamics365partner/" className="font-semibold text-foreground underline underline-offset-4">partnersidorna</Link>.</p>}
        {docs.length > 0 && <section aria-label={`Underlag i ${i.title}`}>
          <h3 className="text-lg font-semibold text-foreground">Era beslutsunderlag</h3>
          <ul className="mt-4 divide-y divide-border rounded-xl border border-border bg-card print:border-0">{docs.map((a) => <ArtifactRow key={a.id} artifact={a} initiatives={plan.initiatives} onLink={(ids) => actions.linkArtifact(a.id, ids)} />)}</ul>
        </section>}

        {(steps.length > 0 || adviceSlot) && <section aria-label="Gå vidare" className={`${panel} print:hidden`}>
          <h3 className="text-lg font-semibold text-foreground">Gå vidare när ni är redo</h3>
          {steps.length > 0 && <>
            <p className="mt-1 text-sm text-muted-foreground">Möjliga nästa steg med verktyg som finns på d365.se. De är förslag, inte rekommendationer.</p>
            <ul className="mt-4 grid gap-3 md:grid-cols-3">
              {steps.map((s) => <li key={s.id}>
                <Link to={s.to} className="group flex h-full flex-col rounded-lg border border-border p-4 transition-colors hover:border-foreground/40">
                  <span className="font-semibold text-foreground">{nowrapBrand(s.label)}</span>
                  <span className="mt-1 text-sm text-muted-foreground">{nowrapBrand(s.description)}</span>
                  <ArrowRight className="mt-3 h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </Link>
              </li>)}
            </ul>
          </>}
          {adviceSlot && <div className={steps.length > 0 ? "mt-5 border-t border-border pt-5" : "mt-3"}>{adviceSlot(i)}</div>}
        </section>}
        <p className="print:hidden"><button type="button" className={quiet} onClick={() => actions.deleteInitiative(i.id)}>Ta bort initiativet. Det som ligger i det blir kvar som sparade alternativ.</button></p>
      </article>
    );
  };

  const businessView = (
    <div data-plan-view="verksamhet" className="space-y-6">
      <section aria-labelledby="plan-facts" className={panel}>
        <h2 id="plan-facts" className={h2}>Era val och svar</h2>
        <p className="mt-1 max-w-3xl text-sm text-muted-foreground print:hidden">Det här har ni själva valt eller svarat på d365.se, till exempel i Behovsguiden eller en kalkyl. Ändra det som inte stämmer. Allt är frivilligt och delas inte utan att ni själva väljer det.</p>
        {businessSlot
          ? <div className="mt-5">{businessSlot}</div>
          : <>
            {hasFacts
              ? <dl className="mt-4 grid gap-3 sm:grid-cols-2">
                  {facts.industry && <div className="rounded-lg bg-muted/60 p-4"><dt className="text-xs uppercase tracking-wider text-muted-foreground">Bransch</dt><dd className="mt-1 font-semibold text-foreground">{facts.industry}</dd></div>}
                  {facts.size && <div className="rounded-lg bg-muted/60 p-4"><dt className="text-xs uppercase tracking-wider text-muted-foreground">Storlek</dt><dd className="mt-1 font-semibold text-foreground">{facts.size}</dd></div>}
                </dl>
              : <p className="mt-4 text-sm text-foreground">Ni har inte angett bransch eller storlek. Det behövs inte för att använda planen.</p>}
            {questionsSlot && <div className="mt-4">{questionsSlot}</div>}
          </>}
      </section>

      <section aria-labelledby="plan-systems" className={`${panel} ${systemList.length === 0 ? "print:hidden" : ""}`}>
        <h2 id="plan-systems" className="text-lg font-semibold text-foreground">Nuvarande systemmiljö</h2>
        <p className="mt-1 max-w-3xl text-sm text-muted-foreground print:hidden">Vad ni använder idag. Nöjdhet med systemet, nöjdhet med partnern och vad ni vill göra är skilda frågor som ni kan lämna tomma.</p>
        {systemList.length > 0 && <ul className="mt-4 space-y-3 print:space-y-1">
          {systemList.map(({ entry, name, fromAnswer }) => <li key={entry.id} className="rounded-lg border border-border p-4 print:border-0 print:p-0" data-plan-system={entry.id}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-semibold text-foreground">{label(CATEGORY, entry.category)}: {nowrapBrand(name)}</h3>
              {fromAnswer
                ? <span className="text-xs text-muted-foreground print:hidden">Från era svar om verksamheten</span>
                : <button type="button" className={`${quiet} print:hidden`} onClick={() => actions.removeSystem(entry.id)} aria-label={`Ta bort ${name}`}>Ta bort</button>}
            </div>
            <p className="mt-1 hidden text-sm text-muted-foreground print:block">{systemLine(entry) || "Nöjdhet och avsikt är inte angivna."}</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 print:hidden">
              <Pick<Satisfaction> title="Nöjdhet med systemet" value={entry.satisfaction} options={SATISFACTION} empty="Inte angivet" onChange={(v) => patchSystem(entry, { satisfaction: v })} />
              <Pick<Intention> title="Vad vill ni göra?" value={entry.intention} options={INTENTIONS} empty="Inte angivet" onChange={(v) => patchSystem(entry, { intention: v })} />
              <Pick<string> title="Befintlig partner" value={entry.partnerSlug} options={[...savedPartners.map(([value, l]) => ({ value, label: l })), { value: "other", label: "Annan leverantör" }]} empty="Inte angiven"
                onChange={(v) => patchSystem(entry, { partnerSlug: v, partnerName: v && v !== "other" ? savedPartners.find(([slug]) => slug === v)?.[1] : undefined, ...(v ? {} : { partnerSatisfaction: undefined }) })} />
              {entry.partnerSlug && <Pick<Satisfaction> title="Nöjdhet med partnern" value={entry.partnerSatisfaction} options={SATISFACTION} empty="Inte angivet" onChange={(v) => patchSystem(entry, { partnerSatisfaction: v })} />}
            </div>
          </li>)}
        </ul>}
        <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_auto] sm:items-end print:hidden" data-plan-new-system>
          <label className={fieldLabel}>Typ av system
            <select className={sel} value={sys.category} onChange={(e) => setSys({ ...sys, category: e.target.value as SystemCategory })}>{CATEGORY.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}</select>
          </label>
          <label className={fieldLabel}>System
            <select className={sel} value={sys.name} onChange={(e) => setSys({ ...sys, name: e.target.value })}><option value="">Välj system</option>{SYSTEM_NAMES.map((n) => <option key={n} value={n}>{n}</option>)}</select>
          </label>
          <Button type="button" variant="outline" disabled={!sys.name} onClick={() => { actions.upsertSystem({ category: sys.category, name: sys.name }); setSys({ category: sys.category, name: "" }); }}>Lägg till system</Button>
        </div>
      </section>
    </div>
  );

  const initiativesView = (
    <section data-plan-view="initiativ" aria-labelledby="plan-initiatives">
      <h2 id="plan-initiatives" className={h2}>Era initiativ</h2>
      <p className="mt-1 max-w-3xl text-sm text-muted-foreground">Har ni flera frågor på gång samtidigt? Ge varje fråga ett eget initiativ, så blandas alternativen inte ihop.</p>
      {plan.initiatives.length > 0 && <ul className={`${cardGrid} mt-5`}>{plan.initiatives.map(initiativeCard)}</ul>}
      <div className={`${panel} mt-6`}><h3 className="mb-3 font-semibold text-foreground">Nytt initiativ</h3><NewInitiative onCreate={actions.createInitiative} /></div>
    </section>
  );

  const groups: { kind: PlanItem["kind"]; title: string }[] = [{ kind: "ms_app", title: "Dynamics\u00A0365-produkter" }, { kind: "isv", title: "Tilläggsprodukter" }, { kind: "partner", title: "Partners" }];
  const savedView = (
    <div data-plan-view="sparat" className={`space-y-8 print:space-y-4 ${unsorted.length === 0 && legacyItems.length === 0 ? "print:hidden" : ""}`}>
      <div>
        <h2 className={h2}><span className="print:hidden">Sparade alternativ</span><span className="hidden print:inline">Sparade alternativ utan initiativ</span></h2>
        <p className="mt-1 max-w-3xl text-sm text-muted-foreground">Ett sparat alternativ är varken ett val eller en förfrågan. <span className="print:hidden">Kortlistan för jämförelse och förfrågan rymmer {KORTLISTA_MAX} partners, men ni kan spara fler.</span></p>
      </div>
      {legacyBox("sparat")}
      {groups.map((g) => {
        const list = items.filter((i) => i.kind === g.kind);
        // I utskrift står det som hör till ett initiativ under initiativet, inte en gång till här.
        return list.length > 0 && <section key={g.kind} aria-label={g.title} className={list.some((i) => !i.initiativeId) ? "" : "print:hidden"}>
          <h3 className="text-lg font-semibold text-foreground">{g.title} <span className="font-normal text-muted-foreground print:hidden">({list.length})</span></h3>
          <ul className={`${cardGrid} mt-4`}>{list.map((x) => card(x, false, x.initiativeId ? "print:hidden" : ""))}</ul>
          {g.kind === "partner" && partnersSlot && <div className="mt-4 print:hidden">{partnersSlot}</div>}
        </section>;
      })}
      {items.length === 0 && legacyItems.length === 0 && <p className={`${panel} text-sm text-muted-foreground`}>Inget är sparat än. Använd knappen Spara i Min plan på en <Link to="/affarssystem/" className="font-semibold text-foreground underline underline-offset-4">produkt</Link>, en <Link to="/tillagg/" className="font-semibold text-foreground underline underline-offset-4">tilläggsprodukt</Link> eller en <Link to="/valjdynamics365partner/" className="font-semibold text-foreground underline underline-offset-4">partner</Link>.</p>}
    </div>
  );

  const unlinkedDocs = artifacts.filter((a) => a.initiativeIds.length === 0);
  const docsView = (
    <section data-plan-view="underlag" aria-labelledby="plan-docs" className={`space-y-5 ${unlinkedDocs.length === 0 && legacyArtifacts.length === 0 ? "print:hidden" : ""}`}>
      <div>
        <h2 id="plan-docs" className={h2}><span className="print:hidden">Beslutsunderlag</span><span className="hidden print:inline">Beslutsunderlag utan initiativ</span></h2>
        <p className="mt-1 max-w-3xl text-sm text-muted-foreground print:hidden">Varje sparat underlag är en egen version. Ett nytt resultat ersätter aldrig ett tidigare sparat.</p>
      </div>
      {legacyBox("underlag")}
      {ARTIFACT_KINDS.map((k) => {
        const list = artifacts.filter((a) => a.kind === k.value);
        return list.length > 0 && <div key={k.value} className={list.some((a) => a.initiativeIds.length === 0) ? "" : "print:hidden"} data-plan-artifact-kind={k.value}>
          <h3 className="text-lg font-semibold text-foreground">{k.plural} <span className="font-normal text-muted-foreground print:hidden">({list.length})</span></h3>
          <ul className="mt-3 divide-y divide-border rounded-xl border border-border bg-card print:border-0">
            {list.map((a) => <ArtifactRow key={a.id} artifact={a} initiatives={plan.initiatives} className={a.initiativeIds.length ? "print:hidden" : ""} onLink={(ids) => actions.linkArtifact(a.id, ids)} onRemove={() => actions.removeArtifact(a.id)} />)}
          </ul>
        </div>;
      })}
      {artifacts.length === 0 && legacyArtifacts.length === 0 && <p className={`${panel} text-sm text-muted-foreground`}>Inga underlag är sparade än.</p>}
      <div className={`${panel} print:hidden`}>
        <h3 className="font-semibold text-foreground">Spara fler underlag</h3>
        <p className="mt-1 text-sm text-muted-foreground">I verktygen finns knappen Spara i Min plan vid resultatet. Verktygens egna PDF-rapporter laddar ni ned i respektive verktyg.</p>
        <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm">
          {[{ to: "/kom-igang/", t: "Behovsguiden" }, { to: "/kravspecifikation/", t: "Kravspecifikation" }, { to: "/kostnad/", t: "Kostnadskalkyl" }].map((l) => <li key={l.to}><Link to={l.to} className="inline-flex items-center gap-1 font-semibold text-foreground hover:text-primary">{l.t}<ArrowRight className="h-4 w-4" aria-hidden="true" /></Link></li>)}
        </ul>
      </div>
    </section>
  );

  const shown = plan.initiatives.length === 0 ? items : unsorted;
  const overviewView = (
    <div data-plan-view="oversikt" className="space-y-8">
      {legacyBox("oversikt")}
      {businessSummary}
      {plan.initiatives.length > 0 && <section aria-labelledby="ov-initiatives">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="ov-initiatives" className={h2}>Era initiativ</h2>
          <Link to={href("initiativ")} className="inline-flex items-center gap-1 text-sm font-semibold text-foreground hover:text-primary"><Plus className="h-4 w-4" aria-hidden="true" />Nytt initiativ</Link>
        </div>
        <ul className={`${cardGrid} mt-4`}>{plan.initiatives.map(initiativeCard)}</ul>
      </section>}
      {shown.length > 0 && <section aria-labelledby="ov-saved">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="ov-saved" className={h2}>{plan.initiatives.length === 0 ? (shown.length === 1 ? "Ert sparade alternativ" : "Era sparade alternativ") : "Sparat utan initiativ"}</h2>
          {items.length > Math.min(shown.length, 6) && <Link to={href("sparat")} className={quiet}>Visa allt sparat ({items.length})</Link>}
        </div>
        <ul className={`${cardGrid} mt-4`}>{shown.slice(0, 6).map((x) => card(x))}</ul>
      </section>}
      {plan.initiatives.length === 0 && items.length > 0 && <section aria-labelledby="ov-structure" className={panel}>
        <h2 id="ov-structure" className="text-lg font-semibold text-foreground">Vill ni samla alternativen kring ett behov?</h2>
        <p className="mb-4 mt-1 max-w-3xl text-sm text-muted-foreground">Det är frivilligt. Ett initiativ, till exempel Nytt CRM, håller ihop de produkter, partners och underlag som hör till samma fråga.</p>
        <NewInitiative onCreate={actions.createInitiative} />
      </section>}
      {artifacts.length > 0 && <section aria-labelledby="ov-docs">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="ov-docs" className={h2}>Senaste underlag</h2>
          {artifacts.length > 2 && <Link to={href("underlag")} className={quiet}>Visa alla underlag ({artifacts.length})</Link>}
        </div>
        <ul className="mt-4 divide-y divide-border rounded-xl border border-border bg-card">{artifacts.slice(0, 2).map((a) => <ArtifactRow key={a.id} artifact={a} initiatives={plan.initiatives} />)}</ul>
      </section>}
      {addMore}
      <details className={`${panel} print:hidden`} data-plan-howto>
        <summary className="cursor-pointer font-semibold text-foreground">Hur fungerar Min plan?</summary>
        <ul className="mt-3 max-w-3xl list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
          <li>Planen visar bara det ni själva har valt, svarat eller sparat på d365.se. Inget läggs till automatiskt.</li>
          <li>Att spara något kontaktar ingen. Ni bestämmer själva om och när någon får se ert underlag.</li>
          <li>Ni kan ändra eller ta bort varje uppgift för sig, eller tömma hela planen med Börja om från början.</li>
          <li>Planen sparas i den här webbläsaren. Kommer ni tillbaka senare finns den kvar tills ni tömmer den.</li>
        </ul>
      </details>
      {overviewSlot}
    </div>
  );

  // Alla delar finns i sidan samtidigt. Skärmen visar den valda, utskriften visar hela planen oavsett vald flik:
  // verksamhet, varje initiativ med sitt innehåll, och sist det som inte hör till något initiativ.
  const part = (key: string, active: boolean, printed: boolean, node: ReactNode) => (
    <div key={key} data-plan-part={key} className={`${active ? "" : "hidden"} ${printed ? "print:block print:mb-8" : "print:hidden"}`}>{node}</div>
  );

  return (
    <div className="plan2027" data-plan-workspace>
      <div className="plan2027-header relative overflow-hidden">
        {/* Symbolbild (väg med etapper): dämpad dekoration bakom rubrikraden på breda skärmar, aldrig i utskrift. */}
        <img src={planSymbol.url} alt="" aria-hidden="true" data-plan-symbol width={1400} height={600} decoding="async"
          className="pointer-events-none absolute inset-y-0 right-0 hidden h-full w-[46%] object-cover object-[70%_60%] mix-blend-screen opacity-60 lg:block print:hidden [mask-image:linear-gradient(to_right,transparent,black_45%)]" />
        <div className={`${WRAP} relative flex flex-wrap items-end justify-between gap-x-10 gap-y-5 py-8 sm:py-10 print:py-0 print:pb-4`}>
          <div className="min-w-0">
            <p className={`${eyebrow} print:hidden`}>Er personliga arbetsyta</p>
            <h1 className="mt-2 text-3xl font-semibold leading-tight sm:text-4xl">Min D365-plan</h1>
            <p className="mt-2 max-w-xl text-muted-foreground print:hidden">Samla era behov, alternativ och beslutsunderlag. Fortsätt när det passar er.</p>
            <p className="mt-1 hidden text-sm text-muted-foreground print:block">Utskriven från d365.se {today}. Planen innehåller det ni själva har sparat och svarat.</p>
          </div>
          <div className="flex flex-col items-start gap-5 sm:items-end print:hidden">
            {counts.length > 1 && <dl className="flex gap-6 sm:gap-8" aria-label="Planens innehåll">
              {counts.map((c) => <div key={c.text}><dd className="text-3xl font-semibold leading-none">{c.n}</dd><dt className="mt-1.5 text-xs text-muted-foreground"><Link to={c.to} className="underline-offset-4 hover:underline">{c.text}</Link></dt></div>)}
            </dl>}
            {started && <button type="button" data-plan-restart onClick={() => setConfirmClear(true)} className="inline-flex min-h-10 items-center gap-2 rounded-md border border-border px-4 text-sm font-semibold text-foreground transition-colors hover:border-foreground/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><RotateCcw className="h-4 w-4" aria-hidden="true" />Börja om från början</button>}
          </div>
        </div>
        {!intro && tabs.length > 1 && <nav aria-label="Planens delar" className={`${WRAP} relative print:hidden`}>
          <ul className="-mx-1 flex gap-1 overflow-x-auto">
            {tabs.map((t) => <li key={t.value} className="shrink-0">
              <Link to={href(t.value)} aria-current={view === t.value ? "page" : undefined} data-plan-tab={t.value}
                className={`block whitespace-nowrap border-b-[3px] px-2 py-3 text-[13px] font-semibold sm:px-3 sm:text-sm transition-colors ${view === t.value ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`}>{t.label}</Link>
            </li>)}
          </ul>
        </nav>}
      </div>

      <div className={`${WRAP} py-8 sm:py-10 print:py-0`}>
        {conflicts && <div className="mb-6">{conflicts}</div>}
        {intro ? introView : <>
          {part("oversikt", view === "oversikt", false, overviewView)}
          {part("verksamhet", view === "verksamhet", visible.verksamhet, businessView)}
          {part("initiativ", view === "initiativ" && !openInitiative, false, initiativesView)}
          {plan.initiatives.map((i) => part(`initiativ:${i.id}`, openInitiative?.id === i.id, true, initiativeView(i)))}
          {part("sparat", view === "sparat", true, savedView)}
          {part("underlag", view === "underlag", true, docsView)}
        </>}
        {started && <footer className="mt-10 flex flex-wrap items-center justify-between gap-x-8 gap-y-4 border-t border-border pt-6 text-sm print:hidden">
          <div className="max-w-xl text-muted-foreground">{accountSlot ?? <p>Planen sparas i den här webbläsaren. Vill ni fortsätta på en annan enhet kan ni <Link to="/konto/" className="font-semibold text-foreground underline underline-offset-4">skapa ett konto</Link>. Det är frivilligt.</p>}</div>
          <div className="flex flex-wrap items-center gap-4">
            <Button type="button" variant="outline" size="sm" onClick={print}>Skriv ut eller spara som PDF</Button>
          </div>
        </footer>}
      </div>
      <AlertDialog open={confirmClear} onOpenChange={setConfirmClear}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Börja om från början?</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-3 text-sm text-muted-foreground">
                <p>Då töms hela planen och ni börjar med ett tomt blad:</p>
                <ul className="list-disc space-y-1 pl-5">
                  <li>era val av bransch, storlek och nuvarande system</li>
                  <li>era svar i Behovsguiden och andra verktyg</li>
                  <li>sparade produkter, tillägg och partners</li>
                  <li>initiativ och sparade underlag</li>
                </ul>
                <p>Är ni inloggade töms även kopian på ert konto. Det går inte att ångra. Vill ni ha kvar en kopia kan ni först skriva ut planen eller spara den som PDF.</p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Avbryt, behåll planen</AlertDialogCancel>
            <AlertDialogAction data-plan-restart-confirm onClick={() => actions.clear()}>Töm planen och börja om</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
