import { useEffect, useMemo, useRef, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Download, Loader2, Upload } from "lucide-react";
import { toast } from "sonner";
import { EDITORIAL_IMAGES, EDITORIAL_IMAGE_KEYS } from "@/data/editorialImages";
import { downloadBlob } from "@/lib/isvCampaignImage";
import { LINKEDIN_LIMITS, LINKEDIN_SIZE, linkedinFilename, renderLinkedInImage } from "@/lib/linkedinImage";
import portrait from "@/assets/thomas/thomas-laine-portratt-4x5.webp.asset.json";
import desk from "@/assets/thomas/thomas-laine-vid-bordet-4x5.webp.asset.json";
import workshop from "@/assets/thomas/thomas-laine-workshop-4x5.webp.asset.json";
import senior from "@/assets/thomas/thomas-laine-senior-4x5.webp.asset.json";

/**
 * LinkedIn-bilder (Redaktionen): välj motiv, skriv rubrik, ladda ned 1080 × 1350.
 * Bilden ritas i webbläsaren; inget sparas, laddas upp eller publiceras härifrån.
 */
interface Motif { id: string; label: string; url: string; bakedOverlay?: boolean; focus: number }
const THOMAS: Motif[] = [
  { id: "thomas-portratt", label: "Thomas, porträtt", url: portrait.url, focus: 50 },
  { id: "thomas-vid-bordet", label: "Thomas, vid bordet", url: desk.url, focus: 50 },
  { id: "thomas-workshop", label: "Thomas, vid blädderblocket", url: workshop.url, focus: 50 },
  { id: "thomas-senior", label: "Thomas, mörk bakgrund", url: senior.url, focus: 50 },
];
const LIBRARY: Motif[] = EDITORIAL_IMAGE_KEYS.map((key) => ({ id: key, label: EDITORIAL_IMAGES[key].label.replace(/\u00A0/g, " "), url: EDITORIAL_IMAGES[key].images[0].src, bakedOverlay: true, focus: 70 }));
const OWN = "egen-bild";
const MAX_UPLOAD = 15 * 1024 * 1024;

