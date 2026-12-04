import { D365_INSIDE_EPISODES, isD365InsideChannel } from "./d365Inside.ts";
import { clipSummary, swedishDate } from "./articleExport.ts";

export const INSIDE_COLUMNS = ["published_at", "site", "title", "url", "video_url", "partner", "type", "summary"];
export const INSIDE_NEWSLETTER_RULES = `Kundmånadsbrev: d365.se INSIDE

Lyft högst en relevant partnerintervju efter månadens viktigaste guide eller förändringsanalys.
Välj utifrån kundens fråga och ämnets relevans, aldrig partnerns betalstatus.
Börja med kundens fråga, inte partnernamnet. Lyft en konkret insikt som stöds av intervjun eller den länkade artikeln.
Märk inslaget "Partnerintervju · d365.se INSIDE". Det är inte redaktionens partnerrekommendation.
Länka till url på d365.se; video_url är källan till hela samtalet.
inside-intervjuer.csv innehåller kandidater, inte en automatisk rekommendation. summary är befintlig avsnittsbeskrivning, inte ett verifierat citat.
Kontrollera källan före formulering av insikten. Hitta inte på citat, resultat, råd eller publiceringsdatum.
Om ingen intervju passar månadens ämne, utelämna inslaget. Redaktören granskar brevet och godkänner testmejlet före utskick.
`;

export interface InsideVideo {
  youtube_id: string; title: string; published_at: string | null;
  summary_sv: string | null; channel_name: string | null; status: string;
}

export function buildInsideRows(videos: InsideVideo[], now = new Date()) {
  const episodes = new Map(D365_INSIDE_EPISODES.map(e => [e.youtubeId, e]));
  for (const v of videos) {
    if (v.status !== "published" || !isD365InsideChannel(v.channel_name)) continue;
    const known = episodes.get(v.youtube_id);
    episodes.set(v.youtube_id, known ?? {
      youtubeId: v.youtube_id, title: v.title,
      publishedAt: v.published_at ? swedishDate(v.published_at) : "",
      summary: v.summary_sv ?? "",
    });
  }
  const today = swedishDate(now.toISOString());
  return [...episodes.values()]
    .filter(e => /^[\w-]{11}$/.test(e.youtubeId) && e.title.trim() && (!e.publishedAt || e.publishedAt <= today))
    .map(e => ({
      published_at: e.publishedAt, site: "d365.se", title: e.title,
      url: `https://d365.se${e.articlePath ?? "/d365-inside/"}`,
      video_url: `https://www.youtube.com/watch?v=${e.youtubeId}`,
      partner: e.partnerName ?? "", type: "partnerintervju", summary: clipSummary(e.summary, 600),
    }))
    .sort((a, b) => b.published_at.localeCompare(a.published_at) || a.video_url.localeCompare(b.video_url));
}
