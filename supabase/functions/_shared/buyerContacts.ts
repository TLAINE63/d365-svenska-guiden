// Köparkontakter: en samlad läsvy över de listor där köpare redan lämnar uppgifter.
// Ingen egen lagring: varje rad pekar på sin källa, så inget sparas dubbelt och CRM-paketet är oförändrat.

import { buyingStageLabel } from "./webinarStage.ts";

export type BuyerContactType = "resultat" | "partnerforslag" | "second_opinion" | "fraga" | "radgivning" | "nedladdning" | "manadsbrev" | "webinar";

export const BUYER_CONTACT_LABELS: Record<BuyerContactType, string> = {
  resultat: "Resultat till e-post",
  partnerforslag: "Partnerförfrågan",
  second_opinion: "Second opinion",
  fraga: "Fråga till Thomas",
  radgivning: "Rådgivning",
  nedladdning: "Nedladdning",
  manadsbrev: "Månadsbrev",
  webinar: "Webinar",
};

export interface BuyerContact {
  id: string;
  created_at: string;
  type: BuyerContactType;
  email: string;
  name: string;
  company: string;
  source_path: string;
  tool: string;
  summary: string;
  site: string;
  source_table: string;
}

export const BUYER_CONTACT_COLUMNS = ["datum", "typ", "epost", "namn", "foretag", "sida", "verktyg", "sammanfattning", "sajt", "kalla"];

type Row = Record<string, unknown>;
const s = (v: unknown) => (typeof v === "string" ? v.trim() : v == null ? "" : String(v));
const short = (v: unknown, n = 300) => s(v).replace(/\s+/g, " ").slice(0, n);
/** Sökväg utan domän och frågesträng, så samma sida räknas en gång. */
export const pathOnly = (v: unknown) => s(v).replace(/^https?:\/\/[^/]+/, "").split(/[?#]/)[0] || "";

const RESULT_SOURCES = /pdf|requirements_spec|kravspec|analysis|analys|calculator|kalkyl|result/i;
const PARTNER_SOURCES = /partner|kortlista|inquiry|request|forfragan/i;

export function fromLead(r: Row): BuyerContact | null {
  if (r.is_partner_self === true) return null; // partners egna ärenden är inte köpare
  const src = s(r.source_type);
  const type: BuyerContactType = PARTNER_SOURCES.test(src) ? "partnerforslag" : RESULT_SOURCES.test(src) ? "resultat" : src === "lead_magnet" ? "nedladdning" : "radgivning";
  return { id: `leads:${s(r.id)}`, created_at: s(r.created_at), type, email: s(r.email), name: s(r.contact_name), company: s(r.company_name), source_path: pathOnly(r.source_page), tool: src, summary: short([s(r.selected_product), s(r.industry), s(r.company_size), s(r.message)].filter(Boolean).join(" · ")), site: "d365.se", source_table: "leads" };
}

export function fromInquiry(r: Row): BuyerContact {
  const placement = s(r.advisory_placement);
  const type: BuyerContactType = r.is_advisory !== true ? "partnerforslag" : placement === "second_opinion" ? "second_opinion" : placement === "question" ? "fraga" : "radgivning";
  return { id: `inquiries:${s(r.id)}`, created_at: s(r.created_at), type, email: s(r.email), name: s(r.contact_name), company: s(r.company), source_path: pathOnly(r.landing_page) || pathOnly(r.source_page), tool: placement || s(r.inquiry_type), summary: short([s(r.help_with), s(r.product_area), s(r.timeframe), s(r.message)].filter(Boolean).join(" · ")), site: s(r.source_site) || "d365.se", source_table: "inquiries" };
}

export function fromForfragan(r: Row): BuyerContact {
  return { id: `forfragningar:${s(r.id)}`, created_at: s(r.created_at), type: "partnerforslag", email: s(r.email), name: s(r.namn), company: "", source_path: pathOnly(r.source_page) || "/forfragan/", tool: s(r.kalla) || "forfragan", summary: short([s(r.produkt), s(r.bransch), s(r.antal_anstallda), s(r.tidplan), s(r.beskrivning)].filter(Boolean).join(" · ")), site: "d365.se", source_table: "forfragningar" };
}

export function fromResultRequest(r: Row): BuyerContact {
  return { id: `result_summary_requests:${s(r.id)}`, created_at: s(r.created_at), type: "resultat", email: s(r.email), name: s(r.name), company: s(r.company), source_path: pathOnly(r.source_page), tool: s(r.tool), summary: [r.confirmed_at ? "Bekräftat, resultatet skickat" : "Inte bekräftat, inget resultat skickat", r.follow_up === true ? "vill bli kontaktad" : "", r.newsletter_optin === true ? "valde månadsbrevet" : ""].filter(Boolean).join(" · "), site: "d365.se", source_table: "result_summary_requests" };
}

export function fromSubscriber(r: Row): BuyerContact | null {
  if (s(r.list) !== "kopare") return null; // partner- och ISV-listorna är inte köpare
  return { id: `newsletter_subscribers:${s(r.id)}`, created_at: s(r.created_at), type: "manadsbrev", email: s(r.email), name: [s(r.first_name), s(r.last_name)].filter(Boolean).join(" "), company: s(r.company), source_path: pathOnly(r.source_page), tool: "manadsbrev", summary: s(r.status), site: "d365.se", source_table: "newsletter_subscribers" };
}

export function fromWebinarRegistration(r: Row, titles: Record<string, string> = {}): BuyerContact {
  return { id: `webinar_registrations:${s(r.id)}`, created_at: s(r.created_at), type: "webinar", email: s(r.email), name: [s(r.first_name), s(r.last_name)].filter(Boolean).join(" "), company: s(r.company), source_path: pathOnly(r.source_page), tool: "webinar", summary: short([titles[s(r.webinar_id)] || "", buyingStageLabel(r.buying_stage) ? `Köpfas: ${buyingStageLabel(r.buying_stage)}` : "", r.cancelled_at ? "avanmäld" : ""].filter(Boolean).join(" · ")), site: "d365.se", source_table: "webinar_registrations" };
}

/** Nyast först; typfilter bara när en känd typ anges. */
export function sortAndFilter(rows: BuyerContact[], type?: string): BuyerContact[] {
  const known = type && type in BUYER_CONTACT_LABELS ? type : "";
  return rows.filter((r) => r.email && (!known || r.type === known)).sort((a, b) => b.created_at.localeCompare(a.created_at));
}

/** Måndagen (ÅÅÅÅ-MM-DD, UTC) i veckan för tidpunkten. */
export function weekStart(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const day = (d.getUTCDay() + 6) % 7;
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - day)).toISOString().slice(0, 10);
}

