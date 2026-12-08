import type { CSSProperties } from "react";
import { nowrapBrand } from "@/lib/nowrapBrand";
import { D365_PRODUCT_BRANDING } from "@/data/d365ProductBranding";
import type { IndustryTheme } from "@/data/industryThemePrototype";
import type { IndustryPage } from "@/hooks/useIndustryPage";

const WRAP = "container mx-auto max-w-6xl px-4";
const EYEBROW = "text-[11px] font-semibold uppercase tracking-[0.16em] text-[color:var(--ia)]";

/** Ikon för en applikation, bara när namnet finns i sajtens gemensamma produktregister. */
function appIcon(app: string): string | undefined {
  return (D365_PRODUCT_BRANDING[app] ?? D365_PRODUCT_BRANDING[app === "Finance & Supply Chain" ? "Finance & SCM" : app])?.icon;
}

/** Branschsidor 2027: de avsnitt som lyfts fram ur branschsidans befintliga innehåll. Avsnitt utan innehåll visas inte. */
export default function IndustrySections2027({ page, theme }: { page: IndustryPage; theme: IndustryTheme }) {
  const vars = { "--ia": `hsl(${theme.accent})` } as CSSProperties;
  const lead = page.challenges.slice(0, 3);
  return (
    <div style={vars}>
      {lead.length > 0 && (
        <section aria-labelledby="avgor-valet" className="border-b border-border bg-card py-10 sm:py-12">
          <div className={WRAP}>
            <p className={EYEBROW}>Branschens förutsättningar</p>
            <h2 id="avgor-valet" className="mt-2 text-2xl font-bold sm:text-3xl">Vad avgör valet av lösning?</h2>
            <ol className="mt-6 grid gap-4 md:grid-cols-3">
              {lead.map((c, i) => (
                <li key={c.title} className="rounded-lg border border-border bg-background p-5">
                  <span aria-hidden className="text-sm font-semibold tabular-nums text-[color:var(--ia)]">{String(i + 1).padStart(2, "0")}</span>
                  <h3 className="mt-1 text-lg font-semibold leading-snug">{c.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{nowrapBrand(c.description)}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      {page.processes.length > 0 && (
        <section id="processer" aria-labelledby="processer-rubrik" className="scroll-mt-28 border-b border-border py-10 sm:py-12">
          <div className={`${WRAP} split-row`}>
            <h2 id="processer-rubrik" className="mb-5 text-2xl font-bold sm:text-3xl">
              <span className={`${EYEBROW} mb-2 block font-sans`}>Affärsprocesser</span>
              Det här behöver lösningen klara
            </h2>
            <ul className="grid gap-x-8 sm:grid-cols-2">
              {page.processes.map((p) => (
                <li key={p.title} className="border-t border-border py-4">
                  <h3 className="flex items-baseline gap-2 font-semibold"><span aria-hidden className="h-1.5 w-1.5 shrink-0 -translate-y-0.5 rounded-full bg-[var(--ia)]" />{p.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{nowrapBrand(p.description)}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {page.applications.length > 0 && (
        <section aria-labelledby="losningar-rubrik" className="border-b border-border bg-card py-10 sm:py-12">
          <div className={WRAP}>
            <p className={EYEBROW}>Produktalternativ</p>
            <h2 id="losningar-rubrik" className="mt-2 text-2xl font-bold sm:text-3xl">{nowrapBrand("Vilka Dynamics 365-lösningar passar?")}</h2>
            <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {page.applications.map((a) => {
                const icon = appIcon(a.app);
                return (
                  <li key={a.app} className="flex flex-col rounded-lg border border-border bg-background p-5">
                    <div className="flex items-center gap-2.5">
                      {icon && <img src={icon} alt="" aria-hidden className="h-7 w-7" />}
                      <h3 className="font-semibold leading-tight">{nowrapBrand(a.app)}</h3>
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{nowrapBrand(a.relevance)}</p>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      )}
    </div>
  );
}
