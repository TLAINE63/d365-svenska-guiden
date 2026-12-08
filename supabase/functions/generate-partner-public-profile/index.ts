import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { sessionRoleIsCurrent } from "../_shared/sessionRole.ts";

function isAllowedOrigin(origin: string): boolean {
  if (!origin) return false;
  const allowedDomains = [
    "https://d365.se",
    "https://www.d365.se",
    "https://d365-svenska-guiden.lovable.app",
    "http://localhost:5173",
    "http://localhost:8080",
  ];
  if (allowedDomains.includes(origin)) return true;
  if (origin.match(/^https:\/\/[a-z0-9-]+\.lovableproject\.com$/)) return true;
  if (origin.match(/^https:\/\/[a-z0-9-]+\.lovable\.app$/)) return true;
  return false;
}

function getCorsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("origin") || "";
  const allowedOrigin = isAllowedOrigin(origin) ? origin : "https://d365.se";
  return {
    "Access-Control-Allow-Origin": allowedOrigin,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Credentials": "true",
  };
}

function base64UrlToBase64(str: string): string {
  let b = str.replace(/-/g, "+").replace(/_/g, "/");
  while (b.length % 4) b += "=";
  return b;
}
function base64UrlDecode(str: string): Uint8Array {
  const binary = atob(base64UrlToBase64(str));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}
async function verifyJWT(token: string, secret: string) {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return { valid: false as const, error: "Invalid token format" };
    const [h, p, s] = parts;
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
    const sig = base64UrlDecode(s);
    const ok = await crypto.subtle.verify("HMAC", key, sig as unknown as BufferSource, enc.encode(`${h}.${p}`));
    if (!ok) return { valid: false as const, error: "Invalid signature" };
    const payload = JSON.parse(atob(base64UrlToBase64(p)));
    const now = Math.floor(Date.now() / 1000);
    if (payload.exp && payload.exp < now) return { valid: false as const, error: "Token expired" };
    if (!(await sessionRoleIsCurrent(payload))) return { valid: false as const, error: "Token expired" };
    if (payload.role !== "admin" && payload.role !== "editor") {
      return { valid: false as const, error: "Insufficient permissions" };
    }
    return { valid: true as const, payload };
  } catch {
    return { valid: false as const, error: "Token verification failed" };
  }
}

const APP_LABELS: Record<string, string> = {
  bc: "Business Central",
  fsc: "Finance & Supply Chain Management",
  sales: "Sales",
  service: "Customer Service",
  field_service: "Field Service",
  project_operations: "Project Operations",
  hr: "Human Resources",
  commerce: "Commerce",
};

interface NewsRow {
  editorial_title: string;
  summary: string;
  news_type: string;
  product_areas: string[] | null;
  industry: string | null;
  news_date: string;
  source_url: string;
}

interface EventRow {
  title: string;
  description: string | null;
  event_date: string;
}

interface DiscoveredItem {
  kind: "artikel" | "webinarium" | "kundcase";
  title: string;
  url: string;
  date: string | null;
  snippet?: string;
}

const GATEWAY = "https://connector-gateway.lovable.dev/firecrawl/v2";

