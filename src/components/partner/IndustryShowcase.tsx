import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { nowrapBrand } from "@/lib/nowrapBrand";
import { INDUSTRY_IMAGES_LARGE } from "@/data/industryImages";
import { INDUSTRY_IMAGE_LIBRARY } from "@/data/industryImageLibrary";
import { pickVariant, type ShowcaseIndustry } from "@/lib/premiumProfileView";

/**
 * Partnerns valda fokusbranscher inom valt produktområde: en bransch får en större presentation,
 * två eller tre får balanserade kort. Bilderna kommer ur d365.se:s gemensamma branschbibliotek.
 */
interface Props {
  items: ShowcaseIndustry[];
  partnerName: string;
  /** Styr vilken av branschens bilder partnern får, så att partner med samma bransch får olika bilder. */
  partnerSlug: string;
  /** Kort produktnamn, till exempel "Business Central". */
  productShort: string;
}

const WRAP = "mx-auto w-full max-w-6xl px-5 sm:px-8";

export default function IndustryShowcase({ items, partnerName, partnerSlug, productShort }: Props) {
  if (!items.length) return null;
  const single = items.length === 1;
  return (
    <section id="fokusbranscher" aria-labelledby="fokusbranscher-rubrik" className="scroll-mt-44 border-t border-border py-10 sm:py-14">
      <div className={WRAP}>
        <h2 id="fokusbranscher-rubrik" className="text-2xl font-semibold leading-snug">Partnerns valda fokusbranscher</h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">{nowrapBrand(`${partnerName} har angett ${single ? "den här branschen som särskilt fokusområde" : "de här branscherna som särskilda fokusområden"} inom ${productShort}. Det utesluter inte uppdrag i andra branscher.`)}</p>
        <ul className={`mt-6 grid gap-5 ${single ? "" : items.length === 2 ? "sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3"}`}>
          {items.map((item) => {
            const variants = item.slug ? INDUSTRY_IMAGE_LIBRARY[item.slug] : undefined;
            const image = variants?.length ? variants[pickVariant(`${partnerSlug}:${item.slug}`, variants.length)] : item.slug ? INDUSTRY_IMAGES_LARGE[item.slug] : undefined;
            return (
              <li key={item.name} className={`overflow-hidden rounded-lg border border-border bg-card ${single ? "grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]" : "flex flex-col"}`}>
                {image && <img src={image} alt="" aria-hidden loading="lazy" className={single ? "h-56 w-full object-cover lg:h-full lg:max-h-[22rem]" : "aspect-[3/2] w-full object-cover"} />}
                <div className={`flex flex-1 flex-col ${single ? "p-6 sm:p-8" : "p-5"}`}>
                  <h3 className={`font-semibold leading-snug ${single ? "text-2xl" : "text-lg"}`}>{item.name}</h3>
                  {item.summary && <p className={`mt-2 leading-relaxed ${single ? "text-lg" : "text-sm text-muted-foreground"}`}>{nowrapBrand(item.summary)}</p>}
                  {item.apps.length > 0 && <p className="mt-3 text-sm"><span className="font-semibold">Branschlösning: </span>{item.apps.map((a, i) => <span key={a.name}>{i > 0 && ", "}{a.url ? <a href={a.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-primary underline underline-offset-4">{a.name.trim()}<ArrowUpRight className="h-3.5 w-3.5" aria-hidden /></a> : a.name.trim()}</span>)}</p>}
                  {item.pitch && <details className="mt-3 text-sm"><summary className="cursor-pointer font-medium text-accent">Så beskrivs erbjudandet i branschen</summary><p className="mt-2 whitespace-pre-line leading-relaxed text-muted-foreground">{nowrapBrand(item.pitch)}</p></details>}
                  {item.slug && <p className="mt-auto pt-4"><Link to={`/branscher/${item.slug}/`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline underline-offset-4">Mer om branschen på d365.se<ArrowRight className="h-4 w-4" aria-hidden /></Link></p>}
                </div>
              </li>
            );
          })}
        </ul>
        <p className="mt-3 text-xs text-muted-foreground">Branscherna är partnerns egna val. Bilderna är illustrationer ur d365.se:s bildbibliotek.</p>
      </div>
    </section>
  );
}
