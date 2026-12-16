import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EDITORIAL_IMAGES, EDITORIAL_IMAGE_KEYS, type EditorialImageKey } from "@/data/editorialImages";
import { editorialImageOnError, editorialKeyOfUrl, editorialLibraryUrl, resolveEditorialImage, type EditorialImageInput } from "@/lib/editorialImage";

const SOURCE_TEXT = { own: "Egen bild", manual: "Vald ur bildbiblioteket", auto: "Automatisk bild utifrån ämne", default: "Automatisk standardbild" } as const;

/**
 * Redaktionens bildval: visar vilken bild artikeln får och låter redaktören välja ur
 * bildbiblioteket eller gå tillbaka till automatisk bild. Valet sparas i artikelns vanliga bildfält.
 */
export default function EditorialImagePicker({ input, onChange, id = "editorial-image" }: { input: EditorialImageInput; onChange: (imageUrl: string) => void; id?: string }) {
  const resolved = resolveEditorialImage(input);
  const chosen = editorialKeyOfUrl(input.image);
  const hasOwn = resolved.source === "own";
  return (
    <div className="grid items-start gap-3 sm:grid-cols-[200px_1fr]" data-editorial-image-picker>
      <div>
        <img src={resolved.src} onError={editorialImageOnError(input)} alt="" className="aspect-video w-full rounded border border-border bg-muted object-cover" />
        <p className="mt-1 text-xs text-muted-foreground" data-editorial-image-source>
          {SOURCE_TEXT[resolved.source]}{resolved.key ? `: ${EDITORIAL_IMAGES[resolved.key].label}` : ""}
        </p>
      </div>
      <div className="space-y-2">
        <Label htmlFor={id}>Bild som används</Label>
        <Select
          value={hasOwn ? "own" : chosen ?? "auto"}
          onValueChange={(v) => { if (v !== "own") onChange(v === "auto" ? "" : editorialLibraryUrl(v as EditorialImageKey)); }}
        >
          <SelectTrigger id={id}><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="auto">Automatisk bild utifrån ämne</SelectItem>
            {hasOwn && <SelectItem value="own">Egen bild</SelectItem>}
            {EDITORIAL_IMAGE_KEYS.map((k) => <SelectItem key={k} value={k}>Bildbibliotek: {EDITORIAL_IMAGES[k].label}</SelectItem>)}
          </SelectContent>
        </Select>
        <p className="text-xs text-muted-foreground">Utan egen bild väljs en standardbild automatiskt efter produkt, ämne och rubrik.</p>
        {(hasOwn || chosen) && <Button type="button" variant="outline" size="sm" onClick={() => onChange("")}>Använd automatisk bild</Button>}
      </div>
    </div>
  );
}
