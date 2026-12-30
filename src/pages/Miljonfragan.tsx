import { Link, useSearchParams } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEOHead from "@/components/SEOHead";
import MiljonfragaStage, { MiljonfragaMeta } from "@/components/miljonfragan/MiljonfragaStage";
import { MiljonfragaCard, MiljonfragaNextStep, MiljonfragaReflection, MiljonfragaRelated, MiljonfragaShare } from "@/components/miljonfragan/MiljonfragaExtras";
import { useMiljonfragaTotals, useMiljonfragor } from "@/hooks/useMiljonfragan";
import { MF_CATEGORIES, type PublicMiljonfraga } from "@/lib/miljonfragan";

const DESCRIPTION = "Miljonfrågan från d365.se: verkliga dilemman kring affärssystem, CRM, partnerval och AI. Välj ett av fyra alternativ och se hur andra har svarat.";

export default function Miljonfragan({ initialQuestions = null }: { initialQuestions?: PublicMiljonfraga[] | null }) {
  const { data: questions = [], isLoading, isError } = useMiljonfragor(initialQuestions);
  const { data: totals } = useMiljonfragaTotals();
  const [params, setParams] = useSearchParams();
  const category = params.get("kategori") || "";
  const current = questions[0];
  const earlier = questions.slice(1);
  const usedCategories = MF_CATEGORIES.filter((c) => earlier.some((q) => q.category === c.value));
  const activeCategory = usedCategories.some((c) => c.value === category) ? category : "";
  const shown = activeCategory ? earlier.filter((q) => q.category === activeCategory) : earlier;
  const setCategory = (value: string) => setParams((prev) => {
    const next = new URLSearchParams(prev);
    if (value) next.set("kategori", value); else next.delete("kategori");
    return next;
  }, { replace: true, preventScrollReset: true });

  return (
    <div className="miljonfragan min-h-screen bg-background">
      <SEOHead
        title="Miljonfrågan: vad skulle du välja?"
        description={DESCRIPTION}
        canonicalPath="/miljonfragan"
        noIndexFollow={Boolean(activeCategory)}
        breadcrumbs={[{ name: "Hem", url: "https://d365.se/" }, { name: "Miljonfrågan", url: "https://d365.se/miljonfragan/" }]}
      />
      <Navbar />
      <main className="nav-offset">
        <section className="mf-dark">
          <div className={`container mx-auto grid max-w-6xl gap-6 px-4 pb-6 pt-3 sm:px-6 sm:pt-6 lg:items-center lg:gap-12 lg:py-7 ${current ? "lg:grid-cols-[minmax(0,1fr)_auto]" : ""}`}>
            <div>
              <p className="mf-eyebrow">d365.se – Miljonfrågan</p>
              <h1 className="mt-3 text-4xl font-bold lg:text-5xl">Miljonfrågan: rösta om Dynamics&nbsp;365</h1>
              <p className="mf-soft mt-4 max-w-xl text-lg">
                Verkliga dilemman kring affärssystem, CRM, partnerval och AI. Fyra alternativ – men sällan ett enkelt svar.
              </p>
              {current && (
                <div className="mt-6 max-w-xl space-y-2 mf-rule pt-5">
                  <MiljonfragaMeta question={current} />
                  <p className="mf-soft text-sm">Välj ett alternativ och bekräfta. Så har andra svarat visas när du har röstat. Ingen inloggning behövs.</p>
                  <MiljonfragaShare question={current} />
                </div>
              )}
            </div>
            {current && (
              <section aria-label="Aktuell Miljonfråga" className="max-lg:order-first">
                <MiljonfragaStage question={current} />
              </section>
            )}
          </div>
        </section>

        <div className="container mx-auto max-w-6xl space-y-12 px-4 py-10 sm:px-6 sm:py-14">
          {current ? (
            <>
              <MiljonfragaReflection comment={current.comment} advice={current.advice} />
              <MiljonfragaRelated links={current.related_links} number={current.number} />
              <MiljonfragaNextStep step={current.next_step} number={current.number} />
            </>
          ) : (
            <section className="rounded-xl border border-border bg-card p-8 text-center">
              <h2 className="text-2xl font-bold text-foreground">
                {isLoading ? "Hämtar Miljonfrågan…" : isError ? "Miljonfrågan kunde inte hämtas" : "Den första Miljonfrågan publiceras snart"}
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
                {isError ? "Ladda om sidan om en stund." : "Här publicerar d365.se återkommande dilemman som många står inför när de väljer, inför eller utvecklar CRM- och affärssystem (ERP)."}
              </p>
            </section>
          )}

          {earlier.length > 0 && (
            <section aria-labelledby="mf-arkiv" id="tidigare">
              <h2 id="mf-arkiv" className="text-3xl font-bold text-foreground">Tidigare Miljonfrågor</h2>
              <p className="mt-2 text-muted-foreground">Frågorna ligger kvar. Så länge omröstningen är öppen kan du fortfarande svara.</p>
              {usedCategories.length > 1 && (
                <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Visa frågor per kategori">
                  <button type="button" className="mf-chip" aria-pressed={!activeCategory} onClick={() => setCategory("")}>Alla</button>
                  {usedCategories.map((c) => (
                    <button key={c.value} type="button" className="mf-chip" aria-pressed={activeCategory === c.value} onClick={() => setCategory(c.value)}>{c.label}</button>
                  ))}
                </div>
              )}
              <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {shown.map((q) => <li key={q.id}><MiljonfragaCard question={q} votes={totals?.[q.id]} /></li>)}
              </ul>
            </section>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
