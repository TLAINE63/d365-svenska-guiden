import { useMemo, type ReactNode } from "react";
import ContinueEvaluation from "@/components/ContinueEvaluation";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, X } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEOHead from "@/components/SEOHead";
import { CollectionPageSchema } from "@/components/StructuredData";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import AktuelltCard from "@/components/aktuellt/AktuelltCard";
import CommunityPostsSection from "@/components/aktuellt/CommunityPostsSection";
import { usePublishedAktuellt } from "@/hooks/useAktuellt";
import { usePublishedPartnerNews } from "@/hooks/usePartnerNews";
import PartnerNewsCard from "@/components/PartnerNewsCard";
import D365InsideSection from "@/components/D365InsideSection";
import PartnernyttEventsSection from "@/components/PartnernyttEventsSection";
import { HUB_AREA_TABS, HUB_TABS, articleInArea, availableHubAreas, hubTabPath, partnerNewsFor, resolveHubTab, type HubTab } from "@/lib/aktuelltHub";
import {
  AKTUELLT_AVAILABILITY,
  AKTUELLT_CUSTOMER_STATUS,
  AKTUELLT_PRODUCTS,
  AKTUELLT_TOPICS,
  aktuelltPath,
  latestCommunityPosts,
  type AktuelltArticle,
} from "@/lib/aktuellt";

type FilterDef = {
  param: string;
  allLabel: string;
  options: { value: string; label: string }[];
  match: (a: AktuelltArticle, v: string) => boolean;
};

const INTRO =
  "Nyheter, analyser, kundcase, intervjuer och event från Microsofts affärsekosystem. Varje del visar vem som står bakom innehållet.";

/** Så många poster visas per innehållstyp i översikten "Alla". */
const OVERVIEW_COUNT = 3;

/** Rubrik med avsändare för en innehållstyp, så redaktionellt innehåll och partnerinnehåll aldrig blandas ihop. */
function HubSection({ id, title, sender, more, children, tinted }: { id: string; title: string; sender: string; more?: { tab: HubTab; label: string; area?: string | null }; children: ReactNode; tinted?: boolean }) {
  return (
    <section aria-labelledby={id} className={`border-b border-border py-10 ${tinted ? "bg-card/40" : ""}`}>
      <div className="container mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
          <div>
            <h2 id={id} className="text-2xl font-bold text-foreground">{title}</h2>
            <p className="mt-1 text-sm text-muted-foreground"><span className="font-semibold text-foreground">Avsändare:</span> {sender}</p>
          </div>
          {more && (
            <Link to={hubTabPath(more.tab, more.area)} className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
              {more.label} <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          )}
        </div>
        {children}
      </div>
    </section>
  );
}

const SENDER = {
  analys: "d365.se-redaktionen. Egna analyser med angiven källa och datum för faktakontroll.",
  partnernytt: "partnerna själva. d365.se väljer ut och länkar till originalkällan.",
  kundcase: "partnern som genomfört projektet, med länk till originalkällan.",
  inside: "d365.se-redaktionen. Videointervjuer ledda av Thomas Laine.",
};