async function firecrawl(path: string, body: Record<string, unknown>): Promise<any | null> {
  const lovableKey = Deno.env.get("LOVABLE_API_KEY");
  const connKey = Deno.env.get("FIRECRAWL_API_KEY");
  if (!lovableKey || !connKey) return null;
  try {
    const resp = await fetch(`${GATEWAY}${path}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${lovableKey}`,
        "X-Connection-Api-Key": connKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
    if (!resp.ok) {
      console.error(`Firecrawl ${path} failed [${resp.status}]: ${await resp.text()}`);
      return null;
    }
    return await resp.json();
  } catch (e) {
    console.error(`Firecrawl ${path} error:`, e instanceof Error ? e.message : e);
    return null;
  }
}

function classifyUrl(url: string, title: string): DiscoveredItem["kind"] | null {
  const s = `${url} ${title}`.toLowerCase();
  if (/kundcase|kundreferens|customer-?case|case-?stud|case-?study|referens|success-?stor|kundberattelse|kundberättelse/.test(s)) {
    return "kundcase";
  }
  if (/webinar|webbinar|seminar|event|evenemang|fruktost|frukostmote|on-?demand/.test(s)) return "webinarium";
  if (/blogg|\/blog|artikel|article|nyhet|news|aktuellt|press|insight|kunskap|guide|whitepaper|rapport/.test(s)) return "artikel";
  return null;
}

function cleanTitle(raw: string, url: string): string {
  const t = (raw || "").replace(/\s+/g, " ").replace(/—/g, ",").trim();
  if (t) return t.slice(0, 200);
  const last = url.split("?")[0].split("#")[0].split("/").filter(Boolean).pop() || url;
  return decodeURIComponent(last).replace(/[-_]+/g, " ").slice(0, 200);
}

/** Registrerbar domän utan www, för att avgöra om en träff hör till partnern. */
function rootDomain(input: string): string | null {
  try {
    const host = new URL(/^https?:\/\//i.test(input) ? input : `https://${input}`).hostname.toLowerCase();
    return host.replace(/^www\./, "");
  } catch {
    return null;
  }
}

function isSameSite(url: string, siteRoot: string | null): boolean {
  if (!siteRoot) return false;
  const host = rootDomain(url);
  if (!host) return false;
  return host === siteRoot || host.endsWith(`.${siteRoot}`);
}

function dateFromText(text: string): string | null {
  const iso = text.match(/(20\d{2})-(\d{2})-(\d{2})/);
  if (iso) return iso[0];
  return null;
}

/** Kartlägger partnerns webbplats och söker öppna källor. Returnerar identifierat innehåll. */
async function discoverPublicContent(name: string, website: string | null): Promise<DiscoveredItem[]> {
  const items = new Map<string, DiscoveredItem>();

  const add = (url: string, title: string, kind: DiscoveredItem["kind"] | null, snippet?: string) => {
    if (!url || !/^https?:\/\//i.test(url)) return;
    const key = url.split("#")[0].replace(/\/$/, "");
    if (items.has(key)) return;
    const k = kind || classifyUrl(url, title);
    if (!k) return;
    items.set(key, {
      kind: k,
      title: cleanTitle(title, url),
      url: key,
      date: dateFromText(`${url} ${snippet || ""}`),
      snippet: snippet ? snippet.replace(/\s+/g, " ").slice(0, 300) : undefined,
    });
  };

  const asArray = (x: unknown): any[] => (Array.isArray(x) ? x : []);
  const siteRoot = website ? rootDomain(website) : null;

  if (website) {
    try {
      const mapped = await firecrawl("/map", { url: website, limit: 400, includeSubdomains: false });
      const links = [
        ...asArray(mapped?.links),
        ...asArray(mapped?.data?.links),
        ...asArray(mapped?.data),
      ];
      for (const l of links) {
        const url = typeof l === "string" ? l : l && typeof l === "object" ? l.url : null;
        if (!url || !isSameSite(url, siteRoot)) continue;
        if (typeof l === "string") add(l, "", null);
        else add(l.url, l.title || l.description || "", null, l.description);
      }
    } catch (e) {
      console.error("map failed:", e instanceof Error ? e.message : e);
    }
  }

  const queries = [
    `${name} Dynamics 365 kundcase`,
    `${name} Dynamics 365 webinar`,
    `${name} Dynamics 365 artikel`,
  ];
  for (const q of queries) {
    try {
      const res = await firecrawl("/search", { query: q, limit: 8, lang: "sv", country: "se" });
      const rows = [
        ...asArray(res?.data?.web),
        ...asArray(res?.web),
        ...asArray(res?.data),
        ...asArray(res?.results),
      ];
      for (const r of rows) {
        if (!r?.url) continue;
        // Endast träffar på partnerns egen domän får tas med, annars kan
        // konkurrenters sidor visas som partnerns eget innehåll.
        if (!isSameSite(r.url, siteRoot)) continue;
        add(r.url, r.title || "", null, r.description || r.snippet || "");
      }
    } catch (e) {
      console.error("search failed:", e instanceof Error ? e.message : e);
    }
  }

  return Array.from(items.values());
}

/** Hämtar innehåll från ett fåtal sidor för att ge AI-analysen substans. */
async function scrapeSamples(items: DiscoveredItem[], max = 6): Promise<string[]> {
  const perKind: Record<string, number> = {};
  const picked: DiscoveredItem[] = [];
  for (const it of items) {
    const n = perKind[it.kind] || 0;
    if (n >= 2) continue;
    perKind[it.kind] = n + 1;
    picked.push(it);
    if (picked.length >= max) break;
  }

  const results = await Promise.all(
    picked.map(async (it) => {
      const res = await firecrawl("/scrape", {
        url: it.url,
        formats: ["markdown"],
        onlyMainContent: true,
      });
      const md = res?.markdown || res?.data?.markdown;
      if (!md) return null;
      return `- [${it.kind}] ${it.title} (${it.url}):\n${String(md).replace(/\s+/g, " ").slice(0, 1200)}`;
    }),
  );
  return results.filter(Boolean) as string[];
}

function parseJsonLoose(text: string): any {
  const cleaned = text.replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start >= 0 && end > start) return JSON.parse(cleaned.slice(start, end + 1));
    throw new Error("PARSE_ERROR");
  }
}

function buildPrompt(
  p: any,
  news: NewsRow[],
  events: EventRow[],
  discovered: DiscoveredItem[],
  samples: string[],
): string {
  const apps = (p.applications || []).map((a: string) => APP_LABELS[a] || a).join(", ") || "okänt";
  const industries = [...(p.industries || []), ...(p.secondary_industries || [])].join(", ") || "ej specificerat";
  const platforms = (p.platform_capabilities || []).join(", ") || "ej angett";
  const customers = (p.customer_examples || []).slice(0, 12).join(", ") || "ej angett";
  const desc = (p.description || "").slice(0, 2000);
  const extended = (p.extended_content || "").slice(0, 4000);

  const newsLines = news
    .slice(0, 40)
    .map(
      (n) =>
        `- [${n.news_date}] (${n.news_type}) ${n.editorial_title}: ${(n.summary || "").slice(0, 300)}${
          n.product_areas?.length ? ` | produktområden: ${n.product_areas.join(", ")}` : ""
        }${n.industry ? ` | bransch: ${n.industry}` : ""}`,
    )
    .join("\n");

  const eventLines = events
    .slice(0, 20)
    .map((e) => `- [${e.event_date}] ${e.title}: ${(e.description || "").slice(0, 200)}`)
    .join("\n");

  return `Du sammanställer en kort redaktionell text om publikt innehåll från en Microsoft Dynamics 365-partner. Texten visas på d365.se och ska bygga enbart på innehåll som faktiskt återges i underlaget nedan.

Svara ENDAST med giltig JSON i exakt detta format:
{
  "public_profile_summary": "1 till 2 korta stycken, totalt 80 till 160 ord, separerade med radbrytning (\\n).",
  "public_focus_tags": ["6 till 10 taggar, 1 till 3 ord vardera"],
  "public_topics_12m": ["0 till 8 ämnen som återkommer i materialet från senaste 12 månaderna, vanligast först"]
}

REGLER:
- Skriv enkel, rak svenska i tredje person. Undvik formella inledningar som "Analys av publika källor visar" och "Innehållet indikerar".
- Beskriv bara ämnen som uttryckligen förekommer i nyheter, event, upptäckta sidor eller sidutdrag.
- Partnerns egna profilfält nedan är endast bakgrund för namn och avgränsning. Använd dem inte som bevis för observerade fokusområden.
- Om underlaget är tunt, skriv kort och försiktigt. Om inget publikt innehåll kan beläggas, returnera null och tomma listor.
- Inga superlativ, ingen säljjargong och inga omdömen om kvalitet. Orden ledande, marknadsledande, bäst, unik och världsklass är förbjudna.
- Påstå aldrig att partnern är specialist, har djup kompetens, levererar resultat eller fokuserar på ett område om detta inte uttryckligen framgår av minst en angiven källa.
- Nämn aldrig andra partners eller konkurrenter vid namn, inga priser, inga certifieringsnivåer som inte framgår av underlaget.
- Använd aldrig långa tankstreck. Använd komma, punkt eller parentes.
- Taggar ska vara produktområden, teknikområden och branscher som faktiskt syns i underlaget.
- "public_topics_12m" bygger endast på nyheter, inlägg, webbinarier och event i 12-månadersmaterialet. Finns inget sådant material, returnera tom lista.
- Ingen meta-text, inga rubriker, ingen markdown.

PARTNER: ${p.name}
Webbplats: ${p.website || "ej angett"}
D365-applikationer i profilen: ${apps}
Branscher i profilen: ${industries}
Plattformskompetenser: ${platforms}
Kundexempel: ${customers}
Partnerns beskrivning: ${desc || "(saknas)"}
Fördjupningstext: ${extended || "(saknas)"}

PUBLICERADE INLÄGG OCH NYHETER SENASTE 12 MÅNADERNA:
${newsLines || "(inget material)"}

EVENT OCH WEBBINARIER SENASTE 12 MÅNADERNA:
${eventLines || "(inget material)"}

IDENTIFIERAT PUBLIKT INNEHÅLL PÅ WEBBEN (partnerns webbplats och öppna källor):
${
    discovered
      .slice(0, 60)
      .map((d) => `- (${d.kind}) ${d.title} | ${d.url}${d.snippet ? ` | ${d.snippet}` : ""}`)
      .join("\n") || "(inget material)"
  }

UTDRAG UR NÅGRA AV SIDORNA:
${samples.join("\n") || "(inga utdrag)"}`;
}

async function generate(
  p: any,
  news: NewsRow[],
  events: EventRow[],
  discovered: DiscoveredItem[],
  samples: string[],
  apiKey: string,
) {
  const callOnce = async (): Promise<string> => {
    const resp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              "Du är en noggrann svensk redaktör. Skriv kort och vardagligt, skilj observation från slutsats och utelämna allt som inte uttryckligen stöds av underlaget. Svara endast med JSON.",
          },
          { role: "user", content: buildPrompt(p, news, events, discovered, samples) },
        ],
      }),
    });

    if (resp.status === 429) throw new Error("RATE_LIMIT");
    if (resp.status === 402) throw new Error("PAYMENT_REQUIRED");
    if (!resp.ok) {
      const body = await resp.text();
      console.error("AI gateway error:", resp.status, body);
      throw new Error(`AI_GATEWAY_ERROR: ${resp.status} ${body.slice(0, 300)}`);
    }

    const data = await resp.json();
    const text = data?.choices?.[0]?.message?.content?.trim();
    if (!text) throw new Error("EMPTY_RESPONSE");
    return text;
  };

  let parsed: any;
  try {
    parsed = parseJsonLoose(await callOnce());
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    if (msg === "RATE_LIMIT" || msg === "PAYMENT_REQUIRED") throw e;
    console.error("Första AI-försöket misslyckades, gör ett nytt försök:", msg);
    parsed = parseJsonLoose(await callOnce());
  }

  const toArray = (v: unknown, max: number): string[] =>
    Array.isArray(v)
      ? Array.from(new Set(v.map((x) => String(x).replace(/—/g, ",").trim()).filter(Boolean))).slice(0, max)
      : [];

  return {
    public_profile_summary:
      String(parsed.public_profile_summary || "").replace(/—/g, ",").trim().slice(0, 4000) || null,
    public_focus_tags: toArray(parsed.public_focus_tags, 10),
    public_topics_12m: toArray(parsed.public_topics_12m, 8),
  };
}

