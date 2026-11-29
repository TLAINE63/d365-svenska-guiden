import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod@3";
import { getCorsHeaders, isAllowedOrigin } from "../_shared/cors.ts";

const schema = z.object({
  page_path: z.enum(["/alla-d365-partners", "/valjdynamics365partner", "/jamfor-partners"]),
  events: z.array(z.object({
    dimension: z.enum(["bransch", "produkt", "geografi", "storlek"]),
    value: z.string().trim().min(1).max(200),
    kind: z.enum(["filter", "search"]),
  })).min(1).max(20),
});
const rate = new Map<string, { count: number; reset: number }>();
function limited(key: string): boolean {
  const now = Date.now();
  const current = rate.get(key);
  if (!current || current.reset <= now) { rate.set(key, { count: 1, reset: now + 60_000 }); return false; }
  current.count += 1;
  return current.count > 120;
}

Deno.serve(async (req) => {
  const cors = getCorsHeaders(req);
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405, headers: cors });
  const origin = req.headers.get("origin") || "";
  if (!isAllowedOrigin(origin)) return Response.json({ ok: true, filtered: "origin_not_allowed" }, { headers: { ...cors, "Content-Type": "application/json" } });
  if (origin !== "https://d365.se" && origin !== "https://www.d365.se") return Response.json({ ok: true, filtered: "non_production_origin" }, { headers: { ...cors, "Content-Type": "application/json" } });
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (limited(ip)) return Response.json({ ok: true, filtered: "rate_limited" }, { headers: { ...cors, "Content-Type": "application/json" } });
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "invalid_filter_event" }, { status: 400, headers: { ...cors, "Content-Type": "application/json" } });
  const unique = new Map<string, (typeof parsed.data.events)[number]>();
  for (const event of parsed.data.events) unique.set(`${event.dimension}|${event.value}|${event.kind}`, event);
  try {
    const db = createClient(Deno.env.get("SUPABASE_URL") || "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "", { auth: { persistSession: false } });
    const rows = [...unique.values()].map((event) => ({ ...event, page_path: parsed.data.page_path, site: "d365.se" }));
    const { error } = await db.from("partner_filter_events").insert(rows);
    if (error) throw error;
    return Response.json({ ok: true, inserted: rows.length }, { headers: { ...cors, "Content-Type": "application/json" } });
  } catch {
    return Response.json({ error: "internal" }, { status: 500, headers: { ...cors, "Content-Type": "application/json" } });
  }
});
