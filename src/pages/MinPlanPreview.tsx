import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Bookmark, BookmarkCheck } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEOHead from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import PlanWorkspace2027 from "@/components/plan2027/PlanWorkspace2027";
import type { PlanActions } from "@/components/plan2027/types";
import {
  clearAll, createInitiative, deleteInitiative, linkArtifact, moveItem, removeArtifact, removeItem, removeSystem, saveItem, updateInitiative, updateItem, upsertSystem,
  type Initiative, type PlanState,
} from "@/lib/plan2027/model";
import { PREVIEW_ITEMS, PREVIEW_SCENARIOS, SITUATIONS, scenarioById } from "@/lib/plan2027/previewScenarios";

/**
 * Förhandsvisning av Min D365-plan som personlig arbetsyta (Etapp 4A). Isolerad: noindex, ingen mätning, inga
 * formulär, och planen här är ett testtillstånd i minnet som byggs av påhittade exempel. Besökarens egen plan
 * läses eller ändras aldrig, och ingenting skrivs till webbläsarens lagring eller till kontot.
 */
const WRAP = "mx-auto w-full max-w-6xl px-5 sm:px-8";
const now = () => new Date().toISOString();
let seq = 0;

function AdviceDemo({ initiative }: { initiative: Initiative }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <p className="text-sm text-muted-foreground">Vill ni resonera med någon? Frågan gäller då bara det här initiativet.</p>
      <Button type="button" className="mt-3" onClick={() => setOpen(true)}>Få rådgivning om {initiative.title}</Button>
      {open && <p role="status" className="mt-3 rounded-lg bg-muted p-3 text-sm text-foreground">Förhandsvisning: här öppnas sajtens befintliga rådgivningsformulär med initiativet förvalt. Ingenting skickas härifrån.</p>}
    </div>
  );
}

