import { Link } from "react-router-dom";
import { useState } from "react";
import { ArrowRight, Share2 } from "lucide-react";
import thomasPortrait from "@/assets/thomas/thomas-laine-portratt.webp.asset.json";
import { MF_MAX_LINKS, mfCategoryLabel, mfDate, mfInline, mfNumberLabel, mfPath, type MfNextStep, type PublicMiljonfraga } from "@/lib/miljonfragan";
import { trackFunnelEvent } from "@/utils/trackFunnelEvent";

/** Håller ihop varumärkesnamnet så att det aldrig radbryts. */
const brand = (text: string) => text.replace(/Dynamics 365/g, "Dynamics\u00a0365");

/** En textrad där **fetstil** blir riktig fetstil. */
function Inline({ text }: { text: string }) {
  return <>{mfInline(brand(text)).map((part, i) => (part.bold ? <strong key={i}>{part.text}</strong> : <span key={i}>{part.text}</span>))}</>;
}

/** Thomas kommentar och råd. Visas bara när kommentaren är publicerad. */
export function MiljonfragaReflection({ comment, advice }: { comment: string | null; advice?: string | null }) {
  if (!comment?.trim()) return null;
  const paragraphs = comment.trim().split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  return (
    <section aria-labelledby="mf-reflektion" className="rounded-xl border border-border bg-card p-6 sm:p-8">
      <div className="flex items-center gap-4">
        <img src={thomasPortrait.url} alt="Thomas Laine" width={64} height={64} loading="lazy" className="h-16 w-16 rounded-full object-cover" />
        <div>
          <h2 id="mf-reflektion" className="text-2xl font-bold text-foreground">Thomas reflekterar</h2>
          <p className="text-sm text-muted-foreground">Thomas Laine, d365.se</p>
        </div>
      </div>
      <div className="mt-5 max-w-3xl space-y-4 text-base leading-relaxed text-foreground">
        {paragraphs.map((paragraph, i) => <p key={i} className="whitespace-pre-line"><Inline text={paragraph} /></p>)}
      </div>
      {advice?.trim() && (
        <div className="mf-advice mt-6 max-w-3xl">
          <p className="mf-advice-label">Mitt råd</p>
          <p className="mt-1 text-lg font-semibold leading-snug text-foreground"><Inline text={advice.trim()} /></p>
        </div>
      )}
    </section>
  );
}

/** Redaktionellt valda länkar till befintliga sidor: vad besökaren kommer till, rubrik och nytta. */
export function MiljonfragaRelated({ links, number }: { links: PublicMiljonfraga["related_links"]; number: number }) {
  const items = (links || []).filter((link) => link?.label && link?.path?.startsWith("/")).slice(0, MF_MAX_LINKS);
  if (!items.length) return null;
  return (
    <section aria-labelledby="mf-vidare">
      <h2 id="mf-vidare" className="text-2xl font-bold text-foreground">Vill du fördjupa dig i frågan?</h2>
      <ul className={`mt-4 grid gap-3 sm:grid-cols-2 ${items.length === 3 ? "lg:grid-cols-3" : items.length >= 4 ? "lg:grid-cols-4" : ""}`}>
        {items.map((link) => (
          <li key={link.path}>
            <Link to={link.path} onClick={() => trackFunnelEvent({ event_type: "engagement", event_name: "miljonfraga_related_clicked", metadata: { number, path: link.path, kind: link.kind || null } })} className="group flex h-full flex-col gap-1.5 rounded-lg border border-border bg-card p-4 transition-colors hover:border-primary">
              {link.kind && <span className="text-xs font-bold uppercase tracking-[0.12em] text-muted-foreground">{link.kind}</span>}
              <span className="flex items-start justify-between gap-3 text-lg font-bold leading-snug text-foreground group-hover:text-primary">
                {brand(link.label)}
                <ArrowRight className="mt-1 h-4 w-4 flex-none text-primary transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </span>
              {link.text && <span className="text-sm leading-relaxed text-muted-foreground">{brand(link.text)}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Frågans eget rådgivningsbudskap. Ersätter den allmänna hjälpraden ovanför sidfoten. */
export function MiljonfragaNextStep({ step, number }: { step: MfNextStep | null | undefined; number: number }) {
  if (!step?.title || !step?.label || !step?.path?.startsWith("/")) return null;
  return (
    <section data-next-step-block="" aria-labelledby="mf-nasta-steg" className="rounded-xl border border-border bg-muted/40 p-6 sm:p-8">
      <h2 id="mf-nasta-steg" className="text-2xl font-bold text-foreground">{brand(step.title)}</h2>
      {step.text && <p className="mt-2 max-w-2xl text-base leading-relaxed text-muted-foreground">{brand(step.text)}</p>}
      <Link
        to={step.path}
        className="mt-5 inline-flex items-center gap-2 rounded-md bg-primary px-5 py-2.5 font-semibold text-primary-foreground hover:bg-primary/90"
        onClick={() => trackFunnelEvent({ event_type: "cta_click", event_name: "miljonfraga_next_step_clicked", metadata: { number, path: step.path } })}
      >
        {step.label} <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Link>
      <p className="mt-4 text-sm text-muted-foreground">Thomas Laine, d365.se</p>
    </section>
  );
}

/** Delar frågans egen adress: telefonens delningsmeny när den finns, annars kopieras länken. */
export function MiljonfragaShare({ question }: { question: Pick<PublicMiljonfraga, "slug" | "number" | "question"> }) {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const url = `https://d365.se${mfPath(question.slug)}`;
    trackFunnelEvent({ event_type: "engagement", event_name: "miljonfraga_shared", metadata: { number: question.number } });
    try {
      if (typeof navigator.share === "function") { await navigator.share({ title: "Miljonfrågan från d365.se", text: question.question, url }); return; }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 4000);
    } catch { /* Besökaren avbröt delningen. */ }
  };
  return (
    <p className="text-sm">
      <button type="button" className="mf-link inline-flex items-center gap-2" onClick={share}>
        <Share2 className="h-4 w-4" aria-hidden="true" />Dela Miljonfrågan
      </button>
      <span role="status" className="mf-soft ml-3">{copied ? "Länken är kopierad" : ""}</span>
    </p>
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
        <span className="mf-eyebrow absolute bottom-3 left-4 z-10">Miljonfrågan {mfNumberLabel(question.number)}</span>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <h3 className="text-lg font-bold leading-snug text-foreground group-hover:text-primary">{question.question}</h3>
        <p className="mt-auto flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted-foreground">
          <span>{mfCategoryLabel(question.category)}</span>
          <time dateTime={question.published_at || undefined}>{mfDate(question.published_at)}</time>
          {typeof votes === "number" && <span>{votes === 1 ? "1 röst" : `${votes} röster`}{question.voting_open ? " hittills" : ""}</span>}
        </p>
      </div>
    </Link>
  );
}
