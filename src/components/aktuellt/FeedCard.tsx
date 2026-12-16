import { Link, useLocation } from "react-router-dom";
import { ArrowRight, CalendarDays, ExternalLink, Newspaper, Play } from "lucide-react";
import { nowrapBrand } from "@/lib/nowrapBrand";
import { optimizedLogo } from "@/lib/optimizedLogo";
import { youtubeThumbnail } from "@/lib/youtube";
import { EVENT_STATE_LABEL, type FeedItem } from "@/lib/aktuelltFeed";
import { editorialFallbackOnError } from "@/lib/editorialImage";
import { trackAktuelltOpen } from "@/utils/trackAktuelltEvent";
import thomasPhotoAsset from "@/assets/thomas/thomas-laine-portratt.webp.asset.json";
const thomasPhoto = thomasPhotoAsset.url;
import { trackPartnerNewsClick } from "@/utils/trackPartnerNewsClick";

type Variant = "standard" | "lead" | "row" | "event";

const MONTHS = ["jan", "feb", "mars", "april", "maj", "juni", "juli", "aug", "sep", "okt", "nov", "dec"];

/** Avsändaren visas alltid, och partnerinnehåll skiljs synligt från redaktionens eget. */
function Sender({ item }: { item: FeedItem }) {
  const partner = item.senderKind === "partner";
  return (
    <p className="flex items-start gap-2 text-xs leading-snug">
      <span aria-hidden="true" className={`mt-1 h-2 w-2 shrink-0 rounded-full ${partner ? "border border-foreground/60 bg-transparent" : "bg-accent"}`} />
      <span>
        <span className="font-semibold text-foreground">{item.sender}</span>
        {partner && <span className="ml-1.5 rounded-sm border border-border px-1 py-px text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Partnerinnehåll</span>}
        {item.sourceNote && <span className="mt-0.5 block text-muted-foreground">{item.sourceNote}</span>}
      </span>
    </p>
  );
}

function Media({ item, variant }: { item: FeedItem; variant: Variant }) {
  const frame = variant === "row" ? "aspect-video w-28 shrink-0 self-start sm:w-36" : "aspect-video w-full";
  const image = item.videoId ? youtubeThumbnail(item.videoId) : item.image || (item.ownPost ? thomasPhoto : null);
  return (
    <div className={`relative overflow-hidden rounded-md bg-muted ${frame}`}>
      {image ? (
        <img src={image} alt="" loading="lazy" onError={item.image && !item.videoId ? editorialFallbackOnError(item.imageFallback) : undefined} className={`h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02] ${item.ownPost && !item.image ? "object-[center_20%]" : ""}`} />
      ) : item.logo ? (
        <div className="flex h-full w-full items-center justify-center bg-card">
          <img src={optimizedLogo(item.logo)} alt="" loading="lazy" className="max-h-[50%] max-w-[60%] object-contain" />
        </div>
      ) : (
        // Poster utan bild får en lugn textplatta i stället för en tom ruta.
        <div className="flex h-full w-full flex-col justify-between border-t-4 border-accent bg-secondary/70 p-3 sm:p-4">
          {item.kind === "event" ? <CalendarDays className="h-5 w-5 text-accent" aria-hidden="true" /> : <Newspaper className="h-5 w-5 text-accent" aria-hidden="true" />}
          {variant !== "row" && <span className="font-bm-display text-xl font-bold leading-tight text-foreground/80">{nowrapBrand(item.productLabel ?? item.typeLabel)}</span>}
        </div>
      )}
      {item.videoId && (
        <span className="absolute inset-0 flex items-center justify-center bg-foreground/15">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-background/95 shadow-md"><Play className="h-5 w-5 translate-x-px fill-primary text-primary" aria-hidden="true" /></span>
          <span className="sr-only">Video</span>
        </span>
      )}
    </div>
  );
}

export default function FeedCard({ item, variant = "standard" }: { item: FeedItem; variant?: Variant }) {
  const { pathname } = useLocation();
  const onOpen = () => {
    if (item.track?.type === "aktuellt") trackAktuelltOpen(item.track, "aktuellt_list", pathname);
    if (item.track?.type === "news") {
      trackPartnerNewsClick({
        newsId: item.track.id, editorialTitle: item.track.title, partnerId: item.track.partnerId, partnerSlug: item.partnerSlug ?? null,
        newsType: item.track.newsType, productAreas: item.track.areas, source: "partnernytt_list",
      });
    }
  };
  const row = variant === "row";
  const focusRing = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background";
  if (variant === "event") {
    const [, m, d] = (item.eventDate ?? "").split("-");
    const content = (
      <>
        <span aria-hidden="true" className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-md border border-border bg-secondary/60 leading-none">
          <span className="text-xl font-bold text-foreground">{d ? Number(d) : ""}</span>
          <span className="mt-1 text-[11px] font-bold uppercase tracking-wide text-accent">{m ? MONTHS[Number(m) - 1] : ""}</span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-bold uppercase tracking-wider">
            <span className="text-accent">{item.typeLabel}</span>
            {item.eventDate && <time dateTime={item.eventDate} className="font-semibold normal-case tracking-normal text-foreground">{item.eventDate}</time>}
            {item.eventState && <span className="rounded-sm bg-accent/15 px-1.5 py-px text-[10px] text-foreground">{EVENT_STATE_LABEL[item.eventState]}</span>}
          </span>
          <span className="mt-1 block text-base font-bold leading-snug text-foreground group-hover:text-primary">{nowrapBrand(item.title)}</span>
          <span className="mt-0.5 block text-xs text-muted-foreground"><span className="font-semibold text-foreground">{item.sender}</span></span>
        </span>
        <span className="hidden shrink-0 items-center gap-1 text-sm font-semibold text-primary sm:inline-flex">
          {item.external ? "Till arrangören" : "Läs mer"}
          {item.external ? <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" /> : <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
        </span>
      </>
    );
    const rowCls = `group flex h-full items-center gap-4 px-4 py-3.5 transition-colors hover:bg-secondary/40 ${focusRing} focus-visible:ring-inset focus-visible:ring-offset-0`;
    return (
      <article data-feed-kind={item.kind} data-feed-key={item.key} className="h-full">
        {item.external
          ? <a href={item.to} target="_blank" rel="noopener noreferrer" className={rowCls}>{content}<span className="sr-only"> (öppnas i ny flik)</span></a>
          : <Link to={item.to} onClick={onOpen} className={rowCls}>{content}</Link>}
      </article>
    );
  }
  const body = (
    <>
      <Media item={item} variant={variant} />
      <div className={`flex min-w-0 flex-1 flex-col ${row ? "" : "pt-3"}`}>
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-bold uppercase tracking-wider">
          <span className="text-accent">{item.typeLabel}</span>
          {item.productLabel && <span className="font-semibold normal-case tracking-normal text-muted-foreground">{nowrapBrand(item.productLabel)}</span>}
        </p>
        <h3 className={`mt-1.5 font-bold leading-snug text-foreground group-hover:text-primary ${variant === "lead" ? "text-xl sm:text-2xl" : row ? "line-clamp-3 text-base" : "line-clamp-3 text-lg"}`}>
          {nowrapBrand(item.title)}
        </h3>
        {item.summary && !row && <p className={`mt-2 text-sm leading-relaxed text-muted-foreground ${variant === "lead" ? "line-clamp-4" : "line-clamp-2 sm:line-clamp-3"}`}>{nowrapBrand(item.summary)}</p>}
        <div className={`mt-auto ${row ? "pt-2" : "pt-4"}`}>
          {!row && <Sender item={item} />}
          {row && <p className="text-xs font-semibold text-foreground">{item.sender}</p>}
          <p className={`flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-muted-foreground ${row ? "mt-1" : "mt-3 border-t border-border pt-3"}`}>
            <span>
              {item.eventDate && (
                <span className="mr-2 font-semibold text-foreground">
                  Eventdatum <time dateTime={item.eventDate}>{item.eventDate}</time>
                  {item.eventState && <span className={`ml-1.5 rounded-sm px-1.5 py-px text-[10px] font-bold uppercase ${item.eventState === "genomfort" ? "bg-muted text-muted-foreground" : "bg-accent/15 text-foreground"}`}>{EVENT_STATE_LABEL[item.eventState]}</span>}
                </span>
              )}
              {item.date && <span className="whitespace-nowrap">Publicerad <time dateTime={item.date}>{item.date}</time></span>}
            </span>
            {!row && (
              <span className="inline-flex items-center gap-1 font-semibold text-primary">
                {item.external ? "Till arrangören" : item.videoId ? "Se intervjun" : "Läs mer"}
                {item.external ? <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" /> : <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />}
              </span>
            )}
          </p>
        </div>
      </div>
    </>
  );
  const cls = `group flex h-full rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-4 focus-visible:ring-offset-background ${row ? "flex-row gap-4" : "flex-col"}`;
  return (
    <article data-feed-kind={item.kind} data-feed-key={item.key} className="h-full">
      {item.external
        ? <a href={item.to} target="_blank" rel="noopener noreferrer" className={cls}>{body}</a>
        : <Link to={item.to} onClick={onOpen} className={cls}>{body}</Link>}
    </article>
  );
}
