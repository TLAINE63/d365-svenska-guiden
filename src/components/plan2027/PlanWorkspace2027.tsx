import { useState, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SYSTEM_NAMES } from "@/components/plan/PlanWorkspace";
import { nowrapBrand } from "@/lib/nowrapBrand";
import {
  INITIATIVE_TYPES, INTENTIONS, KORTLISTA_MAX, PHASES, SATISFACTION, isEmptyPlan, shortlistedPartners,
  type Artifact, type Initiative, type InitiativeType, type Intention, type Phase, type PlanItem, type Satisfaction, type SystemCategory, type SystemEntry,
} from "@/lib/plan2027/model";
import { planNextSteps } from "@/lib/plan2027/planNextSteps";
import PlanItemCard, { KIND_LABEL } from "./PlanItemCard";
import { PLAN_VIEWS, type PlanView, type PlanWorkspaceProps } from "./types";

const WRAP = "mx-auto w-full max-w-6xl px-5 sm:px-8";
const sel = "min-h-10 w-full max-w-full rounded-md border border-input bg-card px-2 py-1.5 text-base text-foreground sm:text-sm";
const quiet = "text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline";
const panel = "rounded-xl border border-border bg-card p-5 sm:p-6";
const h2 = "text-xl font-semibold text-foreground sm:text-2xl";
const eyebrow = "text-[11px] font-bold uppercase tracking-[0.18em] text-accent";
const cardGrid = "grid gap-5 sm:grid-cols-2 lg:grid-cols-3";
const CATEGORY: { value: SystemCategory; label: string }[] = [{ value: "erp", label: "Affärssystem" }, { value: "crm", label: "CRM" }, { value: "other", label: "Annat system" }];
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const label = <T extends string>(list: { value: T; label: string }[], v?: T) => list.find((x) => x.value === v)?.label;

