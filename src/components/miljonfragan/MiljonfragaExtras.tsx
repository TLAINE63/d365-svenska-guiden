import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import thomasPortrait from "@/assets/thomas/thomas-laine-portratt.webp.asset.json";
import { mfCategoryLabel, mfDate, mfPath, type PublicMiljonfraga } from "@/lib/miljonfragan";

/** Thomas kommentar. Visas bara när den är publicerad. */
export function MiljonfragaReflection({ comment }: { comment: string | null }) {
  if (!comment?.trim()) return null;
  return (
    <section aria-labelledby="mf-reflektion" className="rounded-xl border border-border bg-card p-6 sm:p-8">
      <div className="flex items-center gap-4">
        <img src={thomasPortrait.url} alt="Thomas Laine" width={64} height={64} loading="lazy" className="h-16 w-16 rounded-full object-cover" />
        <div>
          <h2 id="mf-reflektion" className="text-2xl font-bold text-foreground">Thomas reflekterar</h2>
          <p className="text-sm text-muted-foreground">Thomas Laine, d365.se</p>
        </div>
      </div>
      <div className="mt-5 max-w-3xl whitespace-pre-line text-base leading-relaxed text-foreground">{comment.trim()}</div>
    </section>
  );
}

/** Redaktionellt valda länkar till befintliga sidor som hjälper besökaren vidare. */
export function MiljonfragaRelated({ links }: { links: PublicMiljonfraga["related_links"] }) {
  const items = (links || []).filter((link) => link?.label && link?.path?.startsWith("/"));
  if (!items.length) return null;
  return (
    <section aria-labelledby="mf-vidare">
      <h2 id="mf-vidare" className="text-2xl font-bold text-foreground">Vill du gå vidare med frågan?</h2>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((link) => (
          <li key={link.path}>
            <Link to={link.path} className="group flex h-full items-center justify-between gap-3 rounded-lg border border-border bg-card p-4 font-semibold text-foreground transition-colors hover:border-primary">
              <span>{link.label}</span>
              <ArrowRight className="h-4 w-4 flex-none text-primary transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Arkivkort för en publicerad fråga. */
export function MiljonfragaCard({ question, votes }: { question: PublicMiljonfraga; votes?: number }) {
  return (
    <Link to={mfPath(question.slug)} className="group flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card transition-shadow hover:shadow-lg">
      <div className="mf-photo mf-dark aspect-[16/9]" style={{ minHeight: 0 }}>
        {question.image_url && (
          <img src={question.image_url} alt="" loading="lazy" decoding="async" style={{ objectPosition: `${question.image_focus_x ?? 50}% ${question.image_focus_y ?? 30}%` }} />
        )}
        <span className="mf-eyebrow absolute bottom-3 left-4 z-10">Miljonfråga {question.number}</span>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <h3 className="text-lg font-bold leading-snug text-foreground group-hover:text-primary">{question.question}</h3>
        <p className="mt-auto flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted-foreground">
          <span>{mfCategoryLabel(question.category)}</span>
          <time dateTime={question.published_at || undefined}>{mfDate(question.published_at)}</time>
          {typeof votes === "number" && <span>{votes === 1 ? "1 röst" : `${votes} röster`}</span>}
        </p>
      </div>
    </Link>
  );
}
