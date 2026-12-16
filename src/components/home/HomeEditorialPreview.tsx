import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { ArrowRight, Newspaper } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { usePublishedAktuellt } from "@/hooks/useAktuellt";
import { usePublishedPartnerNews } from "@/hooks/usePartnerNews";
import { D365_INSIDE_EPISODES, type D365InsideEpisode } from "@/data/d365Inside";
import { Button } from "@/components/ui/button";
import YouTubeLite from "@/components/YouTubeLite";
import { nowrapBrand } from "@/lib/nowrapBrand";
import thomasPhotoAsset from "@/assets/thomas/thomas-laine-portratt.webp.asset.json";
const thomasPhoto = thomasPhotoAsset.url;
import { isOwnLinkedInQuickPost } from "@/lib/aktuellt";
import { editorialCardImage, editorialFallbackOnError, articleImageInput, newsImageInput } from "@/lib/editorialImage";

type Story = { id: string; title: string; summary?: string | null; date?: string | null; to: string; image?: string | null; imageFallback?: string; logo?: string | null; partner?: string; type: string; videoId?: string };

function EditorialColumn({ name, stories, to, label, loading, failed }: { name: string; stories: Story[]; to: string; label: string; loading: boolean; failed: boolean }) {
  const [lead, ...rest] = stories;
  return <div className="min-w-0 flex flex-col border-t-2 border-accent pt-4">
    <h3 className="mb-4 text-lg font-bold">{name}</h3>
    {lead ? <>
      {lead.videoId ? <YouTubeLite videoId={lead.videoId} title={lead.title} /> : <Link to={lead.to} tabIndex={-1} aria-hidden="true" className="mb-3 block overflow-hidden rounded-md bg-muted">
        {lead.image ? <img src={lead.image} alt="" loading="lazy" onError={editorialFallbackOnError(lead.imageFallback)} className="aspect-video w-full object-cover" /> : <div className="flex aspect-video items-center justify-center">{lead.logo ? <img src={lead.logo} alt="" className="max-h-20 max-w-[65%] object-contain" /> : <Newspaper className="h-12 w-12 text-accent" />}</div>}
      </Link>}
      <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground"><span className="font-bold uppercase text-accent">{lead.type}</span>{lead.partner && <span>{lead.partner}</span>}{lead.date && <time dateTime={lead.date.slice(0, 10)}>{lead.date.slice(0, 10)}</time>}</div>
      <Link to={lead.to} className="mt-2 line-clamp-3 text-lg font-bold leading-snug hover:text-primary">{nowrapBrand(lead.title)}</Link>
      {lead.summary && <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted-foreground">{nowrapBrand(lead.summary)}</p>}
      {rest.length > 0 && <ul className="mt-4 divide-y divide-border border-t border-border">{rest.map(s => <li key={s.id} className="py-3"><Link to={s.to} className="flex items-start justify-between gap-3 text-sm font-semibold hover:text-primary"><span><span className="line-clamp-3">{nowrapBrand(s.title)}</span>{s.date && <time dateTime={s.date.slice(0,10)} className="mt-1 block text-xs font-normal text-muted-foreground">{s.type} · {s.date.slice(0,10)}</time>}</span><ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-accent" /></Link></li>)}</ul>}
    </> : <p role="status" className="py-8 text-sm text-muted-foreground">{loading ? "Hämtar senaste innehållet…" : failed ? "Innehållet kunde inte hämtas just nu." : "Inga publicerade poster just nu."}</p>}
    <Button asChild variant="link" className="mt-auto justify-start px-0 pt-4"><Link to={to}>{label}<ArrowRight className="h-4 w-4" /></Link></Button>
  </div>;
}

export default function HomeEditorialPreview() {
  const articles = usePublishedAktuellt({ limit: 3 });
  const news = usePublishedPartnerNews({ sourceOrg: "partner", limit: 6 });
  const videos = useQuery({ queryKey: ["home-preview-inside"], staleTime: 300000, queryFn: async () => {
    const { data, error } = await supabase.from("d365_videos").select("youtube_id,title,published_at,summary_sv").eq("status", "published").ilike("channel_name", "%inside%").order("published_at", { ascending: false, nullsFirst: false }).limit(12);
    if (error) throw error;
    return data ?? [];
  }});
  const byId = new Map<string, D365InsideEpisode>(D365_INSIDE_EPISODES.map(e => [e.youtubeId, e]));
  for (const v of videos.data ?? []) {
    const known = byId.get(v.youtube_id);
    byId.set(v.youtube_id, { ...known, youtubeId: v.youtube_id, title: v.title, summary: v.summary_sv || known?.summary || "", publishedAt: (v.published_at ?? known?.publishedAt ?? "").slice(0,10) });
  }
  const inside = [...byId.values()].sort((a,b) => b.publishedAt.localeCompare(a.publishedAt)).slice(0,3);
  const insidePaths = new Set(inside.map(e => e.articlePath).filter(Boolean));
  const aktuellt = (articles.data ?? []).filter(a => !insidePaths.has(a.url ?? "")).map(a => ({ id: a.id, title: a.title, summary: a.description, date: a.published_at, to: a.slug ? `/aktuellt/${a.slug}/` : a.url ?? "/aktuellt/", image: editorialCardImage(articleImageInput(a), isOwnLinkedInQuickPost(a)).image || thomasPhoto, imageFallback: isOwnLinkedInQuickPost(a) && !a.image_url ? undefined : editorialCardImage(articleImageInput(a)).fallback, type: "Analys" }));
  const articleSources = new Set((articles.data ?? []).map(a => a.source_url).filter(Boolean));
  const partnerNews = (news.data ?? []).filter(n => !articleSources.has(n.source_url) && !insidePaths.has(n.source_url)).slice(0,3).map(n => ({ id: n.id, title: n.editorial_title, summary: n.ingress || n.summary, date: n.published_at || n.news_date, to: `/partnernytt/${n.id}/`, image: editorialCardImage(newsImageInput(n), !!n.partner?.logo_url).image, imageFallback: editorialCardImage(newsImageInput(n)).fallback, logo: n.partner?.logo_url, partner: n.partner?.name, type: n.news_type === "kundcase" ? "Kundcase" : n.news_type === "event" || n.news_type === "webinar" ? "Event" : "Partnernytt" }));
  return <section aria-labelledby="home-editorial-title" className="border-b border-border bg-background py-10 sm:py-12">
    <div className="container mx-auto max-w-6xl px-4 sm:px-6">
      <p className="mb-2 text-xs font-bold uppercase text-accent">Marknaden just nu</p>
      <h2 id="home-editorial-title" className="mb-7 text-2xl font-bold sm:text-3xl">Aktuellt inom <span className="whitespace-nowrap">Dynamics&nbsp;365</span></h2>
      <div className="grid gap-8 md:grid-cols-3">
        <EditorialColumn name="Aktuellt" stories={aktuellt} to="/aktuellt/?typ=analys" label="Visa alla analyser" loading={articles.isLoading} failed={articles.isError} />
        <EditorialColumn name="Partnernytt" stories={partnerNews} to="/partnernytt/" label="Visa allt partnernytt" loading={news.isLoading} failed={news.isError} />
        <EditorialColumn name="d365.se INSIDE" stories={inside.map(e => ({ id: e.youtubeId, title: e.title, summary: e.summary, date: e.publishedAt, to: e.articlePath ?? "/d365-inside/", type: "Videointervju", videoId: e.youtubeId, partner: e.partnerName }))} to="/d365-inside/" label="Visa alla intervjuer" loading={videos.isLoading} failed={videos.isError} />
      </div>
      <div className="mt-8 border-t border-border pt-5">
        <Link to="/aktuellt/" className="inline-flex items-center gap-2 font-semibold text-primary hover:underline">Visa allt aktuellt inom <span className="whitespace-nowrap">Dynamics&nbsp;365</span><ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
      </div>
    </div>
  </section>;
}
