import { lazy, Suspense, useState } from "react";
import { Link } from "react-router-dom";
import * as ToggleGroup from "@radix-ui/react-toggle-group";
import { TIDSRESAN_CONTENT } from "@/data/tidsresanContent";
import { TIDSRESAN_CARDS, TIDSRESAN_FINAL_SLUG, TIDSRESAN_OVERVIEW as T, TIDSRESAN_YEARS } from "@/data/tidsresanOverview";
import { partsInReadingOrder, publishedParts, tidsresanPath, type TidsresanPart } from "@/lib/tidsresan";
import { QUESTION_TOPIC } from "@/components/advisory/AdvisorContactButtons";
import { ADVISOR_BOOKING_URL } from "@/data/organization";
import { trackConsultationLead } from "@/lib/siteIntelligence";
import { trackFunnelEvent } from "@/utils/trackFunnelEvent";

const PlanContactDialog = lazy(() => import("@/components/plan/PlanContactDialog"));

const WRAP = "container mx-auto max-w-6xl px-4";
const SERIF = "font-bm-display";
const KICKER = "text-xs font-bold uppercase tracking-[0.14em] text-primary";
const PRIMARY_BUTTON = "inline-flex min-h-11 items-center gap-2 rounded-md bg-primary px-5 py-2.5 text-base font-semibold text-primary-foreground hover:bg-primary/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";
const Arrow = () => <span aria-hidden="true">→</span>;
const partLabel = (part: TidsresanPart) => `Del ${String(part.number).padStart(2, "0")} · ${TIDSRESAN_CARDS[part.slug]?.area ?? ""}`;
/** Kortens och finalens bild: mittenintervjun (idag), som visar skämtet utan att avslöja slutet 2036. */
const todayImage = (slug: string) => TIDSRESAN_CONTENT[slug]?.interviews[1].image;

/** Gruppbilden i inledningen: besökaren byter själv årtal, bilden ligger kvar på samma plats och visas hel. */
function YearPicture({ slug }: { slug: string }) {
  const images = (TIDSRESAN_CONTENT[slug]?.interviews ?? []).map((i) => i.image);
  const [year, setYear] = useState<string>(TIDSRESAN_YEARS[0].year);
  if (images.length < TIDSRESAN_YEARS.length) return null;
  return (
    <div>
      <div className="relative w-full overflow-hidden rounded-sm bg-muted" style={{ aspectRatio: `${images[0].width} / ${images[0].height}` }}>
        {TIDSRESAN_YEARS.map((y, i) => {
          const active = y.year === year;
          return (
            <img key={y.year} src={images[i].url} alt={active ? images[i].alt : ""} aria-hidden={!active} data-year={y.year} data-active={active}
              width={images[i].width} height={images[i].height} decoding="async" {...(i === 0 ? { fetchPriority: "high" as const } : {})}
              className={`absolute inset-0 h-full w-full object-contain transition-opacity duration-300 ease-in-out motion-reduce:transition-none ${active ? "opacity-100" : "opacity-0"}`} />
          );
        })}
      </div>
      <ToggleGroup.Root type="single" value={year} onValueChange={(v) => { if (v) setYear(v); }} aria-label="Välj tidpunkt för gruppbilden" className="mt-3 grid grid-cols-3 border-t border-foreground/25">
        {TIDSRESAN_YEARS.map((y) => (
          <ToggleGroup.Item key={y.year} value={y.year}
            className="-mt-px border-t-[3px] border-transparent px-1 py-3 text-left text-foreground/70 transition-colors hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary data-[state=on]:border-primary data-[state=on]:text-foreground motion-reduce:transition-none">
            <span className={`${SERIF} block text-2xl font-bold leading-none sm:text-3xl [[data-state=on]_&]:text-primary`}>{y.year}</span>
            <span className="mt-1 block text-sm leading-snug">{y.label}</span>
          </ToggleGroup.Item>
        ))}
      </ToggleGroup.Root>
    </div>
  );
}

function PartCard({ part }: { part: TidsresanPart }) {
  const image = todayImage(part.slug);
  return (
    <li className="row-span-2 grid grid-rows-subgrid gap-y-0">
      <Link to={tidsresanPath(part.slug)} data-part={part.number} className="group row-span-2 grid grid-rows-subgrid focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">
        {image && <img src={image.url} alt={image.alt} width={image.width} height={image.height} loading="lazy" className="block h-auto w-full self-end rounded-sm" />}
        <div className="pt-4">
          <p className={KICKER}>{partLabel(part)}</p>
          <h3 className={`${SERIF} mt-2 text-2xl font-bold leading-tight text-foreground group-hover:underline group-hover:decoration-primary group-hover:underline-offset-4`}>{TIDSRESAN_CARDS[part.slug]?.title}</h3>
          <p className="mt-2 text-base leading-snug text-foreground/80">{part.heading}</p>
          <p className="mt-3 text-sm font-semibold text-primary">{T.readPart} <Arrow /></p>
        </div>
      </Link>
    </li>
  );
}

