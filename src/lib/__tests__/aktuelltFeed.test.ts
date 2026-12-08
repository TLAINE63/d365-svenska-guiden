import { describe, expect, it } from "vitest";
import type { AktuelltArticle } from "@/lib/aktuellt";
import type { PartnerNewsItem } from "@/hooks/usePartnerNews";
import {
  buildFeed, eventState, feedFacets, feedPath, filterFeed, pickFocus, readFeedFilter, stockholmToday, upcomingEvents,
  type FeedItem, type PublicEvent,
} from "@/lib/aktuelltFeed";

const TODAY = "2026-12-08";
const art = (o: Partial<AktuelltArticle> = {}): AktuelltArticle => ({
  id: "a1", title: "Analys", description: "Text", slug: "analys", url: null, image_url: null, is_published: true,
  published_at: "2026-11-20T08:00:00Z", updated_at: "", created_at: "", editorial_status: "published", analysis: null,
  source_name: null, source_url: null, source_published_at: null, extra_sources: null, fact_checked_at: null,
  product_keys: ["business-central"], topic: null, industry: null, target_roles: [], customer_status: null,
  availability_status: null, recommended_action: null, needs_verification: false, cta_label: null, cta_url: null,
  editorial_priority: 0, context_until: null, ...o,
});
const news = (o: Partial<PartnerNewsItem> = {}): PartnerNewsItem => ({
  id: "n1", partner_id: "p1", source_org: "partner", editorial_title: "Partnernyhet", summary: "Sammanfattning", source_url: "https://partner.se/nyhet",
  source_type: "partner_web", product_area: "crm-sales", product_areas: ["crm-sales"], news_type: "partnernyhet", industry: null, image_url: null,
  news_date: "2026-11-10", event_date: null, is_featured: false, show_on_home: false, show_on_partner_profile: false, show_on_product_page: false,
  status: "published", published_at: "2026-11-10T09:00:00Z", created_at: "", updated_at: "",
  partner: { id: "p1", name: "Columbus", slug: "columbus", logo_url: null }, ...o,
});
const ev = (o: Partial<PublicEvent> = {}): PublicEvent => ({
  id: "e1", title: "Webbinarium", description: null, event_date: "2026-12-15", event_time: null, is_online: true, location: null,
  event_link: null, registration_link: "https://arrangor.se/anmalan", partners: { id: "p1", name: "Columbus", slug: "columbus", logo_url: null }, ...o,
});
const inside = [{ youtubeId: "v1", title: "Intervju", publishedAt: "2026-10-27", summary: "", articlePath: "/artiklar/intervju/", partnerSlug: "vivicta", partnerName: "Vivicta" }];

describe("avsändare", () => {
  const feed = buildFeed({ articles: [art()], news: [news(), news({ id: "n2", source_url: "https://ms.com/x", source_org: "microsoft" }), news({ id: "n3", source_url: "https://partner.se/case", news_type: "kundcase" })], inside, today: TODAY });
  const by = (k: string) => feed.find((i) => i.key === k)!;

  it("partnermaterial märks med partnerns namn", () => {
    expect(by("news:n1").sender).toBe("Från partner: Columbus");
    expect(by("news:n1").senderKind).toBe("partner");
  });
  it("redaktionellt material har d365.se som avsändare", () => {
    expect(by("analys:a1").sender).toBe("Från d365.se-redaktionen");
    expect(by("inside:v1").senderKind).toBe("redaktion");
  });
  it("kundcase anger vem som producerat det och att d365.se sammanfattat", () => {
    expect(by("news:n3").kind).toBe("kundcase");
    expect(by("news:n3").sourceNote).toContain("producerat av Columbus");
    expect(by("news:n3").sourceNote).toContain("Sammanfattat av d365.se");
  });
  it("Microsofts nyheter räknas inte som partnerinnehåll", () => {
    expect(by("news:n2").kind).toBe("analys");
    expect(by("news:n2").partnerSlug).toBeUndefined();
  });
});

describe("flödet", () => {
  it("är kronologiskt, nyast först", () => {
    const feed = buildFeed({ articles: [art()], news: [news()], inside, today: TODAY });
    expect(feed.map((i) => i.date)).toEqual(["2026-11-20", "2026-11-10", "2026-10-27"]);
  });
  it("visar samma innehåll en gång när det finns i två källor", () => {
    const feed = buildFeed({
      articles: [art({ id: "a2", url: "/artiklar/intervju/" }), art({ id: "a3", slug: "tre", source_url: "https://partner.se/nyhet/" })],
      news: [news()], inside, today: TODAY,
    });
    expect(feed.map((i) => i.key).sort()).toEqual(["analys:a3", "inside:v1"]);
  });
  it("ordnas aldrig efter partnerstatus: posten bär ingen sådan uppgift", () => {
    const item = buildFeed({ articles: [], news: [news({ is_featured: true })], inside: [], today: TODAY })[0];
    expect(Object.keys(item)).not.toEqual(expect.arrayContaining(["is_featured", "premium", "agreement"]));
    expect(item.priority).toBe(0);
  });
});

