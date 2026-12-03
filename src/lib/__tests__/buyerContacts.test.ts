import { describe, expect, it } from "vitest";
import { cleanBuyingStage } from "../../../supabase/functions/_shared/webinarStage";
import { contactStats, fromWebinarRegistration, fromInquiry, fromLead, fromResultRequest, fromSubscriber, sortAndFilter, weekStart } from "../../../supabase/functions/_shared/buyerContacts";

describe("köparkontakter", () => {
  it("visar webinaranmäldas köpfas och sparar aldrig ett okänt svar som köpfas", () => {
    expect(fromWebinarRegistration({ id: "1", email: "a@b.se", webinar_id: "w", buying_stage: "utvarderar" }, { w: "Vad kostar Business Central 2027?" }).summary).toBe("Vad kostar Business Central 2027? · Köpfas: Utvärderar");
    expect(fromWebinarRegistration({ id: "2", email: "a@b.se", webinar_id: "w", buying_stage: null }, { w: "Titel" }).summary).toBe("Titel");
    expect(cleanBuyingStage("utvarderar")).toBe("utvarderar");
    expect(cleanBuyingStage("har köpt")).toBeNull();
    expect(cleanBuyingStage("")).toBeNull();
  });
  it("räknar inte partners egna ärenden eller partner- och ISV-prenumeranter som köpare", () => {
    expect(fromLead({ id: "1", email: "a@b.se", is_partner_self: true })).toBeNull();
    expect(fromSubscriber({ id: "1", email: "a@b.se", list: "partner" })).toBeNull();
    expect(fromSubscriber({ id: "1", email: "a@b.se", list: "kopare" })?.type).toBe("manadsbrev");
  });
  it("skiljer fråga, second opinion, rådgivning och partnerförfrågan", () => {
    expect(fromInquiry({ id: "1", is_advisory: true, advisory_placement: "question" }).type).toBe("fraga");
    expect(fromInquiry({ id: "2", is_advisory: true, advisory_placement: "second_opinion" }).type).toBe("second_opinion");
    expect(fromInquiry({ id: "3", is_advisory: true, advisory_placement: "cost_help" }).type).toBe("radgivning");
    expect(fromInquiry({ id: "4", is_advisory: false, inquiry_type: "kortlista" }).type).toBe("partnerforslag");
  });
  it("visar om resultatmejlet faktiskt skickades", () => {
    expect(fromResultRequest({ id: "1", email: "a@b.se", confirmed_at: null }).summary).toContain("Inte bekräftat");
    expect(fromResultRequest({ id: "1", email: "a@b.se", confirmed_at: "2026-12-01T10:00:00Z" }).summary).toContain("Bekräftat");
  });
  it("summerar per typ, vecka (måndag), sida och verktyg", () => {
    expect(weekStart("2026-12-03T09:00:00Z")).toBe("2026-11-30");
    const rows = sortAndFilter([
      fromInquiry({ id: "1", email: "a@b.se", created_at: "2026-12-03T09:00:00Z", is_advisory: true, advisory_placement: "question", landing_page: "https://d365.se/crm/?x=1" }),
      fromInquiry({ id: "2", email: "c@d.se", created_at: "2026-11-24T09:00:00Z", is_advisory: true, advisory_placement: "question", landing_page: "/crm/" }),
      fromInquiry({ id: "3", email: "", created_at: "2026-11-24T09:00:00Z", is_advisory: true }),
    ]);
    const stats = contactStats(rows);
    expect(stats.total).toBe(2);
    expect(stats.byType.fraga).toBe(2);
    expect(stats.byWeek.map((w) => w.week)).toEqual(["2026-11-30", "2026-11-23"]);
    expect(stats.byPath).toEqual([{ key: "/crm/", count: 2 }]);
  });
});
