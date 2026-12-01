// partnerstatistik.csv till CRM-paketet: en rad per partner och månad med samma siffror som
// Månadsrapport per partner (computePartnerBuckets). Utan month: 6 avslutade månader + innevarande.
// Gamla slugs slås ihop före unika räknas. Inga besökar-, sessions- eller IP-uppgifter lämnar servern.
// deno-lint-ignore-file no-explicit-any
import { createClient } from "npm:@supabase/supabase-js@2";
import { exportAuthOk, exportCors } from "../_shared/demandExportAuth.ts";
import { exportHeaders as baseHeaders, toCsv } from "../_shared/demandExport.ts";
import { computePartnerBuckets } from "../_shared/partnerMonthlyMetrics.ts";
import { exportMonths } from "../_shared/siteTraffic.ts";

const COLUMNS = ["partner_slug", "month", "site", "profile_views", "web_clicks", "phone_clicks", "email_clicks", "listings", "card_views", "comparisons", "unique_profile_views", "matched", "saved"];
// Gamla/felaktiga slugs räknas till nuvarande partner; okända slugs utelämnas.
const ALIASES: Record<string, string> = { "4ps": "4ps-sweden", "vivicta-se": "vivicta", "YjMtY29uc3": "b3-elevate", "b3-cons": "b3-elevate", "update-affarssystem-ab": "update-affarssystem", "navipro-ab": "evidi", "future-it-partner": "upheads", "b3-consulting-group": "b3-elevate", "exsitec": "brightcom", "columbus-sweden-ab": "columbus", "ecit-sverige-ab": "ecit", "enqore-ab": "enqore", "it-stod-ab": "it-stod", "midpoint-ab": "midpoint", "navet-ab": "navet", "sherpas-group-ab": "sherpas", "bisqo-ab": "bisqo" };

Deno.serve(async (req) => {
  const headers = { ...baseHeaders, ...exportCors(req) };
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (req.method !== "GET") return new Response(null, { status: 405, headers });
  if (!(await exportAuthOk(req))) return new Response(null, { status: 401, headers });
  const json = (b: unknown, status: number) => new Response(JSON.stringify(b), { status, headers: { ...headers, "Content-Type": "application/json; charset=utf-8" } });

  const month = new URL(req.url).searchParams.get("month");
  if (month !== null && !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return json({ ok: false, error: "invalid_month" }, 400);
  const months = month ? [month] : exportMonths();
  const wanted = new Set(months);
  const [y, m] = months[months.length - 1].split("-").map(Number);
  const start = new Date(`${months[0]}-01T00:00:00.000Z`);
  const end = new Date(Date.UTC(y, m, 1));
  // Månadsgräns i UTC, som i månadsrapporten.
  const monthOf = (ts: string) => { const k = new Date(ts).toISOString().slice(0, 7); return wanted.has(k) ? k : null; };

  try {
    const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    const { data: partnerRows, error: pErr } = await sb.from("partners").select("slug");
    if (pErr) throw new Error("partners");
    const known = new Set<string>((partnerRows ?? []).map((p: any) => p.slug).filter(Boolean));
    const canon = (s: string) => { const c = ALIASES[s] ?? s; return known.has(c) ? c : null; };

    const contactClicks: any[] = [];
    for (let off = 0; ; off += 1000) {
      const { data, error } = await sb.from("partner_tracking_events").select("partner_slug,metadata,created_at").eq("event_name", "partner_contact_click")
        .gte("created_at", start.toISOString()).lt("created_at", end.toISOString()).order("created_at", { ascending: true }).range(off, off + 999);
      if (error) throw new Error("partner_tracking_events");
      contactClicks.push(...(data ?? []));
      if (!data || data.length < 1000) break;
    }
    const { periods } = await computePartnerBuckets(sb, start, end, monthOf, canon);

    const contact = new Map<string, { phone: number; email: number }>();
    for (const c of contactClicks) {
      const slug = c.partner_slug ? canon(c.partner_slug) : null;
      const mo = monthOf(c.created_at);
      const type = (c.metadata as any)?.type;
      if (!slug || !mo || (type !== "phone" && type !== "email")) continue;
      const key = `${mo}|${slug}`;
      const a = contact.get(key) ?? { phone: 0, email: 0 };
      a[type as "phone" | "email"]++;
      contact.set(key, a);
    }

    const keys = new Set<string>(contact.keys());
    for (const [mo, map] of periods) for (const slug of map.keys()) keys.add(`${mo}|${slug}`);
    const rows = [...keys].map((key) => {
      const [mo, slug] = key.split("|");
      const a = periods.get(mo)?.get(slug);
      const c = contact.get(key);
      // card_views mäts inte separat: tomt, aldrig 0.
      return {
        partner_slug: slug, month: mo, site: "d365.se",
        profile_views: String(a?.profileViews ?? 0), web_clicks: String(a?.websiteClicks ?? 0),
        phone_clicks: String(c?.phone ?? 0), email_clicks: String(c?.email ?? 0),
        listings: String(a?.listed ?? 0), card_views: "", comparisons: String(a?.compared ?? 0),
        unique_profile_views: String(a?.profileVisitors ?? 0), matched: String(a?.matched ?? 0), saved: String(a?.saved ?? 0),
      };
    }).sort((a, b) => a.partner_slug.localeCompare(b.partner_slug) || a.month.localeCompare(b.month));
    const name = month ? `d365se-partnerstatistik-${month}.csv` : "partnerstatistik.csv";
    return new Response(toCsv(COLUMNS, rows), { status: 200, headers: { ...headers, "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${name}"` } });
  } catch {
    return json({ ok: false, error: "export_failed" }, 500);
  }
});
