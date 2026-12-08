import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { internalMarkerOk } from "../_shared/internalMarker.ts";

function isAllowedOrigin(origin: string | null): boolean {
  if (!origin) return false;
  const allowedDomains = [
    "https://d365.se",
    "https://www.d365.se",
    "https://d365-svenska-guiden.lovable.app",
    "http://localhost:5173",
  ];
  if (allowedDomains.includes(origin)) return true;
  if (origin.match(/^https:\/\/[a-z0-9-]+\.lovableproject\.com$/)) return true;
  if (origin.match(/^https:\/\/[a-z0-9-]+\.lovable\.app$/)) return true;
  return false;
}

function getCorsHeaders(req: Request) {
  const origin = req.headers.get("origin");
  return {
    "Access-Control-Allow-Origin": isAllowedOrigin(origin) ? origin! : "",
    "Access-Control-Allow-Headers":
      "authorization, x-client-info, apikey, content-type",
  };
}

// Common bot/crawler user-agent patterns
const BOT_PATTERNS = [
  /googlebot/i, /bingbot/i, /slurp/i, /duckduckbot/i, /baiduspider/i,
  /yandexbot/i, /sogou/i, /facebot/i, /ia_archiver/i, /crawl/i,
  /spider/i, /bot\b/i, /lighthouse/i, /pagespeed/i, /gtmetrix/i,
  /pingdom/i, /uptimerobot/i, /semrush/i, /ahref/i, /mj12bot/i,
  /dotbot/i, /petalbot/i, /bytespider/i, /gptbot/i, /chatgpt/i,
  /claudebot/i, /anthropic/i, /applebot/i, /twitterbot/i,
  /linkedinbot/i, /whatsapp/i, /telegrambot/i, /discordbot/i,
  /headlesschrome/i, /phantomjs/i, /selenium/i, /puppeteer/i,
  /python-requests/i, /python-urllib/i, /java\//i, /curl\//i,
  /wget\//i, /node-fetch/i, /axios\//i, /go-http-client/i,
  /scrapy/i, /httpclient/i, /okhttp/i,
];

function isBot(userAgent: string | null): boolean {
  if (!userAgent) return true; // No UA = likely bot
  if (userAgent.length < 20) return true; // Very short UA = suspicious
  return BOT_PATTERNS.some((pattern) => pattern.test(userAgent));
}

interface GeoData {
  country: string;
  countryCode: string;
  region: string;
  city: string;
  org: string | null;
}

async function getGeoData(ip: string): Promise<GeoData | null> {
  try {
    const response = await fetch(`https://ip-api.com/json/${ip}?fields=status,country,countryCode,regionName,city,org`);
    const data = await response.json();
    
    if (data.status === "success") {
      return {
        country: data.country || "Unknown",
        countryCode: data.countryCode || "XX",
        region: data.regionName || "Unknown",
        city: data.city || "Unknown",
        org: data.org || null,
      };
    }
    return null;
  } catch (error) {
    console.error("Geo lookup failed:", error);
    return null;
  }
}

function anonymizeIp(ip: string): string {
  if (ip.includes(".")) {
    const parts = ip.split(".");
    return `${parts[0]}.${parts[1]}.${parts[2]}.x`;
  }
  return ip.split(":").slice(0, 4).join(":") + ":x:x:x:x";
}

