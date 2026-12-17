// CRM-paketet för d365.se: en zip med alla filer i det gemensamma formatet, eller en enskild fil med ?file=.
// Läser bara. Återanvänder de befintliga exportfunktionerna så att siffrorna alltid är desamma som i Redaktionen.
// Admin eller x-export-key, samma som de enskilda exporterna.
import { createClient } from "npm:@supabase/supabase-js@2";
import { zipSync, strToU8 } from "npm:fflate@0.8.2";
import { z } from "npm:zod@3";
import { exportAdminIp, exportAuthOk, exportCors } from "../_shared/demandExportAuth.ts";
import { exportHeaders as baseHeaders, todayStockholm } from "../_shared/demandExport.ts";
import { loadSiteTraffic } from "../_shared/siteTraffic.ts";
import { isvStats } from "../_shared/isvStats.ts";
import { JOURNEY_EXPORT_LABEL, JOURNEY_TYPES, monthlyJourneys, type JourneyCaseRow, type JourneyEventRow, type JourneyKey } from "../_shared/journeyExport.ts";
import { INSIDE_NEWSLETTER_RULES } from "../_shared/insideExport.ts";
import { snitcherCsv, SNITCHER_COLUMNS } from "../_shared/snitcherCsv.ts";
import { articleRows, CRM_COLUMNS, CRM_SITE, filterCount, formCounts, FORMS_FROM, JOURNEY_SLUG, marketRows, monthRange, packageMonths, pageViewCounts,
  parseCsv, pick, readme, semiCsv, subscriberRows, topSearchRows, VISITS_MIN_DAYS, type MarketCount, type ReadmeFile, type Table } from "../_shared/crmPackage.ts";

type Built = { text: string; rows: number; period: string; note?: string };
class Fatal extends Error {}

const query = z.object({
  file: z.string().regex(/^[A-Za-z0-9-]+\.(csv|txt)$/).max(60).optional(),
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((v) => !Number.isNaN(Date.parse(v)), "invalid date").optional(),
});

// Filer som följer med oförändrade (bara avgränsaren byts): namn i paketet → befintlig export.
const PASSTHROUGH: Record<string, { source: string; period: string }> = {
  "partnersegment.csv": { source: "admin-partner-segments", period: "aktuellt läge" },
  "isv-produkter.csv": { source: "export-isv-products", period: "aktuellt läge" },
  "partnerstatistik.csv": { source: "export-partner-stats", period: "per månad" },
  "filterstatistik.csv": { source: "export-filter-stats", period: "senaste 12 månaderna" },
  "vaam-handelser.csv": { source: "export-vaam-events", period: "senaste 90 dagarna" },
  "samtycke.csv": { source: "export-consent-stats?file=samtycke.csv", period: "per månad" },
  "inside-intervjuer.csv": { source: "export-articles?file=inside-intervjuer.csv", period: "hela historiken" },
};

