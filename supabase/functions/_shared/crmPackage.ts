// CRM-paketet (export-crm-package): gemensamt filformat för alla sajter som läses in i CRM:et.
// Ren logik utan databas, så reglerna kan testas. Semikolon, UTF-8, datum ÅÅÅÅ-MM-DD, månad ÅÅÅÅ-MM, tomt i stället för null.
import { neutralizeFormula } from "./demandExport.ts";
import { focusAreas } from "./snitcherJourney.ts";
import type { JourneyKey } from "./journeyExport.ts";

export const CRM_SITE = "d365.se";
/** Formulärsvaren exporteras alltid från detta datum; CRM:et tar bort dubbletter. */
export const FORMS_FROM = "2026-07-01";
/** Besök och händelser går alltid minst så här många dagar bakåt. */
export const VISITS_MIN_DAYS = 35;

export const CRM_COLUMNS = {
  "marknad-beteende.csv": ["site", "month", "from", "to", "source", "dimension", "value", "count", "unit"],
  "d365-funnel-30-dagar.csv": ["key", "entries", "progressed", "hand_raise_journeys", "hand_raise_submits", "registered_cases", "qualified_needs", "introductions", "meetings_requested", "meetings_held", "selfservice_journeys", "selfservice_clicks", "direct_partner_requests"],
  "trafik.csv": ["month", "site", "unique_visitors", "pageviews"],
  "toppsidor.csv": ["month", "site", "path", "pageviews"],
  "sokprestanda.csv": ["month", "site", "source", "query", "group", "impressions", "clicks", "avg_position", "top_page"],
  "stadier.csv": ["month", "site", "stage", "stage_name", "pageviews", "share_pct"],
  "kopresor.csv": ["month", "site", "journey_path", "started", "progressed", "completed", "self_service", "advice"],
  "artiklar.csv": ["published_at", "site", "title", "url", "author", "type", "summary"],
  "prenumeranter.csv": ["email", "name", "company", "title", "list", "status", "subscribed_at", "confirmed_at", "unsubscribed_at", "contact_optout", "source_page", "slug", "site", "consent_text_version"],
  "isv-statistik.csv": ["site", "solution_id", "product_name", "vendor_slug", "vendor_name", "category", "period_from", "period_to", "views", "unique_sessions", "web_clicks", "help_requests"],
} as const;

/** Köpvägens adress på sajten (första ledet i ingångssidans sökväg). */
export const JOURNEY_SLUG: Record<JourneyKey, string> = {
  solution: "kom-igang", partner: "valjdynamics365partner", expert: "kompetens", cost: "kostnad", existing: "befintlig-kund", isv: "tillagg",
};

export type Table = { columns: string[]; rows: string[][] };

/** Läser CSV med valfri avgränsare, citattecken och radbrytningar i celler. Inledande BOM tas bort. */
export function parseCsv(text: string, delimiter = ","): Table {
  const src = text.replace(/^\uFEFF/, "");
  const out: string[][] = [];
  let row: string[] = [], cell = "", quoted = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"') { if (src[i + 1] === '"') { cell += '"'; i++; } else quoted = false; }
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === delimiter) { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(cell); cell = "";
      out.push(row); row = [];
    } else cell += c;
  }
  if (cell !== "" || row.length) { row.push(cell); out.push(row); }
  const rows = out.filter((r) => r.length > 1 || r[0] !== "");
  return { columns: rows[0] ?? [], rows: rows.slice(1) };
}

/** Skriver CSV med semikolon. Formelliknande celler neutraliseras; null/undefined blir tomt. */
export function semiCsv(columns: readonly string[], rows: (string | number | null | undefined)[][]): string {
  const cell = (raw: string | number | null | undefined) => {
    const v = neutralizeFormula(raw == null ? "" : String(raw));
    return /[";\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
  };
  return [columns.join(";"), ...rows.map((r) => r.map(cell).join(";"))].join("\r\n") + "\r\n";
}

/** Plockar namngivna kolumner ur en tabell; kolumner som saknas blir tomma. */
export function pick(table: Table, columns: readonly string[], keep: (get: (c: string) => string) => boolean = () => true): string[][] {
  const index = columns.map((c) => table.columns.indexOf(c));
  const pos = new Map(table.columns.map((c, i) => [c, i]));
  return table.rows.filter((r) => keep((c) => r[pos.get(c) ?? -1] ?? "")).map((r) => index.map((i) => (i < 0 ? "" : r[i] ?? "")));
}

/** Föregående och innevarande månad (UTC som mätningen), äldst först. */
export function packageMonths(now = new Date()): string[] {
  return [1, 0].map((i) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1)).toISOString().slice(0, 7));
}

