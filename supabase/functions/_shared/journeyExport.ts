// kopresor.csv till CRM-paketet: köpresorna per månad och köpväg, samma räkneregler som redaktionens köpresekort
// (funnel-stats journey_funnels). Bara summor; inga namn, kontaktuppgifter, fritext eller sessions-id lämnar servern.

export const JOURNEY_TYPES = ["solution", "partner", "expert", "cost", "existing", "isv"] as const;
export type JourneyKey = typeof JOURNEY_TYPES[number];

export const JOURNEY_EXPORT_LABEL: Record<JourneyKey, string> = {
  solution: "CRM- eller affärssystem (ERP)",
  partner: "Partner",
  expert: "Expert/konsult",
  cost: "Kostnad",
  existing: "Befintlig Dynamics 365",
  isv: "ISV",
};

/** Rådgivningsärendets ingång → köpväg. Delas med funnel-stats så att kort och export alltid räknar lika. */
export const PLACEMENT_JOURNEY: Record<string, JourneyKey> = {
  solution_assessment: "solution", solution_advice: "solution", needs_guide: "solution",
  partner_search: "partner", compare: "partner", plan: "partner", home: "partner",
  expert_requirement: "expert", cost_help: "cost", tool_result: "cost",
  existing_dynamics: "existing", partner_relationship_review: "existing", second_opinion: "existing", partner_switch: "existing",
  isv_product_help: "isv",
};

export type JourneyEventRow = { event_name: string; session_id: string | null; occurred_at: string; metadata: Record<string, unknown> | null };
export type JourneyCaseRow = { created_at: string; origin_placement: string | null; need_summary: string | null };

export const JOURNEY_EXPORT_COLUMNS = ["month", "site", "journey", "journey_label", "journeys_started", "journeys_progressed",
  "contact_d365_journeys", "contact_d365_submits", "selfservice_journeys", "selfservice_clicks", "registered_cases", "qualified_needs",
  "introductions", "meetings_requested", "meetings_held", "direct_partner_requests"];

export type JourneyMonth = {
  month: string; journey: JourneyKey; journey_label: string; journeys_started: number; journeys_progressed: number;
  contact_d365_journeys: number; contact_d365_submits: number; selfservice_journeys: number; selfservice_clicks: number;
  registered_cases: number; qualified_needs: number; introductions: number; meetings_requested: number; meetings_held: number;
  direct_partner_requests: number;
};

const monthOf = (ts: string) => { const d = new Date(ts); return Number.isNaN(d.getTime()) ? "" : d.toISOString().slice(0, 7); };

/** En rad per månad (UTC) och köpväg, även när inget hänt. Unika resor räknas per månad. */
export function monthlyJourneys(events: JourneyEventRow[], cases: JourneyCaseRow[], directRequests: string[], months: string[]): JourneyMonth[] {
  type Agg = { started: Set<string>; progressed: Set<string>; hand: Set<string>; self: Set<string>; handSubmits: number; selfClicks: number;
    cases: number; qualified: number; intros: number; requested: number; held: number; direct: number };
  const agg = new Map<string, Agg>();
  for (const m of months) for (const t of JOURNEY_TYPES) agg.set(`${m}|${t}`, { started: new Set(), progressed: new Set(), hand: new Set(), self: new Set(), handSubmits: 0, selfClicks: 0, cases: 0, qualified: 0, intros: 0, requested: 0, held: 0, direct: 0 });
  for (const r of events) {
    const meta = (r.metadata || {}) as Record<string, unknown>;
    const a = agg.get(`${monthOf(r.occurred_at)}|${String(meta.journey_type || "")}`);
    if (!a) continue;
    const jid = String(meta.journey_id || r.session_id || "");
    const n = r.event_name;
    if (["journey_started", "journey_progressed", "contact_d365_submitted", "supplier_selfservice_clicked"].includes(n) && jid) a.started.add(jid);
    if (["journey_progressed", "contact_d365_submitted", "supplier_selfservice_clicked"].includes(n) && jid) a.progressed.add(jid);
    if (n === "contact_d365_submitted") { a.handSubmits++; if (jid) a.hand.add(jid); }
    if (n === "supplier_selfservice_clicked") { a.selfClicks++; if (jid) a.self.add(jid); }
    if (n === "buyer_approved_introduction") a.intros++;
    if (n === "meeting_requested") a.requested++;
    if (n === "meeting_held") a.held++;
  }
  for (const c of cases) {
    const t = PLACEMENT_JOURNEY[c.origin_placement || ""];
    const a = t ? agg.get(`${monthOf(c.created_at)}|${t}`) : undefined;
    if (!a) continue;
    a.cases++;
    if (typeof c.need_summary === "string" && c.need_summary.trim()) a.qualified++;
  }
  // Direktförfrågningar till partner hör alltid till köpvägen Partner.
  for (const ts of directRequests) { const a = agg.get(`${monthOf(ts)}|partner`); if (a) a.direct++; }
  const out: JourneyMonth[] = [];
  for (const m of months) for (const t of JOURNEY_TYPES) {
    const a = agg.get(`${m}|${t}`)!;
    out.push({ month: m, journey: t, journey_label: JOURNEY_EXPORT_LABEL[t], journeys_started: a.started.size, journeys_progressed: a.progressed.size,
      contact_d365_journeys: a.hand.size, contact_d365_submits: a.handSubmits, selfservice_journeys: a.self.size, selfservice_clicks: a.selfClicks,
      registered_cases: a.cases, qualified_needs: a.qualified, introductions: a.intros, meetings_requested: a.requested, meetings_held: a.held,
      direct_partner_requests: a.direct });
  }
  return out;
}
