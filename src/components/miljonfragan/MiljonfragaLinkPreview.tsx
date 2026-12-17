import { useEffect, useRef, useState } from "react";
import { Copy, Download, ExternalLink, Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { downloadBlob } from "@/lib/isvCampaignImage";
import {
  MF_OG_SIZE, miljonfragaInspectorUrl, miljonfragaOgFilename, miljonfragaPublishText, miljonfragaUrl, renderMiljonfragaOgImage,
  type MfLinkedInQuestion,
} from "@/lib/miljonfragaLinkedIn";

interface Props {
  question: MfLinkedInQuestion;
  /** Publiceringstexten som den står i formuläret. */
  text: string;
  /** Adressen till den länkbild som är sparad för frågan, om någon. */
  savedUrl: string | null;
  /** Frågan är publicerad: först då kan LinkedIn läsa sidan. */
  published: boolean;
  /** Ritar och sparar bilden av den sparade frågan. Saknas tills frågan har sparats första gången. */
  onSave?: () => Promise<boolean>;
  onCopy: (text: string, label: string) => void;
}

/** Länkförhandsvisningen för LinkedIn: bilden 1200 × 627, publiceringstext med länk och kontroll hos LinkedIn. */
export default function MiljonfragaLinkPreview({ question, text, savedUrl, published, onSave, onCopy }: Props) {
  const [preview, setPreview] = useState<{ url: string; blob: Blob; fits: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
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
        const { blob, headlineFits } = await renderMiljonfragaOgImage(question);
        if (id !== run.current) return;
        setPreview((old) => {
          if (old) URL.revokeObjectURL(old.url);
          return { url: URL.createObjectURL(blob), blob, fits: headlineFits };
        });
        setError(null);
      } catch {
        if (id !== run.current) return;
        clear();
        setError("Länkbilden kunde inte skapas. Kontrollera grundbilden och försök igen.");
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

  const save = async () => {
    if (!onSave) return;
    setSaving(true);
    try { await onSave(); } finally { setSaving(false); }
  };

  return (
    <div className="space-y-3 border-t border-border pt-5">
      <div>
        <p className="text-sm font-semibold">Länkbild för LinkedIn</p>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          Visas när frågans adress delas, {MF_OG_SIZE.width} × {MF_OG_SIZE.height} px, utan svarsalternativ. Bilden skapas och sparas automatiskt när du sparar frågan; osparade ändringar syns bara i förhandsvisningen.
        </p>
      </div>
      <div className="overflow-hidden rounded-md border border-border bg-card">
        <div className="relative w-full bg-muted" style={{ aspectRatio: `${MF_OG_SIZE.width} / ${MF_OG_SIZE.height}` }}>
          {preview ? <img src={preview.url} alt={`Länkbild: ${question.question}`} className="h-full w-full object-contain" />
            : <p className="flex h-full items-center justify-center p-6 text-center text-sm text-muted-foreground">Skriv en frågeställning för att se länkbilden.</p>}
          {busy && <span className="absolute right-2 top-2 rounded bg-background/90 p-1"><Loader2 className="h-4 w-4 animate-spin" aria-label="Ritar länkbilden" /></span>}
        </div>
        <div className="border-t border-border px-3 py-2">
          <p className="truncate text-sm font-semibold">{question.question || "Frågans rubrik"}</p>
          <p className="text-xs text-muted-foreground">d365.se</p>
        </div>
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {preview && !preview.fits && <p role="alert" className="text-sm text-destructive">Frågan är för lång för länkbilden. Korta den så att hela texten ryms.</p>}
      <p className="text-xs text-muted-foreground" data-testid="mf-og-status">
        {savedUrl
          ? <>Sparad länkbild: <a href={savedUrl} target="_blank" rel="noopener noreferrer" className="underline">öppna bilden</a>. Den når d365.se nästa gång sajten publiceras.</>
          : onSave ? "Ingen länkbild är sparad för frågan ännu." : "Spara frågan först, så skapas länkbilden."}
      </p>
      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
        <Button type="button" variant="outline" disabled={!onSave || saving} onClick={save}>
          {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}{savedUrl ? "Uppdatera länkbild" : "Spara länkbild"}
        </Button>
        <Button type="button" variant="outline" disabled={!preview || busy} onClick={() => preview && downloadBlob(preview.blob, miljonfragaOgFilename(question))}>
          <Download className="mr-2 h-4 w-4" />Ladda ned länkbild
        </Button>
        <Button type="button" variant="outline" disabled={!question.question.trim()} onClick={() => onCopy(miljonfragaPublishText(text, question), "Publiceringstexten med länk")}>
          <Copy className="mr-2 h-4 w-4" />Kopiera publiceringstext med länk
        </Button>
        <Button asChild variant="outline">
          <a href={miljonfragaInspectorUrl(question)} target="_blank" rel="noopener noreferrer"><ExternalLink className="mr-2 h-4 w-4" />LinkedIn Post Inspector</a>
        </Button>
      </div>
      <p className="text-xs leading-relaxed text-muted-foreground">
        {published
          ? <>Post Inspector visar hur LinkedIn läser <span className="break-all">{miljonfragaUrl(question)}</span> och hämtar om förhandsvisningen. Kräver att du är inloggad på LinkedIn.</>
          : "Frågan är inte publicerad. LinkedIn kan läsa sidan först när frågan är publicerad och sajten har publicerats på nytt."}
      </p>
    </div>
  );
}