Deno.serve(async (req) => {
  const headers = { ...baseHeaders, ...exportCors(req) };
  const json = (b: unknown, status: number) => new Response(JSON.stringify(b), { status, headers: { ...headers, "Content-Type": "application/json; charset=utf-8" } });
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (req.method !== "GET") return new Response(null, { status: 405, headers });
  if (!(await exportAuthOk(req))) return new Response(null, { status: 401, headers });

  const url = new URL(req.url);
  const parsed = query.safeParse(Object.fromEntries(url.searchParams));
  if (!parsed.success) return json({ ok: false, error: "invalid_request", fields: parsed.error.flatten().fieldErrors }, 400);

  const base = `${Deno.env.get("SUPABASE_URL")}/functions/v1/`;
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const auth: Record<string, string> = {};
  for (const h of ["authorization", "x-export-key"]) { const v = req.headers.get(h); if (v) auth[h] = v; }
  const bearer = (auth.authorization || "").replace(/^Bearer\s+/i, "");

  const today = todayStockholm();
  const months = packageMonths();
  const monthsLabel = `${months[0]} till ${months[1]}`;
  const minFrom = new Date(Date.parse(`${today}T00:00:00Z`) - VISITS_MIN_DAYS * 864e5).toISOString().slice(0, 10);
  const visitsFrom = parsed.data.from && parsed.data.from < minFrom ? parsed.data.from : minFrom;

  // Varje källa hämtas högst en gång per anrop.
  const cache = new Map<string, Promise<Table>>();
  const source = (path: string, delimiter = ","): Promise<Table> => {
    let p = cache.get(path);
    if (!p) {
      p = fetch(base + path, { headers: auth }).then(async (r) => { if (!r.ok) throw new Error(path.split("?")[0]); return parseCsv(await r.text(), delimiter); });
      cache.set(path, p);
    }
    return p;
  };
  // deno-lint-ignore no-explicit-any
  const pageAll = async <T>(build: (from: number) => any): Promise<T[]> => {
    const out: T[] = [];
    for (let from = 0; from < 500000; from += 1000) {
      const { data, error } = await build(from);
      if (error) throw new Error("query");
      out.push(...((data ?? []) as T[]));
      if (!data || data.length < 1000) break;
    }
    return out;
  };
  const built = (columns: readonly string[], rows: string[][], period: string, note?: string): Built => ({ text: semiCsv(columns, rows), rows: rows.length, period, note });
  const inMonths = (g: (c: string) => string) => months.includes(g("month"));
  const formsSource = () => source(`export-demand-leads?from=${FORMS_FROM}&to=${today}`);

  const builders: Record<string, () => Promise<Built>> = {
    "marknad-beteende.csv": async () => {
      const since = `${months[0]}-01T00:00:00Z`;
      const month = (iso: string) => String(iso || "").slice(0, 7);
      const counts: MarketCount[] = [];
      const [filters, tools, traffic, forms] = await Promise.all([
        pageAll<{ occurred_at: string; dimension: string; value: string }>((o) => sb.from("partner_filter_events").select("occurred_at,dimension,value")
          .gte("occurred_at", since).order("occurred_at").order("id").range(o, o + 999)),
        pageAll<{ occurred_at: string; page_path: string | null }>((o) => sb.from("funnel_events").select("occurred_at,page_path")
          .in("event_name", ["cost_calculation_completed", "verktyg_resultat"]).gte("occurred_at", since).order("occurred_at").order("id").range(o, o + 999)),
        loadSiteTraffic(sb, since, null, exportAdminIp(req)),
        formsSource(),
      ]);
      for (const f of filters) { const c = filterCount(month(f.occurred_at), f.dimension, f.value); if (c) counts.push(c); }
      for (const t of tools) {
        const path = String(t.page_path || "").split(/[?#]/)[0].replace(/\/+$/, "") || "/";
        counts.push({ month: month(t.occurred_at), source: "kalkylator", dimension: "verktyg", value: path, unit: "val" });
      }
      for (const v of traffic) counts.push(...pageViewCounts(month(v.visited_at), v.page_path));
      for (const r of pick(forms, ["created_at", "industry", "user_count", "product_areas"])) counts.push(...formCounts(r[0].slice(0, 7), r[1], r[2], r[3]));
      return built(CRM_COLUMNS["marknad-beteende.csv"], marketRows(counts, months, today), monthsLabel);
    },
    "d365-funnel-30-dagar.csv": async () => {
      const since = new Date(Date.now() - 30 * 864e5).toISOString();
      const [events, cases, direct] = await Promise.all([
        pageAll<JourneyEventRow>((o) => sb.from("funnel_events").select("event_name, session_id, occurred_at, metadata")
          .eq("event_type", "journey_funnel").gte("occurred_at", since).order("id").range(o, o + 999)),
        pageAll<JourneyCaseRow>((o) => sb.from("advisory_cases").select("created_at, origin_placement, need_summary").gte("created_at", since).order("id").range(o, o + 999)),
        pageAll<{ created_at: string }>((o) => sb.from("inquiries").select("created_at").eq("is_advisory", false).gte("created_at", since).order("id").range(o, o + 999)),
      ]);
      // Hela perioden räknas som en enda period, så unika resor inte delas vid månadsskiftet.
      const all = monthlyJourneys(events.map((e) => ({ ...e, occurred_at: "1970-01-01" })), cases.map((c) => ({ ...c, created_at: "1970-01-01" })), direct.map(() => "1970-01-01"), ["1970-01"]);
      const rows = all.map((r) => [JOURNEY_SLUG[r.journey], r.journeys_started, r.journeys_progressed, r.contact_d365_journeys, r.contact_d365_submits, r.registered_cases,
        r.qualified_needs, r.introductions, r.meetings_requested, r.meetings_held, r.selfservice_journeys, r.selfservice_clicks, r.direct_partner_requests].map(String));
      return built(CRM_COLUMNS["d365-funnel-30-dagar.csv"], rows, `${since.slice(0, 10)} till ${today}`);
    },
    "trafik.csv": async () => built(CRM_COLUMNS["trafik.csv"], pick(await source("export-traffic-stats?file=trafik.csv"), CRM_COLUMNS["trafik.csv"], inMonths), monthsLabel),
    "toppsidor.csv": async () => {
      const rows = pick(await source("export-traffic-stats?file=toppsidor.csv"), CRM_COLUMNS["toppsidor.csv"], inMonths);
      const seen = new Map<string, number>();
      return built(CRM_COLUMNS["toppsidor.csv"], rows.filter((r) => { const n = (seen.get(r[0]) || 0) + 1; seen.set(r[0], n); return n <= 50; }), monthsLabel);
    },
    "sokprestanda.csv": async () => built(CRM_COLUMNS["sokprestanda.csv"], topSearchRows(await source("export-search-stats"), months), monthsLabel),
    "stadier.csv": async () => built(CRM_COLUMNS["stadier.csv"], pick(await source("export-stage-stats"), CRM_COLUMNS["stadier.csv"], inMonths), monthsLabel),
    "kopresor.csv": async () => {
      const slug = new Map(JOURNEY_TYPES.map((t: JourneyKey) => [JOURNEY_EXPORT_LABEL[t], JOURNEY_SLUG[t]]));
      const rows = pick(await source("export-journey-stats"), CRM_COLUMNS["kopresor.csv"], inMonths).map((r) => { r[2] = slug.get(r[2]) ?? r[2]; return r; });
      return built(CRM_COLUMNS["kopresor.csv"], rows, monthsLabel);
    },
    "artiklar.csv": async () => {
      const [articles, inside] = await Promise.all([source("export-articles?file=artiklar.csv&all=1"), source(PASSTHROUGH["inside-intervjuer.csv"].source).catch(() => ({ columns: [], rows: [] } as Table))]);
      const urls = new Set(pick(inside, ["url"]).map((r) => r[0]).filter(Boolean));
      return built(CRM_COLUMNS["artiklar.csv"], articleRows(articles, urls), "hela historiken");
    },
    "prenumeranter.csv": async () => {
      const table = await source("newsletter-subscription?action=csv").catch(() => { throw new Fatal("subscribers_failed"); });
      return built(CRM_COLUMNS["prenumeranter.csv"], subscriberRows(table), "alla prenumeranter");
    },
    "isv-statistik.csv": async () => {
      const rows: string[][] = [];
      for (const m of months) {
        const range = monthRange(m, today);
        const [y, mo] = m.split("-").map(Number);
        const stats = await isvStats(sb, `${m}-01T00:00:00Z`, new Date(Date.UTC(y, mo, 1)).toISOString());
        for (const p of stats.products) rows.push([CRM_SITE, p.solution_id, p.product_name, p.vendor_slug, p.vendor_name, p.category, range.from, range.to,
          String(p.views), String(p.unique_sessions), String(p.web_clicks), String(p.help_requests)]);
      }
      return built(CRM_COLUMNS["isv-statistik.csv"], rows, monthsLabel);
    },
    "besok.csv": async () => {
      const period = `${visitsFrom} till ${today}`;
      const header = SNITCHER_COLUMNS.join(";");
      try {
        // Besökslistan byggs av samma funktion som Redaktionen använder; den kräver admininloggning.
        if (!bearer) throw new Error("no_token");
        const r = await fetch(base + "manage-partner-reports", { method: "POST", headers: { "Content-Type": "application/json", ...auth },
          body: JSON.stringify({ action: "list_all_visitors", token: bearer, period_start: visitsFrom, period_end: today }) });
        const data = await r.json();
        if (!r.ok || data?.error) throw new Error("visitors");
        const companies = data.companies || [];
        return { text: "\uFEFF" + snitcherCsv(companies), rows: companies.length, period };
      } catch {
        return { text: "\uFEFF" + header, rows: 0, period, note: "besökslistan kunde inte hämtas (kräver admininloggning, inte exportnyckel)" };
      }
    },
    "handelser.csv": async () => {
      const t = await source(`export-demand-events?from=${visitsFrom}&to=${today}&company=1`);
      return built(t.columns, t.rows, `${visitsFrom} till ${today}`);
    },
    "d365-formular.csv": async () => { const t = await formsSource(); return built(t.columns, t.rows, `${FORMS_FROM} till ${today}`); },
    "kundbrev-inside-instruktion.txt": () => Promise.resolve({ text: INSIDE_NEWSLETTER_RULES, rows: INSIDE_NEWSLETTER_RULES.split("\n").length, period: "gäller tills vidare" }),
  };
  for (const [name, p] of Object.entries(PASSTHROUGH)) {
    builders[name] = async () => {
      const t = await source(p.source).catch(() => { if (name === "inside-intervjuer.csv") throw new Fatal("inside_failed"); throw new Error(name); });
      return built(t.columns, t.rows, p.period);
    };
  }

  /** En fil som inte kan tas fram följer ändå med, med rubrikrad och en förklaring i README. */
  const safe = async (name: string): Promise<Built> => {
    try { return await builders[name](); } catch (e) {
      if (e instanceof Fatal) throw e;
      const columns = (CRM_COLUMNS as Record<string, readonly string[]>)[name] ?? [];
      return { text: semiCsv(columns, []), rows: 0, period: "", note: "kunde inte tas fram vid exporten" };
    }
  };

  try {
    const file = parsed.data.file;
    if (file) {
      if (file === "README.txt" || !builders[file]) return json({ ok: false, error: "invalid_file", files: Object.keys(builders) }, 400);
      const one = await safe(file);
      return new Response(one.text, { status: 200, headers: { ...headers, "Content-Type": `${file.endsWith(".txt") ? "text/plain" : "text/csv"}; charset=utf-8`, "Content-Disposition": `attachment; filename="${file}"` } });
    }
    const names = Object.keys(builders);
    const results = await Promise.all(names.map(safe));
    const files: Record<string, Uint8Array> = {};
    const info: ReadmeFile[] = [];
    names.forEach((name, i) => {
      files[name] = strToU8(results[i].text);
      info.push({ name, rows: results[i].rows, period: results[i].period || "-", note: results[i].note });
    });
    files["README.txt"] = strToU8(readme(today, info));
    return new Response(zipSync(files), { status: 200, headers: { ...headers, "Content-Type": "application/zip", "Content-Disposition": `attachment; filename="d365se-crm-paket-${today}.zip"` } });
  } catch (e) {
    return json({ ok: false, error: e instanceof Fatal ? e.message : "export_failed" }, 500);
  }
});
