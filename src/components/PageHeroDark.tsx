import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, type LucideIcon } from "lucide-react";
import HeroSymbol from "@/components/HeroSymbol";

interface Crumb { name: string; url: string }

interface Props {
  eyebrow: string;
  icon?: LucideIcon;
  title: ReactNode;
  lead?: ReactNode;
  /** Synliga brödsmulor; JSON-LD hanteras av sidans SEOHead. */
  crumbs?: Crumb[];
  /** Textfri symbolbild till höger, bara på breda skärmar. */
  symbol?: string;
  /** Knappar, sökfält eller filter under ingressen. */
  children?: ReactNode;
}

/** Gemensam mörk inledning för översiktssidor, samma uttryck som AI-samlingen och Kunskapscentret. */
const PageHeroDark = ({ eyebrow, icon: Icon, title, lead, crumbs, symbol, children }: Props) => (
  <section className="nav-offset relative overflow-hidden border-b border-[hsl(var(--line-dark))] bg-[hsl(var(--hero-dark))]">
    <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,hsl(var(--primary)/0.15),transparent_60%)]" aria-hidden="true" />
    {symbol && <HeroSymbol src={symbol} />}
    <div className="container relative mx-auto max-w-6xl px-4 pb-10 pt-7 sm:px-6 sm:pb-14 sm:pt-9">
      {crumbs && crumbs.length > 1 && (
        <nav aria-label="Brödsmulor" className="mb-6 text-xs text-white/60">
          <ol className="flex flex-wrap items-center gap-1">
            {crumbs.map((c, i) => {
              const last = i === crumbs.length - 1;
              return (
                <li key={c.url} className="flex items-center gap-1">
                  {last
                    ? <span aria-current="page" className="text-white/90">{c.name}</span>
                    : <Link to={c.url} className="hover:text-white hover:underline">{c.name}</Link>}
                  {!last && <ChevronRight className="h-3 w-3" aria-hidden="true" />}
                </li>
              );
            })}
          </ol>
        </nav>
      )}
      <div className="max-w-4xl xl:max-w-[52rem]">
        <p className="mb-5 inline-flex items-center gap-2 rounded border border-white/20 bg-white/10 px-3 py-1.5 text-[10.5px] font-bold uppercase tracking-[0.14em] text-white">
          {Icon && <Icon className="h-3 w-3" aria-hidden="true" />} {eyebrow}
        </p>
        <h1 className="mb-5 text-[28px] font-bold leading-[1.15] tracking-tight text-white sm:text-[36px] md:text-[42px]">{title}</h1>
        {lead && <p className="max-w-3xl text-[15px] leading-relaxed text-white/80 sm:text-lg">{lead}</p>}
        {children && <div className="mt-8">{children}</div>}
      </div>
    </div>
  </section>
);

export default PageHeroDark;
