import { describe, expect, it } from "vitest";
import { buildInsideRows, type InsideVideo } from "../../supabase/functions/_shared/insideExport.ts";
const now = new Date("2026-12-04T23:05:00Z");
const video = (overrides: Partial<InsideVideo> = {}): InsideVideo => ({ youtube_id: "abcdefghijk", title: "Intervju", published_at: "2026-11-30T10:00:00Z", summary_sv: "Registrerad beskrivning.", channel_name: "d365.se INSIDE", status: "published", ...overrides });
describe("INSIDE-underlag för kundmånadsbrev", () => {
  it("tar bara med publicerade INSIDE-videor, inte utkast eller andra kanaler", () => {
    const rows = buildInsideRows([video(), video({ youtube_id: "draft000001", status: "new" }), video({ youtube_id: "other000001", channel_name: "Microsoft" })], now);
    expect(rows.filter(r => r.title === "Intervju").map(r => r.video_url)).toEqual(["https://www.youtube.com/watch?v=abcdefghijk"]);
  });
  it("behåller den explicita artikellänken och tar med avsnittet en gång", () => {
    const rows = buildInsideRows([video({ youtube_id: "xcYwWLuZvac" })], now);
    const vivicta = rows.filter(r => r.video_url.endsWith("xcYwWLuZvac"));
    expect(vivicta).toHaveLength(1);
    expect(vivicta[0].url).toBe("https://d365.se/artiklar/vivicta-dynamics-365-partner/");
    expect(vivicta[0].partner).toBe("Vivicta");
  });
  it("hittar inte på datum eller partner för nya avsnitt", () => {
    const row = buildInsideRows([video({ published_at: null })], now).find(r => r.video_url.endsWith("abcdefghijk"));
    expect(row?.published_at).toBe("");
    expect(row?.partner).toBe("");
    expect(row?.url).toBe("https://d365.se/d365-inside/");
    expect(row?.summary).toBe("Registrerad beskrivning.");
  });
  it("utesluter framtida publiceringar", () => {
    expect(buildInsideRows([video({ published_at: "2027-01-01T00:00:00Z" })], now).some(r => r.video_url.endsWith("abcdefghijk"))).toBe(false);
  });
});
