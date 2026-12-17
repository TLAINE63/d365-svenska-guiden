import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMiljonfragor } from "@/hooks/useMiljonfragan";
import { mfAnswers, mfNumberLabel, mfPath, type PublicMiljonfraga } from "@/lib/miljonfragan";
import { nowrapBrand } from "@/lib/nowrapBrand";
import { trackFunnelEvent } from "@/utils/trackFunnelEvent";

/** Aktuell fråga på startsidan. Svaren är neutrala länkar till omröstningen, inte ett andra röstningsflöde. */
export default function HomeMiljonfraga({ initialQuestions = null }: { initialQuestions?: PublicMiljonfraga[] | null }) {
  const { data: questions = [] } = useMiljonfragor(initialQuestions);
  const current = questions[0];
  if (!current) return null;
  const path = mfPath(current.slug);
  const trackClick = () => trackFunnelEvent({ event_type: "engagement", event_name: "miljonfraga_home_clicked", metadata: { number: current.number, path } });

  return (
    <section aria-labelledby="home-miljonfraga" className="miljonfragan border-b border-border">
      <div className="mf-dark py-7 sm:py-9">
      <div className="container mx-auto grid max-w-6xl items-center gap-6 px-4 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-10">
        <div>
          <p className="mf-eyebrow">Aktuell Miljonfråga · {mfNumberLabel(current.number)}</p>
          <h2 id="home-miljonfraga" className="mt-3 text-2xl font-bold leading-tight sm:text-3xl">
            <Link to={path} onClick={trackClick} className="hover:underline">{nowrapBrand(current.question)}</Link>
          </h2>
          <p className="mf-soft mt-3 max-w-xl text-sm leading-relaxed sm:text-base">Fyra alternativ. Vad skulle du välja? Rösta på d365.se och se hur andra har svarat.</p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Button asChild className="bg-[hsl(var(--mf-accent))] text-[hsl(var(--mf-box-bottom))] hover:bg-[hsl(var(--mf-accent))]/90"><Link to={path} onClick={trackClick}>Rösta och se resultatet<ArrowRight className="h-4 w-4" /></Link></Button>
            <Button asChild variant="link" className="px-0 text-primary-foreground"><Link to="/miljonfragan/">Alla Miljonfrågor<ArrowRight className="h-4 w-4" /></Link></Button>
          </div>
        </div>
        <ul className="grid gap-3 sm:grid-cols-2" aria-label="De fyra svarsalternativen">
          {mfAnswers(current).map((answer) => (
            <li key={answer.choice} className="flex min-h-20 items-start gap-3 rounded-lg border border-primary-foreground/20 bg-primary-foreground/5 p-4 text-sm leading-relaxed text-primary-foreground">
              <span className="mf-letter font-bold">{answer.choice}:</span>
              <span>{nowrapBrand(answer.text)}</span>
            </li>
          ))}
        </ul>
      </div>
      </div>
    </section>
  );
}
