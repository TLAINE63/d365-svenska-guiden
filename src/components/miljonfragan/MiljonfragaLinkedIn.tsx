import { useEffect, useRef, useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { downloadBlob } from "@/lib/isvCampaignImage";
import { LINKEDIN_SIZE } from "@/lib/linkedinImage";
import { miljonfragaLinkedInFilename, renderMiljonfragaLinkedIn, type MfLinkedInQuestion } from "@/lib/miljonfragaLinkedIn";

interface Props {
  question: MfLinkedInQuestion;
  text: string;
}

/** Förhandsvisning och nedladdning för en fråga. Ingenting publiceras eller laddas upp. */
export default function MiljonfragaLinkedIn({ question, text }: Props) {
  const [preview, setPreview] = useState<{ url: string; blob: Blob; fits: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = useRef(0);

  useEffect(() => {
    const id = ++run.current;
    const clear = () => setPreview((old) => {
      if (old) URL.revokeObjectURL(old.url);
      return null;
    });
    if (!question.question.trim()) {
      clear();
      setError(null);
      setBusy(false);
      return;
    }
    setBusy(true);
    const timer = window.setTimeout(async () => {
      try {
        const { blob, headlineFits } = await renderMiljonfragaLinkedIn(question);
        if (id !== run.current) return;
        setPreview((old) => {
          if (old) URL.revokeObjectURL(old.url);
          return { url: URL.createObjectURL(blob), blob, fits: headlineFits };
        });
        setError(null);
      } catch {
        if (id !== run.current) return;
        clear();
        setError("LinkedIn-bilden kunde inte skapas. Kontrollera grundbilden och försök igen.");
      } finally {
        if (id === run.current) setBusy(false);
      }
    }, 250);
    return () => {
      window.clearTimeout(timer);
      if (run.current === id) run.current++;
    };
  }, [question]);

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview.url);
  }, [preview]);

  return (
    <div className="space-y-3 border-t border-border pt-5">
      <div>
        <p className="text-sm font-semibold">LinkedIn-bild</p>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Frågan och vald grundbild i Miljonfrågans mörkblå utseende, {LINKEDIN_SIZE.width} × {LINKEDIN_SIZE.height} px. Inget publiceras på LinkedIn.</p>
      </div>
      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-md border border-border bg-muted">
        {preview ? <img src={preview.url} alt={`LinkedIn-bild: ${question.question}`} className="h-full w-full object-contain" />
          : <p className="flex h-full items-center justify-center p-6 text-center text-sm text-muted-foreground">Skriv en frågeställning för att se LinkedIn-bilden.</p>}
        {busy && <span className="absolute right-2 top-2 rounded bg-background/90 p-1"><Loader2 className="h-4 w-4 animate-spin" aria-label="Ritar LinkedIn-bilden" /></span>}
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {preview && !preview.fits && <p role="alert" className="text-sm text-destructive">Frågan är för lång för bilden. Korta den så att den ryms på fem rader.</p>}
      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
        <Button type="button" variant="outline" disabled={!preview || !preview.fits || busy} onClick={() => preview && downloadBlob(preview.blob, miljonfragaLinkedInFilename(question))}>
          <Download className="mr-2 h-4 w-4" />Ladda ned bild
        </Button>
        <Button type="button" variant="outline" disabled={!text.trim()} onClick={() => downloadBlob(new Blob([text], { type: "text/plain;charset=utf-8" }), miljonfragaLinkedInFilename(question, "txt"))}>
          <Download className="mr-2 h-4 w-4" />Ladda ned text
        </Button>
      </div>
    </div>
  );
}
