import AdvisoryOffer from "@/components/advisory/AdvisoryOffer";
import { QUESTION_COPY, resolveQuestionArea, type QuestionArea } from "@/lib/contextualQuestion";

interface Props {
  /** Fast ämne för sidor med känt ämne. Utelämnas för artiklar, där ämnet läses ur titel, kategori och taggar. */
  area?: QuestionArea;
  title?: string;
  category?: string;
  tags?: string[];
  pageType: string;
  /** Kort etikett för mätningen, t.ex. artikelns slug. */
  context?: string;
  /** Yttre bredd, följer sidans egen spaltbredd. */
  width?: string;
  className?: string;
}

/** Frågeruta i guider och artiklar med en konkret fråga om affärssystem, CRM eller partnerval. */
export default function ContextualQuestion({ area, title, category, tags, pageType, context, width = "max-w-6xl sm:px-6", className = "py-10" }: Props) {
  const copy = QUESTION_COPY[area ?? resolveQuestionArea({ title, category, tags })];
  return (
    <div className={`container mx-auto px-4 ${width} ${className}`}>
      <AdvisoryOffer
        variant="inline"
        placement="question"
        pageType={pageType}
        eyebrow={copy.eyebrow}
        heading={copy.heading}
        text={copy.text}
        cta={copy.cta}
        helpWith={copy.helpWith}
        suggestions={copy.suggestions}
        dialogTitle="Ställ en fråga till Thomas Laine"
        dialogDescription="Skriv er fråga så svarar Thomas personligen via e-post. Ingen partner kontaktas."
        messageLabel={copy.messageLabel}
        startEvent="question_started"
        submitEvent="question_submitted"
        nextStepBlock={false}
        metadata={{ question_area: copy.area, ...(context ? { context } : {}) }}
      />
    </div>
  );
}