function isProductionOrigin(origin: string | null): boolean {
  return origin === "https://d365.se" || origin === "https://www.d365.se";
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Signs a visit row id so only the browser that created the row can update it.
async function signVisitId(visitId: string): Promise<string> {
  const secret = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(`track-visitor:${secret}`),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(visitId));
  return Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function safeTokenMatch(a: string, b: string): Promise<boolean> {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

// Valfri lista med IP-adresser som alltid räknas som intern trafik (Admin → Stadier). Läses högst en gång per minut.
let internalIps: { set: Set<string>; t: number } | null = null;
// deno-lint-ignore no-explicit-any
async function isInternalIp(supabase: any, ip: string): Promise<boolean> {
  if (ip === "unknown") return false;
  if (!internalIps || Date.now() - internalIps.t > 60_000) {
    const { data, error } = await supabase.from("internal_traffic_ips").select("ip");
    if (error) return false;
    internalIps = { set: new Set((data ?? []).map((r: { ip: string }) => String(r.ip).toLowerCase())), t: Date.now() };
  }
  return internalIps.set.has(ip.toLowerCase());
}

Deno.serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);

  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Only count visits from the public production site (d365.se).
    // Preview/staging traffic is dropped so admin statistics always
    // reflect what real users do on d365.se.
    if (!isProductionOrigin(req.headers.get("origin"))) {
      return new Response(
        JSON.stringify({ success: true, filtered: "non_production_origin" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const userAgent = req.headers.get("user-agent");

    // Filter out bots and crawlers
    if (isBot(userAgent)) {
      return new Response(
        JSON.stringify({ success: true, filtered: "bot" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const body = await req.json();
    const { page_path, referrer, session_id, time_on_page_seconds, is_bounce, action, utm_source } = body;
    const utmSource = typeof utm_source === "string" ? utm_source.trim().toLowerCase().slice(0, 100) || null : null;

    if (!page_path) {
      return new Response(
        JSON.stringify({ error: "page_path is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Handle "update" action: update time_on_page for the visit row created by
    // this same browser. The row is identified only by the server-issued
    // visit_id + signed visit_token returned on insert, so callers cannot pick
    // another visitor's row by guessing session_id/page_path.
    if (action === "update") {
      const visitId = typeof body.visit_id === "string" ? body.visit_id : "";
      const visitToken = typeof body.visit_token === "string" ? body.visit_token : "";
      const newSeconds = Number(time_on_page_seconds);
      const validToken = UUID_RE.test(visitId) && visitToken.length > 0 &&
        await safeTokenMatch(visitToken, await signVisitId(visitId));

      if (validToken && Number.isFinite(newSeconds) && newSeconds >= 0) {
        const { data: existing } = await supabase
          .from("visitor_analytics")
          .select("id, time_on_page_seconds")
          .eq("id", visitId)
          // Only the visit that is still in progress may be updated (last 30 min)
          .gte("visited_at", new Date(Date.now() - 30 * 60 * 1000).toISOString())
          .limit(1);

        if (existing && existing.length > 0 && newSeconds >= (existing[0].time_on_page_seconds ?? 0)) {
          await supabase
            .from("visitor_analytics")
            .update({
              time_on_page_seconds: Math.min(Math.round(newSeconds), 600),
              is_bounce: false,
            })
            .eq("id", visitId);
        }
      }

      return new Response(
        JSON.stringify({ success: true, action: "updated" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get client IP
    // Prefer the edge-set connecting IP; forwarded headers are caller-controlled.
    const rawIp = req.headers.get("cf-connecting-ip")?.trim() ||
                  req.headers.get("x-real-ip")?.trim() ||
                  req.headers.get("x-forwarded-for")?.split(",").pop()?.trim() ||
                  "unknown";
    const clientIp = /^[0-9a-fA-F:.]{3,45}$/.test(rawIp) ? rawIp : "unknown";

    // Anonymize IP BEFORE any third-party lookup to avoid transmitting raw PII.
    // Use the /24-zeroed IP for the geo lookup (preserves country/region/city accuracy
    // for IPv4 in practice while never sending the full visitor IP off our infrastructure).
    const anonymizedIp = clientIp !== "unknown" ? anonymizeIp(clientIp) : "unknown";
    // Geo lookup only for the edge-set connecting IP; caller-controlled headers never trigger outbound requests.
    const edgeIp = req.headers.get("cf-connecting-ip")?.trim() || "";
    const geoLookupIp = edgeIp === clientIp && clientIp !== "unknown" && /^(\d{1,3}\.){3}\d{1,3}$/.test(clientIp) &&
      !/^(10\.|127\.|0\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(clientIp)
      ? clientIp.split(".").slice(0, 3).join(".") + ".0"
      : null;
    const geoData = geoLookupIp ? await getGeoData(geoLookupIp) : null;

    // Intern trafik (Del C): webbläsare som har varit inloggad som admin eller redaktör, eller en IP-adress på admins lista.
    // Sidvisningen sparas som vanligt och räknas i övrig statistik; markeringen utesluter den bara ur köparstatistiken.
    // Webbläsarens eget påstående räcker inte: markeringen måste vara det signerade beviset från en personalinloggning,
    // IP-listan jämförs med den adress som plattformens sista led har satt (se clientIp ovan), inte med anroparens egna värden.
    const isInternal = await internalMarkerOk(body.internal) || await isInternalIp(supabase, clientIp);

    // Insert visitor record (only on initial page load)
    const { data: inserted, error } = await supabase.from("visitor_analytics").insert({
      page_path,
      referrer: referrer || null,
      utm_source: utmSource,
      session_id: session_id || null,
      user_agent: userAgent || null,
      time_on_page_seconds: null,
      is_bounce: is_bounce !== undefined ? is_bounce : true,
      geo_country: geoData?.country || null,
      geo_country_code: geoData?.countryCode || null,
      geo_region: geoData?.region || null,
      geo_city: geoData?.city || null,
      ip_anonymized: anonymizedIp,
      geo_org: geoData?.org || null,
      is_internal: isInternal,
    }).select("id").single();

    if (error || !inserted) {
      console.error("Insert error:", error);
      return new Response(
        JSON.stringify({ error: "Failed to track visit" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Tidigare sidvisningar i samma session (innan inloggningen) räknas också som interna.
    // Bara rader från samma nätverk som anropet rörs, så ett känt sessions-id räcker inte för att märka om någon annans besök.
    if (isInternal && anonymizedIp !== "unknown" && typeof session_id === "string" && session_id.length >= 16) {
      await supabase.from("visitor_analytics").update({ is_internal: true })
        .eq("session_id", session_id).eq("ip_anonymized", anonymizedIp).eq("is_internal", false)
        .gte("visited_at", new Date(Date.now() - 12 * 3600_000).toISOString());
    }

    return new Response(
      JSON.stringify({ success: true, visit_id: inserted.id, visit_token: await signVisitId(inserted.id) }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error:", error);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
