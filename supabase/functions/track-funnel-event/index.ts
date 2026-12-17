import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

function isAllowedOrigin(origin: string | null): boolean {
  if (!origin) return false;
  const allowed = [
    "https://d365.se",
    "https://www.d365.se",
    "https://businesscentral.se",
    "https://www.businesscentral.se",
    "https://d365-svenska-guiden.lovable.app",
    "http://localhost:5173",
    "http://localhost:8080",
  ];
  if (allowed.includes(origin)) return true;
  if (/^https:\/\/[a-z0-9-]+\.lovableproject\.com$/.test(origin)) return true;
  if (/^https:\/\/[a-z0-9-]+\.lovable\.app$/.test(origin)) return true;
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

const BOT_PATTERNS = [
  /googlebot/i, /bingbot/i, /slurp/i, /duckduckbot/i, /baiduspider/i,
  /yandexbot/i, /crawl/i, /spider/i, /bot\b/i, /lighthouse/i,
  /pagespeed/i, /semrush/i, /ahref/i, /headlesschrome/i, /phantomjs/i,
  /selenium/i, /puppeteer/i, /python-requests/i, /curl\//i, /wget\//i,
  /node-fetch/i, /axios\//i, /scrapy/i,
];

function isBot(userAgent: string | null): boolean {
  if (!userAgent) return true;
  if (userAgent.length < 20) return true;
  return BOT_PATTERNS.some((p) => p.test(userAgent));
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

const ALLOWED_TYPES = new Set([
  "cta_view",
  "cta_click",
  "analysis_start",
  "analysis_step",
  "analysis_complete",
  "pdf_download",
  "content_view",
  "journey",
  "engagement",
  "competence",
  "isv",
  "journey_funnel",
  "role_guidance",
  "underlag",
  "ai_library",
  "advisory",
  "lead_steg",
]);
const STEPS = new Set(["landing","cta_view","cta_click","tool_start","tool_step_1","tool_result","shortlist_add","compare_open","intro_open","intro_sent"]);
const SOURCES = new Set(["seo","geo_ai","direct","internal","social","email","paid","referral"]);
const DEVICES = new Set(["mobile","tablet","desktop"]);
const MILJONFRAGA_EVENTS = new Set([
  "miljonfraga_related_clicked",
  "miljonfraga_next_step_clicked",
  "miljonfraga_shared",
  "miljonfraga_home_clicked",
  "miljonfraga_vote",
]);
const clip = (v: unknown, n: number) => (typeof v === "string" && v ? v.slice(0, n) : null);

Deno.serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);

  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    if (!isProductionOrigin(req.headers.get("origin"))) {
      return new Response(
        JSON.stringify({ success: true, filtered: "non_production_origin" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const userAgent = req.headers.get("user-agent");
    if (isBot(userAgent)) {
      return new Response(
        JSON.stringify({ success: true, filtered: "bot" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const body = await req.json();
    const {
      event_type,
      event_name,
      page_path,
      session_id,
      step_number,
      metadata,
      step,
      landing_path,
      traffic_source,
      tool,
      device,
      partner_slug,
    } = body;

    if (!event_type || !ALLOWED_TYPES.has(event_type)) {
      return new Response(
        JSON.stringify({ error: "Invalid event_type" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    if (!event_name || typeof event_name !== "string" || event_name.length > 80) {
      return new Response(
        JSON.stringify({ error: "Invalid event_name" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const clientIp =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "unknown";
    const anonIp = clientIp !== "unknown" ? anonymizeIp(clientIp) : null;
    const bookingClick = event_name === "booking_click";
    if (bookingClick && (event_type !== "cta_click" || typeof metadata?.placement !== "string" || !/^[a-z0-9_-]{1,60}$/.test(metadata.placement))) {
      return new Response(JSON.stringify({ error: "Invalid booking placement" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
    const miljonfragaEvent = MILJONFRAGA_EVENTS.has(event_name);
    if (miljonfragaEvent) {
      const num = metadata?.number;
      if (typeof num !== "number" || !Number.isInteger(num) || num < 1 || num > 1_000_000) {
        return new Response(JSON.stringify({ error: "Invalid question number" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
    }
    const sourceSite = /businesscentral\.se$/.test((req.headers.get("origin") || "").replace(/^https?:\/\//, "")) ? "businesscentral.se" : "d365.se";
    const cleanMetadata = bookingClick
      ? { placement: metadata.placement, path: clip(page_path, 500) }
      : miljonfragaEvent
        ? {
            number: metadata.number,
            ...(clip(metadata.path, 500) ? { path: clip(metadata.path, 500) } : {}),
            ...(clip(metadata.kind, 40) ? { kind: clip(metadata.kind, 40) } : {}),
            ...(typeof metadata.choice === "string" && /^[ABCD]$/.test(metadata.choice) ? { choice: metadata.choice } : {}),
            source_site: sourceSite,
          }
        : { ...(metadata && typeof metadata === "object" ? metadata : {}), source_site: sourceSite };

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const { error } = await supabase.from("funnel_events").insert({
      event_type,
      event_name: String(event_name).slice(0, 80),
      page_path: page_path ? String(page_path).slice(0, 500) : null,
      session_id: !bookingClick && session_id ? String(session_id).slice(0, 80) : null,
      step_number: !bookingClick && typeof step_number === "number" ? step_number : null,
      // Sajten sätts på servern utifrån anropets ursprung, så d365.se och businesscentral.se kan skiljas åt i rapporten.
      metadata: cleanMetadata,
      ip_anonymized: bookingClick ? null : anonIp,
      user_agent: bookingClick ? null : userAgent,
      step: !bookingClick && typeof step === "string" && STEPS.has(step) ? step : null,
      landing_path: bookingClick ? null : clip(landing_path, 500),
      traffic_source: !bookingClick && typeof traffic_source === "string" && SOURCES.has(traffic_source) ? traffic_source : null,
      tool: bookingClick ? null : clip(tool, 60),
      device: !bookingClick && typeof device === "string" && DEVICES.has(device) ? device : null,
      partner_slug: bookingClick ? null : clip(partner_slug, 120),
    });

    if (error) {
      console.error("funnel insert error:", error);
      return new Response(
        JSON.stringify({ error: "Failed to track event" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({ success: true }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("track-funnel-event error", e);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