export interface BuyerContactStats {
  total: number;
  byType: Record<string, number>;
  byWeek: { week: string; total: number; byType: Record<string, number> }[];
  byPath: { key: string; count: number }[];
  byTool: { key: string; count: number }[];
}

export function contactStats(rows: BuyerContact[]): BuyerContactStats {
  const byType: Record<string, number> = {};
  const weeks = new Map<string, { week: string; total: number; byType: Record<string, number> }>();
  const paths = new Map<string, number>();
  const tools = new Map<string, number>();
  for (const r of rows) {
    byType[r.type] = (byType[r.type] || 0) + 1;
    const wk = weekStart(r.created_at);
    const w = weeks.get(wk) || { week: wk, total: 0, byType: {} };
    w.total++; w.byType[r.type] = (w.byType[r.type] || 0) + 1;
    weeks.set(wk, w);
    paths.set(r.source_path || "(okänd sida)", (paths.get(r.source_path || "(okänd sida)") || 0) + 1);
    tools.set(r.tool || "(inget)", (tools.get(r.tool || "(inget)") || 0) + 1);
  }
  const top = (m: Map<string, number>) => [...m.entries()].map(([key, count]) => ({ key, count })).sort((a, b) => b.count - a.count || a.key.localeCompare(b.key)).slice(0, 25);
  return { total: rows.length, byType, byWeek: [...weeks.values()].sort((a, b) => b.week.localeCompare(a.week)), byPath: top(paths), byTool: top(tools) };
}

export function contactCsvRows(rows: BuyerContact[]): Record<string, string>[] {
  return rows.map((r) => ({ datum: r.created_at.slice(0, 10), typ: BUYER_CONTACT_LABELS[r.type], epost: r.email, namn: r.name, foretag: r.company, sida: r.source_path, verktyg: r.tool, sammanfattning: r.summary, sajt: r.site, kalla: r.source_table }));
}
