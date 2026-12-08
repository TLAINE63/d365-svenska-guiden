import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import PlanContactDialog from "@/components/plan/PlanContactDialog";
import { useBuyerProfile } from "@/lib/buyerProfile";
import { UNDERLAG_QUESTIONS, answerLabel } from "@/data/underlagQuestions";
import { removePlanCalculation } from "@/lib/d365Plan";
import { nowrapBrand } from "@/lib/nowrapBrand";
import {
  ACTIVITIES, INITIATIVE_TYPES, INTENTIONS, KORTLISTA_MAX, PARTNER_RELATIONS, PHASES, PRODUCT_RELATIONS, SATISFACTION, shortlistedPartners,
  type Activity, type Artifact, type InitiativeType, type Intention, type Phase, type PlanItem, type Relation, type Satisfaction, type SystemCategory, type SystemEntry,
} from "@/lib/plan2027/model";
import {
  copyPlanItem, createPlanInitiative, deletePlanInitiative, dismissPlanConflict, linkPlanArtifact, movePlanItem, removePlanItem, removePlanSystem,
  updatePlanInitiative, updatePlanItem, upsertPlanSystem, usePlan2027,
} from "@/lib/plan2027/store";

const KIND_LABEL: Record<PlanItem["kind"], string> = { ms_app: "Dynamics 365-produkt", isv: "Tilläggsprodukt", partner: "Partner" };
const LEGACY_LABEL: Record<PlanItem["kind"], string> = { ms_app: "Tidigare sparad produkt", isv: "Tidigare sparad tilläggsprodukt", partner: "Sparad partner" };
const CATEGORY: { value: SystemCategory; label: string }[] = [{ value: "erp", label: "Affärssystem" }, { value: "crm", label: "CRM" }, { value: "other", label: "Annat system" }];
/** Fast lista i stället för fritext, så att inga namn eller andra uppgifter skrivs in av misstag. */
export const SYSTEM_NAMES = ["Business Central", "Finance & Supply Chain Management", "Dynamics 365 Sales", "Dynamics 365 Customer Service", "Dynamics 365 Field Service", "Dynamics 365 Customer Insights", "Dynamics 365 Contact Center", "Dynamics 365 Project Operations", "Dynamics NAV", "Dynamics AX", "Dynamics CRM (äldre)", "SAP", "Visma", "Fortnox", "Monitor", "Jeeves", "IFS", "Oracle NetSuite", "Salesforce", "HubSpot", "Excel", "Annat system"];
const sel = "min-h-10 max-w-full rounded-md border border-input bg-card px-2 py-1.5 text-base text-foreground sm:text-sm";
const h3 = "text-lg font-semibold text-foreground";
const linkBtn = "text-xs text-muted-foreground underline-offset-4 hover:underline";

