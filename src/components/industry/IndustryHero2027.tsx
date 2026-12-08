import type { CSSProperties } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Building2 } from "lucide-react";
import { nowrapBrand } from "@/lib/nowrapBrand";
import { INDUSTRY_IMAGE_ORIGIN_LABEL } from "@/data/industryImages";
import { industryPartnerCta } from "@/lib/industryPartnerCta";
import type { IndustryTheme } from "@/data/industryThemePrototype";

interface Props {
  theme: IndustryTheme;
  industryName: string;
  /** Antal verifierade partnerprofiler i partnerlistan just nu. */
  partnerCount: number;
  /** Antal partners med grundprofil i samma lista; knappen räknar båda tillsammans. */
  basicCount: number;
  /** Partneruppgifterna hämtas efter sidladdning; tills de är klara lovar knappen varken ett antal eller en tom lista. */
  basicLoading?: boolean;
  /** Öppnar den befintliga rådgivningen när branschen helt saknar registrerade partners. */
  onHelp: () => void;
  /** Korta nyckelprocesser ur branschsidans befintliga innehåll. */
  processes: string[];
}

const WRAP = "container mx-auto max-w-6xl px-4";

/** Inledning för Branschsidor 2027: text till vänster, skarp verksamhetsbild till höger, samma uppbyggnad som Premiumprofilens kompakta inledning. */
const CTA = "inline-flex items-center gap-2 rounded-md bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground hover:opacity-90";

export default function IndustryHero2027({ theme, industryName, partnerCount, basicCount, basicLoading = false, onHelp, processes }: Props) {
  const cta = industryPartnerCta({ verified: partnerCount, basic: basicCount, loading: basicLoading });
  const vars = {
    "--ih-bg": `hsl(${theme.background})`,
    "--ih-a": `hsl(${theme.accentOnDark})`,
    "--ih-soft": `hsl(0 0% 100% / 0.82)`,
    "--ih-line": `hsl(0 0% 100% / 0.24)`,
  } as CSSProperties;
  return (
    <header data-industry-hero="2027" style={vars} className="relative isolate overflow-hidden bg-[var(--ih-bg)] text-white">
      <div className="absolute inset-y-0 right-0 -z-10 hidden w-[44%] lg:block">
        <img src={theme.image.url} alt={theme.image.alt} className="h-full w-full object-cover" style={{ objectPosition: theme.image.position }} />
        <div aria-hidden className="absolute inset-0" style={{ background: "linear-gradient(90deg, var(--ih-bg) 0%, color-mix(in srgb, var(--ih-bg) 45%, transparent) 14%, transparent 38%)" }} />
        <span data-industry-image-origin className="absolute bottom-2 right-3 rounded bg-black/55 px-1.5 py-0.5 text-[11px] leading-tight text-white">{INDUSTRY_IMAGE_ORIGIN_LABEL[theme.image.origin]}</span>
      </div>
      <span aria-hidden className="absolute inset-x-0 top-0 h-1 bg-[var(--ih-a)]" />

      <div className={`${WRAP} py-8 sm:py-10 lg:py-12`}>
        <div className="lg:max-w-[52%]">
          <nav aria-label="Brödsmulor" className="mb-4 text-xs text-[color:var(--ih-soft)]">
            <Link to="/" className="hover:text-white">Hem</Link>
            <span className="mx-2">/</span>
            <Link to="/branscher/" className="hover:text-white">Branscher</Link>
            <span className="mx-2">/</span>
            <span className="text-white">{industryName}</span>
          </nav>
          <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-[color:var(--ih-a)]">{nowrapBrand("Dynamics 365 · Branschguide")}</p>
          <h1 className="text-3xl font-bold leading-[1.1] sm:text-4xl lg:text-5xl">{theme.title ?? industryName}</h1>
          <p className="mt-4 max-w-xl leading-relaxed text-[color:var(--ih-soft)]">{nowrapBrand(theme.lead)}</p>

          <div className="mt-6 flex flex-wrap items-start gap-x-5 gap-y-4">
            <div>
              {cta.kind === "help" ? (
                <button type="button" data-industry-cta="help" onClick={onHelp} className={CTA}>
                  <Building2 className="h-4 w-4" aria-hidden />
                  {cta.label}
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </button>
              ) : (
                <a href="#partners" data-industry-cta="partners" className={CTA}>
                  <Building2 className="h-4 w-4" aria-hidden />
                  {cta.label}
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </a>
              )}
              {cta.detail && <p data-industry-cta-detail className="mt-2 text-xs text-[color:var(--ih-soft)]">{cta.detail}</p>}
            </div>
            <a href="#processer" className="py-3 text-sm font-semibold text-white underline underline-offset-4 hover:text-[color:var(--ih-a)]">Branschens affärsprocesser</a>
          </div>

          {processes.length > 0 && (
            <ul aria-label="Centrala processer i branschen" className="mt-7 flex flex-wrap gap-2 border-t border-[color:var(--ih-line)] pt-5">
              {processes.map((p) => (
                <li key={p} className="rounded-full border border-[color:var(--ih-line)] px-3 py-1 text-xs font-medium">{p}</li>
              ))}
            </ul>
          )}
          <p className="mt-4 text-xs text-[color:var(--ih-soft)]">Innehållet har tagits fram med stöd av AI. Partneruppgifterna bygger på registrerad information i d365.se:s partnerregister.</p>
        </div>
      </div>

      {/* Mobil och surfplatta: bilden visas skarp under texten i stället för bakom den. */}
      <div className="relative lg:hidden">
        <img src={theme.image.url} alt={theme.image.alt} loading="eager" className="aspect-[16/9] w-full object-cover" style={{ objectPosition: theme.image.position }} />
        <span className="absolute bottom-2 right-3 rounded bg-black/55 px-1.5 py-0.5 text-[11px] leading-tight text-white">{INDUSTRY_IMAGE_ORIGIN_LABEL[theme.image.origin]}</span>
      </div>
    </header>
  );
}
