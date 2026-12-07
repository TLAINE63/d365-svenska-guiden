import { Link, useLocation } from "react-router-dom";
import { ArrowRight, ExternalLink } from "lucide-react";
import { nowrapBrand } from "@/lib/nowrapBrand";
import {
  aktuelltPath,
  communitySourceName,
  followedLinkedInSource,
  type AktuelltArticle,
} from "@/lib/aktuellt";
import { trackAktuelltOpen, trackAktuelltOutbound, type AktuelltClickSource } from "@/utils/trackAktuelltEvent";

interface Props {
  items: AktuelltArticle[];
  clickSource: AktuelltClickSource;
}

/**
 * Korta redaktionella notiser om inlägg från LinkedIn-konton som d365.se följer.
 * Texten är redaktionens sammanfattning; originalinlägget länkas alltid. Visas bara när det finns notiser.
 */
export default function CommunityPostsSection({ items, clickSource }: Props) {
  const { pathname } = useLocation();
  if (!items.length) return null;

  return (
    <section aria-labelledby="community-rubrik" className="border-b border-border py-10 sm:py-12">
      <div className="container mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mb-6 max-w-3xl">
          <span className="mb-2 block text-xs font-bold uppercase tracking-[0.2em] text-accent">Vi följer på LinkedIn</span>
          <h2 id="community-rubrik" className="text-2xl font-bold leading-tight text-foreground sm:text-3xl">
            Från <span className="whitespace-nowrap">Microsoft Dynamics&nbsp;365</span> Community
          </h2>
          <p className="mt-3 text-muted-foreground">
            Inlägg som är värda att känna till, kort sammanfattade av d365.se-redaktionen. Originalet finns alltid ett klick bort.
          </p>
        </div>
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => {
            const source = followedLinkedInSource(item.source_url);
            const date = (item.published_at || "").slice(0, 10);
            return (
              <li key={item.id} className="flex h-full flex-col rounded-xl border border-border bg-card p-5">
                <p className="text-xs text-muted-foreground">
                  {source && <span className="block font-semibold text-foreground">{nowrapBrand(communitySourceName(source))}</span>}
                  {date && <span className="mt-0.5 block">Publicerad {date}</span>}
                </p>
                <h3 className="mt-3 text-lg font-semibold leading-snug text-foreground">
                  <Link
                    to={aktuelltPath(item.slug)}
                    onClick={() => trackAktuelltOpen(item, clickSource, pathname)}
                    className="hover:text-primary hover:underline"
                  >
                    {nowrapBrand(item.title)}
                  </Link>
                </h3>
                {item.description && <p className="mt-3 line-clamp-3 text-sm leading-6 text-muted-foreground">{nowrapBrand(item.description)}</p>}
                <div className="mt-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pt-4 text-sm font-semibold">
                  <Link
                    to={aktuelltPath(item.slug)}
                    onClick={() => trackAktuelltOpen(item, clickSource, pathname)}
                    aria-label={`Läs notisen: ${item.title}`}
                    className="inline-flex items-center gap-1 text-primary hover:underline"
                  >
                    Läs notisen <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                  </Link>
                  {item.source_url && (
                    <a
                      href={item.source_url}
                      target="_blank"
                      rel="noopener"
                      onClick={() => trackAktuelltOutbound(item, "source", item.source_url!)}
                      aria-label={`Se inlägget på LinkedIn: ${item.title}`}
                      className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground hover:underline"
                    >
                      Se inlägget på LinkedIn <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                    </a>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
