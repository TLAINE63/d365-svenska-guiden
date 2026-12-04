import { Mail } from "lucide-react";
import SendResultForm from "@/components/SendResultForm";
import { cleanSummaryLines, type ResultSummaryTool } from "@/lib/resultSummary";

interface Props {
  tool: ResultSummaryTool;
  lines: string[];
  sourcePage: string;
  className?: string;
  onSent?: () => void;
}

/** Besökaren får sitt resultat mejlat direkt, med frågor att ställa till leverantörer och förslag på nästa steg. */
export default function EmailResultSummary({ tool, lines, sourcePage, className = "", onSent }: Props) {
  const clean = cleanSummaryLines(lines);
  if (!clean.length) return null;
  return (
    <section className={`rounded-lg border border-border bg-card p-5 sm:p-6 print:hidden ${className}`} aria-labelledby={`mejla-${tool}`}>
      <h2 id={`mejla-${tool}`} className="flex items-center gap-2 text-lg font-bold text-foreground">
        <Mail className="h-5 w-5 text-accent" aria-hidden />
        Vill du ha resultatet i din inkorg?
      </h2>
      <p className="mb-4 mt-2 max-w-2xl text-sm text-muted-foreground">Vi skickar en sammanfattning av ditt resultat, frågor som är bra att ställa till partners och förslag på nästa steg. Du kan ta med den till ledningsgruppen eller använda den när du pratar med leverantörer.</p>
      <div className="max-w-2xl"><SendResultForm build={() => ({ tool, lines: clean })} sourcePage={sourcePage} trackTool={tool} onSent={onSent} /></div>
    </section>
  );
}
