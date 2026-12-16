/**
 * Aktuellt 2027: ett gemensamt flöde över de befintliga källorna (analyser, partnernytt,
 * d365.se INSIDE och event). Bara läsning och visning: inget lagras, inga nya kategorier
 * skapas och varje post behåller sin egen adress, avsändare och produkttaggning.
 */
import {
  aktuelltCardText,
  aktuelltDisplayTitle,
  aktuelltPath,
  aktuelltProductLabel,
  aktuelltTopicLabel,
  communitySourceName,
  isOwnLinkedInQuickPost,
  followedLinkedInSource,
  type AktuelltArticle,
} from "@/lib/aktuellt";
import type { PartnerNewsItem, PartnerNewsType } from "@/hooks/usePartnerNews";
import type { D365InsideEpisode } from "@/data/d365Inside";
import { HUB_AREAS, newsGroup } from "@/lib/aktuelltHub";
import { editorialCardImage, articleImageInput, newsImageInput } from "@/lib/editorialImage";

export const FEED_KINDS = [
  { key: "alla", label: "Alla" },
  { key: "analys", label: "Nyheter och analyser" },
  { key: "partnernytt", label: "Partnernytt" },
  { key: "kundcase", label: "Kundcase" },
  { key: "inside", label: "d365.se INSIDE" },
  { key: "event", label: "Event" },
] as const;
export type FeedFilterKind = (typeof FEED_KINDS)[number]["key"];
export type FeedKind = Exclude<FeedFilterKind, "alla">;

export type FeedSender = "redaktion" | "partner" | "microsoft";
export type EventState = "kommande" | "idag" | "genomfort";

export interface FeedItem {
  key: string;
  kind: FeedKind;
  /** Innehållstyp som visas på kortet, t.ex. "Analys" eller "Kundcase". */
  typeLabel: string;
  title: string;
  summary: string;
  /** Publiceringsdatum ÅÅÅÅ-MM-DD. */
  date: string;
  /** Faktiskt eventdatum ÅÅÅÅ-MM-DD, skilt från publiceringsdatum. */
  eventDate?: string;
  eventState?: EventState;
  to: string;
  external?: boolean;
  image?: string | null;
  /** Biblioteksbild som visas om bildadressen inte går att ladda. */
  imageFallback?: string;
  logo?: string | null;
  videoId?: string;
  /** Thomas Laines egna inlägg saknar bild och visas med hans porträtt, som på övriga sajten. */
  ownPost?: boolean;
  senderKind: FeedSender;
  /** Synlig avsändarrad, t.ex. "Från partner: Columbus". */
  sender: string;
  /** Ursprunglig källa och redaktionell bearbetning när det skiljer sig från avsändaren. */
  sourceNote?: string;
  partnerSlug?: string;
  partnerName?: string;
  /** Gemensamma produktområden (HUB_AREAS) härledda ur postens egna taggar. */
  areas: string[];
  productLabel?: string;
  /** Befintlig manuell prioritering i Redaktionen (bara analyser har fältet). */
  priority: number;
  /** Adresser som identifierar samma innehåll i en annan källa. */
  refs: string[];
  /** Underlag för befintlig klickmätning per post. */
  track?: { type: "aktuellt"; id: string; slug: string | null } | { type: "news"; id: string; title: string; partnerId: string | null; newsType: string; areas: string[] };
}

/** Publika fält från eventkalendern (manage-events, all-public-events). */
export interface PublicEvent {
  id: string;
  title: string;
  description: string | null;
  event_date: string;
  event_time: string | null;
  is_online: boolean;
  location: string | null;
  event_link: string | null;
  registration_link: string | null;
  image_url?: string | null;
  created_at?: string | null;
  partners: { id: string; name: string; slug: string; logo_url: string | null } | null;
}

