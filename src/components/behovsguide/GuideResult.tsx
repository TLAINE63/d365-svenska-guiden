import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, Pencil, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { nowrapBrand } from "@/lib/nowrapBrand";
import BookingOffer from "@/components/advisory/BookingOffer";
import EmailResultSummary from "@/components/EmailResultSummary";
import { PRODUCT_LABEL } from "@/lib/behovsguide/config";
import { STRENGTH_LABEL, summaryLines, type GuideResult as Result, type Link as GuideLink } from "@/lib/behovsguide/engine";
import { artifactId } from "@/lib/plan2027/model";
import { savePlanArtifact, usePlan2027 } from "@/lib/plan2027/store";

export interface AnswerRow { screen: number; label: string; value: string }
interface Props {
  result: Result;
  answers: AnswerRow[];
  partnerUrl: string;
  canDeepen: boolean;
  onDeepen: () => void;
  onEdit: (screen: number) => void;
  onRestart: () => void;
  onNext: (kind: "mejl" | "partner" | "bokning" | "plan") => void;
}

const GuideA = ({ link }: { link: GuideLink }) =>
  link.href ? <Link to={link.href} className="font-medium text-primary hover:underline">{nowrapBrand(link.label)}</Link> : <>{nowrapBrand(link.label)}</>;

const H2 = ({ children }: { children: React.ReactNode }) => <h2 className="mt-8 text-xl font-semibold text-foreground">{children}</h2>;

/** Underlagets rader: guidens bedömning först, därefter besökarens egna svar. Rekommendationen sparas som underlag, aldrig som vald produkt. */
export function guideArtifactRows(r: Result, answers: AnswerRow[]) {
  const list = (label: string, values: string[]) => (values.length ? [{ label, value: values.join(", ") }] : []);
  return [
    { label: "Guidens förslag", value: r.title },
    { label: "Bedömningens styrka", value: STRENGTH_LABEL[r.strength] },
    ...list("Produkter i förslaget", r.mainProducts.map((p) => PRODUCT_LABEL[p])),
    ...list("Kompletteringar att undersöka", r.complements.map((c) => c.label)),
    ...list("Alternativ att utvärdera", r.alternatives.map((a) => a.label)),
    ...list("Att undersöka vidare", r.openQuestions.slice(0, 4)),
    ...answers.filter((a) => a.value).map((a) => ({ label: `Ert svar: ${a.label}`, value: a.value })),
  ].map((row) => ({ label: row.label.slice(0, 80), value: row.value.slice(0, 300) })).slice(0, 30);
}

/** Sparar resultatet som ett eget beslutsunderlag i Min plan. Ett nytt resultat blir en ny version och ersätter inget tidigare. */
function SaveGuideResult({ result, answers, onOpen }: { result: Result; answers: AnswerRow[]; onOpen: () => void }) {
  const plan = usePlan2027();
  const rows = guideArtifactRows(result, answers);
  const saved = plan.artifacts.some((a) => a.id === artifactId("behovsguide", rows));
  const earlier = !saved && plan.artifacts.some((a) => a.toolId === "behovsguide");
  return (
    <div className="rounded-lg border border-border bg-card p-5" data-guide-save>
      <h3 className="text-lg font-bold text-foreground">Spara resultatet i Min plan</h3>
      <p className="mt-1 text-sm text-muted-foreground">{earlier ? "Ni har ett tidigare resultat sparat. Det här sparas som en ny version och det tidigare ligger kvar." : "Resultatet sparas som ett beslutsunderlag i den här webbläsaren. Guidens förslag blir inte ett valt alternativ och ingen kontaktas."}</p>
      {saved
        ? <p role="status" className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-semibold text-foreground"><span className="inline-flex items-center gap-1.5 text-accent"><Check className="h-4 w-4" aria-hidden />Sparad i Min plan</span><Link to="/underlag/?vy=underlag" onClick={onOpen} className="inline-flex items-center gap-1 underline underline-offset-4">Öppna Min plan <ArrowRight className="h-4 w-4" aria-hidden /></Link></p>
        : <Button type="button" variant="outline" className="mt-3" onClick={() => savePlanArtifact({ toolId: "behovsguide", title: `Behovsguiden: ${result.title}`.slice(0, 160), url: "/kom-igang/", rows })}>Spara resultatet i Min plan</Button>}
    </div>
  );
}

