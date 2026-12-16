import { useState } from "react";
import { useMiljonfragaVote } from "@/hooks/useMiljonfragan";
import { mfAnswers, mfCategoryLabel, mfDate, voteShares, type MfChoice, type MfStageQuestion } from "@/lib/miljonfragan";
import { trackFunnelEvent } from "@/utils/trackFunnelEvent";

interface Props {
  question: MfStageQuestion;
  /** Rubriknivå för frågeställningen: h1 på frågans egen sida, annars h2. */
  headingAs?: "h1" | "h2";
  /** Förhandsvisning i Redaktionen: ingen röstning och inga anrop. */
  preview?: boolean;
}

/** Studiovyn för en Miljonfråga: bild, frågeruta, fyra likvärdiga alternativ och resultat efter röstning. */
export default function MiljonfragaStage({ question, headingAs = "h2", preview = false }: Props) {
  const Heading = headingAs;
  const { state, vote } = useMiljonfragaVote(preview ? undefined : question.id);
  const [selected, setSelected] = useState<MfChoice | null>(null);
  const answers = mfAnswers(question);
  const result = state.data;
  const closed = result ? !result.open : !question.voting_open;
  const showResults = !preview && Boolean(result?.counts) && (result!.voted || closed);
  const { total, shares } = voteShares(result?.counts || {});
  const groupId = `mf-fraga-${question.id || "forhandsvisning"}`;

  const confirm = () => {
    if (!selected || preview) return;
    vote.mutate(selected, {
      onSuccess: () => trackFunnelEvent({ event_type: "engagement", event_name: "miljonfraga_vote", metadata: { number: question.number, choice: selected } }),
    });
  };

  return (
    <div className={`mf-stage mf-dark grid ${preview ? "" : "lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]"}`}>
      <div className={`mf-photo aspect-[4/3] ${preview ? "" : "lg:aspect-auto"}`}>
        {question.image_url && (
          <img
            src={question.image_url}
            alt="Thomas Laine funderar över frågan i en studio"
            style={{ objectPosition: `${question.image_focus_x ?? 50}% ${question.image_focus_y ?? 30}%` }}
            loading={preview ? "lazy" : "eager"}
            decoding="async"
          />
        )}
        <div className="absolute right-4 top-4 z-10">
          <span className="mf-hex mf-badge"><span className="mf-hex-in">MILJONFRÅGAN</span></span>
        </div>
      </div>

      <div className="flex flex-col gap-5 p-5 sm:p-8">
        <p className="mf-soft flex flex-wrap gap-x-3 gap-y-1 text-sm">
          <span className="mf-eyebrow">{question.number ? `Miljonfråga ${question.number}` : "Ny Miljonfråga"}</span>
          <span>{mfCategoryLabel(question.category)}</span>
          {question.published_at && <time dateTime={question.published_at}>{mfDate(question.published_at)}</time>}
        </p>

        <div className="mf-hex mf-question">
          <div className="mf-hex-in">
            <Heading id={groupId} className="mf-question-text text-xl sm:text-2xl">{question.question || "Skriv frågeställningen"}</Heading>
          </div>
        </div>

        {showResults ? (
          <div>
            <ul className="space-y-4" aria-label="Så har besökarna svarat">
              {shares.map((share, i) => {
                const own = result?.choice === share.choice;
                return (
                  <li key={share.choice}>
                    <div className="mb-1.5 flex items-baseline gap-2">
                      <span className="mf-letter">{share.choice}:</span>
                      <span className="min-w-0 flex-1 font-medium">{answers[i].text}</span>
                      {own && <span className="mf-own">Ditt val</span>}
                      <span className="font-bold tabular-nums">{share.percent}&nbsp;%</span>
                    </div>
                    <div className="mf-bar" data-own={own}><span style={{ width: `${share.percent}%` }} /></div>
                  </li>
                );
              })}
            </ul>
            <p className="mf-soft mt-5 text-sm">
              {total === 1 ? "1 röst" : `${total} röster`}{closed ? ". Omröstningen är avslutad." : ""}
            </p>
          </div>
        ) : (
          <div>
            <div role="radiogroup" aria-labelledby={groupId} className={`grid gap-3 ${preview ? "" : "sm:grid-cols-2"}`}>
              {answers.map(({ choice, text }) => (
                <button
                  key={choice}
                  type="button"
                  role="radio"
                  aria-checked={selected === choice}
                  disabled={preview || closed || vote.isPending}
                  onClick={() => setSelected(choice)}
                  className="mf-hex mf-option"
                >
                  <span className="mf-hex-in">
                    <span className="mf-letter">{choice}:</span>
                    <span className="min-w-0 font-medium leading-snug">{text || `Svar ${choice}`}</span>
                  </span>
                </button>
              ))}
            </div>
            {!preview && (closed ? (
              <p className="mf-soft mt-5 text-sm">Omröstningen är avslutad.</p>
            ) : (
              <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
                <button type="button" className="mf-confirm" disabled={!selected || vote.isPending} onClick={confirm}>
                  {vote.isPending ? "Sparar ditt svar…" : "Bekräfta mitt svar"}
                </button>
                <p className="mf-soft text-sm">Så har andra svarat visas när du har röstat. Ingen inloggning behövs.</p>
              </div>
            ))}
            {vote.isError && <p role="alert" className="mt-3 text-sm font-semibold">{(vote.error as Error).message}</p>}
          </div>
        )}
      </div>
    </div>
  );
}
