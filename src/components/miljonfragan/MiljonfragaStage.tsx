import { useState } from "react";
import { useMiljonfragaVote } from "@/hooks/useMiljonfragan";
import { mfAnswers, mfCategoryLabel, mfDate, mfNumberLabel, voteShares, type MfChoice, type MfStageQuestion } from "@/lib/miljonfragan";
import { trackFunnelEvent } from "@/utils/trackFunnelEvent";

interface Props {
  question: MfStageQuestion;
  /** Rubriknivå för frågeställningen: h1 på frågans egen sida, annars h2. */
  headingAs?: "h1" | "h2";
  /** Förhandsvisning i Redaktionen: ingen röstning och inga anrop. */
  preview?: boolean;
}

/** Nummer, kategori och datum för en fråga. Visas bredvid studiovyn, inte i den. */
export function MiljonfragaMeta({ question }: { question: MfStageQuestion }) {
  return (
    <p className="mf-soft flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm">
      <span className="mf-eyebrow">{question.number ? `Miljonfrågan ${mfNumberLabel(question.number)}` : "Ny Miljonfråga"}</span>
      <span>{mfCategoryLabel(question.category)}</span>
      {question.published_at && <time dateTime={question.published_at}>{mfDate(question.published_at)}</time>}
    </p>
  );
}

/**
 * Den lodräta studiovyn för en Miljonfråga: hela bilden överst, frågerutan och fyra likvärdiga
 * alternativ över bildens nedre del och resultat efter röstning. Bredden följer fönstrets höjd,
 * så att hela vyn ryms utan att rulla på dator.
 */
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
    <div className="mf-stage mf-dark" data-fit={preview ? undefined : "screen"}>
      <div className="mf-stage-photo">
        {question.image_url && (
          <img
            src={question.image_url}
            alt="Thomas Laine funderar över frågan i en studio"
            style={{ objectPosition: `${question.image_focus_x ?? 50}% ${question.image_focus_y ?? 30}%` }}
            loading={preview ? "lazy" : "eager"}
            decoding="async"
          />
        )}
      </div>
      <div className="absolute right-3 top-3 z-10">
        <span className="mf-hex mf-badge"><span className="mf-hex-in">MILJONFRÅGAN</span></span>
      </div>

      <div className="mf-stage-body">
        <div className="mf-line">
          <div className="mf-hex mf-question">
            <div className="mf-hex-in">
              <Heading id={groupId} className="mf-question-text">
                {/* En mening per rad, så att frågan blir lättare att läsa i den smala rutan. */}
                {(question.question || "Skriv frågeställningen").split(/(?<=[.?!])\s+/).map((line, i) => (
                  <span key={i}>{line}{" "}</span>
                ))}
              </Heading>
            </div>
          </div>
        </div>

        {showResults ? (
          <div>
            <ul className="mf-results" aria-label="Så har besökarna svarat">
              {shares.map((share, i) => {
                const own = result?.choice === share.choice;
                return (
                  <li key={share.choice}>
                    <div className="mb-1 flex items-baseline gap-2 text-sm">
                      <span className="mf-letter">{share.choice}:</span>
                      <span className="min-w-0 flex-1 font-medium leading-snug">{answers[i].text}</span>
                      {own && <span className="mf-own">Ditt val</span>}
                    </div>
                    <div className="mf-result-row">
                      <div className="mf-bar" data-own={own}><span style={{ width: `${share.percent}%` }} /></div>
                      <span className="mf-percent" data-own={own}>{share.percent}&nbsp;%</span>
                    </div>
                  </li>
                );
              })}
            </ul>
            <p className="mf-soft mt-3 text-center text-sm">
              {total === 1 ? "1 röst" : `${total} röster`}{closed ? ". Omröstningen är avslutad." : " hittills"}
            </p>
          </div>
        ) : (
          <div>
            <div role="radiogroup" aria-labelledby={groupId} className="mf-options">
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
              <p className="mf-soft mt-3 text-center text-sm">Omröstningen är avslutad.</p>
            ) : (
              <div className="mf-confirm-row mt-3 flex flex-col items-center">
                <button type="button" className="mf-confirm" disabled={!selected || vote.isPending} onClick={confirm}>
                  {vote.isPending ? "Sparar ditt svar…" : "Bekräfta mitt svar"}
                </button>
                <p className="mf-soft mf-hint">Rösta för att se vad andra tycker</p>
              </div>
            ))}
            {vote.isError && <p role="alert" className="mt-3 text-center text-sm font-semibold">{(vote.error as Error).message}</p>}
          </div>
        )}
      </div>
    </div>
  );
}