serve(async (req: Request): Promise<Response> => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { token, partnerId } = await req.json();

    const JWT_SECRET = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!JWT_SECRET || !LOVABLE_API_KEY) {
      return new Response(JSON.stringify({ error: "Servern är inte korrekt konfigurerad" }), {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      });
    }

    const v = await verifyJWT(token || "", JWT_SECRET);
    if (!v.valid) {
      return new Response(JSON.stringify({ error: "Ogiltig session" }), {
        status: 401,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      });
    }

    if (!partnerId || typeof partnerId !== "string") {
      return new Response(JSON.stringify({ error: "partnerId krävs" }), {
        status: 400,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const { data: partner, error } = await supabase
      .from("partners")
      .select("*")
      .eq("id", partnerId)
      .maybeSingle();
    if (error) throw error;
    if (!partner) {
      return new Response(JSON.stringify({ error: "Partnern hittades inte" }), {
        status: 404,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      });
    }

    const since = new Date();
    since.setMonth(since.getMonth() - 12);
    const sinceIso = since.toISOString().slice(0, 10);

    const [newsRes, eventsRes] = await Promise.all([
      supabase
        .from("partner_news")
        .select("editorial_title,summary,news_type,product_areas,industry,news_date,source_url")
        .eq("partner_id", partnerId)
        .gte("news_date", sinceIso)
        .order("news_date", { ascending: false })
        .limit(60),
      supabase
        .from("partner_events")
        .select("title,description,event_date")
        .eq("partner_id", partnerId)
        .gte("event_date", sinceIso)
        .order("event_date", { ascending: false })
        .limit(30),
    ]);

    const news = (newsRes.data || []) as NewsRow[];
    const events = (eventsRes.data || []) as EventRow[];

    let discovered: DiscoveredItem[] = [];
    let samples: string[] = [];
    try {
      discovered = await discoverPublicContent(partner.name, partner.website || null);
      samples = discovered.length ? await scrapeSamples(discovered) : [];
    } catch (e) {
      console.error("discovery failed, fortsätter med interna källor:", e instanceof Error ? e.message : e);
      discovered = [];
      samples = [];
    }

    const result = await generate(partner, news, events, discovered, samples, LOVABLE_API_KEY);

    const sources: string[] = [];
    if (partner.website) sources.push(partner.website);
    for (const d of discovered) {
      if (!sources.includes(d.url)) sources.push(d.url);
      if (sources.length >= 20) break;
    }
    for (const n of news) {
      if (sources.length >= 20) break;
      if (n.source_url && !sources.includes(n.source_url)) sources.push(n.source_url);
    }

    const payload = {
      ...result,
      public_profile_sources: sources,
      public_profile_updated_at: new Date().toISOString(),
    };

    const { error: upErr } = await supabase.from("partners").update(payload).eq("id", partnerId);
    if (upErr) throw upErr;

    // Separat informationslager: räknas fram ur identifierat publikt material.
    const isType = (n: NewsRow, types: string[]) => types.includes((n.news_type || "").toLowerCase());
    const articles = news.filter((n) => isType(n, ["artikel", "analys", "rapport", "produktnyhet"]));
    const webinars = news.filter((n) => isType(n, ["webinar", "webinarium", "event"]));
    const cases = news.filter((n) => isType(n, ["kundcase", "case"]));

    const latestOf = (rows: NewsRow[], kind: string) =>
      rows.slice(0, 5).map((n) => ({
        kind,
        title: n.editorial_title,
        date: n.news_date,
        url: n.source_url || null,
      }));

    const internalContent = [
      ...latestOf(articles, "artikel"),
      ...latestOf(webinars, "webinarium"),
      ...latestOf(cases, "kundcase"),
      ...events.slice(0, 5).map((e) => ({
        kind: "webinarium",
        title: e.title,
        date: e.event_date,
        url: null as string | null,
      })),
    ];

    // Externa träffar + internt material, deduplicerat på URL.
    const seenUrls = new Set<string>(
      internalContent.map((c) => (c.url || "").replace(/\/$/, "")).filter(Boolean),
    );
    const externalByKind: Record<string, { kind: string; title: string; date: string | null; url: string }[]> = {
      artikel: [],
      webinarium: [],
      kundcase: [],
    };
    for (const d of discovered) {
      if (seenUrls.has(d.url)) continue;
      seenUrls.add(d.url);
      externalByKind[d.kind].push({ kind: d.kind, title: d.title, date: d.date, url: d.url });
    }

    const latestContent = [
      ...internalContent,
      ...externalByKind.artikel.slice(0, 5),
      ...externalByKind.webinarium.slice(0, 5),
      ...externalByKind.kundcase.slice(0, 5),
    ];

    const articlesCount = articles.length + externalByKind.artikel.length;
    const webinarsCount = webinars.length + events.length + externalByKind.webinarium.length;
    const casesCount = cases.length + externalByKind.kundcase.length;

    const observedProducts = Array.from(
      new Set(news.flatMap((n) => n.product_areas || []).filter(Boolean)),
    ).slice(0, 12);
    const observedIndustries = Array.from(
      new Set(news.map((n) => n.industry).filter(Boolean) as string[]),
    ).slice(0, 12);

    const insightsRow = {
      partner_id: partnerId,
      generated_market_profile: result.public_profile_summary,
      observed_topics: result.public_topics_12m,
      observed_products: observedProducts,
      observed_industries: observedIndustries,
      articles_count: articlesCount,
      webinars_count: webinarsCount,
      case_studies_count: casesCount,
      latest_content: latestContent,
      last_updated: new Date().toISOString(),
    };

    const { error: insErr } = await supabase
      .from("partner_public_insights")
      .upsert(insightsRow, { onConflict: "partner_id" });
    if (insErr) throw insErr;

    return new Response(
      JSON.stringify({
        ok: true,
        insights: payload,
        publicInsights: insightsRow,
        counts: {
          news: news.length,
          events: events.length,
          discovered: discovered.length,
          articles: articlesCount,
          webinars: webinarsCount,
          cases: casesCount,
        },
      }),
      { headers: { "Content-Type": "application/json", ...corsHeaders } },
    );
  } catch (e) {
    const msg =
      e instanceof Error
        ? e.message
        : e && typeof e === "object" && "message" in e
        ? String((e as { message: unknown }).message)
        : "Unknown error";
    console.error("generate-partner-public-profile error:", msg, e);
    const status = msg === "RATE_LIMIT" ? 429 : msg === "PAYMENT_REQUIRED" ? 402 : 500;
    return new Response(JSON.stringify({ error: msg }), {
      status,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  }
});