export default function MinPlanPreview() {
  const [params, setParams] = useSearchParams();
  const scenario = scenarioById(params.get("exempel"));
  // Ändringar hålls per exempel i minnet och försvinner när sidan laddas om.
  const [edited, setEdited] = useState<Record<string, PlanState>>({});
  const plan = edited[scenario.id] ?? scenario.plan;
  const [justSaved, setJustSaved] = useState(false);

  const actions = useMemo<PlanActions>(() => {
    const id = scenario.id;
    const apply = (f: (p: PlanState) => PlanState) => setEdited((all) => ({ ...all, [id]: f(all[id] ?? scenario.plan) }));
    return {
      saveItem: (input, initiativeId = null) => apply((p) => saveItem(p, input, initiativeId, now())),
      removeItem: (itemId) => apply((p) => removeItem(p, itemId, now())),
      updateItem: (itemId, patch) => apply((p) => updateItem(p, itemId, patch, now())),
      moveItem: (itemId, initiativeId) => apply((p) => moveItem(p, itemId, initiativeId, now())),
      createInitiative: (title, type, need) => { const newId = `init-nytt-${++seq}`; apply((p) => createInitiative(p, newId, title, type, now(), need)); return newId; },
      updateInitiative: (initiativeId, patch) => apply((p) => updateInitiative(p, initiativeId, patch, now())),
      deleteInitiative: (initiativeId) => apply((p) => deleteInitiative(p, initiativeId, now())),
      removeArtifact: (artifactId) => apply((p) => removeArtifact(p, artifactId, now())),
      linkArtifact: (artifactId, ids) => apply((p) => linkArtifact(p, artifactId, ids, now())),
      upsertSystem: (entry) => apply((p) => upsertSystem(p, { ...entry, id: entry.id || `s:nytt-${++seq}` }, now())),
      removeSystem: (systemId) => apply((p) => removeSystem(p, systemId, now())),
      clear: () => apply((p) => clearAll(p, now())),
    };
  }, [scenario]);

  const choose = (id: string) => { setJustSaved(false); setParams(id === PREVIEW_SCENARIOS[0].id ? {} : { exempel: id }); };
  const demo = PREVIEW_ITEMS.continia;
  const demoSaved = plan.items.some((i) => i.kind === demo.kind && i.ref === demo.ref);
  const savedCount = new Set(plan.items.map((i) => `${i.kind}:${i.ref}`)).size;
  const facts = plan.clearedAt ? {} : scenario.facts;
  const openSaved = () => { const next = new URLSearchParams(params); next.set("vy", "sparat"); next.delete("initiativ"); setParams(next); window.scrollTo({ top: 0 }); };

  return (
    <div className="min-h-screen bg-background">
      <SEOHead title="Förhandsvisning: Min D365-plan" description="Intern förhandsvisning." canonicalPath="/forhandsvisning/min-d365-plan/" noIndex />
      <Navbar />
      <main className="nav-offset">
        <section aria-label="Förhandsvisningens exempel" className="border-b border-border bg-card print:hidden" data-preview-bar>
          <div className={`${WRAP} py-5`}>
            <p className="text-sm font-semibold text-accent">Förhandsvisning, inte publicerad</p>
            <p className="mt-1 max-w-3xl text-sm text-muted-foreground">Samma arbetsyta visas med olika mycket sparat. Exemplen är påhittade, ingenting sparas eller skickas och er egen plan på <Link to="/underlag/" className="underline underline-offset-4">Min D365-plan</Link> berörs inte.</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {SITUATIONS.map((s) => {
                const list = PREVIEW_SCENARIOS.filter((x) => x.situation === s.value);
                return (
                  <div key={s.value} className={`rounded-lg border p-3 ${scenario.situation === s.value ? "border-foreground/50 bg-muted/60" : "border-border"}`}>
                    <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{s.label}</p>
                    <ul className="mt-2 flex flex-wrap gap-1.5">
                      {list.map((x) => <li key={x.id}>
                        <button type="button" onClick={() => choose(x.id)} aria-pressed={scenario.id === x.id} data-scenario={x.id}
                          className={`rounded-md border px-2.5 py-1.5 text-left text-sm font-medium transition-colors ${scenario.id === x.id ? "border-foreground bg-foreground text-background" : "border-border bg-background text-foreground hover:border-foreground/40"}`}>{x.label}</button>
                      </li>)}
                    </ul>
                  </div>
                );
              })}
            </div>
            <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-foreground">
              <span><strong className="font-semibold">Visas nu:</strong> {scenario.note}</span>
              {edited[scenario.id] && <button type="button" className="text-xs text-muted-foreground underline underline-offset-4" onClick={() => { setJustSaved(false); setEdited(({ [scenario.id]: _drop, ...rest }) => rest); }}>Återställ exemplet</button>}
            </p>
          </div>
        </section>

        <PlanWorkspace2027 key={scenario.id} plan={plan} facts={facts} actions={actions}
          adviceSlot={(initiative) => <AdviceDemo initiative={initiative} />}
          questionsSlot={<p className="text-sm text-muted-foreground">På den publicerade sidan nås de befintliga frågorna om verksamheten härifrån. De visas inte i förhandsvisningen.</p>} />

        <section aria-labelledby="save-demo" className="border-t border-border bg-card print:hidden" data-save-demo>
          <div className={`${WRAP} py-10`}>
            <p className="text-sm font-semibold text-accent">Designexempel, utanför själva arbetsytan</p>
            <h2 id="save-demo" className="mt-1 text-xl font-semibold text-foreground sm:text-2xl">Så märks Min plan på resten av sajten</h2>
            <p className="mt-2 max-w-3xl text-sm text-muted-foreground">Två förslag: en diskret siffra vid Min plan i menyn och en bekräftelse som står kvar vid knappen. Ingen ruta som avbryter, inga kontaktuppgifter och besökaren stannar på sidan.</p>
            <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
              <div className="rounded-xl bg-foreground p-5 text-background">
                <p className="text-xs uppercase tracking-wider opacity-70">I menyn</p>
                <p className="mt-3 flex items-center gap-5 text-sm"><span className="opacity-70">Kontakt</span>
                  <span className="inline-flex items-center gap-2 font-semibold">Min plan{savedCount > 0 && <span data-demo-count className="inline-flex min-w-6 items-center justify-center rounded-full bg-primary px-1.5 py-0.5 text-xs font-bold text-primary-foreground" aria-label={`${savedCount} sparade alternativ`}>{savedCount}</span>}</span>
                </p>
                <p className="mt-4 text-xs opacity-70">Siffran visas bara när något är sparat.</p>
              </div>
              <div className="rounded-xl border border-border p-5">
                <p className="text-xs uppercase tracking-wider text-muted-foreground">På en produktsida</p>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
                  <div><p className="text-lg font-bold text-foreground">{demo.label}</p><p className="text-sm text-muted-foreground">Tilläggsprodukt för dokumenthantering</p></div>
                  <button type="button" aria-pressed={demoSaved} data-demo-save
                    onClick={() => { if (demoSaved) { plan.items.filter((i) => i.kind === demo.kind && i.ref === demo.ref).forEach((i) => actions.removeItem(i.id)); setJustSaved(false); } else { actions.saveItem(demo); setJustSaved(true); } }}
                    className={`inline-flex min-h-10 items-center gap-2 rounded-md border px-4 py-2 text-sm font-semibold transition-colors ${demoSaved ? "border-accent text-accent" : "border-border text-foreground hover:border-foreground/40"}`}>
                    {demoSaved ? <BookmarkCheck className="h-4 w-4" aria-hidden="true" /> : <Bookmark className="h-4 w-4" aria-hidden="true" />}{demoSaved ? "Sparad i Min plan" : "Spara i Min plan"}
                  </button>
                </div>
                {demoSaved && justSaved && <p role="status" className="mt-4 rounded-lg bg-muted p-3 text-sm text-foreground">Lösningen är sparad. Ni hittar den i Min D365-plan när ni vill fortsätta. <button type="button" className="font-semibold underline underline-offset-4" onClick={openSaved}>Öppna Min plan</button></p>}
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
