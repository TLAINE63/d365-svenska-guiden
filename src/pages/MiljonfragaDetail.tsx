import { Link, Navigate, useParams } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEOHead from "@/components/SEOHead";
import MiljonfragaStage, { MiljonfragaMeta } from "@/components/miljonfragan/MiljonfragaStage";
import { MiljonfragaCard, MiljonfragaNextStep, MiljonfragaReflection, MiljonfragaRelated, MiljonfragaShare } from "@/components/miljonfragan/MiljonfragaExtras";
import { useMiljonfraga, useMiljonfragaTotals, useMiljonfragor } from "@/hooks/useMiljonfragan";
import { mfAnswers, mfNumberLabel, type PublicMiljonfraga } from "@/lib/miljonfragan";
import { MF_OG_SIZE } from "@/lib/miljonfragaOg";

interface Props { initialQuestion?: PublicMiljonfraga | null; initialQuestions?: PublicMiljonfraga[] | null }

export default function MiljonfragaDetail({ initialQuestion = null, initialQuestions = null }: Props) {
  const { slug } = useParams();
  const { data: question, isLoading } = useMiljonfraga(slug, initialQuestion);
  const { data: all = [] } = useMiljonfragor(initialQuestions);
  const { data: totals } = useMiljonfragaTotals();

  if (!question && isLoading && !initialQuestion) {
    return <><Navbar /><main className="min-h-screen pt-32 text-center text-muted-foreground">Hämtar Miljonfrågan…</main><Footer /></>;
  }
  // Utkast och avpublicerade frågor har ingen publik sida.
  if (!question) return <Navigate to="/miljonfragan/" replace />;

  const canonicalPath = `/miljonfragan/${question.slug}`;
  const others = all.filter((q) => q.id !== question.id).slice(0, 3);
  const description = question.seo_description
    || `Miljonfråga ${question.number} från d365.se: ${question.question} Alternativ: ${mfAnswers(question).map((a) => a.text).join(", ")}.`;

  return (
    <div className="miljonfragan min-h-screen bg-background">
      <SEOHead
        title={question.seo_title || `${question.question} | Miljonfrågan`}
        description={description}
        canonicalPath={canonicalPath}
        ogType="article"
        {...(question.og_image_url ? {
          ogImage: question.og_image_url,
          ogImageWidth: MF_OG_SIZE.width,
          ogImageHeight: MF_OG_SIZE.height,
          ogImageAlt: `Miljonfrågan ${mfNumberLabel(question.number)}: ${question.question}`,
        } : {})}
        articlePublishedTime={question.published_at || undefined}
        articleModifiedTime={question.updated_at}
        breadcrumbs={[
          { name: "Hem", url: "https://d365.se/" },
          { name: "Miljonfrågan", url: "https://d365.se/miljonfragan/" },
          { name: `Miljonfråga ${question.number}`, url: `https://d365.se${canonicalPath}/` },
        ]}
      />
      <Navbar />
      <main className="nav-offset">
        <section className="mf-dark">
          <div className="container mx-auto grid max-w-6xl gap-6 px-4 pb-6 pt-3 sm:px-6 sm:pt-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:gap-12 lg:py-7">
            <div>
              <Link to="/miljonfragan/" className="mf-eyebrow hover:underline">← Miljonfrågan från d365.se</Link>
              <p className="mt-4 text-3xl font-bold lg:text-4xl" data-heading>Vad skulle du välja?</p>
              <div className="mt-5 max-w-xl space-y-2 mf-rule pt-5">
                <MiljonfragaMeta question={question} />
                <p className="mf-soft text-sm">Välj ett alternativ och bekräfta. Så har andra svarat visas när du har röstat. Ingen inloggning behövs.</p>
                <MiljonfragaShare question={question} />
              </div>
            </div>
            <MiljonfragaStage question={question} headingAs="h1" />
          </div>
        </section>

        <div className="container mx-auto max-w-6xl space-y-12 px-4 py-10 sm:px-6 sm:py-14">
          <MiljonfragaReflection comment={question.comment} advice={question.advice} />
          <MiljonfragaRelated links={question.related_links} number={question.number} />
              <MiljonfragaNextStep step={question.next_step} number={question.number} />
          {others.length > 0 && (
            <section aria-labelledby="mf-fler">
              <h2 id="mf-fler" className="text-3xl font-bold text-foreground">Fler Miljonfrågor</h2>
              <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {others.map((q) => <li key={q.id}><MiljonfragaCard question={q} votes={totals?.[q.id]} /></li>)}
              </ul>
              <p className="mt-6"><Link to="/miljonfragan/#tidigare" className="font-semibold text-primary hover:underline">Alla Miljonfrågor</Link></p>
            </section>
          )}
          {others.length === 0 && (
            <p><Link to="/miljonfragan/" className="font-semibold text-primary hover:underline">Till Miljonfrågans startsida</Link></p>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