export default function Aktuellt() {
  const [params, setParams] = useSearchParams();
  const { data, isLoading } = usePublishedAktuellt({});
  const items = data ?? [];
  const sort = params.get("sortera") === "faktakontroll" ? "faktakontroll" : "publicerad";
  const tab = resolveHubTab(params);
  const news = usePublishedPartnerNews({});
  const allNews = news.data ?? [];
  const areas = useMemo(() => availableHubAreas(items, allNews), [items, allNews]);
  const areaParam = params.get("omrade");
  const area = HUB_AREA_TABS.includes(tab) && areas.some((a) => a.key === areaParam) ? areaParam : null;
  const partnerPosts = useMemo(() => partnerNewsFor(allNews, "partnernytt", area), [allNews, area]);
  const customerCases = useMemo(() => partnerNewsFor(allNews, "kundcase", area), [allNews, area]);
  const eventPosts = useMemo(() => partnerNewsFor(allNews, "event"), [allNews]);
  const latestArticles = useMemo(() => items.filter((a) => articleInArea(a, area)).slice(0, OVERVIEW_COUNT), [items, area]);
  const newsGrid = (list: typeof allNews) => (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 [&_p]:line-clamp-4">
      {list.map((n) => <PartnerNewsCard key={n.id} item={n} clickSource="partnernytt_list" />)}
    </div>
  );
  const emptyNote = (what: string) => (
    <p role="status" className="py-8 text-muted-foreground">
      {news.isLoading ? "Hämtar senaste innehållet…" : news.isError ? "Innehållet kunde inte hämtas just nu." : area ? `Inga ${what} i det valda produktområdet just nu.` : `Inga publicerade ${what} just nu.`}
    </p>
  );

  // Bygg bara filter som har minst två olika värden bland publicerat innehåll.
  const filters = useMemo<FilterDef[]>(() => {
    const present = (get: (a: AktuelltArticle) => (string | null | undefined)[]) =>
      new Set(items.flatMap(get).filter(Boolean) as string[]);
    const products = present((a) => a.product_keys ?? []);
    const topics = present((a) => [a.topic]);
    const statuses = present((a) => [a.customer_status]);
    const avail = present((a) => [a.availability_status === "not_relevant" ? null : a.availability_status]);
    const industries = present((a) => [a.industry]);
    const defs: FilterDef[] = [
      { param: "produkt", allLabel: "Alla produkter", options: AKTUELLT_PRODUCTS.filter((p) => products.has(p.key)).map((p) => ({ value: p.key, label: p.label })), match: (a, v) => (a.product_keys ?? []).includes(v) },
      { param: "amne", allLabel: "Alla ämnen", options: AKTUELLT_TOPICS.filter((t) => topics.has(t.key)).map((t) => ({ value: t.key, label: t.label })), match: (a, v) => a.topic === v },
      { param: "kund", allLabel: "Alla läsare", options: AKTUELLT_CUSTOMER_STATUS.filter((c) => c.key !== "both" && (statuses.has(c.key) || statuses.has("both"))).map((c) => ({ value: c.key, label: c.label })), match: (a, v) => a.customer_status === v || a.customer_status === "both" },
      { param: "status", allLabel: "All tillgänglighet", options: AKTUELLT_AVAILABILITY.filter((s) => avail.has(s.key)).map((s) => ({ value: s.key, label: s.label })), match: (a, v) => a.availability_status === v },
      { param: "bransch", allLabel: "Alla branscher", options: Array.from(industries).sort((x, y) => x.localeCompare(y, "sv")).map((i) => ({ value: i, label: i })), match: (a, v) => a.industry === v },
    ];
    return defs.filter((f) => f.options.length >= 2 && items.length >= 3);
  }, [items]);

  const filtered = useMemo(() => {
    let list = [...items];
    for (const f of filters) {
      const v = params.get(f.param);
      if (v) list = list.filter((a) => f.match(a, v));
    }
    const key = sort === "faktakontroll" ? "fact_checked_at" : "published_at";
    return list.sort((a, b) => String(b[key] ?? "").localeCompare(String(a[key] ?? "")));
  }, [items, filters, params, sort]);

  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value === "all") next.delete(key);
    else next.set(key, value);
    setParams(next, { replace: true });
  };
  const hasFilters = filters.some((f) => params.get(f.param));
  // Community-notiserna lyfts överst i en egen sektion. Utan filter visas de inte en gång till i listan.
  const community = useMemo(() => (hasFilters ? [] : latestCommunityPosts(items)), [items, hasFilters]);
  const listed = useMemo(() => filtered.filter((a) => !community.some((c) => c.id === a.id)), [filtered, community]);

  return (
    <div className="min-h-screen bg-background">
      <SEOHead
        title="Aktuellt inom Dynamics 365 – nyheter, analyser och kundcase"
        description={INTRO}
        canonicalPath="/aktuellt/"
        breadcrumbs={[{ name: "Hem", url: "/" }, { name: "Aktuellt", url: "/aktuellt/" }]}
      />
      <CollectionPageSchema
        name="Aktuellt inom Dynamics 365"
        description={INTRO}
        url="https://d365.se/aktuellt/"
        items={filtered.slice(0, 20).map((a) => ({ name: a.title, url: `https://d365.se${aktuelltPath(a.slug)}` }))}
      />
      <Navbar />
      <main className="pt-24 lg:pt-32">
        <section className="border-b border-border bg-secondary/40 py-12 sm:py-14">
          <div className="container mx-auto max-w-6xl px-4 sm:px-6">
            <span className="mb-3 block text-xs font-bold uppercase tracking-[0.2em] text-accent">Marknaden just nu</span>
            <h1 className="text-3xl font-bold text-foreground sm:text-4xl">
              Aktuellt inom <span className="whitespace-nowrap">Dynamics 365</span>
            </h1>
            <p className="mt-4 max-w-3xl text-lg text-muted-foreground">
              {INTRO}
            </p>
            <nav aria-label="Innehållstyp" className="mt-7 flex flex-wrap gap-2">
              {HUB_TABS.map((t) => (
                <Link
                  key={t.key}
                  to={hubTabPath(t.key, area)}
                  replace
                  aria-current={t.key === tab ? "page" : undefined}
                  className={`rounded-full border px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    t.key === tab ? "border-foreground bg-foreground text-background" : "border-border bg-background text-foreground hover:border-primary hover:text-primary"
                  }`}
                >
                  {t.label}
                </Link>
              ))}
            </nav>
            {HUB_AREA_TABS.includes(tab) && areas.length >= 2 && (
              <div role="group" aria-label="Produktområde" className="mt-4 flex flex-wrap items-center gap-2 text-sm">
                <span className="mr-1 font-medium text-muted-foreground">Produktområde:</span>
                {[{ key: "", label: "Alla" }, ...areas].map((a) => {
                  const active = (area ?? "") === a.key;
                  return (
                    <button
                      key={a.key || "alla"}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setParam("omrade", a.key || "all")}
                      className={`rounded-full border px-3 py-1 font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                        active ? "border-accent bg-accent text-white" : "border-border bg-background text-muted-foreground hover:border-accent hover:text-foreground"
                      }`}
                    >
                      {a.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {tab === "alla" && (
          <>
            <HubSection id="hub-analys" title="Nyheter och analyser" sender={SENDER.analys} more={{ tab: "analys", label: "Visa alla analyser" }}>
              {latestArticles.length > 0 ? (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {latestArticles.map((a) => <AktuelltCard key={a.id} item={a} clickSource="aktuellt_list" />)}
                </div>
              ) : (
                <p role="status" className="py-8 text-muted-foreground">{isLoading ? "Hämtar senaste innehållet…" : area ? "Inga analyser i det valda produktområdet just nu." : "Inga publicerade analyser just nu."}</p>
              )}
            </HubSection>
            <HubSection id="hub-partnernytt" title="Partnernytt" sender={SENDER.partnernytt} more={{ tab: "partnernytt", label: "Visa allt partnernytt", area }} tinted>
              {partnerPosts.length > 0 ? newsGrid(partnerPosts.slice(0, OVERVIEW_COUNT)) : emptyNote("partnernyheter")}
            </HubSection>
            <HubSection id="hub-kundcase" title="Kundcase" sender={SENDER.kundcase} more={{ tab: "kundcase", label: "Visa alla kundcase", area }}>
              {customerCases.length > 0 ? newsGrid(customerCases.slice(0, OVERVIEW_COUNT)) : emptyNote("kundcase")}
            </HubSection>
            {!area && (
              <>
                <HubSection id="hub-inside" title="d365.se INSIDE" sender={SENDER.inside} more={{ tab: "inside", label: "Visa alla intervjuer" }} tinted>
                  <D365InsideSection headingLevel="h3" maxEarlier={2} />
                </HubSection>
                <PartnernyttEventsSection limit={OVERVIEW_COUNT} showPast={false} />
              </>
            )}
            {area && (
              <p className="container mx-auto max-w-6xl px-4 py-6 text-sm text-muted-foreground sm:px-6">
                Intervjuer och event är inte märkta per produktområde. Du hittar dem under <Link to={hubTabPath("inside")} className="font-semibold text-primary hover:underline">INSIDE</Link> och <Link to={hubTabPath("event")} className="font-semibold text-primary hover:underline">Event</Link>.
              </p>
            )}
          </>
        )}

        {tab === "partnernytt" && (
          <HubSection id="hub-partnernytt" title="Partnernytt" sender={SENDER.partnernytt}>
            {partnerPosts.length > 0 ? newsGrid(partnerPosts) : emptyNote("partnernyheter")}
            <p className="mt-6 text-sm text-muted-foreground">
              Vill du filtrera på partner, bransch eller källa? Gå till <Link to="/partnernytt/" className="font-semibold text-primary hover:underline">Partnernytt</Link>.
            </p>
          </HubSection>
        )}

        {tab === "kundcase" && (
          <HubSection id="hub-kundcase" title="Kundcase" sender={SENDER.kundcase}>
            {customerCases.length > 0 ? newsGrid(customerCases) : emptyNote("kundcase")}
          </HubSection>
        )}

        {tab === "inside" && (
          <HubSection id="hub-inside" title="d365.se INSIDE" sender={SENDER.inside}>
            <D365InsideSection headingLevel="h3" />
          </HubSection>
        )}

        {tab === "event" && (
          <>
            <PartnernyttEventsSection />
            <HubSection id="hub-event" title="Event och webbinarier från partners" sender="arrangören. Anmälan sker hos arrangören via originalkällan.">
              {eventPosts.length > 0 ? newsGrid(eventPosts) : emptyNote("event")}
              <p className="mt-6 text-sm text-muted-foreground">
                Se även <Link to="/events/" className="font-semibold text-primary hover:underline">eventkalendern</Link> och <Link to="/webinar/" className="font-semibold text-primary hover:underline">d365.se:s egna webbinarier</Link>.
              </p>
            </HubSection>
          </>
        )}

        {tab === "analys" && (
          <>

        {(filters.length > 0 || items.length >= 3) && (
          <section className="border-b border-border bg-card/40 py-6">
            <div className="container mx-auto max-w-6xl px-4 sm:px-6">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
                {filters.map((f) => (
                  <Select key={f.param} value={params.get(f.param) ?? "all"} onValueChange={(v) => setParam(f.param, v)}>
                    <SelectTrigger className="w-full min-w-0 [&>span]:truncate"><SelectValue placeholder={f.allLabel} /></SelectTrigger>
                    <SelectContent className="max-w-[min(90vw,28rem)]">
                      <SelectItem value="all">{f.allLabel}</SelectItem>
                      {f.options.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                ))}
                <Select value={sort} onValueChange={(v) => setParam("sortera", v === "publicerad" ? "all" : v)}>
                  <SelectTrigger className="w-full min-w-0 [&>span]:truncate"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="publicerad">Senast publicerad först</SelectItem>
                    <SelectItem value="faktakontroll">Senast faktakontrollerad först</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {hasFilters && (
                <Button variant="ghost" size="sm" className="mt-3 text-xs" onClick={() => setParams(new URLSearchParams({ typ: "analys" }), { replace: true })}>
                  <X className="mr-1 h-3.5 w-3.5" /> Rensa filter
                </Button>
              )}
            </div>
          </section>
        )}

        <CommunityPostsSection items={community} clickSource="aktuellt_list" />

        <section className="py-12">
          <div className="container mx-auto max-w-6xl px-4 sm:px-6">
            <p className="mb-6 text-sm text-muted-foreground"><span className="font-semibold text-foreground">Avsändare:</span> {SENDER.analys}</p>
            <h2 className={community.length ? "mb-6 text-2xl font-bold text-foreground" : "sr-only"}>{community.length ? "Analyser från d365.se" : "Publicerade analyser"}</h2>
            {isLoading && <p className="text-center text-muted-foreground">Laddar analyser…</p>}
            {!isLoading && items.length === 0 && (
              <div className="mx-auto max-w-2xl py-12 text-center">
                <p className="text-muted-foreground">
                  Här publicerar d365.se analyser av förändringar som kan påverka köpare och befintliga kunder. De första analyserna är på väg.
                  Under tiden kan du läsa om <Link to="/aioversikt/" className="font-semibold text-primary hover:underline">AI och Copilot</Link> eller <Link to="/kom-igang/" className="font-semibold text-primary hover:underline">hitta rätt lösning</Link>.
                </p>
              </div>
            )}
            {!isLoading && items.length > 0 && filtered.length === 0 && (
              <p className="py-12 text-center text-muted-foreground">Inga analyser matchar filtren. Prova att rensa filtren.</p>
            )}
            {listed.length > 0 && (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {listed.map((a) => <AktuelltCard key={a.id} item={a} clickSource="aktuellt_list" />)}
              </div>
            )}
          </div>
        </section>
          </>
        )}
      </main>
      <ContinueEvaluation template="aktuellt" />
      <Footer />
    </div>
  );
}
