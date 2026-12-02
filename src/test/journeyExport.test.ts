import { describe, it, expect } from "vitest";

const load = () => import("../../supabase/functions/_shared/journeyExport.ts");
const ev = (event_name: string, journey_type: string, journey_id: string, occurred_at: string) => ({ event_name, session_id: "s", occurred_at, metadata: { journey_type, journey_id } });

describe("CRM-export: köpresor per månad", () => {
  it("ger en rad per månad och köpväg, även utan händelser", async () => {
    const { monthlyJourneys, JOURNEY_TYPES } = await load();
    const rows = monthlyJourneys([], [], [], ["2026-11", "2026-12"]);
    expect(rows).toHaveLength(2 * JOURNEY_TYPES.length);
    expect(rows.every((r) => r.journeys_started === 0 && r.registered_cases === 0)).toBe(true);
  });

  it("räknar unika resor per månad och håller isär självservice och kontakt till d365.se", async () => {
    const { monthlyJourneys } = await load();
    const rows = monthlyJourneys([
      ev("journey_started", "partner", "j1", "2026-11-03T10:00:00Z"),
      ev("journey_progressed", "partner", "j1", "2026-11-03T10:05:00Z"),
      ev("supplier_selfservice_clicked", "partner", "j1", "2026-11-03T10:06:00Z"),
      ev("supplier_selfservice_clicked", "partner", "j1", "2026-11-03T10:07:00Z"),
      ev("journey_started", "partner", "j2", "2026-11-09T10:00:00Z"),
      ev("contact_d365_submitted", "cost", "j3", "2026-11-10T10:00:00Z"),
      ev("journey_started", "partner", "j1", "2026-12-01T10:00:00Z"),
      ev("journey_started", "okand", "j9", "2026-11-10T10:00:00Z"),
    ], [], [], ["2026-11", "2026-12"]);
    const get = (m: string, j: string) => rows.find((r) => r.month === m && r.journey === j)!;
    expect(get("2026-11", "partner")).toMatchObject({ journeys_started: 2, journeys_progressed: 1, selfservice_journeys: 1, selfservice_clicks: 2, contact_d365_submits: 0 });
    expect(get("2026-11", "cost")).toMatchObject({ journeys_started: 1, journeys_progressed: 1, contact_d365_journeys: 1, contact_d365_submits: 1, selfservice_clicks: 0 });
    expect(get("2026-12", "partner").journeys_started).toBe(1);
  });

  it("för ärenden till rätt köpväg och räknar bara dokumenterade behov som kvalificerade", async () => {
    const { monthlyJourneys } = await load();
    const rows = monthlyJourneys([], [
      { created_at: "2026-11-05T08:00:00Z", origin_placement: "cost_help", need_summary: "Behov" },
      { created_at: "2026-11-06T08:00:00Z", origin_placement: "cost_help", need_summary: "  " },
      { created_at: "2026-11-06T08:00:00Z", origin_placement: "okand_ingang", need_summary: "Behov" },
    ], ["2026-11-07T08:00:00Z", "2026-10-07T08:00:00Z"], ["2026-11"]);
    const get = (j: string) => rows.find((r) => r.journey === j)!;
    expect(get("cost")).toMatchObject({ registered_cases: 2, qualified_needs: 1 });
    expect(get("partner").direct_partner_requests).toBe(1);
    expect(rows.reduce((a, r) => a + r.registered_cases, 0)).toBe(2);
  });
});
