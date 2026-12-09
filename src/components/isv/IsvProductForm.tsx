import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { groupedCategories, categoryLabelSv } from "@/lib/isvCategoryLabels";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { useRef, useState } from "react";
import { Package, Building2, Handshake, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ISV_PRODUCTS, ISV_INDUSTRIES } from "@/data/isvProfileOptions";
import IsvPartnerPicker from "@/components/IsvPartnerPicker";

export const DELIVERY_OPTIONS: { value: string; label: string }[] = [
  { value: "native_isv", label: "Inbyggd i Dynamics 365 (app/tillägg)" },
  { value: "external_saas", label: "Externt system med integration" },
  { value: "integration_layer", label: "Integrationsplattform/koppling" },
  { value: "industry_solution", label: "Branschlösning" },
];
/** Samma tak som servern tillämpar på produktbilder. */
export const GALLERY_MAX = 12;
export const GEO_OPTIONS = ["Sverige", "Norden", "Europa", "Global"];

export interface ProductFormState {
  name: string;
  category: string;
  short_description: string;
  what: string;
  when_fits: string;
  use_cases: string;
  combos: string;
  products: string[];
  industries: string[];
  partner_slugs: string[];
  vendor_website: string;
  delivery_model: string;
  geo: string[];
  contact_name: string;
  contact_email: string;
  sales_contact_name?: string;
  sales_contact_email?: string;
  sales_contact_phone?: string;
  sales_contact_photo_url?: string;
  notes: string;
  confirm_information: boolean;
  request_publication: boolean;
  product_gallery?: { url: string; caption: string }[];
  demo_video_url?: string;
  product_features?: { title: string; text: string }[];
  integration_evidence?: { application: string; statement: string; sourceUrl: string; reviewed: boolean }[];
  partner_evidence?: { partnerSlug: string; statement: string; sourceUrl: string; reviewed: boolean }[];
}

export const emptyProductForm: ProductFormState = {
  name: "",
  category: "",
  short_description: "",
  what: "",
  when_fits: "",
  use_cases: "",
  combos: "",
  products: [],
  industries: [],
  partner_slugs: [],
  vendor_website: "",
  delivery_model: "",
  geo: [],
  contact_name: "",
  contact_email: "",
  notes: "",
  confirm_information: false,
  request_publication: false,
};

export const toLines = (v: string) => v.split("\n").map((x) => x.trim()).filter(Boolean);

export const productFormValid = (f: ProductFormState, isNew: boolean) =>
  f.products.length > 0 && !!(f.short_description.trim() || f.what.trim()) && (!isNew || !!f.name.trim());

interface Props {
  form: ProductFormState;
  setForm: (f: ProductFormState) => void;
  /** Ny produkt: visar namn, kategori och "skicka för publicering". */
  isNew?: boolean;
  /** Dölj kontaktkortet (leverantörsläget har kontakt i leverantörsprofilen). */
  hideContact?: boolean;
  categories?: string[];
  /** Laddar upp säljarens foto och returnerar bildens adress. */
  onUploadPhoto?: (file: File) => Promise<string | null>;
  /** Laddar upp en produktbild och returnerar bildens adress. */
  onUploadImage?: (file: File) => Promise<string | null>;
}