/** Månadens första och sista dag; innevarande månad slutar i dag. */
export function monthRange(month: string, today: string): { from: string; to: string } {
  const [y, m] = month.split("-").map(Number);
  const last = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
  return { from: `${month}-01`, to: last < today ? last : today };
}

/** Sökord som i själva verket är en sidadress hoppas över. */
export function isUrlQuery(query: string): boolean {
  const q = query.trim().toLowerCase();
  return /^(https?:\/\/|www\.)/.test(q) || /^[a-z0-9-]+(\.[a-z0-9-]+)*\.(se|com|net|org|nu|io|eu|dk|no|fi)(\/\S*)?$/.test(q);
}

/** Högst `limit` sökord per månad och källa, flest visningar först. */
export function topSearchRows(table: Table, months: string[], limit = 500): string[][] {
  const rows = pick(table, CRM_COLUMNS["sokprestanda.csv"], (g) => months.includes(g("month")) && !isUrlQuery(g("query")));
  // Sajtens egna adresser skrivs som sökväg, som i toppsidor.csv.
  for (const r of rows) r[8] = r[8].replace(/^https?:\/\/(www\.)?d365\.se(?=\/|$)/i, "") || (r[8] ? "/" : "");
  const groups = new Map<string, string[][]>();
  for (const r of rows) { const k = `${r[0]}|${r[2]}`; (groups.get(k) ?? groups.set(k, []).get(k)!).push(r); }
  return [...groups.values()].flatMap((g) => g.sort((a, b) => Number(b[5]) - Number(a[5])).slice(0, limit));
}

const LIST: Record<string, string> = { kopare: "kund", partner: "partner", isv: "isv" };
const STATUS: Record<string, string> = { aktiv: "aktiv", vantar: "obekraftad", avregistrerad: "avregistrerad" };
const day = (v: string) => {
  if (!v) return "";
  const t = new Date(v);
  return Number.isNaN(t.getTime()) ? "" : new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Stockholm" }).format(t);
};

/** Sajtens prenumerantlista → paketets gemensamma kolumner. */
export function subscriberRows(table: Table): string[][] {
  const pos = new Map(table.columns.map((c, i) => [c, i]));
  return table.rows.map((r) => {
    const g = (c: string) => (r[pos.get(c) ?? -1] ?? "").trim();
    const list = LIST[g("list")] ?? g("list");
    return [g("email"), [g("first_name"), g("last_name")].filter(Boolean).join(" "), g("company"), g("title"), list, STATUS[g("status")] ?? g("status"),
      day(g("subscribed_at")), day(g("confirmed_at")), day(g("unsubscribed_at")), g("contact_optout") === "true" ? "true" : "false",
      g("source_page"), list === "partner" ? g("partner_slug") : list === "isv" ? g("isv_slug") : "", CRM_SITE, g("consent_text_version")];
  });
}

/** artiklar.csv: typen är artikel, blogg eller intervju. Intervjuer känns igen på adressen i INSIDE-listan. */
export function articleRows(table: Table, interviewUrls: Set<string>): string[][] {
  return pick(table, CRM_COLUMNS["artiklar.csv"]).map((r) => { r[5] = interviewUrls.has(r[3]) ? "intervju" : r[5] === "blogg" ? "blogg" : "artikel"; return r; });
}

export type MarketCount = { month: string; source: "filter" | "kalkylator" | "formular" | "sidvisning"; dimension: string; value: string; unit: "val" | "sidvisningar" };

