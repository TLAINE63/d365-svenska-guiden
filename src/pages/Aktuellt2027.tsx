import aktuelltSymbol from "@/assets/aktuellt-symbol.webp.asset.json";
import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, Search, X } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEOHead from "@/components/SEOHead";
import ContinueEvaluation from "@/components/ContinueEvaluation";
import FeedCard from "@/components/aktuellt/FeedCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAktuelltFeed } from "@/hooks/useAktuelltFeed";
import { useIsMobile } from "@/hooks/use-mobile";
import { FEED_KINDS, feedFacets, feedPath, filterFeed, isFiltered, pickFocus, readFeedFilter, type FeedFilter } from "@/lib/aktuelltFeed";

const INTRO = "Följ utvecklingen inom Microsofts affärsapplikationer. Ta del av analyser, partnernyheter, kundcase, intervjuer och kommande event.";
/** Antal kort per laddning: färre på mobil, där korten ligger i en kolumn. */
const PAGE_SIZE = 12;
const PAGE_SIZE_MOBILE = 6;

const chip = (active: boolean) =>
  `rounded-full border px-3.5 py-1.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${
    active ? "border-foreground bg-foreground text-background" : "border-border bg-background text-foreground hover:border-primary hover:text-primary"
  }`;

/** Aktuellt 2027: den gemensamma marknadsöversikten på /aktuellt/. Återställning: låt rutten visa Aktuellt.tsx. */
export default function Aktuellt2027() {
  const base = "/aktuellt/";
  const [params, setParams] = useSearchParams();
  const filter = useMemo(() => readFeedFilter(params), [params]);
  const { feed, upcoming, isLoading, isError } = useAktuelltFeed();
  const facets = useMemo(() => feedFacets(feed), [feed]);
  const filtered = isFiltered(filter);
  const pageSize = useIsMobile() ? PAGE_SIZE_MOBILE : PAGE_SIZE;
  const [shown, setShown] = useState(pageSize);
  const [query, setQuery] = useState(filter.q ?? "");
  useEffect(() => setShown(pageSize), [params, pageSize]);
  // Följer adressen (meny, bakåtknapp, återställning) utan att störa pågående skrivning.
  useEffect(() => { setQuery((q) => ((filter.q ?? "") === q.trim() ? q : filter.q ?? "")); }, [filter.q]);

  const update = (next: Partial<FeedFilter>) =>
    setParams((prev) => new URL(feedPath(base, { ...readFeedFilter(prev), ...next }), "https://d365.se").searchParams, { replace: true });

  // Kommande event visas i en egen sektion och upprepas därför inte i flödet i samma vy.
  const showEvents = filter.kind === "alla" || filter.kind === "event";
  const comingInFeed = useMemo(() => feed.filter((i) => i.kind === "event" && (i.eventState === "kommande" || i.eventState === "idag")), [feed]);
  const events = useMemo(
    () => (showEvents ? filterFeed([...comingInFeed, ...upcoming], { ...filter, kind: "alla" }).sort((a, b) => (a.eventDate ?? "").localeCompare(b.eventDate ?? "")) : []),
    [showEvents, comingInFeed, upcoming, filter],
  );
  const eventKeys = useMemo(() => new Set(events.map((e) => e.key)), [events]);
  const visible = useMemo(() => filterFeed(feed, filter).filter((i) => !eventKeys.has(i.key)), [feed, filter, eventKeys]);
  // Den post som har egen bild eller video får den stora platsen; urvalet i sig ändras inte.
  const focus = useMemo(() => {
    const picks = pickFocus(visible, filter);
    const lead = picks.find((p) => p.videoId || p.image);
    return lead ? [lead, ...picks.filter((p) => p !== lead)] : picks;
  }, [visible, filter]);
  const focusKeys = useMemo(() => new Set(focus.map((f) => f.key)), [focus]);
  const latest = useMemo(() => visible.filter((i) => !focusKeys.has(i.key)), [visible, focusKeys]);
  const total = visible.length + events.length;

  const kindLabel = FEED_KINDS.find((k) => k.key === filter.kind)?.label;
  const active = [
    filter.kind !== "alla" ? kindLabel : null,
    filter.area ? facets.areas.find((a) => a.key === filter.area)?.label ?? null : null,
    filter.partner ? facets.partners.find((p) => p.slug === filter.partner)?.name ?? null : null,
    filter.q ? `"${filter.q}"` : null,
  ].filter(Boolean) as string[];

  const eventSection = events.length > 0 && (
          <section aria-labelledby="aktuellt-event" className="border-b border-border bg-secondary/30 py-8">
            <div className="container mx-auto max-w-6xl px-4 sm:px-6">
              <div className="mb-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
                <div>
                  <h2 id="aktuellt-event" className="text-2xl font-bold">Kommande event och webbinarier</h2>
                  <p className="mt-1 text-sm text-muted-foreground">Närmast i tid först. Anmälan sker hos arrangören.</p>
                </div>
                <Link to="/events/" className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">Hela eventkalendern<ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
              </div>
              {/* Kalenderrader: datumet först, en rad per event, så ett enstaka event inte fyller en hel kortyta. */}
              <ul className={`grid overflow-hidden rounded-lg border border-border bg-background ${events.length > 3 ? "lg:grid-cols-2 lg:gap-x-px lg:bg-border" : ""}`}>
                {events.slice(0, 6).map((e) => <li key={e.key} className="border-b border-border bg-background last:border-b-0"><FeedCard item={e} variant="event" /></li>)}
              </ul>
            </div>
          </section>
  );

  return (
    <div className="compact-newsletter min-h-screen bg-background text-foreground">
      <SEOHead
        title="Aktuellt inom Dynamics 365 – nyheter, analyser och kundcase"
        description={INTRO}
        canonicalPath="/aktuellt/"
        noIndexFollow={filtered}
      />
      <Navbar />
      <main className="page-top">
        <header className="relative overflow-hidden border-b border-border bg-secondary/40 pb-5 pt-7 sm:pt-9">
          <div className="container relative mx-auto max-w-6xl px-4 sm:px-6">
            {/* Symbolbild (kort och signaler): ljus dekoration uppe till höger på breda skärmar, tonas ut mot kanterna. */}
            <img src={aktuelltSymbol.url} alt="" aria-hidden="true" data-hero-symbol width={1152} height={700} decoding="async"
              className="pointer-events-none absolute -top-7 right-4 hidden h-[12.5rem] w-auto mix-blend-multiply xl:block print:hidden [mask-image:radial-gradient(ellipse_at_center,black_60%,transparent_76%)]" />
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-accent">Nyheter, insikter och erfarenheter</p>
            <h1 className="text-3xl font-bold sm:text-4xl">Aktuellt inom <span className="whitespace-nowrap">Dynamics&nbsp;365</span></h1>
            <p className="mt-2 max-w-3xl text-base leading-relaxed text-muted-foreground sm:text-lg xl:max-w-2xl">{INTRO}</p>

            <nav aria-label="Innehållstyp" className="mt-5 flex flex-wrap gap-2">
              {facets.kinds.map((k) => (
                <Link key={k.key} to={feedPath(base, { ...filter, kind: k.key })} replace aria-current={k.key === filter.kind ? "page" : undefined} className={chip(k.key === filter.kind)}>
                  {k.label}
                </Link>
              ))}
            </nav>

            <div className="mt-3 grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
              {facets.areas.length >= 2 ? (
                <div role="group" aria-label="Produktområde" className="flex flex-wrap items-center gap-1.5 text-sm">
                  <span className="mr-1 font-medium text-muted-foreground">Produktområde:</span>
                  {facets.areas.map((a) => {
                    const on = filter.area === a.key;
                    return (
                      <button key={a.key} type="button" aria-pressed={on} onClick={() => update({ area: on ? null : a.key })}
                        className={`rounded-full border px-3 py-1 font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${on ? "border-accent bg-accent text-white" : "border-border bg-background text-muted-foreground hover:border-accent hover:text-foreground"}`}>
                        {a.label}
                      </button>
                    );
                  })}
                </div>
              ) : <span />}
              <div className="flex flex-col gap-2 sm:flex-row">
                {facets.partners.length >= 2 && (
                  <Select value={filter.partner ?? "all"} onValueChange={(v) => update({ partner: v === "all" ? null : v })}>
                    <SelectTrigger aria-label="Partner" className="w-full bg-background sm:w-52 [&>span]:truncate"><SelectValue placeholder="Alla partners" /></SelectTrigger>
                    <SelectContent className="max-h-72">
                      <SelectItem value="all">Alla partners</SelectItem>
                      {facets.partners.map((p) => <SelectItem key={p.slug} value={p.slug}>{p.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                )}
                <div role="search" className="relative sm:w-60">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                  <Input type="search" aria-label="Sök i aktuellt" placeholder="Sök i aktuellt" maxLength={80} value={query}
                    onChange={(e) => { setQuery(e.target.value); update({ q: e.target.value }); }} className="bg-background pl-9" />
                </div>
              </div>
            </div>

            <p role="status" aria-live="polite" className={`flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-muted-foreground ${filtered ? "mt-3" : ""}`}>
              {filtered && (
                <>
                  <span><span className="font-semibold text-foreground">Filter:</span> {active.join(" · ")} ({total} {total === 1 ? "träff" : "träffar"})</span>
                  <Button asChild variant="outline" size="sm" className="h-8">
                    <Link to={base} replace><X className="h-3.5 w-3.5" aria-hidden="true" />Återställ filter</Link>
                  </Button>
                </>
              )}
            </p>
          </div>
        </header>

        {focus.length > 0 && (
          <section aria-labelledby="aktuellt-fokus" className="border-b border-border py-9">
            <div className="container mx-auto max-w-6xl px-4 sm:px-6">
              <h2 id="aktuellt-fokus" className="text-2xl font-bold">I fokus</h2>
              <p className="mb-6 mt-1 text-sm text-muted-foreground">
                {filter.kind === "alla" ? "Redaktionens urval för er som utvärderar eller utvecklar Dynamics\u00A0365." : `Redaktionens urval inom ${kindLabel?.toLowerCase() === "d365.se inside" ? "d365.se INSIDE" : kindLabel?.toLowerCase()}.`}
              </p>
              <div className="grid gap-8 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
                <FeedCard item={focus[0]} variant="lead" />
                <div className="flex flex-col divide-y divide-border border-t border-border lg:border-t-0">
                  {focus.slice(1).map((f) => <div key={f.key} className="py-5 first:lg:pt-0"><FeedCard item={f} variant="row" /></div>)}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Med filtret Event kommer de kommande eventen först; annars efter flödet. */}
        {filter.kind === "event" && eventSection}

        <section aria-labelledby="aktuellt-senaste" className="border-b border-border py-9">
          <div className="container mx-auto max-w-6xl px-4 sm:px-6">
            <h2 id="aktuellt-senaste" className="mb-6 text-2xl font-bold">{filter.kind === "event" ? "Publicerat om event" : "Senaste publicerat"}</h2>
            {latest.length > 0 ? (
              <>
                <div className="grid gap-x-7 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
                  {latest.slice(0, shown).map((i) => <FeedCard key={i.key} item={i} />)}
                </div>
                {latest.length > shown && (
                  <div className="mt-9 text-center">
                    <Button variant="outline" onClick={() => setShown((n) => n + pageSize)}>Visa fler ({latest.length - shown} kvar)</Button>
                  </div>
                )}
              </>
            ) : (
              <div role="status" className="py-8 text-muted-foreground">
                {isLoading ? "Hämtar senaste innehållet…" : isError ? "Innehållet kunde inte hämtas just nu." : focus.length + events.length > 0 ? "Allt som matchar valet visas på sidan." : (
                  <>
                    <p>Inget publicerat innehåll matchar valet.</p>
                    {filtered && <Button asChild variant="outline" size="sm" className="mt-3"><Link to={base} replace>Återställ filter</Link></Button>}
                  </>
                )}
              </div>
            )}
          </div>
        </section>

        {filter.kind !== "event" && eventSection}
      </main>
      {/* Månadsbrevet: sidfotens befintliga anmälan följer direkt, så formuläret visas en gång. */}
      <ContinueEvaluation template="aktuellt" />
      <Footer />
    </div>
  );
}
