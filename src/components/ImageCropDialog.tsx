import { useCallback, useEffect, useState } from "react";
import Cropper, { Area } from "react-easy-crop";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";

interface Props {
  open: boolean;
  imageSrc: string | null;
  aspect?: number;
  onCancel: () => void;
  onCropped: (blob: Blob) => void | Promise<void>;
}

const IMAGE_LOAD_ERROR = "Kunde inte ladda bilden för beskärning. Ladda upp originalet från datorn och försök igen.";

async function getCroppedBlob(imageSrc: string, area: Area, mime: string): Promise<Blob> {
  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(IMAGE_LOAD_ERROR));
    img.src = imageSrc;
  });
  const canvas = document.createElement("canvas");
  canvas.width = area.width;
  canvas.height = area.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Kunde inte skapa bild");
  ctx.drawImage(image, area.x, area.y, area.width, area.height, 0, 0, area.width, area.height);
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Kunde inte skapa bild"))), mime, 0.92);
  });
}

export default function ImageCropDialog({ open, imageSrc, aspect = 16 / 9, onCancel, onCropped }: Props) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [area, setArea] = useState<Area | null>(null);
  const [busy, setBusy] = useState(false);
  const [imageLoading, setImageLoading] = useState(false);
  const [imageReady, setImageReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;

    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setArea(null);
    setBusy(false);
    setError(null);
    setImageReady(false);

    if (!imageSrc) {
      setImageLoading(false);
      return;
    }

    let active = true;
    setImageLoading(true);
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (!active) return;
      setImageLoading(false);
      setImageReady(true);
    };
    img.onerror = () => {
      if (!active) return;
      setImageLoading(false);
      setError(IMAGE_LOAD_ERROR);
    };
    img.src = imageSrc;

    return () => {
      active = false;
    };
  }, [open, imageSrc]);

  const onComplete = useCallback((_: Area, pixels: Area) => setArea(pixels), []);

  const handleSave = async () => {
    if (!imageSrc || !area || !imageReady) return;
    setBusy(true);
    setError(null);

    let blob: Blob;
    try {
      const mime = imageSrc.startsWith("data:image/png") ? "image/png" : "image/jpeg";
      blob = await getCroppedBlob(imageSrc, area, mime);
    } catch {
      setError(IMAGE_LOAD_ERROR);
      setBusy(false);
      return;
    }

    try {
      await onCropped(blob);
    } catch {
      setError("Beskärningen kunde inte sparas. Försök igen.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(value) => { if (!value && !busy) onCancel(); }}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Beskär bild (16:9)</DialogTitle>
          <DialogDescription>Dra i bilden och justera zoom för att välja vilket utsnitt som ska användas.</DialogDescription>
        </DialogHeader>
        {error && (
          <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
            {error}
          </p>
        )}
        <div className="relative flex h-[360px] w-full items-center justify-center overflow-hidden rounded-md bg-muted">
          {imageLoading && <p className="text-sm text-muted-foreground">Laddar bild…</p>}
          {imageReady && imageSrc && (
            <Cropper
              image={imageSrc}
              crop={crop}
              zoom={zoom}
              aspect={aspect}
              onCropChange={setCrop}
              onZoomChange={setZoom}
              onCropComplete={onComplete}
            />
          )}
        </div>
        <div className="flex items-center gap-3 pt-2">
          <span className="w-16 text-sm text-muted-foreground">Zoom</span>
          <Slider value={[zoom]} min={1} max={4} step={0.05} onValueChange={(v) => setZoom(v[0])} disabled={!imageReady || busy} />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onCancel} disabled={busy}>Avbryt</Button>
          <Button onClick={handleSave} disabled={busy || !area || !imageReady}>{busy ? "Bearbetar…" : "Använd beskärning"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