const cleanPath = (p: string) => { const s = String(p || "").split(/[?#]/)[0].replace(/\/+$/, ""); return s || "/"; };
const TOOL = /^\/(kom-igang|behovsanalys|erpbehovsanalys|crmbehovsanalys|salj-marknad-behovsanalys|kundservice-behovsanalys|kravspecifikation[^/]*|beslutsmognad|beslutsmognadsindex|ai-readiness|ai-mognad|ai-mognadsanalys|kostnad|implementationskalkylator|kostnadskalkylator|verksamhetsvardering|jamfor-partners|valjdynamics365partner|min-plan|plan)(\/|$)|\/(roi-kalkylator|matchningstest)(\/|$)/i;

/** En sidvisning → de dimensioner sidan säger något om (bransch, produktområde, verktyg). */
export function pageViewCounts(month: string, pagePath: string): MarketCount[] {
  const path = cleanPath(pagePath);
  const out: MarketCount[] = [];
  const add = (dimension: string, value: string) => out.push({ month, source: "sidvisning", dimension, value, unit: "sidvisningar" });
  const industry = /^\/branscher\/([a-z0-9-]+)$/i.exec(path);
  if (industry) add("bransch", industry[1].toLowerCase());
  for (const area of focusAreas([path], 10)) add("produktomrade", area);
  const first = "/" + (path.split("/")[1] || "");
  if (TOOL.test(path)) add("verktyg", TOOL.test(first) ? first.toLowerCase() : path.toLowerCase());
  return out;
}

const FILTER_DIMENSION: Record<string, string> = { bransch: "bransch", produkt: "produktomrade", geografi: "geografi", storlek: "storlek" };
/** Ett filterval i partnersökningen eller tilläggskatalogen. Okända dimensioner tas inte med. */
export function filterCount(month: string, dimension: string, value: string): MarketCount | null {
  const d = FILTER_DIMENSION[dimension];
  return d && value ? { month, source: "filter", dimension: d, value, unit: "val" } : null;
}

/** Ett formulärsvar: bara bransch, antal användare och produktområden räknas, aldrig namn eller fritext. */
export function formCounts(month: string, industry: string, userCount: string, productAreas: string): MarketCount[] {
  const out: MarketCount[] = [];
  const add = (dimension: string, value: string) => { if (value.trim()) out.push({ month, source: "formular", dimension, value: value.trim(), unit: "val" }); };
  add("bransch", industry);
  add("anvandare", userCount);
  for (const area of productAreas.split(/[|,;]/)) add("produktomrade", area);
  return out;
}

/** Summerar till rader i marknad-beteende.csv, sorterade per månad, källa, dimension och antal. */
export function marketRows(counts: MarketCount[], months: string[], today: string): string[][] {
  const agg = new Map<string, { c: MarketCount; n: number }>();
  for (const c of counts) {
    if (!months.includes(c.month)) continue;
    const k = [c.month, c.source, c.dimension, c.value].join("\u0000");
    const a = agg.get(k); if (a) a.n++; else agg.set(k, { c, n: 1 });
  }
  return [...agg.values()]
    .sort((a, b) => a.c.month.localeCompare(b.c.month) || a.c.source.localeCompare(b.c.source) || a.c.dimension.localeCompare(b.c.dimension) || b.n - a.n || a.c.value.localeCompare(b.c.value, "sv"))
    .map(({ c, n }) => { const r = monthRange(c.month, today); return [CRM_SITE, c.month, r.from, r.to, c.source, c.dimension, c.value, String(n), c.unit]; });
}

export type ReadmeFile = { name: string; rows: number; period: string; note?: string };

export function readme(exported: string, files: ReadmeFile[]): string {
  const empty = files.filter((f) => f.rows === 0 || f.note);
  return [
    "CRM-paket d365.se",
    `Exportdatum: ${exported}`,
    "Format: CSV med semikolon, UTF-8, datum ÅÅÅÅ-MM-DD, månad ÅÅÅÅ-MM, decimaler med punkt.",
    "",
    "Filer (period, antal datarader):",
    ...files.map((f) => `- ${f.name}: ${f.period}; ${f.rows} rader`),
    "",
    "Tomma filer och avvikelser:",
    ...(empty.length ? empty.map((f) => `- ${f.name}: ${f.note || "inga uppgifter för perioden"}`) : ["- Inga"]),
    "",
  ].join("\r\n");
}
