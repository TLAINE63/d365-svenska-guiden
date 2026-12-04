// Behovsguiden i Admin → Stadier (instruktion 2.3): mätning per skärm och reglerna för rekommendationen.
// Reglerna gäller direkt när de sparas; guiden läser dem och ersätter ogiltiga värden med startvärdena.
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { RotateCcw, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { AREA_LABEL, EMPLOYEES, SYS_ERP, USERS, DEEP, type Area, type Opt } from "@/lib/behovsguide/config";
import { DEFAULT_RULES, parseGuideRules, type GuideRules } from "@/lib/behovsguide/rules";

export interface GuidePeriodStats {
  days: number; started: number; completed: number; deepened: number;
  steps: { step: string; viewed: number; dropped: number }[];
  tracks: { track: string; results: number; next: Record<string, number> }[];
  strengths: { strength: string; results: number }[];
}
interface Props { stats: GuidePeriodStats[]; rules: unknown; updatedAt: string | null; request: (payload: unknown) => Promise<unknown>; onMessage: (text: string) => void }

const STEP_LABEL: Record<string, string> = {
  skarm1: "Skärm 1: vad ni vill göra", skarm2A: "Skärm 2: omfattning, affärssystem", skarm2B: "Skärm 2: omfattning, CRM", skarm2AB: "Skärm 2: omfattning, båda",
  skarm2C: "Skärm 2: problem", skarm2D: "Skärm 2: utveckla", skarm2E: "Skärm 2: AI", skarm3: "Skärm 3: nuläge", skarm4: "Skärm 4: prioritering",
  skarm5: "Skärm 5: om er", skarm6: "Skärm 6: varför nu",
};
const stepLabel = (s: string) => STEP_LABEL[s] ?? `Fördjupning: ${DEEP[s.toLowerCase()]?.text ?? s}`;
const PRODUCT: Record<string, string> = { bc: "Business Central", fscm: "Finance & Supply Chain Management", sales: "Sales", ci: "Customer Insights", cs: "Customer Service", cc: "Contact Center", fs: "Field Service", po: "Project Operations", commerce: "Commerce" };
const KIND: Record<string, string> = { develop: "Utveckla nuvarande lösning", partner_review: "Se över partnerrelationen", not_now: "Passar kanske inte just nu", ai: "AI i nuvarande miljö", explore: "Område att utreda", unclear: "Inget huvudspår ännu" };
export const trackLabel = (t: string) => KIND[t] ?? `${t.startsWith("modernisera_") ? "Modernisering till " : ""}${t.replace(/^modernisera_/, "").split("_").map((p) => PRODUCT[p] ?? p).join(" eller ")}`;
const STRENGTH: Record<string, string> = { stark: "Stark", preliminar: "Preliminär", osaker: "Osäker" };
const pct = (n: number, of: number) => (of > 0 ? `${Math.round((n / of) * 100)} %` : "–");

function Bands({ label, options, value, onChange }: { label: string; options: Opt[]; value: string[]; onChange: (v: string[]) => void }) {
  return (
    <fieldset>
      <legend className="text-sm font-medium">{label}</legend>
      <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1.5">
        {options.filter((o) => o.id !== "vet_inte").map((o) => (
          <label key={o.id} className="flex items-center gap-1.5 text-sm">
            <input type="checkbox" className="h-4 w-4" checked={value.includes(o.id)} onChange={(e) => onChange(e.target.checked ? [...value, o.id] : value.filter((x) => x !== o.id))} />{o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export default function AdminBehovsguide({ stats, rules: saved, updatedAt, request, onMessage }: Props) {
  const qc = useQueryClient();
  const [period, setPeriod] = useState(0);
  const [rules, setRules] = useState<GuideRules>(() => parseGuideRules(saved));
  const dirty = JSON.stringify(rules) !== JSON.stringify(parseGuideRules(saved));
  const patch = <K extends keyof GuideRules>(key: K, value: Partial<GuideRules[K]>) => setRules((r) => ({ ...r, [key]: { ...(r[key] as object), ...value } }));
  const save = useMutation({
    mutationFn: (payload: unknown) => request(payload),
    onSuccess: (_d, payload) => { onMessage((payload as { action: string }).action === "reset-guide-rules" ? "Behovsguidens regler är återställda till startvärdena." : "Behovsguidens regler är sparade och gäller direkt."); qc.invalidateQueries({ queryKey: ["page-stages"] }); qc.invalidateQueries({ queryKey: ["behovsguide-rules"] }); },
    onError: (e) => onMessage((e as Error).message),
  });
  const s = stats[period];
  const num = (v: string) => Math.max(0, Math.min(20, Math.round(Number(v) || 0)));
  const sane = rules.fscm.fscmMin > rules.fscm.bcMax;

  return (
    <section aria-labelledby="behovsguiden-h" className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="behovsguiden-h" className="text-xl font-semibold">Behovsguiden</h2>
          <p className="text-sm text-muted-foreground">Mätning och regler för guiden på /kom-igang/. Intern trafik räknas inte. Inga svar sparas.</p>
        </div>
        <div className="flex gap-2">{stats.map((p, i) => <Button key={p.days} size="sm" variant={i === period ? "default" : "outline"} onClick={() => setPeriod(i)}>Senaste {p.days} dagarna</Button>)}</div>
      </div>

      {s && <>
        <dl className="grid gap-3 sm:grid-cols-4">
          {([["Påbörjade", s.started, ""], ["Genomförda", s.completed, pct(s.completed, s.started)], ["Gjorde fördjupningen", s.deepened, pct(s.deepened, s.completed)]] as [string, number, string][]).map(([label, n, share]) => (
            <div key={label} className="rounded-lg border border-border bg-card p-3"><dt className="text-xs text-muted-foreground">{label}</dt><dd className="text-2xl font-semibold">{n}{share && <span className="ml-2 text-sm font-normal text-muted-foreground">{share}</span>}</dd></div>
          ))}
        </dl>
        <div className="grid gap-6 lg:grid-cols-2">
          <div>
            <h3 className="font-semibold">Avhopp per skärm</h3>
            {s.steps.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">Inga visade skärmar under perioden ännu.</p> : (
              <table className="mt-2 w-full text-sm"><thead><tr className="border-b border-border text-left text-xs text-muted-foreground"><th className="py-1.5 pr-2 font-medium">Skärm</th><th className="py-1.5 pr-2 font-medium text-right">Visad</th><th className="py-1.5 pr-2 font-medium text-right">Slutade här</th><th className="py-1.5 font-medium text-right">Andel</th></tr></thead>
                <tbody>{s.steps.map((row) => <tr key={row.step} className="border-b border-border"><td className="py-1.5 pr-2">{stepLabel(row.step)}</td><td className="py-1.5 pr-2 text-right">{row.viewed}</td><td className="py-1.5 pr-2 text-right">{row.dropped}</td><td className="py-1.5 text-right">{pct(row.dropped, row.viewed)}</td></tr>)}</tbody></table>
            )}
          </div>
          <div>
            <h3 className="font-semibold">Huvudspår och vad besökarna gjorde sedan</h3>
            {s.tracks.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">Inga visade resultat under perioden ännu.</p> : (
              <table className="mt-2 w-full text-sm"><thead><tr className="border-b border-border text-left text-xs text-muted-foreground"><th className="py-1.5 pr-2 font-medium">Huvudspår</th><th className="py-1.5 pr-2 font-medium text-right">Resultat</th><th className="py-1.5 pr-2 font-medium text-right">Mejl</th><th className="py-1.5 pr-2 font-medium text-right">Partnerförslag</th><th className="py-1.5 font-medium text-right">Bokning</th></tr></thead>
                <tbody>{s.tracks.map((t) => <tr key={t.track} className="border-b border-border"><td className="py-1.5 pr-2">{trackLabel(t.track)}</td><td className="py-1.5 pr-2 text-right">{t.results}</td>{["mejl", "partner", "bokning"].map((k) => <td key={k} className="py-1.5 pr-2 text-right last:pr-0">{pct(t.next[k] ?? 0, t.results)}</td>)}</tr>)}</tbody></table>
            )}
            {s.strengths.length > 0 && <p className="mt-3 text-sm"><span className="font-medium">Styrka:</span> {s.strengths.map((x) => `${STRENGTH[x.strength] ?? x.strength} ${x.results}`).join(", ")}</p>}
          </div>
        </div>
      </>}

      <div className="rounded-lg border border-border bg-card p-4 sm:p-5">
        <h3 className="font-semibold">Regler för rekommendationen</h3>
        <p className="mt-1 text-sm text-muted-foreground">Ändringar gäller direkt när du sparar. {updatedAt ? `Senast sparade ${updatedAt.slice(0, 10)}.` : "Just nu gäller startvärdena."}</p>

        <h4 className="mt-5 text-sm font-semibold">Business Central eller Finance & Supply Chain Management</h4>
        <p className="text-sm text-muted-foreground">Varje uppfylld indikator räknas som en. Indikatorerna är: många användare eller anställda, bolag i flera länder med olika regelverk, koncernredovisning med flera valutor, flera lager med automatisering eller extern logistikpartner, processtillverkning eller flera fabriker, nuvarande system och skiljefrågan.</p>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium">Business Central vid högst så här många indikatorer<Input aria-label="Business Central vid högst" inputMode="numeric" className="mt-1 h-9 w-24" value={rules.fscm.bcMax} onChange={(e) => patch("fscm", { bcMax: num(e.target.value) })} /></label>
          <label className="text-sm font-medium">Finance & Supply Chain Management vid minst så här många<Input aria-label="Finance & Supply Chain Management vid minst" inputMode="numeric" className="mt-1 h-9 w-24" value={rules.fscm.fscmMin} onChange={(e) => patch("fscm", { fscmMin: num(e.target.value) })} /></label>
          <Bands label="Antal användare som räknas som indikator" options={USERS} value={rules.fscm.userBands} onChange={(v) => patch("fscm", { userBands: v })} />
          <Bands label="Antal anställda som räknas som indikator" options={EMPLOYEES} value={rules.fscm.employeeBands} onChange={(v) => patch("fscm", { employeeBands: v })} />
          <div className="sm:col-span-2"><Bands label="Nuvarande affärssystem som räknas som indikator" options={SYS_ERP} value={rules.fscm.systems} onChange={(v) => patch("fscm", { systems: v })} /></div>
        </div>
        {!sane && <p className="mt-2 text-sm text-destructive" role="alert">Gränsen för Finance & Supply Chain Management måste vara högre än gränsen för Business Central.</p>}

        <h4 className="mt-6 text-sm font-semibold">Project Operations och när affärssystemet räcker</h4>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <Bands label="Project Operations kräver minst så här många användare" options={USERS} value={rules.po.userBands} onChange={(v) => patch("po", { userBands: v })} />
          <Bands label="Säljstödet i Business Central räcker vid så här många användare" options={USERS} value={rules.enough.userBands} onChange={(v) => patch("enough", { userBands: v })} />
        </div>

        <h4 className="mt-6 text-sm font-semibold">Dynamics 365 passar kanske inte just nu</h4>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <Bands label="Antal anställda" options={EMPLOYEES} value={rules.notNow.employeeBands} onChange={(v) => patch("notNow", { employeeBands: v })} />
          <Bands label="Nuvarande affärssystem" options={SYS_ERP} value={rules.notNow.systems} onChange={(v) => patch("notNow", { systems: v })} />
          <label className="text-sm font-medium sm:col-span-2">Text när företaget är litet och har ett enklare system<Textarea aria-label="Text för litet företag" className="mt-1" rows={3} value={rules.notNow.textSmall} onChange={(e) => patch("notNow", { textSmall: e.target.value })} /></label>
          <label className="text-sm font-medium sm:col-span-2">Text när besökaren är tidigt i processen<Textarea aria-label="Text för tidigt i processen" className="mt-1" rows={2} value={rules.notNow.textEarly} onChange={(e) => patch("notNow", { textEarly: e.target.value })} /></label>
        </div>

        <h4 className="mt-6 text-sm font-semibold">Styrka, huvudspår och övriga texter</h4>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium">Stark rekommendation kräver så här många säkra svar i fördjupningen<Input aria-label="Säkra svar för stark rekommendation" inputMode="numeric" className="mt-1 h-9 w-24" value={rules.strength.strongMinAnswers} onChange={(e) => patch("strength", { strongMinAnswers: num(e.target.value) })} /></label>
          <label className="text-sm font-medium">Ordning för huvudspår när besökaren inte har prioriterat
            <Input aria-label="Ordning för huvudspår" className="mt-1 h-9" value={rules.mainOrder.join(", ")} onChange={(e) => setRules((r) => ({ ...r, mainOrder: e.target.value.split(",").map((x) => x.trim()).filter((x): x is Area => x in AREA_LABEL) }))} />
            <span className="mt-1 block text-xs font-normal text-muted-foreground">Tillåtna värden: {Object.keys(AREA_LABEL).join(", ")}</span>
          </label>
          {([["bcSalesEnough", "När säljstödet i Business Central räcker"], ["bcServiceEnough", "När service i Business Central räcker"], ["inMindSame", "När lösningen i åtanke stämmer med rekommendationen"], ["aiDataFirst", "AI: när underlaget är spritt"], ["aiNotMicrosoft", "AI: när nuvarande system inte är Microsoft-baserade"]] as [keyof GuideRules["texts"], string][]).map(([k, label]) => (
            <label key={k} className="text-sm font-medium sm:col-span-2">{label}<Textarea aria-label={label} className="mt-1" rows={2} value={rules.texts[k]} onChange={(e) => patch("texts", { [k]: e.target.value } as Partial<GuideRules["texts"]>)} /></label>
          ))}
        </div>
        <div className="mt-5 flex flex-wrap gap-3">
          <Button disabled={!dirty || !sane || save.isPending} onClick={() => save.mutate({ action: "save-guide-rules", rules })}><Save className="h-4 w-4" /><span className="ml-1">Spara reglerna</span></Button>
          <Button variant="outline" disabled={save.isPending} onClick={() => { setRules(DEFAULT_RULES); save.mutate({ action: "reset-guide-rules" }); }}><RotateCcw className="h-4 w-4" /><span className="ml-1">Återställ startvärdena</span></Button>
        </div>
      </div>
    </section>
  );
}
