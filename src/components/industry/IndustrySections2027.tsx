import { useEffect, useRef, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ChevronDown } from "lucide-react";
import { nowrapBrand } from "@/lib/nowrapBrand";
import type { IndustryTheme } from "@/data/industryThemePrototype";
import type { IndustryPage } from "@/hooks/useIndustryPage";

const WRAP = "container mx-auto max-w-6xl px-4";
const EYEBROW = "text-[11px] font-semibold uppercase tracking-[0.16em] text-[color:var(--ia)]";
const STEP = "group flex flex-col rounded-lg border border-border bg-background p-6 transition hover:border-[color:var(--ia)] hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--ia)]";
const STEP_LINK = "mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary";

/**
 * Branschsidor 2027: branschens förutsättningar och vägen vidare, ur branschsidans befintliga innehåll.
 * Sidan pekar inte ut produkter utifrån bransch; besökaren väljer själv behovsguiden eller partnerlistan.
 */
export default function IndustrySections2027({ page, theme, industrySlug, noPartners = false, onHelp }: { page: IndustryPage; theme: IndustryTheme; industrySlug?: string; /** Branschen saknar registrerade partners: vägvalet leder till rådgivningen i stället för en tom lista. */ noPartners?: boolean; onHelp?: () => void }) {
  const vars = { "--ia": `hsl(${theme.accent})` } as CSSProperties;
  const lead = page.challenges.slice(0, 3);
  const processes = useRef<HTMLDetailsElement>(null);
  // Länken från inledningen ska visa processerna direkt, inte bara hoppa till en stängd rubrik.
  useEffect(() => {
    const open = () => { if (window.location.hash === "#processer" && processes.current) processes.current.open = true; };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, []);
  return (
    <div style={vars}>
      {(lead.length > 0 || page.processes.length > 0) && (
        <section aria-labelledby="forutsattningar" className="border-b border-border bg-card py-10 sm:py-12">
          <div className={WRAP}>
            <p className={EYEBROW}>Branschens förutsättningar</p>
            <h2 id="forutsattningar" className="mt-2 text-2xl font-bold sm:text-3xl">Vad behöver er verksamhet kunna hantera?</h2>
            {lead.length > 0 && (
              <ul className="mt-6 grid gap-4 md:grid-cols-3">
                {lead.map((c) => (
                  <li key={c.title} className="rounded-lg border border-border bg-background p-5">
                    <span aria-hidden className="block h-0.5 w-8 bg-[var(--ia)]" />
                    <h3 className="mt-3 text-lg font-semibold leading-snug">{c.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{nowrapBrand(c.description)}</p>
                  </li>
                ))}
              </ul>
            )}
            {page.processes.length > 0 && (
              <details ref={processes} id="processer" className="group/d mt-6 scroll-mt-28 rounded-lg border border-border bg-background">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-semibold [&::-webkit-details-marker]:hidden">
                  <span>Fördjupning i branschens affärsprocesser <span className="font-normal text-muted-foreground">({page.processes.length})</span></span>
                  <ChevronDown aria-hidden className="h-4 w-4 shrink-0 transition-transform group-open/d:rotate-180" />
                </summary>
                <ul className="grid gap-x-8 px-5 pb-2 sm:grid-cols-2">
                  {page.processes.map((p) => (
                    <li key={p.title} className="border-t border-border py-4">
                      <h3 className="font-semibold">{p.title}</h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{nowrapBrand(p.description)}</p>
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </div>
        </section>
      )}

      <section aria-labelledby="nasta-steg-rubrik" className="border-b border-border py-10 sm:py-12">
        <div className={WRAP}>
          <h2 id="nasta-steg-rubrik" className="text-2xl font-bold sm:text-3xl">Vilket är ert nästa steg?</h2>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <Link to={industrySlug ? `/kom-igang/?bransch=${industrySlug}` : "/kom-igang/"} className={STEP}>
              <h3 className="text-lg font-semibold">Utforska möjliga lösningar</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Utgå från era verksamhetsbehov och se vilka applikationer och lösningar som kan vara relevanta. Branschen följer med som ett förslag som ni kan bekräfta eller ändra.</p>
              <span className={STEP_LINK}>Starta behovsguiden <ArrowRight aria-hidden className="h-4 w-4 transition-transform group-hover:translate-x-0.5" /></span>
            </Link>
{noPartners && onHelp ? (
              <button type="button" onClick={onHelp} className={`${STEP} text-left`}>
                <h3 className="text-lg font-semibold">Få hjälp att hitta rätt partner</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Inga partners är registrerade inom branschen just nu. Berätta kort om er verksamhet och era behov, så hjälper Thomas Laine er att hitta partners med relevant kompetens. Kostnadsfritt, och ingen partner kontaktas utan ert godkännande.</p>
                <span className={STEP_LINK}>Beskriv era behov <ArrowRight aria-hidden className="h-4 w-4 transition-transform group-hover:translate-x-0.5" /></span>
              </button>
            ) : (
            <a href="#partners" className={STEP}>
              <h3 className="text-lg font-semibold">Hitta rätt partner</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Ni vet redan vilken produkt eller kompetens ni söker. Förfina urvalet inom branschen med produkt, företagsstorlek, omsättning och geografi.</p>
              <span className={STEP_LINK}>Utforska partners <ArrowRight aria-hidden className="h-4 w-4 transition-transform group-hover:translate-x-0.5" /></span>
            </a>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
