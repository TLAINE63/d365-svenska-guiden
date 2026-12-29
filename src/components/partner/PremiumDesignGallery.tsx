import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import PremiumDesignEditor from "@/components/partner/PremiumDesignEditor";
import { usePublishedPartnerDesigns } from "@/data/publishedPartnerDesigns";
import { productionBrandTheme } from "@/data/premiumProfileRollout";
import { callPartnerDesigns, type SavedPartnerDesign } from "@/lib/partnerDesignApi";
import { themeFromDesign } from "@/lib/partnerDesign";
import { BRAND_PREVIEW_NEXT, BRAND_PREVIEW_PARTNERS, PARTNER_BRAND_THEMES } from "@/data/partnerBrandThemePrototype";
import { ACTIVE_PROFILES } from "@/data/premiumProfileRollout";

interface Props { token?: string | null; partners?: { slug: string; name: string }[]; onSessionExpired?: () => void }

/** Gallery shared by Redaktion and the preview overview. Editing requires the admin token that only Redaktion passes. */
export default function PremiumDesignGallery({ token, partners = [], onSessionExpired = () => {} }: Props) {
  const live = usePublishedPartnerDesigns();
  const [editing, setEditing] = useState<string | null>(null);
  const saved = useQuery({ queryKey: ["partner-designs", token], enabled: Boolean(token), queryFn: () => callPartnerDesigns<{ designs: SavedPartnerDesign[] }>(token!, { action: "list" }) });
  const savedBySlug = new Map((saved.data?.designs ?? []).map(d => [d.partner_slug, d]));
  const names = new Map([...BRAND_PREVIEW_PARTNERS, ...BRAND_PREVIEW_NEXT, ...partners].map(p => [p.slug, p.name]));
  const slugs = [...new Set([...Object.keys(PARTNER_BRAND_THEMES), ...live.keys(), ...savedBySlug.keys()])];
  const entries = slugs.flatMap(slug => {
    const draft = savedBySlug.get(slug)?.draft;
    const theme = productionBrandTheme(slug) ?? PARTNER_BRAND_THEMES[slug] ?? (draft ? themeFromDesign(draft) : undefined);
    return theme?.compact ? [[slug, theme] as const] : [];
  });
  const isActive = (slug: string) => ACTIVE_PROFILES.includes(slug) || live.has(slug);

  if (editing && token) return <PremiumDesignEditor key={editing} slug={editing} name={names.get(editing) ?? editing} token={token} saved={savedBySlug.get(editing)} onClose={() => setEditing(null)} onSessionExpired={onSessionExpired} />;
  const groups = [
    { title: "Aktiverad Premiumdesign", note: "Designen är aktiverad i sajtens profilmall. Partnerns publiceringsnivå styr om profilen visas för besökare.", entries: entries.filter(([slug]) => isActive(slug)) },
    { title: "Designförslag att granska", note: "Förberedda förslag som inte är aktiverade. Att öppna förhandsvisningen publicerar ingenting.", entries: entries.filter(([slug]) => !isActive(slug)) },
  ];
  return <div className="space-y-8">
    <div className="rounded-lg border border-border bg-card p-5">
      <h2 className="text-2xl font-semibold">Premiumdesign</h2>
      <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">{token ? "Skapa en ny design eller gör om en befintlig med egna färger, texter och bild. Du ser resultatet direkt, sparar som utkast och aktiverar när du är nöjd. Partnerns egna uppgifter ändras aldrig." : "Granska partnerns färger, huvudbudskap och illustrationsbild. Valen i förhandsvisningen sparas inte och ändrar inte publicerade profiler."}</p>
      {token && <div className="mt-5 max-w-sm">
        <Label htmlFor="design-partner">Skapa eller gör om design för</Label>
        <Select value="" onValueChange={setEditing} disabled={!saved.data}><SelectTrigger id="design-partner"><SelectValue placeholder={saved.isPending ? "Laddar..." : "Välj partner"} /></SelectTrigger><SelectContent>
          {[...partners].sort((a, b) => a.name.localeCompare(b.name, "sv")).map(p => <SelectItem key={p.slug} value={p.slug}>{p.name}{isActive(p.slug) ? "" : " (ingen design ännu)"}</SelectItem>)}
        </SelectContent></Select>
        {saved.isError && <p role="alert" className="mt-2 text-sm text-destructive">{saved.error.message} <button type="button" className="underline" onClick={() => saved.refetch()}>Försök igen</button></p>}
      </div>}
    </div>
    {groups.map(group => <section key={group.title}>
      <h3 className="text-xl font-semibold">{group.title} ({group.entries.length})</h3>
      <p className="mt-1 text-sm text-muted-foreground">{group.note}</p>
      {group.entries.length === 0 ? <p className="mt-4 text-sm text-muted-foreground">Inga profiler i den här gruppen.</p> : <ul className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {group.entries.map(([slug, theme]) => <li key={slug} className="flex flex-col gap-2">
          <Link to={`/forhandsvisning/premiumprofil/${slug}/`} className="group block flex-1 overflow-hidden rounded-lg border border-border bg-card transition-shadow hover:shadow-md">
            <span className="relative block h-36 overflow-hidden" style={{ background: theme.background }}>
              <img src={theme.compact!.image.url} alt="" aria-hidden loading="lazy" className="absolute inset-y-0 right-0 h-full w-2/3 object-cover" style={{ objectPosition: theme.compact!.image.position }} />
              <span aria-hidden className="absolute inset-0" style={{ background: `linear-gradient(90deg, ${theme.background} 30%, transparent 75%)` }} />
              <span aria-hidden className="absolute inset-x-0 top-0 h-1.5" style={{ background: `linear-gradient(90deg, ${theme.primary} 0 70%, ${theme.secondary} 70% 100%)` }} />
              <span className="absolute bottom-3 left-4 text-lg font-semibold" style={{ color: theme.tone === "dark" ? "#fff" : "#1f2a33" }}>{names.get(slug) ?? theme.compact!.name ?? slug}</span>
            </span>
            <span className="block p-4">
              <span className="block font-semibold leading-snug">{theme.compact!.headline}</span>
              <span className="mt-1 block text-sm text-muted-foreground">Illustrationsbild, inte partnerns medarbetare eller kundprojekt.</span>
              <span className="mt-3 block text-sm font-semibold text-primary underline underline-offset-4">Öppna förhandsvisningen</span>
            </span>
          </Link>
          {token && saved.data && partners.some(p => p.slug === slug) && <Button variant="outline" size="sm" onClick={() => { setEditing(slug); window.scrollTo({ top: 0 }); }} aria-label={`Gör om designen för ${names.get(slug) ?? slug}`}><Pencil className="h-4 w-4" />Gör om designen{savedBySlug.get(slug) && JSON.stringify(savedBySlug.get(slug)!.draft) !== JSON.stringify(savedBySlug.get(slug)!.published) ? " (utkast finns)" : ""}</Button>}
        </li>)}
      </ul>}
    </section>)}
  </div>;
}