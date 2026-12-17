// artiklar.csv till CRM-paketet: publicerade artiklar och nyheter på d365.se de senaste 12 månaderna (?all=1 ger hela historiken).
// Läser bara; ändrar varken artiklar eller visning. Admin eller x-export-key.
import { createClient } from "npm:@supabase/supabase-js@2";
import { exportAuthOk, exportCors } from "../_shared/demandExportAuth.ts";
import { exportHeaders as baseHeaders, toCsv } from "../_shared/demandExport.ts";
import { ARTICLE_COLUMNS, buildArticleRows, type CodedArticle, type DbArticle } from "../_shared/articleExport.ts";
import CODED from "../_shared/codedArticles.json" with { type: "json" };
import { INSIDE_COLUMNS, buildInsideRows, type InsideVideo } from "../_shared/insideExport.ts";

Deno.serve(async (req) => {
  const headers = { ...baseHeaders, ...exportCors(req) };
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (req.method !== "GET") return new Response(null, { status: 405, headers });
  if (!(await exportAuthOk(req))) return new Response(null, { status: 401, headers });

  try {
    const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    if (new URL(req.url).searchParams.get("file") === "inside-intervjuer.csv") {
      const videos: InsideVideo[] = [];
      for (let from = 0; from < 20000; from += 500) {
        const { data, error } = await sb.from("d365_videos")
          .select("youtube_id,title,published_at,summary_sv,channel_name,status")
          .eq("status", "published").ilike("channel_name", "%inside%")
          .order("id", { ascending: true }).range(from, from + 499);
        if (error) throw new Error("inside_videos");
        videos.push(...(data ?? []) as InsideVideo[]);
        if (!data || data.length < 500) break;
      }
      return new Response(toCsv(INSIDE_COLUMNS, buildInsideRows(videos)), { status: 200, headers: { ...headers, "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="inside-intervjuer.csv"' } });
    }
    const all = new URL(req.url).searchParams.get("all") === "1";
    const since = new Date();
    since.setUTCFullYear(since.getUTCFullYear() - 1);
    since.setUTCDate(since.getUTCDate() - 2);
    const db: DbArticle[] = [];
    for (let from = 0; from < 20000; from += 500) {
      const { data, error } = await sb.from("knowledge_articles")
        .select("slug, title, description, body_html, content_type, is_published, published_at")
        .eq("is_published", true).in("content_type", ["artikel", "aktuellt"])
        .gte("published_at", all ? "2000-01-01T00:00:00Z" : since.toISOString())
        .order("id", { ascending: true }).range(from, from + 499);
      if (error) throw new Error("knowledge_articles");
      if (!data || data.length === 0) break;
      db.push(...(data as DbArticle[]));
      if (data.length < 500) break;
    }
    const csv = toCsv(ARTICLE_COLUMNS, buildArticleRows(CODED as CodedArticle[], db, new Date(), all) as unknown as Record<string, string>[]);
    return new Response(csv, { status: 200, headers: { ...headers, "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="artiklar.csv"' } });
  } catch {
    return new Response(JSON.stringify({ ok: false, error: "export_failed" }), { status: 500, headers: { ...headers, "Content-Type": "application/json; charset=utf-8" } });
  }
});