describe("event", () => {
  it("skiljer kommande, pågående och passerade", () => {
    expect(eventState("2026-12-09", TODAY)).toBe("kommande");
    expect(eventState("2026-12-08", TODAY)).toBe("idag");
    expect(eventState("2026-12-07", TODAY)).toBe("genomfort");
    expect(eventState(null, TODAY)).toBeUndefined();
  });
  it("räknar dagen i svensk tid", () => {
    expect(stockholmToday(new Date("2026-12-08T23:30:00Z"))).toBe("2026-12-09");
    expect(stockholmToday(new Date("2026-06-30T21:59:00Z"))).toBe("2026-06-30");
    expect(stockholmToday(new Date("2026-06-30T22:01:00Z"))).toBe("2026-07-01");
  });
  it("visar aldrig passerade event som kommande, och närmast i tid först", () => {
    const list = upcomingEvents([ev({ id: "old", event_date: "2026-12-07", registration_link: "https://x.se/1" }), ev({ id: "late", event_date: "2027-01-20", registration_link: "https://x.se/2" }), ev({ id: "today", event_date: TODAY, registration_link: "https://x.se/3" })], TODAY);
    expect(list.map((e) => e.key)).toEqual(["event:today", "event:late"]);
  });
  it("ger en tom lista när inga kommande event finns", () => {
    expect(upcomingEvents([ev({ event_date: "2026-01-01" })], TODAY)).toEqual([]);
  });
  it("upprepar inte ett event som redan finns i flödet", () => {
    const feed = buildFeed({ articles: [], news: [news({ news_type: "webinar", event_date: "2026-12-15", source_url: "https://arrangor.se/anmalan" })], inside: [], today: TODAY });
    expect(feed[0].eventState).toBe("kommande");
    expect(upcomingEvents([ev()], TODAY, feed)).toEqual([]);
  });
});

describe("filter och I fokus", () => {
  const many = Array.from({ length: 8 }, (_, i) => art({ id: `a${i}`, slug: `s${i}`, published_at: `2026-11-${10 + i}T08:00:00Z` }));
  const feed = buildFeed({ articles: many, news: [news({ news_type: "kundcase" }), news({ id: "n9", source_url: "https://p.se/2", partner: { id: "p2", name: "Fellowmind", slug: "fellowmind", logo_url: null } })], inside, today: TODAY });

  it("filtrerar på typ, produktområde, partner och sökord", () => {
    expect(filterFeed(feed, { kind: "kundcase" }).map((i) => i.key)).toEqual(["news:n1"]);
    expect(filterFeed(feed, { kind: "alla", area: "crm" })).toHaveLength(2);
    expect(filterFeed(feed, { kind: "alla", partner: "fellowmind" }).map((i) => i.key)).toEqual(["news:n9"]);
    expect(filterFeed(feed, { kind: "alla", q: "INTERVJU" }).map((i) => i.key)).toEqual(["inside:v1"]);
  });
  it("erbjuder bara filtervärden som har innehåll", () => {
    const f = feedFacets(feed);
    expect(f.kinds.map((k) => k.key)).toEqual(["alla", "analys", "partnernytt", "kundcase", "inside"]);
    expect(f.areas.map((a) => a.key)).toEqual(["business-central", "crm"]);
    expect(f.partners.map((p) => p.name)).toEqual(["Columbus", "Fellowmind", "Vivicta"]);
  });
  it("utan filter väljs en post per redaktionellt format", () => {
    const focus = pickFocus(feed, { kind: "alla" });
    expect(focus.map((i) => i.kind)).toEqual(["analys", "inside", "kundcase"]);
  });
  it("I fokus följer valt filter och innehåller bara poster ur den filtrerade listan", () => {
    const visible = filterFeed(feed, { kind: "analys" });
    const focus = pickFocus(visible, { kind: "analys" });
    expect(focus).toHaveLength(3);
    expect(focus.every((i: FeedItem) => i.kind === "analys")).toBe(true);
  });
  it("I fokus döljs när filtret ger få träffar eller vid sökning", () => {
    expect(pickFocus(filterFeed(feed, { kind: "kundcase" }), { kind: "kundcase" })).toEqual([]);
    expect(pickFocus(feed, { kind: "alla", q: "analys" })).toEqual([]);
  });
  it("passerade event lyfts aldrig fram som urval", () => {
    const posts = Array.from({ length: 8 }, (_, i) => news({ id: `e${i}`, source_url: `https://p.se/e${i}`, news_type: "webinar", event_date: "2026-10-01" }));
    const events = buildFeed({ articles: [], news: posts, inside: [], today: TODAY });
    expect(events.every((e) => e.eventState === "genomfort")).toBe(true);
    expect(pickFocus(events, { kind: "event" })).toEqual([]);
  });
  it("redaktionens manuella prioritering går före datum", () => {
    const prio = buildFeed({ articles: [...many, art({ id: "old", slug: "old", published_at: "2026-09-01T00:00:00Z", editorial_priority: 5 })], news: [], inside: [], today: TODAY });
    expect(pickFocus(prio, { kind: "analys" })[0].key).toBe("analys:old");
  });
  it("filter är lägen på samma adress och okända värden ignoreras", () => {
    expect(feedPath("/aktuellt/", { kind: "alla" })).toBe("/aktuellt/");
    expect(feedPath("/aktuellt/", { kind: "kundcase", area: "crm" })).toBe("/aktuellt/?typ=kundcase&omrade=crm");
    expect(readFeedFilter(new URLSearchParams("typ=hittepa&omrade=x"))).toEqual({ kind: "alla", area: null, partner: null, q: null });
  });
});
