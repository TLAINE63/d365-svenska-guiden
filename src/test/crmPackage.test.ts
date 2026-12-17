import { describe, expect, it } from "vitest";
import { articleRows, CRM_COLUMNS, filterCount, formCounts, isUrlQuery, marketRows, monthRange, packageMonths, pageViewCounts, parseCsv, readme, semiCsv, subscriberRows, topSearchRows } from "../../supabase/functions/_shared/crmPackage.ts";

describe("CRM-paketets filformat", () => {
  it("skriver semikolon, tomt i stället för null och citerar celler med semikolon", () => {
    expect(semiCsv(["a", "b", "c"], [["x;y", null, 8.4]])).toBe('a;b;c\r\n"x;y";;8.4\r\n');
  });

  it("läser kommaseparerade filer med citattecken och radbrytning i en cell", () => {
    const t = parseCsv('\uFEFFmonth,site,title\r\n2026-11,d365.se,"Rad ett\nrad två, med komma"\r\n');
    expect(t.columns).toEqual(["month", "site", "title"]);
    expect(t.rows).toEqual([["2026-11", "d365.se", "Rad ett\nrad två, med komma"]]);
  });

  it("tar med innevarande och föregående månad, även över årsskiftet", () => {
    expect(packageMonths(new Date("2026-12-17T10:00:00Z"))).toEqual(["2026-11", "2026-12"]);
    expect(packageMonths(new Date("2027-01-03T10:00:00Z"))).toEqual(["2026-12", "2027-01"]);
    expect(monthRange("2026-11", "2026-12-17")).toEqual({ from: "2026-11-01", to: "2026-11-30" });
    expect(monthRange("2026-12", "2026-12-17")).toEqual({ from: "2026-12-01", to: "2026-12-17" });
  });

  it("har exakt de rubrikrader som CRM:et förväntar sig", () => {
    expect(CRM_COLUMNS["marknad-beteende.csv"].join(";")).toBe("site;month;from;to;source;dimension;value;count;unit");
    expect(CRM_COLUMNS["toppsidor.csv"].join(";")).toBe("month;site;path;pageviews");
    expect(CRM_COLUMNS["prenumeranter.csv"].join(";")).toBe("email;name;company;title;list;status;subscribed_at;confirmed_at;unsubscribed_at;contact_optout;source_page;slug;site;consent_text_version");
    expect(CRM_COLUMNS["d365-funnel-30-dagar.csv"].join(";")).toBe("key;entries;progressed;hand_raise_journeys;hand_raise_submits;registered_cases;qualified_needs;introductions;meetings_requested;meetings_held;selfservice_journeys;selfservice_clicks;direct_partner_requests");
  });

  it("hoppar över sökord som är sidadresser och håller högst 500 per månad och källa", () => {
    expect(isUrlQuery("https://d365.se/priser")).toBe(true);
    expect(isUrlQuery("d365.se")).toBe(true);
    expect(isUrlQuery("business central pris")).toBe(false);
    const rows = Array.from({ length: 510 }, (_, i) => ["2026-11", "d365.se", "google", `ord ${i}`, "", String(i), "0", "5.0", "https://d365.se/priser/"]);
    rows.push(["2026-11", "d365.se", "google", "www.d365.se", "", "9999", "0", "1.0", ""], ["2026-08", "d365.se", "google", "gammalt", "", "1", "0", "1.0", ""]);
    const out = topSearchRows({ columns: [...CRM_COLUMNS["sokprestanda.csv"]], rows }, ["2026-11", "2026-12"]);
    expect(out).toHaveLength(500);
    expect(out[0][3]).toBe("ord 509");
    expect(out[0][8]).toBe("/priser/");
  });

  it("översätter prenumerantlistan utan att tappa avregistrerade", () => {
    const columns = ["email", "first_name", "last_name", "company", "title", "list", "status", "subscribed_at", "confirmed_at", "unsubscribed_at", "source_page", "partner_slug", "isv_slug", "site", "consent_text_version", "contact_optout"];
    const out = subscriberRows({ columns, rows: [
      ["anna@foretag.se", "Anna", "Andersson", "Företaget AB", "Ekonomichef", "kopare", "avregistrerad", "2026-11-02T09:00:00Z", "2026-11-02T09:05:00Z", "2026-12-01T23:30:00Z", "/nyhetsbrev", "", "", "d365.se", "v2", "false"],
      ["bo@partner.se", "Bo", "", "", "", "partner", "vantar", "2026-11-02T09:00:00Z", "", "", "", "columbus", "", "d365.se", "v2", "true"],
    ] });
    expect(out[0]).toEqual(["anna@foretag.se", "Anna Andersson", "Företaget AB", "Ekonomichef", "kund", "avregistrerad", "2026-11-02", "2026-11-02", "2026-12-02", "false", "/nyhetsbrev", "", "d365.se", "v2"]);
    expect(out[1].slice(4, 6)).toEqual(["partner", "obekraftad"]);
    expect(out[1][9]).toBe("true");
    expect(out[1][11]).toBe("columbus");
  });

  it("märker intervjuer efter INSIDE-listan och övrigt som artikel", () => {
    const table = { columns: [...CRM_COLUMNS["artiklar.csv"]], rows: [
      ["2026-10-27", "d365.se", "Vivicta", "https://d365.se/artiklar/vivicta/", "Thomas Laine", "artikel", "x"],
      ["2026-12-12", "d365.se", "Nyhet", "https://d365.se/aktuellt/nyhet/", "d365.se-redaktionen", "nyhet", "y"],
    ] };
    expect(articleRows(table, new Set(["https://d365.se/artiklar/vivicta/"])).map((r) => r[5])).toEqual(["intervju", "artikel"]);
  });

  it("summerar marknad och beteende utan personuppgifter", () => {
    const counts = [
      filterCount("2026-11", "bransch", "Tillverkningsindustri")!, filterCount("2026-11", "bransch", "Tillverkningsindustri")!,
      ...formCounts("2026-11", "Handel", "50-99", "Business Central | Sales"),
      ...pageViewCounts("2026-11", "/branscher/tillverkning/?x=1"),
      ...pageViewCounts("2026-11", "/kostnad/"),
      ...pageViewCounts("2026-06", "/kostnad/"),
    ];
    expect(filterCount("2026-11", "okand", "x")).toBeNull();
    const rows = marketRows(counts, ["2026-11", "2026-12"], "2026-12-17");
    expect(rows).toContainEqual(["d365.se", "2026-11", "2026-11-01", "2026-11-30", "filter", "bransch", "Tillverkningsindustri", "2", "val"]);
    expect(rows).toContainEqual(["d365.se", "2026-11", "2026-11-01", "2026-11-30", "formular", "produktomrade", "Sales", "1", "val"]);
    expect(rows).toContainEqual(["d365.se", "2026-11", "2026-11-01", "2026-11-30", "sidvisning", "bransch", "tillverkning", "1", "sidvisningar"]);
    expect(rows).toContainEqual(["d365.se", "2026-11", "2026-11-01", "2026-11-30", "sidvisning", "verktyg", "/kostnad", "1", "sidvisningar"]);
    expect(rows.every((r) => r[1] !== "2026-06")).toBe(true);
  });

  it("README pekar ut tomma filer med förklaring", () => {
    const text = readme("2026-12-17", [{ name: "trafik.csv", rows: 2, period: "2026-11 till 2026-12" }, { name: "besok.csv", rows: 0, period: "x", note: "kunde inte hämtas" }]);
    expect(text).toContain("Exportdatum: 2026-12-17");
    expect(text).toContain("- trafik.csv: 2026-11 till 2026-12; 2 rader");
    expect(text).toContain("- besok.csv: kunde inte hämtas");
  });
});