/** Tidsresans översikt som redaktionellt magasin. Visar bara publicerade delar och ändrar inga artiklar. */
export default function TidsresanMagazine() {
  const [contactOpen, setContactOpen] = useState(false);
  const parts = partsInReadingOrder(publishedParts()).filter((p) => TIDSRESAN_CARDS[p.slug]);
  const final = parts.find((p) => p.slug === TIDSRESAN_FINAL_SLUG);
  const cards = parts.filter((p) => p !== final);
  const finalImage = final ? todayImage(final.slug) : undefined;
  const trackBooking = () => { trackConsultationLead("bookings_20min_thomas"); trackFunnelEvent({ event_type: "cta_click", event_name: "booking_click", metadata: { placement: "advisor_buttons", path: window.location.pathname } }); };

  return (
    <div className="bg-secondary text-foreground">
      <section className={`${WRAP} py-10 sm:py-14 lg:py-16`}>
        <div className="grid items-center gap-10 lg:grid-cols-[45fr_55fr] lg:gap-12">
          <div>
            <p className={KICKER}>{T.kicker}</p>
            <h1 className={`${SERIF} mt-4 text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl xl:text-6xl`}>{T.heading}</h1>
            <p className="mt-5 text-lg leading-relaxed sm:text-xl">{T.lead}</p>
            <p className="mt-5 border-l-2 border-primary pl-3 text-sm leading-relaxed text-foreground/80">{T.note}</p>
            {parts[0] && <Link to={tidsresanPath(parts[0].slug)} className={`${PRIMARY_BUTTON} mt-7`}>{T.start} <Arrow /></Link>}
          </div>
          <YearPicture slug={TIDSRESAN_FINAL_SLUG} />
        </div>
      </section>

      <section aria-labelledby="tidsresan-avsnitt" className={`${WRAP} border-t border-foreground/20 py-12 sm:py-16`}>
        {/* På bred skärm får rubrik och fotografier gå utanför textbredden, så att bilderna blir stora nog även i fyra kolumner. */}
        <div className="xl:-mx-[calc((min(100vw-3rem,90rem)-72rem)/2)]">
          <h2 id="tidsresan-avsnitt" className={`${SERIF} max-w-3xl text-3xl font-bold leading-tight sm:text-4xl`}>{T.partsHeading}</h2>
          <ul className="mt-10 grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 xl:grid-cols-4">
            {cards.map((part) => <PartCard key={part.slug} part={part} />)}
          </ul>
        </div>
      </section>

      {final && finalImage && (
        <section aria-labelledby="tidsresan-final" className="border-y border-foreground/20 bg-background">
          <Link to={tidsresanPath(final.slug)} data-part={final.number} className={`${WRAP} group grid items-center gap-8 py-14 sm:py-20 lg:grid-cols-[3fr_2fr] lg:gap-12 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary`}>
            <img src={finalImage.url} alt={finalImage.alt} width={finalImage.width} height={finalImage.height} loading="lazy" decoding="async" className="block h-auto w-full rounded-sm" />
            <div>
              <p className={KICKER}>{partLabel(final)}</p>
              <h2 id="tidsresan-final" className={`${SERIF} mt-3 text-4xl font-bold leading-[1.1] sm:text-5xl group-hover:underline group-hover:decoration-primary group-hover:underline-offset-8`}>{TIDSRESAN_CARDS[final.slug].title}</h2>
              <p className="mt-4 text-xl leading-snug text-foreground/80">{final.heading}</p>
              <p className="mt-6 text-base font-semibold text-primary">{T.readFinal} <Arrow /></p>
            </div>
          </Link>
        </section>
      )}

      <section aria-labelledby="tidsresan-avslut" data-next-step-block className={`${WRAP} py-16 sm:py-24`}>
        <div className="mx-auto max-w-2xl text-center">
          <h2 id="tidsresan-avslut" className={`${SERIF} text-3xl font-bold leading-tight sm:text-5xl`}>{T.closingHeading}</h2>
          <p className="mt-5 text-lg leading-relaxed sm:text-xl">{T.closingText}</p>
          <button type="button" onClick={() => setContactOpen(true)} className={`${PRIMARY_BUTTON} mt-8`}>{T.closingCta} <Arrow /></button>
          <p className="mt-4 text-sm text-foreground/80">
            Thomas Laine svarar personligen. Ni kan också{" "}
            <a href={ADVISOR_BOOKING_URL} target="_blank" rel="noopener noreferrer" onClick={trackBooking} className="font-medium underline underline-offset-4 hover:text-primary">boka 20 minuter direkt</a>.
          </p>
        </div>
        {contactOpen && (
          <Suspense fallback={null}>
            <PlanContactDialog mode="advisory" topic={QUESTION_TOPIC} onClose={() => setContactOpen(false)} />
          </Suspense>
        )}
      </section>
    </div>
  );
}
