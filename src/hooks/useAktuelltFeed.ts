import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { usePublishedAktuellt } from "@/hooks/useAktuellt";
import { usePublishedPartnerNews } from "@/hooks/usePartnerNews";
import { D365_INSIDE_EPISODES, type D365InsideEpisode } from "@/data/d365Inside";
import { buildFeed, stockholmToday, upcomingEvents, type PublicEvent } from "@/lib/aktuelltFeed";

/** Publicerade INSIDE-avsnitt: videobiblioteket slås ihop med reservlistan, som i D365InsideSection. */
function useInsideEpisodes() {
  const videos = useQuery({
    queryKey: ["inside-episodes"],
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("d365_videos")
        .select("youtube_id,title,published_at,summary_sv")
        .eq("status", "published")
        .ilike("channel_name", "%inside%")
        .order("published_at", { ascending: false, nullsFirst: false })
        .limit(24);
      if (error) throw error;
      return data ?? [];
    },
  });
  const episodes = useMemo(() => {
    const byId = new Map<string, D365InsideEpisode>(D365_INSIDE_EPISODES.map((e) => [e.youtubeId, e]));
    for (const v of videos.data ?? []) {
      const known = byId.get(v.youtube_id);
      byId.set(v.youtube_id, {
        ...known,
        youtubeId: v.youtube_id,
        title: known?.title ?? v.title,
        summary: known?.summary || v.summary_sv || "",
        publishedAt: (v.published_at ?? known?.publishedAt ?? "").slice(0, 10),
      });
    }
    return [...byId.values()];
  }, [videos.data]);
  return { episodes, isLoading: videos.isLoading };
}

/** Godkända event från den befintliga eventkalendern. */
function usePublicEvents() {
  return useQuery({
    queryKey: ["public-events"],
    staleTime: 5 * 60 * 1000,
    queryFn: async (): Promise<PublicEvent[]> => {
      const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/manage-events?action=all-public-events`, {
        headers: { apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY },
      });
      if (!res.ok) throw new Error("events");
      return (await res.json()).events ?? [];
    },
  });
}

/** Samlar de fyra befintliga källorna till ett flöde. Inget lagras och inget skrivs. */
export function useAktuelltFeed() {
  const articles = usePublishedAktuellt({});
  const news = usePublishedPartnerNews({});
  const inside = useInsideEpisodes();
  const events = usePublicEvents();
  const today = stockholmToday();
  const feed = useMemo(
    () => buildFeed({ articles: articles.data ?? [], news: news.data ?? [], inside: inside.episodes, today }),
    [articles.data, news.data, inside.episodes, today],
  );
  const upcoming = useMemo(() => upcomingEvents(events.data ?? [], today, feed), [events.data, today, feed]);
  // Flödet visas först när båda huvudkällorna svarat, så ordning och urval inte hoppar under laddning.
  const isLoading = articles.isLoading || news.isLoading;
  return {
    feed: isLoading ? [] : feed,
    upcoming: isLoading ? [] : upcoming,
    isLoading,
    isError: articles.isError && news.isError,
  };
}