function Pick<T extends string>({ title, value, options, empty, onChange }: { title: string; value: T | undefined; options: { value: T; label: string }[]; empty: string; onChange: (v: T | undefined) => void }) {
  return (
    <label className="flex min-w-0 flex-col gap-1 text-xs text-muted-foreground">{title}
      <select className={sel} value={value ?? ""} onChange={(e) => onChange((e.target.value || undefined) as T | undefined)}>
        <option value="">{empty}</option>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}

/** Skapar ett initiativ. Utan <form>, eftersom förhandsvisningar stoppar alla formulär på sidan. */
function NewInitiative({ onCreate, cta = "Skapa initiativ" }: { onCreate: (title: string, type?: InitiativeType) => void; cta?: string }) {
  const [title, setTitle] = useState("");
  const [type, setType] = useState<InitiativeType | undefined>();
  const create = () => { if (!title.trim()) return; onCreate(title, type); setTitle(""); setType(undefined); };
  return (
    <div className="grid gap-3 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto] sm:items-end print:hidden">
      <label className="flex min-w-0 flex-col gap-1 text-xs text-muted-foreground">Vad gäller det?
        <input className={sel} value={title} maxLength={80} placeholder="Till exempel Nytt CRM" onChange={(e) => setTitle(e.target.value)} onKeyDown={(e) => e.key === "Enter" && create()} />
      </label>
      <Pick<InitiativeType> title="Typ (frivilligt)" value={type} options={INITIATIVE_TYPES} empty="Inte angiven" onChange={setType} />
      <Button type="button" variant="outline" disabled={!title.trim()} onClick={create}><Plus className="h-4 w-4" aria-hidden="true" />{cta}</Button>
    </div>
  );
}

function ArtifactRow({ artifact: a, initiatives, onLink, onRemove }: { artifact: Artifact; initiatives: Initiative[]; onLink?: (ids: string[]) => void; onRemove?: () => void }) {
  return (
    <li className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 p-4" data-plan-artifact={a.id}>
      <div className="min-w-0 flex-1 basis-64">
        <p className="font-semibold text-foreground">{nowrapBrand(a.title)}</p>
        <p className="mt-0.5 text-xs text-muted-foreground">Sparad {a.savedAt}{a.origin === "legacy" ? ", från tidigare version av Min plan" : ""}</p>
        <dl className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm">
          {a.rows.slice(0, 3).map((r) => <div key={r.label} className="flex gap-1.5"><dt className="text-muted-foreground">{r.label}:</dt><dd className="font-medium text-foreground">{r.value}</dd></div>)}
        </dl>
      </div>
      <div className="flex w-full flex-wrap items-end gap-3 sm:w-auto print:hidden">
        {onLink && initiatives.length > 0 && <label className="flex min-w-0 flex-1 flex-col gap-1 text-xs text-muted-foreground sm:w-56 sm:flex-none">Hör till initiativ
          <select className={sel} value={a.initiativeIds[0] ?? ""} aria-label={`Initiativ för ${a.title}`} onChange={(e) => onLink(e.target.value ? [e.target.value] : [])}>
            <option value="">Inte kopplat</option>
            {initiatives.map((i) => <option key={i.id} value={i.id}>{i.title}</option>)}
          </select>
        </label>}
        {a.url && <Link to={a.url} className="inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-foreground hover:text-primary">Öppna verktyget<ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>}
        {onRemove && <button type="button" className={`${quiet} min-h-10`} onClick={onRemove} aria-label={`Ta bort ${a.title}`}>Ta bort</button>}
      </div>
    </li>
  );
}

export default function PlanWorkspace2027({ plan, facts, actions, adviceSlot, questionsSlot }: PlanWorkspaceProps) {
  const [params] = useSearchParams();
  const [sys, setSys] = useState<{ category: SystemCategory; name: string }>({ category: "erp", name: "" });
  const [confirmClear, setConfirmClear] = useState(false);
  const empty = isEmptyPlan(plan) && !facts.industry && !facts.size;
  const openInitiative = plan.initiatives.find((i) => i.id === params.get("initiativ"));
  const requested = PLAN_VIEWS.find((v) => v.value === params.get("vy"))?.value;
  const view: PlanView = openInitiative ? "initiativ" : requested ?? "oversikt";
  const href = (v: PlanView, initiativeId?: string) => {
    const next = new URLSearchParams(params);
    if (v === "oversikt") next.delete("vy"); else next.set("vy", v);
    if (initiativeId) next.set("initiativ", initiativeId); else next.delete("initiativ");
    const q = next.toString();
    return { search: q ? `?${q}` : "" };
  };

  const hasFacts = Boolean(facts.industry || facts.size);
  const legacyItems = plan.items.filter((i) => i.origin === "legacy");
  const legacyArtifacts = plan.artifacts.filter((a) => a.origin === "legacy");
  const items = plan.items.filter((i) => i.origin !== "legacy");
  const artifacts = plan.artifacts.filter((a) => a.origin !== "legacy");
  const unsorted = items.filter((i) => !i.initiativeId);
  const shortlistFull = shortlistedPartners(plan).length >= KORTLISTA_MAX;
  const savedPartners = [...new Map(plan.items.filter((i) => i.kind === "partner").map((p) => [p.ref, p.label])).entries()];
  const card = (item: PlanItem, compact?: boolean) => <PlanItemCard key={item.id} item={item} initiatives={plan.initiatives} actions={actions} shortlistFull={shortlistFull} compact={compact} />;

  // En ingång syns först när den har innehåll, så att den som sparat en enda sak inte möter tomma avsnitt.
  const visible: Record<PlanView, boolean> = {
    oversikt: true,
    verksamhet: hasFacts || plan.systems.length > 0,
    initiativ: plan.initiatives.length > 0,
    sparat: plan.items.length > 0,
    underlag: plan.artifacts.length > 0,
  };
  const tabs = PLAN_VIEWS.filter((v) => visible[v.value] || v.value === view);
  const counts = [
    plan.initiatives.length > 0 && { n: plan.initiatives.length, text: plan.initiatives.length === 1 ? "initiativ" : "initiativ", to: href("initiativ") },
    plan.items.length > 0 && { n: plan.items.length, text: plan.items.length === 1 ? "sparat alternativ" : "sparade alternativ", to: href("sparat") },
    plan.artifacts.length > 0 && { n: plan.artifacts.length, text: "underlag", to: href("underlag") },
  ].filter(Boolean) as { n: number; text: string; to: { search: string } }[];

  const systemLine = (s: SystemEntry) => [
    s.satisfaction && `Nöjdhet: ${label(SATISFACTION, s.satisfaction)?.toLowerCase()}`,
    s.intention && `Avsikt: ${label(INTENTIONS, s.intention)?.toLowerCase()}`,
    s.partnerSlug && `Partner: ${s.partnerSlug === "other" ? "annan leverantör" : s.partnerName ?? s.partnerSlug}`,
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
          <p className="mt-3 text-sm text-foreground">{summary || "Inga alternativ sparade än"}</p>
          <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-semibold text-foreground">Öppna initiativet<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" /></span>
        </Link>
      </li>
    );
  };

  const legacyBox = (legacyItems.length > 0 || legacyArtifacts.length > 0) && (
    <section aria-labelledby="plan-legacy" className="rounded-xl bg-muted/70 p-5 sm:p-6">
      <h2 id="plan-legacy" className="text-lg font-semibold text-foreground">Tidigare sparat i Min plan</h2>
      <p className="mt-1 max-w-3xl text-sm text-muted-foreground">Ni har tidigare sparat följande. Behåll det som sparade alternativ eller koppla det till ett initiativ. Vi har inte tolkat det som val eller beslut.</p>
      <ul className="mt-4 divide-y divide-border rounded-xl border border-border bg-card">
        {legacyItems.map((i) => <li key={i.id} className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
          <div className="min-w-0"><p className="font-semibold text-foreground">{i.url ? <Link to={i.url} className="hover:underline">{nowrapBrand(i.label)}</Link> : nowrapBrand(i.label)}</p><p className="text-xs text-muted-foreground">Tidigare sparad: {KIND_LABEL[i.kind].toLowerCase()}</p></div>
          <div className="flex flex-wrap items-center gap-3 print:hidden">
            <Button type="button" size="sm" variant="outline" onClick={() => actions.updateItem(i.id, { origin: "explicit" })}>Behåll som sparat alternativ</Button>
            <button type="button" className={quiet} onClick={() => actions.removeItem(i.id)} aria-label={`Ta bort ${i.label}`}>Ta bort</button>
          </div>
        </li>)}
        {legacyArtifacts.map((a) => <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
          <div className="min-w-0"><p className="font-semibold text-foreground">{nowrapBrand(a.title)}</p><p className="text-xs text-muted-foreground">Tidigare underlag, sparat {a.savedAt}</p></div>
          <div className="flex flex-wrap items-center gap-3 print:hidden">
            <Button type="button" size="sm" variant="outline" onClick={() => actions.linkArtifact(a.id, [])}>Behåll som underlag</Button>
            <button type="button" className={quiet} onClick={() => actions.removeArtifact(a.id)} aria-label={`Ta bort ${a.title}`}>Ta bort</button>
          </div>
        </li>)}
      </ul>
    </section>
  );

  const businessSummary = (hasFacts || plan.systems.length > 0) && (
    <section aria-labelledby="plan-business-summary" className={panel}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="plan-business-summary" className="text-lg font-semibold text-foreground">Er verksamhet</h2>
        <Link to={href("verksamhet")} className={quiet}>Visa och komplettera</Link>
      </div>
      {hasFacts && <p className="mt-2 text-sm text-foreground">{[facts.industry, facts.size].filter(Boolean).join(" · ")}</p>}
      {plan.systems.length > 0 && <ul className="mt-3 space-y-2">
        {plan.systems.map((s) => <li key={s.id} className="text-sm">
          <span className="font-semibold text-foreground">{nowrapBrand(s.name || "System")}</span>
          <span className="text-muted-foreground"> · {label(CATEGORY, s.category)}, används idag{systemLine(s) ? ` · ${systemLine(s)}` : ""}</span>
        </li>)}
      </ul>}
    </section>
  );

  let body: ReactNode;
  if (empty) {
    body = (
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
        </div>
        <ul className="grid gap-3">
          {[
            { to: "/affarssystem/", title: "Affärssystem (ERP)", text: "Business Central och Finance & Supply Chain Management." },
            { to: "/crm/", title: "CRM-lösningar", text: "Säljstöd, marknadsföring och kundservice." },
            { to: "/kunskapscenter/dynamics-365-tillagg/", title: "Tilläggslösningar", text: "Katalogen över kompletterande produkter." },
            { to: "/valjdynamics365partner/", title: "Partners", text: "Sök efter produkt, bransch och storlek." },
          ].map((e) => <li key={e.to}>
            <Link to={e.to} className="group flex items-center justify-between gap-4 rounded-xl border border-border bg-card p-4 transition-colors hover:border-foreground/40">
              <span><span className="block font-semibold text-foreground">{nowrapBrand(e.title)}</span><span className="block text-sm text-muted-foreground">{nowrapBrand(e.text)}</span></span>
              <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
          </li>)}
        </ul>
      </section>
    );
  } else if (openInitiative) {
    const i = openInitiative;
    const own = items.filter((x) => x.initiativeId === i.id);
    const products = own.filter((x) => x.kind !== "partner"), partners = own.filter((x) => x.kind === "partner");
    const docs = artifacts.filter((a) => a.initiativeIds.includes(i.id));
    const steps = planNextSteps(i, plan.items, plan.artifacts);
    body = (
      <article data-plan-view="initiativ-oppet" className="space-y-8">
        <div>
          <Link to={href("initiativ")} className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground print:hidden"><ArrowLeft className="h-4 w-4" aria-hidden="true" />Alla initiativ</Link>
          <p className={`${eyebrow} mt-4`}>Initiativ</p>
          <h2 className="mt-1.5 text-2xl font-semibold text-foreground sm:text-3xl">{nowrapBrand(i.title)}</h2>
          <div className="mt-4 grid max-w-2xl gap-3 sm:grid-cols-2 print:hidden">
            <Pick<InitiativeType> title="Typ av initiativ (frivilligt)" value={i.type} options={INITIATIVE_TYPES} empty="Inte angiven" onChange={(v) => actions.updateInitiative(i.id, { type: v })} />
            <Pick<Phase> title="Var är ni just nu? (frivilligt)" value={i.phase} options={PHASES} empty="Inte angivet" onChange={(v) => actions.updateInitiative(i.id, { phase: v })} />
          </div>
          <p className="mt-2 hidden text-sm text-muted-foreground print:block">{[label(INITIATIVE_TYPES, i.type), label(PHASES, i.phase)].filter(Boolean).join(" · ")}</p>
        </div>

        {products.length > 0 && <section aria-labelledby="init-products">
          <h3 id="init-products" className="text-lg font-semibold text-foreground">Produkter i initiativet</h3>
          <ul className={`${cardGrid} mt-4`}>{products.map((x) => card(x, true))}</ul>
        </section>}
        {partners.length > 0 && <section aria-labelledby="init-partners">
          <h3 id="init-partners" className="text-lg font-semibold text-foreground">Era sparade partneralternativ</h3>
          <ul className={`${cardGrid} mt-4`}>{partners.map((x) => card(x, true))}</ul>
        </section>}
        {own.length === 0 && <p className={`${panel} text-sm text-muted-foreground`}>Inga alternativ är kopplade till initiativet än. Under <Link to={href("sparat")} className="font-semibold text-foreground underline underline-offset-4">Sparat</Link> väljer ni vilka som hör hit. Nya alternativ sparar ni från produkt- och partnersidorna.</p>}
        {docs.length > 0 && <section aria-labelledby="init-docs">
          <h3 id="init-docs" className="text-lg font-semibold text-foreground">Era beslutsunderlag</h3>
          <ul className="mt-4 divide-y divide-border rounded-xl border border-border bg-card">{docs.map((a) => <ArtifactRow key={a.id} artifact={a} initiatives={plan.initiatives} onLink={(ids) => actions.linkArtifact(a.id, ids)} />)}</ul>
        </section>}

        {(steps.length > 0 || adviceSlot) && <section aria-labelledby="init-next" className={`${panel} print:hidden`}>
          <h3 id="init-next" className="text-lg font-semibold text-foreground">Gå vidare när ni är redo</h3>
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
  } else if (view === "verksamhet") {
    body = (
      <div data-plan-view="verksamhet" className="space-y-6">
        <section aria-labelledby="plan-facts" className={panel}>
          <h2 id="plan-facts" className={h2}>Min verksamhet</h2>
          <p className="mt-1 max-w-3xl text-sm text-muted-foreground">Allt här är frivilligt. Uppgifterna används för att visa relevant innehåll för er och delas inte med någon.</p>
          {hasFacts
            ? <dl className="mt-4 grid gap-3 sm:grid-cols-2">
                {facts.industry && <div className="rounded-lg bg-muted/60 p-4"><dt className="text-xs uppercase tracking-wider text-muted-foreground">Bransch</dt><dd className="mt-1 font-semibold text-foreground">{facts.industry}</dd></div>}
                {facts.size && <div className="rounded-lg bg-muted/60 p-4"><dt className="text-xs uppercase tracking-wider text-muted-foreground">Storlek</dt><dd className="mt-1 font-semibold text-foreground">{facts.size}</dd></div>}
              </dl>
            : <p className="mt-4 text-sm text-foreground">Ni har inte angett bransch eller storlek. Det behövs inte för att använda planen.</p>}
          {questionsSlot && <div className="mt-4">{questionsSlot}</div>}
        </section>

        <section aria-labelledby="plan-systems" className={panel}>
          <h2 id="plan-systems" className="text-lg font-semibold text-foreground">Nuvarande systemmiljö</h2>
          <p className="mt-1 max-w-3xl text-sm text-muted-foreground">Vad ni använder idag. Nöjdhet med systemet, nöjdhet med partnern och vad ni vill göra är skilda frågor som ni kan lämna tomma.</p>
          {plan.systems.length > 0 && <ul className="mt-4 space-y-3">
            {plan.systems.map((entry) => <li key={entry.id} className="rounded-lg border border-border p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-semibold text-foreground">{label(CATEGORY, entry.category)}: {nowrapBrand(entry.name || "System")}</h3>
                <button type="button" className={`${quiet} print:hidden`} onClick={() => actions.removeSystem(entry.id)} aria-label={`Ta bort ${entry.name}`}>Ta bort</button>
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
          <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_auto] sm:items-end print:hidden">
            <label className="flex min-w-0 flex-col gap-1 text-xs text-muted-foreground">Typ av system
              <select className={sel} value={sys.category} onChange={(e) => setSys({ ...sys, category: e.target.value as SystemCategory })}>{CATEGORY.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}</select>
            </label>
            <label className="flex min-w-0 flex-col gap-1 text-xs text-muted-foreground">System
              <select className={sel} value={sys.name} onChange={(e) => setSys({ ...sys, name: e.target.value })}><option value="">Välj system</option>{SYSTEM_NAMES.map((n) => <option key={n} value={n}>{n}</option>)}</select>
            </label>
            <Button type="button" variant="outline" disabled={!sys.name} onClick={() => { actions.upsertSystem({ category: sys.category, name: sys.name }); setSys({ category: sys.category, name: "" }); }}>Lägg till system</Button>
          </div>
        </section>
      </div>
    );
  } else if (view === "initiativ") {
    body = (
      <section data-plan-view="initiativ" aria-labelledby="plan-initiatives">
        <h2 id="plan-initiatives" className={h2}>Era initiativ</h2>
        <p className="mt-1 max-w-3xl text-sm text-muted-foreground">Har ni flera frågor på gång samtidigt? Ge varje fråga ett eget initiativ, så blandas alternativen inte ihop.</p>
        {plan.initiatives.length > 0 && <ul className={`${cardGrid} mt-5`}>{plan.initiatives.map(initiativeCard)}</ul>}
        <div className={`${panel} mt-6`}><h3 className="mb-3 font-semibold text-foreground">Nytt initiativ</h3><NewInitiative onCreate={actions.createInitiative} /></div>
      </section>
    );
  } else if (view === "sparat") {
    const groups: { kind: PlanItem["kind"]; title: string }[] = [{ kind: "ms_app", title: "Dynamics\u00A0365-produkter" }, { kind: "isv", title: "Tilläggsprodukter" }, { kind: "partner", title: "Partners" }];
    body = (
      <div data-plan-view="sparat" className="space-y-8">
        <div>
          <h2 className={h2}>Sparade alternativ</h2>
          <p className="mt-1 max-w-3xl text-sm text-muted-foreground">Ett sparat alternativ är varken ett val eller en förfrågan. Kortlistan för jämförelse och förfrågan rymmer {KORTLISTA_MAX} partners, men ni kan spara fler.</p>
        </div>
        {legacyBox}
        {groups.map((g) => {
          const list = items.filter((i) => i.kind === g.kind);
          return list.length > 0 && <section key={g.kind} aria-label={g.title}>
            <h3 className="text-lg font-semibold text-foreground">{g.title} <span className="font-normal text-muted-foreground">({list.length})</span></h3>
            <ul className={`${cardGrid} mt-4`}>{list.map((x) => card(x))}</ul>
          </section>;
        })}
        {items.length === 0 && !legacyBox && <p className={`${panel} text-sm text-muted-foreground`}>Inget är sparat än.</p>}
      </div>
    );
  } else if (view === "underlag") {
    body = (
      <section data-plan-view="underlag" aria-labelledby="plan-docs" className="space-y-5">
        <div>
          <h2 id="plan-docs" className={h2}>Beslutsunderlag</h2>
          <p className="mt-1 max-w-3xl text-sm text-muted-foreground">Varje sparat underlag är en egen version. En ny kalkyl ersätter aldrig en tidigare sparad.</p>
        </div>
        {legacyBox}
        {artifacts.length > 0 && <ul className="divide-y divide-border rounded-xl border border-border bg-card">
          {artifacts.map((a) => <ArtifactRow key={a.id} artifact={a} initiatives={plan.initiatives} onLink={(ids) => actions.linkArtifact(a.id, ids)} onRemove={() => actions.removeArtifact(a.id)} />)}
        </ul>}
        {artifacts.length === 0 && !legacyBox && <p className={`${panel} text-sm text-muted-foreground`}>Inga underlag är sparade än.</p>}
        <p className="max-w-3xl text-sm text-muted-foreground">Verktygens egna PDF-rapporter laddar ni ned i respektive verktyg. Vill ni ha hela planen på papper använder ni <button type="button" className="font-semibold text-foreground underline underline-offset-4" onClick={() => window.print()}>Skriv ut eller spara som PDF</button>.</p>
      </section>
    );
  } else {
    const latest = [...items].sort((a, b) => (a.addedAt < b.addedAt ? 1 : -1));
    const shown = plan.initiatives.length === 0 ? items : unsorted;
    body = (
      <div data-plan-view="oversikt" className="space-y-8">
        {legacyBox}
        {businessSummary}
        {plan.initiatives.length > 0 && <section aria-labelledby="ov-initiatives">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="ov-initiatives" className={h2}>Era initiativ</h2>
            <Link to={href("initiativ")} className="inline-flex items-center gap-1 text-sm font-semibold text-foreground hover:text-primary print:hidden"><Plus className="h-4 w-4" aria-hidden="true" />Nytt initiativ</Link>
          </div>
          <ul className={`${cardGrid} mt-4`}>{plan.initiatives.map(initiativeCard)}</ul>
        </section>}
        {shown.length > 0 && <section aria-labelledby="ov-saved">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="ov-saved" className={h2}>{plan.initiatives.length === 0 ? (shown.length === 1 ? "Ert sparade alternativ" : "Era sparade alternativ") : "Sparat utan initiativ"}</h2>
            {latest.length > shown.length && <Link to={href("sparat")} className={quiet}>Visa allt sparat ({items.length})</Link>}
          </div>
          <ul className={`${cardGrid} mt-4`}>{shown.slice(0, 6).map((x) => card(x))}</ul>
        </section>}
        {plan.initiatives.length === 0 && items.length > 0 && <section aria-labelledby="ov-structure" className={`${panel} print:hidden`}>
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
      </div>
    );
  }

  return (
    <div className="plan2027" data-plan-workspace>
      <header className="plan2027-header">
        <div className={`${WRAP} flex flex-wrap items-end justify-between gap-x-10 gap-y-5 py-8 sm:py-10`}>
          <div className="min-w-0">
            <p className={eyebrow}>Er personliga arbetsyta</p>
            <h1 className="mt-2 text-3xl font-semibold leading-tight sm:text-4xl">Min D365-plan</h1>
            <p className="mt-2 max-w-xl text-muted-foreground">Samla era behov, alternativ och beslutsunderlag. Fortsätt när det passar er.</p>
          </div>
          {counts.length > 1 && <dl className="flex gap-6 sm:gap-8" aria-label="Planens innehåll">
            {counts.map((c) => <div key={c.text}><dd className="text-3xl font-semibold leading-none">{c.n}</dd><dt className="mt-1.5 text-xs text-muted-foreground"><Link to={c.to} className="underline-offset-4 hover:underline">{c.text}</Link></dt></div>)}
          </dl>}
        </div>
        {!empty && tabs.length > 1 && <nav aria-label="Planens delar" className={`${WRAP} print:hidden`}>
          <ul className="-mx-1 flex gap-1 overflow-x-auto">
            {tabs.map((t) => <li key={t.value} className="shrink-0">
              <Link to={href(t.value)} aria-current={view === t.value ? "page" : undefined} data-plan-tab={t.value}
                className={`block whitespace-nowrap border-b-[3px] px-2 py-3 text-[13px] font-semibold sm:px-3 sm:text-sm transition-colors ${view === t.value ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`}>{t.label}</Link>
            </li>)}
          </ul>
        </nav>}
      </header>

      <div className={`${WRAP} py-8 sm:py-10`}>
        {body}
        {!empty && <footer className="mt-10 flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-t border-border pt-6 text-sm print:hidden">
          <p className="max-w-xl text-muted-foreground">Planen sparas i den här webbläsaren. Vill ni fortsätta på en annan enhet kan ni <Link to="/konto/" className="font-semibold text-foreground underline underline-offset-4">skapa ett konto</Link>. Det är frivilligt.</p>
          <div className="flex flex-wrap items-center gap-4">
            <Button type="button" variant="outline" size="sm" onClick={() => window.print()}>Skriv ut eller spara som PDF</Button>
            {confirmClear
              ? <span className="flex items-center gap-3"><span className="text-foreground">Ta bort allt i planen?</span><Button type="button" size="sm" variant="destructive" onClick={() => { actions.clear(); setConfirmClear(false); }}>Ja, rensa</Button><button type="button" className={quiet} onClick={() => setConfirmClear(false)}>Avbryt</button></span>
              : <button type="button" className={quiet} onClick={() => setConfirmClear(true)}>Rensa planen</button>}
          </div>
        </footer>}
      </div>
    </div>
  );
}
