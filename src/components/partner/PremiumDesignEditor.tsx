import { useEffect, useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ExternalLink, Loader2, Sparkles, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import PartnerBrandHeroCompact from "@/components/partner/PartnerBrandHeroCompact";
import { getAvailableTabs, TAB_META } from "@/components/partner/PartnerProductTabs";
import { usePartner } from "@/hooks/usePartners";
import { PARTNER_BRAND_THEMES } from "@/data/partnerBrandThemePrototype";
import { DESIGN_IMAGES } from "@/data/partnerDesignImages";
import { refreshPublishedPartnerDesigns } from "@/data/publishedPartnerDesigns";
import { productionBrandTheme } from "@/data/premiumProfileRollout";
import { guardHeroCopy } from "@/lib/editorialCopyCheck";
import { registeredFacts } from "@/lib/partnerBrandModel";
import { brandName } from "@/lib/premiumProfileView";
import { callPartnerDesigns, type SavedPartnerDesign } from "@/lib/partnerDesignApi";
import { checkPartnerDesign, DESIGN_MAX, designFromTheme, storeDesignPreview, themeFromDesign, type PartnerDesign } from "@/lib/partnerDesign";

interface Props { slug: string; name: string; token: string; saved?: SavedPartnerDesign; onClose: () => void; onSessionExpired: () => void }

const COLORS = [["background", "Bakgrundsfärg"], ["primary", "Huvudfärg"], ["secondary", "Accentfärg"]] as const;
const toBase64 = (file: File) => new Promise<string>((resolve, reject) => {
  const r = new FileReader();
  r.onload = () => resolve(String(r.result).split(",")[1] ?? "");
  r.onerror = () => reject(new Error("Bilden gick inte att läsa."));
  r.readAsDataURL(file);
});

export default function PremiumDesignEditor({ slug, name, token, saved, onClose, onSessionExpired }: Props) {
  const client = useQueryClient();
  const { data: partner, isLoading } = usePartner(slug);
  const base = PARTNER_BRAND_THEMES[slug];
  const initial = useMemo(() => saved?.draft ?? designFromTheme(brandName(name), base), [saved?.draft, name, base]);
  const [design, setDesign] = useState<PartnerDesign>(initial);
  const [stored, setStored] = useState(() => JSON.stringify(initial));
  const [brief, setBrief] = useState("");
  const [busy, setBusy] = useState<"save" | "publish" | "unpublish" | "upload" | "suggest" | null>(null);
  const [confirm, setConfirm] = useState<"publish" | "unpublish" | "leave" | null>(null);
  const [problems, setProblems] = useState<string[]>([]);
  const [undo, setUndo] = useState<PartnerDesign | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const dirty = JSON.stringify(design) !== stored;
  const set = (patch: Partial<PartnerDesign>) => { setDesign((d) => ({ ...d, ...patch })); setProblems([]); };
  const setImage = (patch: Partial<PartnerDesign["image"]>) => { setDesign((d) => ({ ...d, image: { ...d.image, ...patch } })); setProblems([]); };
  const points = [0, 1, 2].map((i) => design.differentiators[i] ?? "");
  const [px, py] = design.image.position.split(" ").map((v) => parseInt(v, 10) || 0);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  // Samma skydd som på profilen: text som saknar stöd i partnerns uppgifter visas inte för besökare.
  const guard = partner ? guardHeroCopy(design, partner, registeredFacts(partner)) : null;

  async function run<T>(kind: NonNullable<typeof busy>, work: () => Promise<T>): Promise<T | undefined> {
    setBusy(kind);
    try { return await work(); } catch (e) {
      if ((e as { status?: number }).status === 401) onSessionExpired();
      toast.error((e as Error).message);
    } finally { setBusy(null); }
  }
  const valid = () => { const { errors } = checkPartnerDesign(design); setProblems(errors); return errors.length === 0; };

  const store = (action: "save" | "publish") => valid() && run(action, async () => {
    const res = await callPartnerDesigns<{ design: PartnerDesign }>(token, { action, slug, design });
    setDesign(res.design); setStored(JSON.stringify(res.design)); setUndo(null);
    await client.invalidateQueries({ queryKey: ["partner-designs"] });
    if (action === "publish") await refreshPublishedPartnerDesigns();
    toast.success(action === "publish" ? "Designen är aktiverad på partnerns profil." : "Utkastet är sparat. Profilen är oförändrad.");
  });
  const restore = () => run("unpublish", async () => {
    await callPartnerDesigns(token, { action: "unpublish", slug });
    await client.invalidateQueries({ queryKey: ["partner-designs"] });
    await refreshPublishedPartnerDesigns();
    toast.success("Den tidigare designen visas igen. Utkastet finns kvar.");
  });
  const suggest = () => run("suggest", async () => {
    const res = await callPartnerDesigns<{ design: PartnerDesign }>(token, { action: "suggest", slug, brief, design });
    setUndo(design); set(res.design);
    toast.success("Förslaget är ifyllt. Granska det innan du sparar.");
  });
  const upload = (f?: File) => f && run("upload", async () => {
    if (f.size > 5 * 1024 * 1024) throw new Error("Bilden får vara högst 5 MB.");
    const res = await callPartnerDesigns<{ url: string }>(token, { action: "upload", slug, contentType: f.type, data: await toBase64(f) });
    setImage({ url: res.url, alt: "", position: "50% 40%" });
    toast.success("Bilden är uppladdad. Beskriv vad den visar.");
  });

  const counter = (value: string, max: number) => <span className={`text-xs ${value.length > max ? "text-destructive" : "text-muted-foreground"}`}>{value.length}/{max}</span>;
  const tabs = partner ? getAvailableTabs(partner) : [];
  const live = productionBrandTheme(slug);

  return <div className="space-y-6">
    <div className="flex flex-wrap items-center gap-3">
      <Button variant="ghost" onClick={() => (dirty ? setConfirm("leave") : onClose())}><ArrowLeft className="h-4 w-4" />Alla designer</Button>
      <h2 className="text-2xl font-semibold">Design för {name}</h2>
      <span className="text-sm text-muted-foreground">{dirty ? "Osparade ändringar" : saved?.published ? `Aktiverad från Redaktionen ${saved.published_at?.slice(0, 10)}` : live ? "Visar designen från tidigare" : "Ingen aktiverad design"}</span>
    </div>

    <section aria-label="Förhandsvisning av inledningen" className="overflow-hidden rounded-lg border border-border">
      {isLoading ? <p className="p-6 text-muted-foreground">Laddar partnerns uppgifter...</p> : partner && /^#[0-9a-f]{6}$/i.test(design.background)
        ? <div {...{ inert: "" }}><PartnerBrandHeroCompact
            theme={themeFromDesign(design, base)} name={design.name || name} slug={slug} logoUrl={(design.tone === base?.tone && base?.compact?.logo) || partner.logo_url} logoPlain={design.tone === base?.tone && Boolean(base?.compact?.logo)} logoOnDark={Boolean((partner as { logo_dark_bg?: boolean }).logo_dark_bg)}
            headline={guard?.headline ?? design.headline} intro={guard?.intro ?? design.intro} differentiators={guard?.differentiators ?? design.differentiators}
            differentiatorsLabel="Rubrik, ingress och punkter är sammanställda av d365.se och inte bekräftade av partnern"
            apps={tabs.map((k) => ({ key: k, label: TAB_META[k].short }))} image={design.image.url ? design.image : undefined}
            saved={false} onToggleSave={() => {}} onContact={() => {}} /></div>
        : <p className="p-6 text-muted-foreground">{partner ? "Ange en giltig bakgrundsfärg för att se inledningen." : "Partnern har ingen publicerad Premiumprofil att visa."}</p>}
    </section>
    {guard && guard.hidden.length > 0 && <div role="status" className="rounded-lg border border-border bg-muted p-4 text-sm">
      <p className="font-semibold">Visas inte för besökare, eftersom partnerns uppgifter saknar stöd för det:</p>
      <ul className="mt-2 list-disc space-y-1 pl-5">{guard.hidden.map((h) => <li key={h.text}>”{h.text}” ({h.reasons.join(", ")})</li>)}</ul>
    </div>}

    <section className="rounded-lg border border-border bg-card p-5">
      <h3 className="text-lg font-semibold">Beskriv vad du vill ha</h3>
      <p className="mt-1 text-sm text-muted-foreground">AI föreslår färger, rubrik, ingress och punkter utifrån din beskrivning och partnerns registrerade uppgifter. Inget sparas förrän du väljer det.</p>
      <Label htmlFor="design-brief" className="sr-only">Dina önskemål</Label>
      <Textarea id="design-brief" className="mt-3" rows={3} maxLength={2000} value={brief} onChange={(e) => setBrief(e.target.value)} placeholder="Till exempel: ljusare och varmare, lyft tillverkning och Business Central, huvudfärg #E4572E" />
      <div className="mt-3 flex flex-wrap gap-2">
        <Button onClick={suggest} disabled={busy !== null || brief.trim().length < 5}>{busy === "suggest" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}{busy === "suggest" ? "Tar fram förslag..." : "Föreslå design"}</Button>
        {undo && <Button variant="outline" onClick={() => { set(undo); setUndo(null); }}>Ångra förslaget</Button>}
      </div>
    </section>

    <div className="grid gap-6 lg:grid-cols-2">
      <section className="space-y-4 rounded-lg border border-border bg-card p-5">
        <h3 className="text-lg font-semibold">Texter</h3>
        <div><Label htmlFor="d-name">Visningsnamn</Label><Input id="d-name" value={design.name} onChange={(e) => set({ name: e.target.value })} /></div>
        <div><div className="flex justify-between"><Label htmlFor="d-headline">Rubrik</Label>{counter(design.headline, DESIGN_MAX.headline)}</div><Textarea id="d-headline" rows={2} value={design.headline} onChange={(e) => set({ headline: e.target.value })} /></div>
        <div><div className="flex justify-between"><Label htmlFor="d-intro">Ingress</Label>{counter(design.intro, DESIGN_MAX.intro)}</div><Textarea id="d-intro" rows={4} value={design.intro} onChange={(e) => set({ intro: e.target.value })} /></div>
        {points.map((p, i) => <div key={i}><div className="flex justify-between"><Label htmlFor={`d-point-${i}`}>Punkt {i + 1}</Label>{counter(p, DESIGN_MAX.differentiator)}</div><Input id={`d-point-${i}`} value={p} onChange={(e) => set({ differentiators: points.map((x, j) => (j === i ? e.target.value : x)) })} /></div>)}
      </section>

      <div className="space-y-6">
        <section className="space-y-4 rounded-lg border border-border bg-card p-5">
          <h3 className="text-lg font-semibold">Färger</h3>
          <div role="group" aria-label="Uttryck" className="flex gap-2">
            {([["dark", "Mörk med vit text"], ["light", "Ljus med mörk text"]] as const).map(([v, l]) => <Button key={v} size="sm" variant={design.tone === v ? "default" : "outline"} aria-pressed={design.tone === v} onClick={() => set({ tone: v })}>{l}</Button>)}
          </div>
          {COLORS.map(([key, label]) => <div key={key}><Label htmlFor={`d-${key}`}>{label}</Label><div className="flex gap-2">
            <input type="color" aria-label={`Välj ${label.toLowerCase()}`} className="h-10 w-14 shrink-0 cursor-pointer rounded-md border border-input bg-background p-1" value={/^#[0-9a-f]{6}$/i.test(design[key]) ? design[key] : "#000000"} onChange={(e) => set({ [key]: e.target.value })} />
            <Input id={`d-${key}`} value={design[key]} onChange={(e) => set({ [key]: e.target.value })} spellCheck={false} />
          </div></div>)}
        </section>

        <section className="space-y-4 rounded-lg border border-border bg-card p-5">
          <h3 className="text-lg font-semibold">Bild</h3>
          <p className="text-sm text-muted-foreground">Bilden märks alltid som illustrationsbild på profilen. Använd därför inte foton på partnerns medarbetare eller kunder.</p>
          <input ref={file} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" aria-label="Ladda upp bild" onChange={(e) => { void upload(e.target.files?.[0]); e.target.value = ""; }} />
          <Button variant="outline" disabled={busy !== null} onClick={() => file.current?.click()}>{busy === "upload" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}{busy === "upload" ? "Laddar upp..." : "Ladda upp egen bild"}</Button>
          <div role="group" aria-label="Bilder att välja bland" className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {[...(base?.compact ? [base.compact.image] : []), ...DESIGN_IMAGES].map((img) => <button key={img.url} type="button" aria-label={img.alt} aria-pressed={design.image.url === img.url} onClick={() => setImage({ url: img.url, alt: img.alt, position: img.position ?? "50% 40%" })}
              className={`overflow-hidden rounded-md border-2 ${design.image.url === img.url ? "border-primary" : "border-transparent"}`}><img src={img.url} alt="" loading="lazy" className="aspect-video w-full object-cover" /></button>)}
          </div>
          <div><Label htmlFor="d-alt">Vad visar bilden?</Label><Input id="d-alt" maxLength={DESIGN_MAX.alt} value={design.image.alt} onChange={(e) => setImage({ alt: e.target.value })} /></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><Label htmlFor="d-x">Utsnitt i sidled</Label><input id="d-x" type="range" min={0} max={100} value={px} onChange={(e) => setImage({ position: `${e.target.value}% ${py}%` })} className="w-full accent-primary" /></div>
            <div><Label htmlFor="d-y">Utsnitt i höjdled</Label><input id="d-y" type="range" min={0} max={100} value={py} onChange={(e) => setImage({ position: `${px}% ${e.target.value}%` })} className="w-full accent-primary" /></div>
          </div>
        </section>
      </div>
    </div>

    {problems.length > 0 && <ul role="alert" className="list-disc space-y-1 rounded-lg border border-destructive p-4 pl-8 text-sm text-destructive">{problems.map((p) => <li key={p}>{p}</li>)}</ul>}
    <div className="flex flex-wrap gap-2 border-t border-border pt-5">
      <Button onClick={() => store("save")} variant="outline" disabled={busy !== null}>{busy === "save" && <Loader2 className="h-4 w-4 animate-spin" />}Spara utkast</Button>
      <Button variant="outline" disabled={!partner} onClick={() => { if (valid()) { storeDesignPreview(slug, checkPartnerDesign(design).design); window.open(`/forhandsvisning/premiumprofil/${slug}/?utkast=1`, "_blank"); } }}><ExternalLink className="h-4 w-4" />Visa hela profilen</Button>
      <Button disabled={busy !== null || !partner} onClick={() => valid() && setConfirm("publish")}>{busy === "publish" && <Loader2 className="h-4 w-4 animate-spin" />}Aktivera på profilen</Button>
      {saved?.published && <Button variant="ghost" disabled={busy !== null} onClick={() => setConfirm("unpublish")}>Återställ tidigare design</Button>}
    </div>

    <AlertDialog open={confirm !== null} onOpenChange={(open) => { if (!open) setConfirm(null); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{confirm === "publish" ? `Aktivera designen för ${name}?` : confirm === "unpublish" ? "Återställa tidigare design?" : "Lämna utan att spara?"}</AlertDialogTitle>
          <AlertDialogDescription>{confirm === "publish" ? "Besökarna ser den nya inledningen på partnerns profil och kort direkt. Partnerns egna uppgifter ändras inte." : confirm === "unpublish" ? "Besökarna ser åter den design som gällde innan. Utkastet finns kvar här." : "Ändringarna som inte är sparade försvinner."}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Avbryt</AlertDialogCancel>
          <AlertDialogAction onClick={() => { if (confirm === "publish") void store("publish"); else if (confirm === "unpublish") void restore(); else onClose(); }}>{confirm === "publish" ? "Aktivera" : confirm === "unpublish" ? "Återställ" : "Lämna"}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>;
}