export default function RedaktionLinkedInImage() {
  const [motifId, setMotifId] = useState(THOMAS[0].id);
  const [own, setOwn] = useState<{ url: string; name: string } | null>(null);
  const [focus, setFocus] = useState(THOMAS[0].focus);
  const [eyebrow, setEyebrow] = useState("");
  const [headline, setHeadline] = useState("");
  const [sub, setSub] = useState("");
  const [footer, setFooter] = useState("d365.se");
  const [preview, setPreview] = useState<{ url: string; blob: Blob; fits: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const run = useRef(0);

  const motif = useMemo<Motif | null>(() => motifId === OWN ? (own ? { id: OWN, label: own.name, url: own.url, focus: 50 } : null) : [...THOMAS, ...LIBRARY].find((m) => m.id === motifId) ?? null, [motifId, own]);
  const pickMotif = (id: string) => { setMotifId(id); setFocus(id === OWN ? 50 : [...THOMAS, ...LIBRARY].find((m) => m.id === id)?.focus ?? 50); };
  const onFile = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) { toast.error("Välj en bildfil (JPG, PNG eller WebP)."); return; }
    if (file.size > MAX_UPLOAD) { toast.error("Bilden är större än 15 MB. Välj en mindre fil."); return; }
    setOwn((old) => { if (old) URL.revokeObjectURL(old.url); return { url: URL.createObjectURL(file), name: file.name }; });
    setMotifId(OWN); setFocus(50);
  };
  useEffect(() => () => { if (own) URL.revokeObjectURL(own.url); }, [own]);

  // Förhandsvisningen ritas om kort efter senaste ändringen; ett äldre resultat får aldrig ersätta ett nyare.
  useEffect(() => {
    // Varje ändring ogiltigförklarar pågående ritningar, även när rubriken töms.
    const id = ++run.current;
    const clear = () => setPreview((old) => { if (old) URL.revokeObjectURL(old.url); return null; });
    if (!motif || !headline.trim()) { clear(); setError(null); setBusy(false); return; }
    setBusy(true);
    const timer = window.setTimeout(async () => {
      try {
        const { blob, headlineFits } = await renderLinkedInImage({ imageUrl: motif.url, bakedOverlay: motif.bakedOverlay, focus, eyebrow, headline, sub, footer });
        if (id !== run.current) return;
        setPreview((old) => { if (old) URL.revokeObjectURL(old.url); return { url: URL.createObjectURL(blob), blob, fits: headlineFits }; }); setError(null);
      } catch {
        if (id !== run.current) return;
        clear(); setError("Bilden kunde inte skapas. Prova ett annat motiv eller ladda om sidan.");
      } finally { if (id === run.current) setBusy(false); }
    }, 250);
    return () => { window.clearTimeout(timer); if (run.current === id) run.current++; };
  }, [motif, focus, eyebrow, headline, sub, footer]);

  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">LinkedIn-bilder</CardTitle>
        <CardDescription>
          Välj motiv, skriv en kort rubrik och ladda ned bilden ({LINKEDIN_SIZE.width} × {LINKEDIN_SIZE.height} px). Bilden skapas i webbläsaren. Inget sparas eller publiceras härifrån.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="li-motif">Motiv</Label>
              <Select value={motifId} onValueChange={pickMotif}>
                <SelectTrigger id="li-motif"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectGroup><SelectLabel>Thomas Laine</SelectLabel>{THOMAS.map((m) => <SelectItem key={m.id} value={m.id}>{m.label}</SelectItem>)}</SelectGroup>
                  <SelectGroup><SelectLabel>Bildbiblioteket</SelectLabel>{LIBRARY.map((m) => <SelectItem key={m.id} value={m.id}>{m.label}</SelectItem>)}</SelectGroup>
                  {own && <SelectGroup><SelectLabel>Egen bild</SelectLabel><SelectItem value={OWN}>{own.name}</SelectItem></SelectGroup>}
                </SelectContent>
              </Select>
              <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" aria-label="Ladda upp egen bild" onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ""; }} />
              <Button type="button" variant="outline" size="sm" className="gap-2" onClick={() => fileRef.current?.click()}><Upload className="h-4 w-4" /> Använd egen bild</Button>
            </div>
            <div className="space-y-2">
              <Label id="li-focus-label">Utsnitt</Label>
              <Slider aria-labelledby="li-focus-label" value={[focus]} min={0} max={100} step={5} onValueChange={([v]) => setFocus(v)} />
              <p className="text-xs text-muted-foreground">Flyttar utsnittet när motivet är bredare eller högre än bilden.</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="li-eyebrow">Etikett (valfri)</Label>
              <Input id="li-eyebrow" value={eyebrow} maxLength={LINKEDIN_LIMITS.eyebrow} placeholder="Inför 2027 · Analys" onChange={(e) => setEyebrow(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="li-headline">Rubrik</Label>
              <Textarea id="li-headline" value={headline} maxLength={LINKEDIN_LIMITS.headline} rows={3} placeholder="Vad kostar en AI-agent, på riktigt?" onChange={(e) => setHeadline(e.target.value)} />
              <p className="text-xs text-muted-foreground">{headline.length} av {LINKEDIN_LIMITS.headline} tecken. Korta rubriker blir störst.</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="li-sub">Underrubrik (valfri)</Label>
              <Textarea id="li-sub" value={sub} maxLength={LINKEDIN_LIMITS.sub} rows={2} onChange={(e) => setSub(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="li-footer">Rad längst ned (valfri)</Label>
              <Input id="li-footer" value={footer} maxLength={LINKEDIN_LIMITS.footer} onChange={(e) => setFooter(e.target.value)} />
            </div>
          </div>
          <div className="space-y-3">
            <div className="relative aspect-[4/5] w-full overflow-hidden rounded-md border border-border bg-muted">
              {preview ? <img src={preview.url} alt={`Förhandsvisning: ${headline}`} className="h-full w-full object-contain" />
                : <p className="flex h-full items-center justify-center p-6 text-center text-sm text-muted-foreground">{motifId === OWN && !own ? "Ladda upp en bild för att börja." : "Skriv en rubrik för att se bilden."}</p>}
              {busy && <span className="absolute right-2 top-2 rounded bg-background/90 p-1"><Loader2 className="h-4 w-4 animate-spin" aria-label="Ritar bilden" /></span>}
            </div>
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            {preview && !preview.fits && <p role="alert" className="text-sm text-destructive">Rubriken är för lång för bilden. Korta den så att den ryms på fyra rader.</p>}
            <Button type="button" className="w-full gap-2" disabled={!preview || !preview.fits || busy || !headline.trim()} onClick={() => preview && downloadBlob(preview.blob, linkedinFilename(headline))}>
              <Download className="h-4 w-4" /> Ladda ned bild (PNG)
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
