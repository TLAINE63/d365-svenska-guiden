import { Link } from "react-router-dom";
import { BRAND_PREVIEW_NEXT, BRAND_PREVIEW_PARTNERS, PARTNER_BRAND_THEMES } from "@/data/partnerBrandThemePrototype";
import { ACTIVE_PROFILES } from "@/data/premiumProfileRollout";

/** Read-only gallery shared by Redaktion and the existing preview overview. */
export default function PremiumDesignGallery() {
  const names = new Map([...BRAND_PREVIEW_PARTNERS, ...BRAND_PREVIEW_NEXT].map(p => [p.slug, p.name]));
  const entries = Object.entries(PARTNER_BRAND_THEMES).filter(([, theme]) => Boolean(theme.compact));
  const groups = [
    { title: "Aktiverad Premiumdesign", note: "Designen är aktiverad i sajtens profilmall. Partnerns publiceringsnivå styr om profilen visas för besökare.", entries: entries.filter(([slug]) => ACTIVE_PROFILES.includes(slug)) },
    { title: "Designförslag att granska", note: "Förberedda förslag som inte är aktiverade. Att öppna förhandsvisningen publicerar ingenting.", entries: entries.filter(([slug]) => !ACTIVE_PROFILES.includes(slug)) },
  ];
  return <div className="space-y-8">
    <div className="rounded-lg border border-border bg-card p-5">
      <h2 className="text-2xl font-semibold">Premiumdesign</h2>
      <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">Granska partnerns färger, huvudbudskap och illustrationsbild. Öppna hela profilen för att se den gemensamma designen och växla mellan befintliga visningsvarianter. Valen i förhandsvisningen sparas inte och ändrar inte publicerade profiler.</p>
    </div>
    {groups.map(group => <section key={group.title}>
      <h3 className="text-xl font-semibold">{group.title} ({group.entries.length})</h3>
      <p className="mt-1 text-sm text-muted-foreground">{group.note}</p>
      {group.entries.length === 0 ? <p className="mt-4 text-sm text-muted-foreground">Inga profiler i den här gruppen.</p> : <ul className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {group.entries.map(([slug, theme]) => <li key={slug}>
          <Link to={`/forhandsvisning/premiumprofil/${slug}/`} className="group block h-full overflow-hidden rounded-lg border border-border bg-card transition-shadow hover:shadow-md">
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
        </li>)}
      </ul>}
    </section>)}
  </div>;
}