function Pick<T extends string>({ label, value, options, empty, onChange }: { label: string; value: T | undefined; options: { value: T; label: string }[]; empty: string; onChange: (v: T | undefined) => void }) {
  return (
    <label className="flex min-w-0 flex-col gap-1 text-xs text-muted-foreground">
      {label}
      <select className={sel} value={value ?? ""} onChange={(e) => onChange((e.target.value || undefined) as T | undefined)}>
        <option value="">{empty}</option>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}

function ItemRow({ item, initiatives, kortlistaFull }: { item: PlanItem; initiatives: { id: string; title: string }[]; kortlistaFull: boolean }) {
  const relations = item.kind === "partner" ? PARTNER_RELATIONS : PRODUCT_RELATIONS;
  return (
    <li className="flex flex-wrap items-end justify-between gap-3 p-3 text-sm">
      <div className="min-w-0 flex-1 basis-48">
        <p className="font-medium text-foreground">{item.url ? <Link to={item.url} className="hover:underline">{nowrapBrand(item.label)}</Link> : nowrapBrand(item.label)}</p>
        <p className="text-xs text-muted-foreground">{KIND_LABEL[item.kind]}{item.kind === "partner" ? (item.verified ? ", verifierad partner" : ", grundprofil") : ""}</p>
        {/* Valen nedan är reglage och syns inte i utskrift, så samma uppgift skrivs ut som text. */}
        <p className="hidden text-xs font-medium text-foreground print:block">{relations.find((r) => r.value === item.relation)?.label}{item.kind === "partner" && item.shortlisted ? ", i kortlistan" : ""}</p>
      </div>
      <div className="flex flex-wrap items-end gap-3 print:hidden">
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">Vad gäller?
          <select className={sel} value={item.relation} aria-label={`Vad gäller för ${item.label}`} onChange={(e) => updatePlanItem(item.id, { relation: e.target.value as Relation })}>
            {relations.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
          </select>
        </label>
        {initiatives.length > 0 && <label className="flex flex-col gap-1 text-xs text-muted-foreground">Hör till
          <select className={sel} value={item.initiativeId ?? ""} aria-label={`Initiativ för ${item.label}`} onChange={(e) => movePlanItem(item.id, e.target.value || null)}>
            <option value="">Inget initiativ</option>
            {initiatives.map((i) => <option key={i.id} value={i.id}>{i.title}</option>)}
          </select>
        </label>}
        {item.kind === "partner" && <label className="flex min-h-10 items-center gap-2 text-xs text-muted-foreground">
          <input type="checkbox" className="h-4 w-4" checked={Boolean(item.shortlisted)} disabled={!item.shortlisted && kortlistaFull} onChange={(e) => updatePlanItem(item.id, { shortlisted: e.target.checked })} />
          I kortlistan
        </label>}
        <button type="button" className={`${linkBtn} min-h-10`} onClick={() => removePlanItem(item.id)} aria-label={`Ta bort ${item.label}`}>Ta bort</button>
      </div>
    </li>
  );
}

function ArtifactRow({ a, initiatives }: { a: Artifact; initiatives: { id: string; title: string }[] }) {
  return (
    <li className="break-inside-avoid p-3 text-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="font-medium text-foreground">{nowrapBrand(a.title)} <span className="text-xs font-normal text-muted-foreground">sparad {a.savedAt}</span></p>
        <span className="flex gap-3 print:hidden">
          {a.url && <Link to={a.url} className="text-xs text-primary hover:underline">Öppna kalkylatorn</Link>}
          <button type="button" className={linkBtn} onClick={() => removePlanCalculation(a.id)} aria-label={`Ta bort ${a.title}, sparad ${a.savedAt}`}>Ta bort</button>
        </span>
      </div>
      <dl className="mt-2 hidden gap-x-6 gap-y-1 print:grid print:grid-cols-2">
        {a.rows.map((r, i) => <div key={i} className="flex justify-between gap-3 border-b border-border/50 py-0.5"><dt className="text-muted-foreground">{r.label}</dt><dd className="text-right font-medium text-foreground">{r.value}</dd></div>)}
      </dl>
      <details className="mt-1 print:hidden">
        <summary className="cursor-pointer text-xs text-muted-foreground">Visa siffrorna</summary>
        <dl className="mt-2 grid gap-x-6 gap-y-1 sm:grid-cols-2">
          {a.rows.map((r, i) => <div key={i} className="flex justify-between gap-3 border-b border-border/50 py-0.5"><dt className="text-muted-foreground">{r.label}</dt><dd className="text-right font-medium text-foreground">{r.value}</dd></div>)}
        </dl>
      </details>
      {initiatives.length > 0 && <fieldset className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground print:hidden">
        <legend className="sr-only">Initiativ som underlaget hör till</legend>
        <span>Hör till:</span>
        {initiatives.map((i) => <label key={i.id} className="flex items-center gap-1.5">
          <input type="checkbox" className="h-4 w-4" checked={a.initiativeIds.includes(i.id)} onChange={(e) => linkPlanArtifact(a.id, e.target.checked ? [...a.initiativeIds, i.id] : a.initiativeIds.filter((x) => x !== i.id))} />
          {i.title}
        </label>)}
      </fieldset>}
    </li>
  );
}

/**
 * Min plan 2027, minsta användbara vy (Etapp 3): nuvarande systemmiljö, parallella initiativ, sparade alternativ och underlag.
 * Vyn visar och ändrar bara det besökaren själv sparat. Ingen mätning och inget skickas härifrån utan rådgivningsdialogen.
 */
export default function PlanWorkspace() {
  const plan = usePlan2027();
  const profile = useBuyerProfile();
  const [title, setTitle] = useState("");
  const [type, setType] = useState<InitiativeType | undefined>();
  const [rename, setRename] = useState<{ id: string; title: string } | null>(null);
  const [sys, setSys] = useState<{ category: SystemCategory; name: string }>({ category: "erp", name: "" });
  const [help, setHelp] = useState<string | null>(null);

  const initiatives = plan.initiatives.map((i) => ({ id: i.id, title: i.title }));
  const kortlistaFull = shortlistedPartners(plan).length >= KORTLISTA_MAX;
  const legacyItems = plan.items.filter((i) => i.origin === "legacy" && !i.initiativeId);
  const legacyArtifacts = plan.artifacts.filter((a) => a.origin === "legacy" && !a.initiativeIds.length);
  const unsorted = plan.items.filter((i) => !i.initiativeId && i.origin !== "legacy" && i.relation !== "used_today" && i.relation !== "existing");
  const inUse = plan.items.filter((i) => !i.initiativeId && (i.relation === "used_today" || i.relation === "existing"));
  const artifacts = plan.artifacts.filter((a) => !legacyArtifacts.includes(a));
  const savedPartners = [...new Map(plan.items.filter((i) => i.kind === "partner").map((p) => [p.ref, p.label])).entries()];

  // Svaren i frågebatteriet är källan för huvudsystemen. Här kompletteras de bara med frivilliga uppgifter.
  const answered = (["erp", "crm_system"] as const).flatMap((qid) => {
    const q = UNDERLAG_QUESTIONS.find((x) => x.id === qid);
    const v = q ? profile[q.section]?.[q.key] : undefined;
    if (!q || v === undefined) return [];
    const id = qid === "erp" ? "profile:erp" : "profile:crm";
    const entry: SystemEntry = plan.systems.find((x) => x.id === id) ?? { id, category: qid === "erp" ? "erp" : "crm", updatedAt: "" };
    return [{ entry, name: answerLabel(q, v), fromAnswer: true }];
  });
  const extra = plan.systems.filter((x) => !x.id.startsWith("profile:")).map((entry) => ({ entry, name: entry.name || "System", fromAnswer: false }));
  const systems = [...answered, ...extra];
  const patchSystem = (entry: SystemEntry, patch: Partial<SystemEntry>) => { const { updatedAt: _t, ...rest } = { ...entry, ...patch }; upsertPlanSystem(rest); };

  const create = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    createPlanInitiative(title, type);
    setTitle(""); setType(undefined);
  };

  return (
    <section id="sparat" aria-labelledby="plan-workspace-title" className="plan-card scroll-mt-32">
      <p className="plan-eyebrow mb-2">Er arbetsyta</p>
      <h2 id="plan-workspace-title" className="text-2xl font-semibold text-foreground sm:text-3xl">Nuläge, initiativ och sparade alternativ</h2>
      <p className="mt-2 max-w-3xl text-sm text-muted-foreground print:hidden">Allt här sparas i den här webbläsaren och är frivilligt. Att spara något kontaktar ingen och delar inga uppgifter.</p>

      {plan.conflicts.length > 0 && <div role="status" className="mt-6 rounded-xl border-l-4 border-primary bg-primary/5 p-4 text-sm">
        <p className="font-semibold">Uppgifter som skilde sig mellan era enheter</p>
        <ul className="mt-2 space-y-2">
          {plan.conflicts.map((c) => <li key={c.id} className="flex flex-wrap items-center justify-between gap-2">
            <span>{c.label}: vi behöll <strong>{c.kept}</strong>. På en annan enhet stod <strong>{c.other}</strong>. Ändra uppgiften i planen om det andra värdet är rätt.</span>
            <button type="button" className={linkBtn} onClick={() => dismissPlanConflict(c.id)}>Stämmer, dölj</button>
          </li>)}
        </ul>
      </div>}

      {(legacyItems.length > 0 || legacyArtifacts.length > 0) && <div className="mt-8 rounded-xl bg-muted/70 p-5">
        <h3 className={h3}>Tidigare sparat i Min plan</h3>
        <p className="mt-1 text-sm text-muted-foreground">Ni har tidigare sparat följande. Behåll det som sparade alternativ eller koppla det till ett initiativ. Vi har inte tolkat det som val eller beslut.</p>
        <ul className="mt-3 divide-y divide-border rounded-xl border border-border bg-card">
          {legacyItems.map((i) => <li key={i.id} className="flex flex-wrap items-center justify-between gap-3 p-3 text-sm">
            <div className="min-w-0"><p className="font-medium text-foreground">{i.url ? <Link to={i.url} className="hover:underline">{nowrapBrand(i.label)}</Link> : nowrapBrand(i.label)}</p><p className="text-xs text-muted-foreground">{LEGACY_LABEL[i.kind]}</p></div>
            <div className="flex flex-wrap items-center gap-3 print:hidden">
              {initiatives.length > 0 && <select className={sel} value="" aria-label={`Koppla ${i.label} till ett initiativ`} onChange={(e) => e.target.value && movePlanItem(i.id, e.target.value)}>
                <option value="">Koppla till ett initiativ</option>
                {initiatives.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}
              </select>}
              <Button type="button" size="sm" variant="outline" onClick={() => updatePlanItem(i.id, { origin: "explicit" })}>Behåll som sparat alternativ</Button>
              <button type="button" className={linkBtn} onClick={() => removePlanItem(i.id)} aria-label={`Ta bort ${i.label}`}>Ta bort</button>
            </div>
          </li>)}
          {legacyArtifacts.map((a) => <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 p-3 text-sm">
            <div className="min-w-0"><p className="font-medium text-foreground">{nowrapBrand(a.title)}</p><p className="text-xs text-muted-foreground">Tidigare underlag, sparat {a.savedAt}</p></div>
            <div className="flex flex-wrap items-center gap-3 print:hidden">
              {initiatives.length > 0 && <select className={sel} value="" aria-label={`Koppla ${a.title} till ett initiativ`} onChange={(e) => e.target.value && linkPlanArtifact(a.id, [e.target.value])}>
                <option value="">Koppla till ett initiativ</option>
                {initiatives.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}
              </select>}
              <Button type="button" size="sm" variant="outline" onClick={() => linkPlanArtifact(a.id, [])}>Behåll som underlag</Button>
              <button type="button" className={linkBtn} onClick={() => removePlanCalculation(a.id)} aria-label={`Ta bort ${a.title}`}>Ta bort</button>
            </div>
          </li>)}
        </ul>
      </div>}

      <h3 className={`${h3} mt-8 border-t border-border pt-6`}>Nuvarande systemmiljö</h3>
      <p className="mt-1 text-sm text-muted-foreground">Vad ni använder idag. Nöjdhet och avsikt är skilda frågor och ni kan lämna dem tomma.</p>
      {systems.length > 0 && <ul className="mt-3 space-y-3">
        {systems.map(({ entry, name, fromAnswer }) => <li key={entry.id} className="rounded-xl border border-border p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="font-medium text-foreground">{CATEGORY.find((c) => c.value === entry.category)?.label}: {nowrapBrand(name)}</p>
            {fromAnswer ? <span className="text-xs text-muted-foreground">Ert svar i frågorna nedan</span> : <button type="button" className={`${linkBtn} print:hidden`} onClick={() => removePlanSystem(entry.id)} aria-label={`Ta bort ${name}`}>Ta bort</button>}
          </div>
          <p className="mt-1 hidden text-sm text-muted-foreground print:block">{[
            entry.satisfaction && `Nöjdhet med systemet: ${SATISFACTION.find((x) => x.value === entry.satisfaction)?.label}`,
            entry.intention && `Avsikt: ${INTENTIONS.find((x) => x.value === entry.intention)?.label}`,
            entry.partnerSlug && `Befintlig partner: ${entry.partnerSlug === "other" ? "Annan leverantör" : entry.partnerName ?? entry.partnerSlug}`,
            entry.partnerSlug && entry.partnerSatisfaction && `Nöjdhet med partnern: ${SATISFACTION.find((x) => x.value === entry.partnerSatisfaction)?.label}`,
          ].filter(Boolean).join(" · ") || "Nöjdhet och avsikt är inte angivna."}</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 print:hidden">
            <Pick<Satisfaction> label="Nöjdhet med systemet" value={entry.satisfaction} options={SATISFACTION} empty="Inte angivet" onChange={(v) => patchSystem(entry, { satisfaction: v })} />
            <Pick<Intention> label="Vad vill ni göra?" value={entry.intention} options={INTENTIONS} empty="Inte angivet" onChange={(v) => patchSystem(entry, { intention: v })} />
            <Pick<string> label="Befintlig partner" value={entry.partnerSlug} options={[...savedPartners.map(([value, label]) => ({ value, label })), { value: "other", label: "Annan leverantör" }]} empty="Inte angiven"
              onChange={(v) => patchSystem(entry, { partnerSlug: v, partnerName: v && v !== "other" ? savedPartners.find(([slug]) => slug === v)?.[1] : undefined, ...(v ? {} : { partnerSatisfaction: undefined }) })} />
            {entry.partnerSlug && <Pick<Satisfaction> label="Nöjdhet med partnern" value={entry.partnerSatisfaction} options={SATISFACTION} empty="Inte angivet" onChange={(v) => patchSystem(entry, { partnerSatisfaction: v })} />}
          </div>
        </li>)}
      </ul>}
      {inUse.length > 0 && <ul className="mt-3 divide-y divide-border rounded-xl border border-border">{inUse.map((i) => <ItemRow key={i.id} item={i} initiatives={initiatives} kortlistaFull={kortlistaFull} />)}</ul>}
      <form className="mt-3 flex flex-wrap items-end gap-3 print:hidden" onSubmit={(e) => { e.preventDefault(); if (!sys.name) return; upsertPlanSystem({ category: sys.category, name: sys.name }); setSys({ category: sys.category, name: "" }); }}>
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">Typ av system
          <select className={sel} value={sys.category} onChange={(e) => setSys({ ...sys, category: e.target.value as SystemCategory })}>{CATEGORY.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}</select>
        </label>
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">System
          <select className={sel} value={sys.name} onChange={(e) => setSys({ ...sys, name: e.target.value })}><option value="">Välj system</option>{SYSTEM_NAMES.map((n) => <option key={n} value={n}>{n}</option>)}</select>
        </label>
        <Button type="submit" variant="outline" disabled={!sys.name}>Lägg till system</Button>
      </form>

      <h3 className={`${h3} mt-8 border-t border-border pt-6`}>Era initiativ</h3>
      <p className="mt-1 text-sm text-muted-foreground">Har ni flera frågor på gång samtidigt, till exempel ett nytt CRM och en budgetlösning? Ge varje fråga ett eget initiativ, så blandas alternativen inte ihop.</p>
      {plan.initiatives.length > 0 && <ul className="mt-4 space-y-4">
        {plan.initiatives.map((init) => {
          const items = plan.items.filter((i) => i.initiativeId === init.id);
          const linked = plan.artifacts.filter((a) => a.initiativeIds.includes(init.id));
          const addable = plan.items.filter((i) => i.initiativeId !== init.id && !items.some((x) => x.kind === i.kind && x.ref === i.ref)).filter((i, n, all) => all.findIndex((x) => x.kind === i.kind && x.ref === i.ref) === n);
          return <li key={init.id} className="rounded-xl border border-border p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {rename?.id === init.id
                ? <form className="flex flex-1 flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); updatePlanInitiative(init.id, { title: rename.title }); setRename(null); }}>
                    <input autoFocus maxLength={80} value={rename.title} onChange={(e) => setRename({ id: init.id, title: e.target.value })} aria-label="Initiativets namn" className={`${sel} min-w-0 flex-1`} />
                    <Button type="submit" size="sm">Spara namn</Button>
                  </form>
                : <h4 className="text-base font-semibold text-foreground">{init.title}</h4>}
              <span className="flex flex-wrap gap-3 print:hidden">
                {rename?.id !== init.id && <button type="button" className={linkBtn} onClick={() => setRename({ id: init.id, title: init.title })}>Byt namn</button>}
                <button type="button" className={linkBtn} onClick={() => { if (window.confirm(`Radera initiativet "${init.title}"? Det som ligger i initiativet blir kvar som sparade alternativ.`)) deletePlanInitiative(init.id); }}>Radera initiativet</button>
              </span>
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 print:hidden">
              <Pick<InitiativeType> label="Vad gäller det?" value={init.type} options={INITIATIVE_TYPES} empty="Inte angivet" onChange={(v) => updatePlanInitiative(init.id, { type: v })} />
              <Pick<Phase> label="Var är ni just nu?" value={init.phase} options={PHASES} empty="Inte angivet" onChange={(v) => updatePlanInitiative(init.id, { phase: v })} />
            </div>
            <p className="mt-2 hidden text-sm text-muted-foreground print:block">{[INITIATIVE_TYPES.find((t) => t.value === init.type)?.label, PHASES.find((p) => p.value === init.phase)?.label].filter(Boolean).join(" · ")}</p>
            <p className="mt-1 hidden text-sm text-muted-foreground print:block">{init.activities.length ? `Pågår just nu: ${ACTIVITIES.filter((a) => init.activities.includes(a.value)).map((a) => a.label).join(", ")}` : ""}</p>
            <fieldset className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm print:hidden">
              <legend className="mb-1 text-xs text-muted-foreground">Pågår just nu (flera kan gälla samtidigt)</legend>
              {ACTIVITIES.map((a) => <label key={a.value} className="flex items-center gap-2">
                <input type="checkbox" className="h-4 w-4" checked={init.activities.includes(a.value)} onChange={(e) => updatePlanInitiative(init.id, { activities: (e.target.checked ? [...init.activities, a.value] : init.activities.filter((x) => x !== a.value)) as Activity[] })} />
                {a.label}
              </label>)}
            </fieldset>
            {items.length > 0
              ? <ul className="mt-3 divide-y divide-border rounded-xl border border-border">{items.map((i) => <ItemRow key={i.id} item={i} initiatives={initiatives} kortlistaFull={kortlistaFull} />)}</ul>
              : <p className="mt-3 text-sm text-muted-foreground">Inga alternativ i initiativet ännu.</p>}
            {linked.length > 0 && <p className="mt-2 text-sm text-muted-foreground">Underlag: {linked.map((a) => `${a.title} (${a.savedAt})`).join(", ")}</p>}
            <div className="mt-3 flex flex-wrap items-center gap-3 print:hidden">
              {addable.length > 0 && <select className={sel} value="" aria-label={`Lägg till sparat alternativ i ${init.title}`} onChange={(e) => { const it = plan.items.find((x) => x.id === e.target.value); if (!it) return; if (it.initiativeId || it.relation === "used_today" || it.relation === "existing") copyPlanItem(it.id, init.id); else movePlanItem(it.id, init.id); }}>
                <option value="">Lägg till sparat alternativ</option>
                {addable.map((i) => <option key={i.id} value={i.id}>{i.label}</option>)}
              </select>}
              <Button type="button" size="sm" variant="outline" onClick={() => setHelp(init.id)}>Få hjälp med initiativet</Button>
            </div>
          </li>;
        })}
      </ul>}
      <form className="mt-4 flex flex-wrap items-end gap-3 print:hidden" onSubmit={create}>
        <label className="flex min-w-0 flex-1 basis-56 flex-col gap-1 text-xs text-muted-foreground">Namn på initiativet
          <input value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} placeholder="Till exempel Nytt CRM" className={sel} />
        </label>
        <Pick<InitiativeType> label="Vad gäller det? (frivilligt)" value={type} options={INITIATIVE_TYPES} empty="Inte angivet" onChange={setType} />
        <Button type="submit" disabled={!title.trim()}>Skapa initiativ</Button>
      </form>

      <h3 className={`${h3} mt-8 border-t border-border pt-6`}>Sparade alternativ</h3>
      <p className="mt-1 text-sm text-muted-foreground">Produkter, tilläggsprodukter och partners ni har sparat utan att koppla dem till ett initiativ. Kortlistan för jämförelse och förfrågan rymmer tre partners, men ni kan spara fler.</p>
      {unsorted.length > 0
        ? <ul className="mt-3 divide-y divide-border rounded-xl border border-border">{unsorted.map((i) => <ItemRow key={i.id} item={i} initiatives={initiatives} kortlistaFull={kortlistaFull} />)}</ul>
        : <p className="mt-2 text-sm text-muted-foreground">Inget sparat här ännu. Använd knappen Spara i Min plan på en <Link to="/affarssystem/" className="text-primary hover:underline">produkt</Link>, en <Link to="/kunskapscenter/dynamics-365-tillagg/" className="text-primary hover:underline">tilläggsprodukt</Link> eller en <Link to="/valjdynamics365partner/" className="text-primary hover:underline">partner</Link>.</p>}

      {artifacts.length > 0 && <>
        <h3 className={`${h3} mt-8 border-t border-border pt-6`}>Sparade underlag</h3>
        <p className="mt-1 text-sm text-muted-foreground">Indikativa siffror från kalkylatorerna, exkl. moms. Varje sparning är en egen version och ersätter ingen tidigare.</p>
        <ul className="mt-3 divide-y divide-border rounded-xl border border-border">{artifacts.map((a) => <ArtifactRow key={a.id} a={a} initiatives={initiatives} />)}</ul>
      </>}

      {help && <PlanContactDialog mode="advisory" initiativeId={help} onClose={() => setHelp(null)} />}
    </section>
  );
}
