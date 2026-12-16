import { Link, useSearchParams } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEOHead from "@/components/SEOHead";
import MiljonfragaStage from "@/components/miljonfragan/MiljonfragaStage";
import { MiljonfragaCard, MiljonfragaReflection, MiljonfragaRelated } from "@/components/miljonfragan/MiljonfragaExtras";
import { useMiljonfragaTotals, useMiljonfragor } from "@/hooks/useMiljonfragan";
import { MF_CATEGORIES, mfPath, type PublicMiljonfraga } from "@/lib/miljonfragan";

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
          <div className="container mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
            <p className="mf-eyebrow">d365.se – Miljonfrågan</p>
            <h1 className="mt-3 text-4xl font-bold sm:text-6xl">Vad skulle du välja?</h1>
            <p className="mf-soft mt-5 max-w-2xl text-lg sm:text-xl">
              Verkliga dilemman kring affärssystem, CRM, partnerval och AI. Fyra alternativ – men sällan ett enkelt svar.
            </p>
          </div>
        </section>

        <div className="container mx-auto max-w-6xl space-y-12 px-4 py-10 sm:px-6 sm:py-14">
          {current ? (
            <>
              <section aria-label="Aktuell Miljonfråga" className="space-y-4">
                <MiljonfragaStage question={current} />
                <p className="text-sm text-muted-foreground">
                  Frågan har en egen adress som går att dela: <Link to={mfPath(current.slug)} className="font-semibold text-primary hover:underline">öppna Miljonfråga {current.number}</Link>.
                </p>
              </section>
              <MiljonfragaReflection comment={current.comment} />
              <MiljonfragaRelated links={current.related_links} />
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