/** Produktformuläret i leverantörens självservice. Inget publiceras utan redaktionens granskning. */
export default function IsvProductForm({ form, setForm, isNew = false, hideContact = false, categories = [], onUploadPhoto, onUploadImage }: Props) {
  const toggle = (key: "products" | "industries" | "geo", value: string) =>
    setForm({ ...form, [key]: form[key].includes(value) ? form[key].filter((v) => v !== value) : [...form[key], value] });
  const sel = "w-full h-10 rounded-md border border-input bg-background px-3 text-sm";
  const gallery = form.product_gallery || [];
  const [uploading, setUploading] = useState(false);
  // Uppladdningen tar tid: skriv alltid till det senaste formulärläget så att inget annat fält tappas.
  const latest = useRef(form);
  latest.current = form;
  const setGallery = (product_gallery: { url: string; caption: string }[]) => setForm({ ...latest.current, product_gallery });
  const addImages = async (files: FileList | null) => {
    if (!files?.length || !onUploadImage) return;
    setUploading(true);
    try {
      for (const file of Array.from(files)) {
        const current = latest.current.product_gallery || [];
        if (current.length >= GALLERY_MAX) break;
        const url = await onUploadImage(file);
        if (url) {
          const next = { ...latest.current, product_gallery: [...(latest.current.product_gallery || []), { url, caption: "" }] };
          latest.current = next;
          setForm(next);
        }
      }
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Produktmaterial och dokumentation</h2>
        <div>
          <p className="text-sm font-medium">Produktbilder</p>
          <p className="mt-1 text-sm text-muted-foreground">Ladda upp skärmbilder eller produktbilder (PNG, JPG eller WebP, högst 4 MB per bild, upp till {GALLERY_MAX} bilder). Den första bilden visas på produktkortet. Bilderna visas för besökare när redaktionen har godkänt dem och produkten har ISV Presence.</p>
          {gallery.length > 0 && (
            <ul className="mt-3 grid gap-3 sm:grid-cols-2">
              {gallery.map((img, n) => (
                <li key={img.url} className="rounded-md border border-border p-3">
                  <img src={img.url} alt={img.caption || `Produktbild ${n + 1}`} className="aspect-video w-full rounded bg-muted object-contain" />
                  {n === 0 && <p className="mt-2 text-xs font-medium text-muted-foreground">Visas på produktkortet</p>}
                  <Label htmlFor={`vendor-gallery-caption-${n}`} className="mt-2 block">Bildtext (valfritt)</Label>
                  <Input id={`vendor-gallery-caption-${n}`} value={img.caption} maxLength={300} onChange={(e) => setGallery(gallery.map((g, k) => (k === n ? { ...g, caption: e.target.value } : g)))} />
                  <div className="mt-2 flex flex-wrap gap-2">
                    {n > 0 && <Button type="button" variant="outline" size="sm" onClick={() => setGallery([img, ...gallery.filter((_, k) => k !== n)])}>Visa först</Button>}
                    <Button type="button" variant="ghost" size="sm" onClick={() => setGallery(gallery.filter((_, k) => k !== n))}><Trash2 className="h-4 w-4" />Ta bort</Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {onUploadImage && gallery.length < GALLERY_MAX && (
            <div className="mt-3">
              <Label htmlFor="vendor-gallery-upload">Lägg till bilder</Label>
              <Input id="vendor-gallery-upload" type="file" multiple accept="image/png,image/jpeg,image/webp" disabled={uploading} onChange={(e) => { addImages(e.target.files); e.target.value = ""; }} />
              {uploading && <p className="mt-1 text-xs text-muted-foreground">Laddar upp…</p>}
            </div>
          )}
        </div>
        <div>
          <Label htmlFor="vendor-video">Kort videodemo (länk)</Label>
          <Input id="vendor-video" type="url" inputMode="url" placeholder="https://www.youtube.com/watch?v=…" maxLength={500} value={form.demo_video_url || ""} onChange={(e) => setForm({ ...form, demo_video_url: e.target.value })} />
          <p className="mt-1 text-sm text-muted-foreground">Klistra in en länk som börjar med https://, gärna en demo på högst ett par minuter. YouTube-filmer spelas direkt på produktsidan, andra länkar visas som en knapp. Produktkortet märks med Videodemo.</p>
          {form.demo_video_url?.trim() && !/^https:\/\/\S+$/i.test(form.demo_video_url.trim()) && <p role="alert" className="mt-1 text-sm text-destructive">Länken måste börja med https://</p>}
        </div>
        <div><Label htmlFor="vendor-features">Funktioner, en per rad: rubrik | beskrivning</Label><Textarea id="vendor-features" value={(form.product_features || []).map(i => `${i.title} | ${i.text}`).join('\n')} onChange={e => setForm({ ...form, product_features: toLines(e.target.value).map(l => { const [title, ...text] = l.split('|'); return { title: title.trim(), text: text.join('|').trim() }; }) })} /></div>
        <div><Label htmlFor="vendor-integration">Integrationsdokumentation, en per rad: applikation | vad som styrks | https://källa</Label><Textarea id="vendor-integration" value={(form.integration_evidence || []).map(i => `${i.application} | ${i.statement} | ${i.sourceUrl}`).join('\n')} onChange={e => setForm({ ...form, integration_evidence: toLines(e.target.value).map(l => { const [application = '', statement = '', sourceUrl = ''] = l.split('|').map(v => v.trim()); return { application, statement, sourceUrl, reviewed: false }; }) })} /></div>
        <div><Label htmlFor="vendor-partner-evidence">Partnerdokumentation, en per rad: partnerns adressnamn | relation | https://källa</Label><Textarea id="vendor-partner-evidence" value={(form.partner_evidence || []).map(i => `${i.partnerSlug} | ${i.statement} | ${i.sourceUrl}`).join('\n')} onChange={e => setForm({ ...form, partner_evidence: toLines(e.target.value).map(l => { const [partnerSlug = '', statement = '', sourceUrl = ''] = l.split('|').map(v => v.trim()); return { partnerSlug, statement, sourceUrl, reviewed: false }; }) })} /></div>
      </section>
      {isNew && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Ny produkt</CardTitle>
          </CardHeader>
          <CardContent className="grid sm:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="isv-new-name">Produktens namn</Label>
              <Input id="isv-new-name" value={form.name} maxLength={200} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <Label htmlFor="isv-new-cat">Kategori</Label>
              <select id="isv-new-cat" className={sel} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                <option value="">Välj kategori</option>
                {groupedCategories(categories).map((g) => (
                  <optgroup key={g.label} label={g.label}>
                    {g.categories.map((c) => <option key={c} value={c}>{categoryLabelSv(c)}</option>)}
                  </optgroup>
                ))}
              </select>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Package className="w-4 h-4" /> Produktinriktning
          </CardTitle>
          <CardDescription>Vilka Dynamics 365-applikationer är lösningen byggd för? (minst en)</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-2">
            {ISV_PRODUCTS.map((p) => (
              <label key={p} className="flex items-center gap-2 text-sm cursor-pointer">
                <Checkbox checked={form.products.includes(p)} onCheckedChange={() => toggle("products", p)} />
                {p}
              </label>
            ))}
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="isv-delivery">Integrationstyp</Label>
              <select id="isv-delivery" className={sel} value={form.delivery_model} onChange={(e) => setForm({ ...form, delivery_model: e.target.value })}>
                <option value="">Välj (valfritt)</option>
                {DELIVERY_OPTIONS.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
              </select>
            </div>
            <div>
              <span className="text-sm font-medium leading-none">Tillgänglig i</span>
              <div className="flex flex-wrap gap-3 mt-2">
                {GEO_OPTIONS.map((g) => (
                  <label key={g} className="flex items-center gap-2 text-sm cursor-pointer">
                    <Checkbox checked={form.geo.includes(g)} onCheckedChange={() => toggle("geo", g)} />
                    {g}
                  </label>
                ))}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Building2 className="w-4 h-4" /> Branschinriktning
          </CardTitle>
          <CardDescription>Kryssa i de branscher lösningen passar för. Lämna tomt om den är generell.</CardDescription>
        </CardHeader>
        <CardContent className="grid sm:grid-cols-2 gap-2">
          {ISV_INDUSTRIES.map((i) => (
            <label key={i} className="flex items-center gap-2 text-sm cursor-pointer">
              <Checkbox checked={form.industries.includes(i)} onCheckedChange={() => toggle("industries", i)} />
              {i}
            </label>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Handshake className="w-4 h-4" /> Återförsäljare (ÅF)
          </CardTitle>
          <CardDescription>Vilka Dynamics&nbsp;365-partners är återförsäljare av produkten? De visas på produktens sida och på partnerns profil under respektive produkt.</CardDescription>
        </CardHeader>
        <CardContent>
          <IsvPartnerPicker value={form.partner_slugs} products={form.products} onChange={(partner_slugs) => setForm({ ...form, partner_slugs })} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Beskrivning</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="isv-short">Kort beskrivning (en rad, visas på kortet)</Label>
            <Input id="isv-short" value={form.short_description} maxLength={400} onChange={(e) => setForm({ ...form, short_description: e.target.value })} />
          </div>
          <div>
            <Label htmlFor="isv-what">Vad lösningen är</Label>
            <Textarea id="isv-what" rows={4} value={form.what} onChange={(e) => setForm({ ...form, what: e.target.value })} />
          </div>
          <div>
            <Label htmlFor="isv-when">När den passar</Label>
            <Textarea id="isv-when" rows={3} value={form.when_fits} onChange={(e) => setForm({ ...form, when_fits: e.target.value })} />
          </div>
          <div>
            <Label htmlFor="isv-use">Vad den används till (en per rad)</Label>
            <Textarea id="isv-use" rows={4} value={form.use_cases} onChange={(e) => setForm({ ...form, use_cases: e.target.value })} />
          </div>
          <div>
            <Label htmlFor="isv-combos">Vanliga kombinationer (en per rad)</Label>
            <Textarea id="isv-combos" rows={3} value={form.combos} onChange={(e) => setForm({ ...form, combos: e.target.value })} />
          </div>
          <div>
            <Label htmlFor="isv-web">Produktens webbplats</Label>
            <Input id="isv-web" placeholder="https://" value={form.vendor_website} onChange={(e) => setForm({ ...form, vendor_website: e.target.value })} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Säljkontakt för den här produkten</CardTitle>
          <CardDescription>Fyll i om produkten har en egen säljare, till exempel en för Business Central och en annan för CRM. Lämnas tomt gäller leverantörens kontakt.</CardDescription>
        </CardHeader>
        <CardContent className="grid sm:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="isv-sname">Säljarens namn</Label>
            <Input id="isv-sname" value={form.sales_contact_name || ""} onChange={(e) => setForm({ ...form, sales_contact_name: e.target.value })} />
          </div>
          <div>
            <Label htmlFor="isv-smail">E-post</Label>
            <Input id="isv-smail" type="email" value={form.sales_contact_email || ""} onChange={(e) => setForm({ ...form, sales_contact_email: e.target.value })} />
          </div>
          <div>
            <Label htmlFor="isv-sphone">Telefon</Label>
            <Input id="isv-sphone" value={form.sales_contact_phone || ""} onChange={(e) => setForm({ ...form, sales_contact_phone: e.target.value })} />
          </div>
          {onUploadPhoto && (
            <div>
              <Label htmlFor="isv-sphoto">Foto på säljaren (JPG, PNG eller WebP, max 2 MB)</Label>
              <div className="flex items-center gap-3">
                {form.sales_contact_photo_url && <img src={form.sales_contact_photo_url} alt="Säljare" className="h-12 w-12 object-cover rounded-full border" />}
                <Input id="isv-sphoto" type="file" accept="image/png,image/jpeg,image/webp" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; const u = await onUploadPhoto(f); if (u) setForm({ ...form, sales_contact_photo_url: u }); }} />
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {!hideContact && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Kontakt</CardTitle>
            <CardDescription>Publiceras inte, används av redaktionen vid frågor.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="isv-cname">Kontaktperson</Label>
                <Input id="isv-cname" value={form.contact_name} onChange={(e) => setForm({ ...form, contact_name: e.target.value })} />
              </div>
              <div>
                <Label htmlFor="isv-cmail">E-post</Label>
                <Input id="isv-cmail" type="email" value={form.contact_email} onChange={(e) => setForm({ ...form, contact_email: e.target.value })} />
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="pt-6 space-y-4">
          <div>
            <Label htmlFor="isv-notes">Övrigt till redaktionen</Label>
            <Textarea id="isv-notes" rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </div>
          <label className="flex items-start gap-2 text-sm cursor-pointer">
            <Checkbox className="mt-0.5" checked={form.confirm_information} onCheckedChange={(v) => setForm({ ...form, confirm_information: !!v })} />
            <span>Vi bekräftar att uppgifterna om produkten stämmer. Redaktionen granskar uppgifterna innan produkten kan visas som Verifierad tilläggslösning.</span>
          </label>
          {isNew && (
            <label className="flex items-start gap-2 text-sm cursor-pointer">
              <Checkbox className="mt-0.5" checked={form.request_publication} onCheckedChange={(v) => setForm({ ...form, request_publication: !!v })} />
              <span>Skicka produkten för publicering. Redaktionen granskar innan den visas i katalogen.</span>
            </label>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