/** Resultatet (instruktion 2.3 Del 4): huvudspår och styrka i ord, skälen, alternativ, handlingsplan och nästa steg. */
export default function GuideResult({ result: r, answers, partnerUrl, canDeepen, onDeepen, onEdit, onRestart, onNext }: Props) {
  // Produktnamnen hålls ihop; det långa namnet får brytas efter "Dynamics 365" på smala skärmar.
  const title = r.kind === "product" && r.title.startsWith("Dynamics 365 ")
    ? r.mainProducts.map((p, i) => <span key={p}>{i > 0 && " eller "}<span className="whitespace-nowrap">Dynamics&nbsp;365</span> <span className="sm:whitespace-nowrap">{PRODUCT_LABEL[p]}</span></span>)
    : nowrapBrand(r.title);
  // Länken Se och ändra era svar överst på sidan öppnar listan med svaren.
  const [openAnswers, setOpenAnswers] = useState(false);
  useEffect(() => {
    const sync = () => { if (window.location.hash === "#era-svar") setOpenAnswers(true); };
    sync(); window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  return (
    <section aria-labelledby="resultat-h" data-testid="guide-result">
      <div className="plan2027-card rounded-xl border border-border border-l-4 border-l-primary bg-card p-5 sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.12em] text-accent" data-testid="guide-strength">{r.kind === "not_now" ? "Huvudbudskap" : STRENGTH_LABEL[r.strength]}</p>
        <p className="mt-1 text-xl sm:text-2xl font-semibold text-foreground text-balance" data-testid="guide-title">{title}</p>
        {r.message && <p className="mt-3 text-[15px] leading-relaxed text-foreground">{nowrapBrand(r.message)}</p>}
        {r.kind !== "not_now" && <p className="mt-2 text-sm text-muted-foreground">{nowrapBrand(r.strengthNote)}</p>}
        {r.messageLinks.length > 0 && <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">{r.messageLinks.map((l) => <li key={l.label}><GuideA link={l} /> <ArrowRight className="inline h-3.5 w-3.5 align-[-2px] text-primary" aria-hidden /></li>)}</ul>}
        {canDeepen && (
          <Button className="mt-4 h-auto min-h-10 whitespace-normal text-left" variant="outline" onClick={onDeepen}>Gör rekommendationen säkrare, cirka 3 minuter <ArrowRight className="h-4 w-4" aria-hidden /></Button>
        )}
      </div>

      {r.why.length > 0 && <><H2>Varför</H2><div className="mt-2 space-y-2 text-[15px] leading-relaxed text-foreground max-w-6xl">{r.why.map((w) => <p key={w}>{nowrapBrand(w)}</p>)}</div></>}

      {r.alternatives.length > 0 && <>
        <H2>Alternativ att utvärdera</H2>
        <ul className="mt-2 space-y-2 text-[15px] max-w-6xl">
          {r.alternatives.map((x) => <li key={x.label}><span className="font-semibold"><GuideA link={x} /></span>: {nowrapBrand(x.when.charAt(0).toLowerCase() + x.when.slice(1))}.</li>)}
        </ul>
      </>}

      {r.inMindComment && <><H2>Lösningen ni har i åtanke</H2><p className="mt-2 text-[15px] leading-relaxed max-w-6xl">{nowrapBrand(r.inMindComment)}</p></>}

      {r.complements.length > 0 && <>
        <H2>Kompletterande områden</H2>
        <ul className="mt-2 space-y-1.5 text-[15px] max-w-6xl">{r.complements.map((c) => <li key={c.label}><span className="font-semibold"><GuideA link={c} /></span>: {nowrapBrand(c.reason.charAt(0).toLowerCase() + c.reason.slice(1))}.</li>)}</ul>
      </>}

      {r.ai && <>
        <H2>AI i er lösning</H2>
        {r.ai.mainMessage && r.kind !== "ai" && <p className="mt-2 text-[15px] font-medium max-w-6xl">{r.ai.mainMessage}</p>}
        <ul className="mt-2 space-y-1.5 text-[15px] max-w-6xl">{r.ai.useCases.map((u) => <li key={u.use}><span className="font-semibold">{u.use}</span>: {nowrapBrand(u.suggestion.charAt(0).toLowerCase() + u.suggestion.slice(1))}.</li>)}</ul>
        {r.ai.mainMessage && <p className="mt-2 text-sm text-muted-foreground max-w-6xl">Förslagen ovan är steg två, när underlaget är samlat.</p>}
        {r.ai.notes.length > 0 && <ul className="mt-3 list-disc space-y-1 pl-5 text-[15px] max-w-6xl">{r.ai.notes.map((n) => <li key={n}>{nowrapBrand(n)}</li>)}</ul>}
        <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">{r.ai.links.map((l) => <span key={l.label}><GuideA link={l} /></span>)}</p>
      </>}

      {r.scopeToMap.length > 0 && <>
        <H2>Omfattning att kartlägga</H2>
        <p className="mt-2 text-[15px] max-w-6xl">Ni har inte avgränsat omfattningen ännu. De här områdena behöver ni ta ställning till: {r.scopeToMap.map((s) => s.toLowerCase()).join(", ")}.</p>
      </>}

      {r.openQuestions.length > 0 && <>
        <H2>Frågor som återstår att utreda</H2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-[15px] max-w-6xl">{r.openQuestions.map((q) => <li key={q}>{nowrapBrand(q)}</li>)}</ul>
      </>}

      <H2>Er föreslagna handlingsplan</H2>
      <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-[15px] max-w-6xl">{r.actionPlan.map((s) => <li key={s.label}><GuideA link={s} /></li>)}</ol>

      <H2>Nästa steg</H2>
      <EmailResultSummary className="mt-3" tool="behovsguide" sourcePage="/kom-igang/" lines={summaryLines(r)} onSent={() => onNext("mejl")} />
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div className="rounded-lg border border-border bg-card p-5">
          <h3 className="text-lg font-bold text-foreground">Få partnerförslag</h3>
          <p className="mt-1 text-sm text-muted-foreground">Vi föreslår partners som passar ert underlag. Formuläret är förifyllt med det ni redan har svarat.</p>
          <Button asChild className="mt-3"><Link to={partnerUrl} onClick={() => onNext("partner")}>Få partnerförslag <ArrowRight className="h-4 w-4" aria-hidden /></Link></Button>
        </div>
        <SaveGuideResult result={r} answers={answers} onOpen={() => onNext("plan")} />
      </div>
      <div onClickCapture={(e) => { if ((e.target as HTMLElement).closest("a[href*='bookings'],button")) onNext("bokning"); }}>
        <BookingOffer
          className="mt-8"
          placement="systemval" advisoryPlacement="needs_guide"
          sections={[{ key: "behovsguide_resultat", label: "Resultat från behovsguiden", lines: summaryLines(r).slice(0, 8) }]}
          metadata={{ strength: r.strength, kind: r.kind, primary: r.mainProducts.join(",") }}
        />
      </div>

      <details id="era-svar" className="mt-6 scroll-mt-28 rounded-lg border border-border bg-card p-4" open={openAnswers} onToggle={(e) => setOpenAnswers((e.target as HTMLDetailsElement).open)}>
        <summary className="cursor-pointer text-sm font-semibold text-foreground">Era svar</summary>
        <dl className="mt-3 divide-y divide-border text-sm">
          {answers.map((row) => (
            <div key={row.label} className="flex items-start justify-between gap-4 py-2">
              <div><dt className="text-muted-foreground">{row.label}</dt><dd className="font-medium text-foreground">{nowrapBrand(row.value)}</dd></div>
              <button type="button" onClick={() => onEdit(row.screen)} className="inline-flex shrink-0 items-center gap-1 text-primary hover:underline" aria-label={`Ändra: ${row.label}`}><Pencil className="h-3.5 w-3.5" aria-hidden />Ändra</button>
            </div>
          ))}
        </dl>
        <Button variant="ghost" className="mt-2" onClick={onRestart}><RotateCcw className="h-4 w-4 mr-1" aria-hidden />Börja om</Button>
      </details>
    </section>
  );
}
