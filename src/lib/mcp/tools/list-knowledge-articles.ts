import { createClient } from "@supabase/supabase-js";
import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";

function supabaseAnon() {
  const url = process.env.SUPABASE_URL!;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY ?? process.env.SUPABASE_ANON_KEY!;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export default defineTool({
  name: "list_knowledge_articles",
  title: "Lista kunskapsartiklar",
  description:
    "Lista publicerade artiklar från d365.se kunskapscenter. Filtrera fritt på ämne via 'query' som matchar titel eller sammanfattning.",
  inputSchema: {
    query: z.string().optional().describe("Fritextsökning i titel/sammanfattning."),
    limit: z.number().int().min(1).max(50).optional().describe("Max antal resultat (1-50, default 20)."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ query, limit }) => {
    const sb = supabaseAnon();
    let q = sb
      .from("knowledge_articles")
      .select("slug,title,description,category,content_type,url,published_at")
      .eq("is_published", true)
      .not("published_at", "is", null)
      .order("published_at", { ascending: false })
      .limit(limit ?? 20);

    if (query && query.trim()) {
      const safe = query.trim().slice(0, 100).replace(/[^\p{L}\p{N} \-&]/gu, " ").trim();
      const term = `%${safe}%`;
      if (safe) q = q.or(`title.ilike.${term},description.ilike.${term}`);
    }

    const { data, error } = await q;
    if (error) {
      return { content: [{ type: "text", text: `Fel: ${error.message}` }], isError: true };
    }
    // Sammanfattningen ligger i kolumnen description. Adressen är artikelns egen sida på d365.se;
    // rader som bara pekar på en extern adress får ingen url.
    const rows = (data ?? []).map((a: any) => {
      const raw = typeof a.url === "string" ? a.url : "";
      const url = raw.startsWith("/") && !raw.startsWith("//") ? `https://d365.se${raw}` : raw.startsWith("https://d365.se/") ? raw : null;
      return { slug: a.slug, title: a.title, summary: a.description ?? "", category: a.category, type: a.content_type, published_at: a.published_at, url };
    });
    return {
      content: [{ type: "text", text: JSON.stringify(rows, null, 2) }],
      structuredContent: { articles: rows, count: rows.length },
    };
  },
});