const EDITORIAL = "d365.se-redaktionen";
const day = (v: string | null | undefined) => (v ?? "").slice(0, 10);
const norm = (url: string | null | undefined) => (url ?? "").trim().toLowerCase().replace(/[?#].*$/, "").replace(/\/+$/, "");

/** Dagens datum i svensk tid, så ett event inte räknas som passerat för tidigt eller för sent. */
export function stockholmToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Stockholm", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

export function eventState(eventDate: string | null | undefined, today: string): EventState | undefined {
  const d = day(eventDate);
  if (!d) return undefined;
  return d > today ? "kommande" : d === today ? "idag" : "genomfort";
}

export const EVENT_STATE_LABEL: Record<EventState, string> = { kommande: "Kommande", idag: "Idag", genomfort: "Genomfört" };

const NEWS_TYPE_LABEL: Record<PartnerNewsType, string> = {
  kundcase: "Kundcase", event: "Event", webinar: "Webbinarium", erbjudande: "Erbjudande", artikel: "Artikel",
  rapport: "Rapport", branschlosning: "Branschlösning", produktnyhet: "Produktnyhet", partnernyhet: "Partnernyhet", analys: "Partneranalys",
};

const areasOfArticle = (a: Pick<AktuelltArticle, "product_keys">) =>
  HUB_AREAS.filter((h) => (a.product_keys ?? []).some((k) => h.aktuellt.includes(k))).map((h) => h.key);
const areasOfNews = (n: Pick<PartnerNewsItem, "product_area" | "product_areas">) => {
  const own = n.product_areas?.length ? n.product_areas : [n.product_area];
  return HUB_AREAS.filter((h) => own.some((k) => h.news.includes(k))).map((h) => h.key);
};

const cardImage = (...args: Parameters<typeof editorialCardImage>) => {
  const c = editorialCardImage(...args);
  return { image: c.image, imageFallback: c.fallback };
};

export function articleToFeed(a: AktuelltArticle): FeedItem {
  const community = followedLinkedInSource(a.source_url);
  const productLabel = a.product_keys?.[0] ? aktuelltProductLabel(a.product_keys[0]) : aktuelltTopicLabel(a.topic);
  return {
    key: `analys:${a.id}`,
    kind: "analys",
    typeLabel: "Analys",
    title: aktuelltDisplayTitle(a),
    summary: aktuelltCardText(a),
    date: day(a.published_at),
    to: aktuelltPath(a.slug),
    // Thomas egna inlägg utan bild visas med hans porträtt; övriga får det gemensamma bildvalet.
    ...cardImage(articleImageInput(a), isOwnLinkedInQuickPost(a)),
    ownPost: isOwnLinkedInQuickPost(a),
    senderKind: "redaktion",
    sender: `Från ${EDITORIAL}`,
    sourceNote: community ? `Källa: ${communitySourceName(community)}` : a.source_name ? `Källa: ${a.source_name}` : undefined,
    areas: areasOfArticle(a),
    productLabel: productLabel || undefined,
    priority: a.editorial_priority ?? 0,
    refs: [norm(a.source_url), norm(a.url), norm(aktuelltPath(a.slug))].filter(Boolean),
    track: { type: "aktuellt", id: a.id, slug: a.slug },
  };
}

export function newsToFeed(n: PartnerNewsItem, today: string): FeedItem {
  const microsoft = n.source_org === "microsoft";
  const group = newsGroup(n);
  const partner = n.partner?.name ?? "";
  const areas = areasOfNews(n);
  return {
    key: `news:${n.id}`,
    // Microsofts egna nyheter är inte partnerinnehåll: de hör till nyheter och analyser.
    kind: microsoft ? "analys" : group,
    typeLabel: NEWS_TYPE_LABEL[n.news_type] ?? "Partnernyhet",
    title: n.editorial_title,
    summary: n.ingress || n.summary,
    date: day(n.published_at) || day(n.news_date),
    eventDate: group === "event" ? day(n.event_date) || undefined : undefined,
    eventState: group === "event" ? eventState(n.event_date, today) : undefined,
    to: `/partnernytt/artikel/${n.id}/`,
    // Partnerinnehåll utan bild visar partnerns logotyp som tidigare; bara poster utan båda får standardbild.
    ...cardImage(newsImageInput(n), !!n.partner?.logo_url),
    logo: n.partner?.logo_url,
    senderKind: microsoft ? "microsoft" : "partner",
    sender: microsoft ? "Från Microsoft" : partner ? `Från partner: ${partner}` : "Från partner",
    sourceNote: microsoft
      ? "Urval och sammanfattning: d365.se. Originalet finns hos Microsoft."
      : group === "kundcase"
        ? `Kundcaset är producerat av ${partner || "partnern"}. Sammanfattat av d365.se med länk till originalet.`
        : "Sammanfattat av d365.se med länk till partnerns original.",
    partnerSlug: microsoft ? undefined : n.partner?.slug,
    partnerName: microsoft ? undefined : partner || undefined,
    areas,
    productLabel: HUB_AREAS.find((h) => h.key === areas[0])?.label,
    priority: 0,
    refs: [norm(n.source_url), norm(`/partnernytt/artikel/${n.id}/`)].filter(Boolean),
    track: { type: "news", id: n.id, title: n.editorial_title, partnerId: n.partner?.id ?? null, newsType: n.news_type, areas: (n.product_areas?.length ? n.product_areas : [n.product_area]) as string[] },
  };
}

export function insideToFeed(e: D365InsideEpisode): FeedItem {
  return {
    key: `inside:${e.youtubeId}`,
    kind: "inside",
    typeLabel: "Videointervju",
    title: e.title,
    summary: e.summary,
    date: day(e.publishedAt),
    to: e.articlePath ?? "/d365-inside/",
    videoId: e.youtubeId,
    senderKind: "redaktion",
    sender: `Från ${EDITORIAL}`,
    sourceNote: e.partnerName ? `Intervju med ${e.partnerName}, ledd av Thomas Laine.` : "Intervju ledd av Thomas Laine.",
    partnerSlug: e.partnerSlug,
    partnerName: e.partnerName,
    areas: [],
    priority: 0,
    refs: [norm(e.articlePath)].filter(Boolean),
  };
}

export function eventToFeed(e: PublicEvent, today: string): FeedItem {
  const organiser = e.partners?.name ?? "";
  const href = e.registration_link || e.event_link;
  return {
    key: `event:${e.id}`,
    kind: "event",
    typeLabel: e.is_online ? "Webbinarium" : "Event på plats",
    title: e.title,
    summary: e.description ?? "",
    date: day(e.created_at),
    eventDate: day(e.event_date),
    eventState: eventState(e.event_date, today),
    to: href || "/events/",
    external: !!href,
    image: e.image_url,
    logo: e.partners?.logo_url,
    senderKind: organiser ? "partner" : "redaktion",
    sender: organiser ? `Arrangör: ${organiser}` : "Arrangör: d365.se",
    sourceNote: "Anmälan sker hos arrangören.",
    partnerSlug: e.partners?.slug,
    partnerName: organiser || undefined,
    areas: [],
    priority: 0,
    refs: [norm(e.registration_link), norm(e.event_link)].filter(Boolean),
  };
}

export interface FeedSources {
  articles: AktuelltArticle[];
  news: PartnerNewsItem[];
  inside: D365InsideEpisode[];
  today: string;
}

/**
 * Ett kronologiskt flöde utan dubbletter: samma innehåll som finns i två källor visas en
 * gång. INSIDE går före artikeln om samma samtal och redaktionens analys före partnernyheten
 * med samma källa. Ordningen är enbart publiceringsdatum, aldrig avtal eller Premium.
 */
export function buildFeed({ articles, news, inside, today }: FeedSources): FeedItem[] {
  const out: FeedItem[] = [];
  const seen = new Set<string>();
  const add = (item: FeedItem) => {
    if (!item.date || item.refs.some((r) => seen.has(r))) return;
    item.refs.forEach((r) => seen.add(r));
    out.push(item);
  };
  inside.map(insideToFeed).forEach(add);
  articles.map(articleToFeed).forEach(add);
  news.map((n) => newsToFeed(n, today)).forEach(add);
  return out.sort((a, b) => b.date.localeCompare(a.date) || a.key.localeCompare(b.key));
}

/** Kommande event i datumordning. Passerade visas aldrig, och ett event som redan finns i flödet upprepas inte. */
export function upcomingEvents(events: PublicEvent[], today: string, feed: FeedItem[] = []): FeedItem[] {
  const inFeed = new Set(feed.flatMap((f) => f.refs));
  return events
    .map((e) => eventToFeed(e, today))
    .filter((e) => e.eventState !== "genomfort" && e.eventState !== undefined && !e.refs.some((r) => inFeed.has(r)))
    .sort((a, b) => (a.eventDate ?? "").localeCompare(b.eventDate ?? ""));
}

export interface FeedFilter {
  kind: FeedFilterKind;
  area?: string | null;
  partner?: string | null;
  q?: string | null;
}

export const isFiltered = (f: FeedFilter) => f.kind !== "alla" || !!f.area || !!f.partner || !!(f.q ?? "").trim();

export function filterFeed(items: FeedItem[], f: FeedFilter): FeedItem[] {
  const q = (f.q ?? "").trim().toLowerCase();
  return items.filter((i) =>
    (f.kind === "alla" || i.kind === f.kind)
    && (!f.area || i.areas.includes(f.area))
    && (!f.partner || i.partnerSlug === f.partner)
    && (!q || `${i.title} ${i.summary} ${i.partnerName ?? ""} ${i.typeLabel}`.toLowerCase().includes(q)));
}

/** Filtervärden som har innehåll, så inget val leder till en tom lista. */
export function feedFacets(items: FeedItem[]) {
  const partners = new Map<string, string>();
  for (const i of items) if (i.partnerSlug && i.partnerName) partners.set(i.partnerSlug, i.partnerName);
  return {
    kinds: FEED_KINDS.filter((k) => k.key === "alla" || items.some((i) => i.kind === k.key)),
    areas: HUB_AREAS.filter((a) => items.some((i) => i.areas.includes(a.key))).map((a) => ({ key: a.key, label: a.label })),
    partners: [...partners].map(([slug, name]) => ({ slug, name })).sort((a, b) => a.name.localeCompare(b.name, "sv")),
  };
}

export const FOCUS_MAX = 3;
/** Under så många träffar visas inget fokusurval: då ryms allt i flödet. */
export const FOCUS_MIN_RESULTS = 6;

const byRelevance = (a: FeedItem, b: FeedItem) => b.priority - a.priority || b.date.localeCompare(a.date);

/**
 * I fokus: ett litet urval ur de poster som just nu visas, så urvalet alltid följer valt filter.
 * Utan innehållsfilter väljs en post per redaktionellt format (analys, intervju, kundcase) så
 * att köparen ser bredden. Med filter väljs de främsta i den listan. Redaktionens manuella
 * prioritering av analyser går först; Premium och avtal påverkar aldrig urvalet.
 */
export function pickFocus(visible: FeedItem[], f: FeedFilter): FeedItem[] {
  // Event lyfts aldrig som urval: de kommande visas i en egen sektion och passerade ska inte framhävas.
  if (f.kind === "event" || (f.q ?? "").trim() || visible.length < FOCUS_MIN_RESULTS) return [];
  if (f.kind !== "alla") return [...visible].sort(byRelevance).slice(0, FOCUS_MAX);
  const picks: FeedItem[] = [];
  for (const kind of ["analys", "inside", "kundcase"] as FeedKind[]) {
    const best = visible.filter((i) => i.kind === kind && (kind !== "analys" || i.senderKind === "redaktion")).sort(byRelevance)[0];
    if (best) picks.push(best);
  }
  return picks.length >= 2 ? picks : [];
}

/** Adress för ett filterläge. Filter är lägen på samma sida, aldrig egna landningssidor. */
export function feedPath(base: string, f: Partial<FeedFilter>): string {
  const q = new URLSearchParams();
  if (f.kind && f.kind !== "alla") q.set("typ", f.kind);
  if (f.area) q.set("omrade", f.area);
  if (f.partner) q.set("partner", f.partner);
  if ((f.q ?? "").trim()) q.set("q", (f.q ?? "").trim());
  const s = q.toString();
  return s ? `${base}?${s}` : base;
}

export function readFeedFilter(params: URLSearchParams): FeedFilter {
  const typ = params.get("typ");
  return {
    kind: FEED_KINDS.some((k) => k.key === typ) ? (typ as FeedFilterKind) : "alla",
    area: HUB_AREAS.some((a) => a.key === params.get("omrade")) ? params.get("omrade") : null,
    partner: params.get("partner") || null,
    q: (params.get("q") ?? "").slice(0, 80) || null,
  };
}
