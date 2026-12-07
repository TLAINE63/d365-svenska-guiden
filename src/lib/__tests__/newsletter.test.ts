import { describe, expect, it } from "vitest";
import { NEWSLETTER_COLUMNS, newsletterExportRow, newsletterStats, shouldIssueConfirmation, type Subscriber } from "../../../supabase/functions/_shared/newsletterModel";
import { findPlaceholderProblem, missingPersonalizationFields, parseLevelChoices, partnerLevel, renderNewsletterIssue, selectByLevels, validateNewsletterPackage, type NewsletterPackage } from "../../../supabase/functions/_shared/newsletterIssue";
import { catalogFilterEvents, matchCatalogSearch } from "../catalogFilterTracking";
const row: Subscriber = { id: "a", email: "test@example.se", list: "kopare", status: "aktiv", subscribed_at: "2026-11-23T14:05:00Z", confirmed_at: "2026-11-23T14:06:00Z", unsubscribed_at: null, consent_text_version: "nl-2026-11" };
describe("Nyhetsbrev: tre separata listor och CRM-export", () => {
  it("counts active recipients separately for kopare, partner and isv", () => {
    const stats = newsletterStats([row, { ...row, list: "partner" }, { ...row, list: "isv", status: "avregistrerad", unsubscribed_at: "2026-11-23T14:07:00Z" }], Date.parse("2026-11-23T15:00:00Z"));
    expect(stats.map(s => [s.list, s.active])).toEqual([["kopare", 1], ["partner", 1], ["isv", 0]]);
    expect(stats[2].unsubscribed).toBe(1);
  });
  it("counts only new and unsubscribed within the last 30 days", () => {
    const stats = newsletterStats([row, { ...row, subscribed_at: "2026-10-01T00:00:00Z", status: "avregistrerad", unsubscribed_at: "2026-10-01T00:00:00Z" }], Date.parse("2026-11-23T15:00:00Z"));
    expect(stats[0]).toEqual({ list: "kopare", active: 1, new: 1, unsubscribed: 0 });
  });
  it("exports opted-out recipients without tokens in the exact CRM order", () => {
    const exported = newsletterExportRow({ ...row, status: "avregistrerad", unsubscribed_at: "2026-11-23T14:07:00Z", token: "secret", unsubscribe_token: "secret" } as Subscriber);
    expect(Object.keys(exported).join(",")).toBe("email,first_name,last_name,company,title,list,status,subscribed_at,confirmed_at,unsubscribed_at,source_page,partner_slug,isv_slug,site,consent_text_version,contact_optout");
    expect(exported.contact_optout).toBe("false");
    expect(newsletterExportRow({ ...row, contact_optout: true } as Subscriber).contact_optout).toBe("true");
    expect(exported.status).toBe("avregistrerad"); expect(exported.site).toBe("d365.se"); expect(exported.unsubscribed_at).toBe("2026-11-23T14:07:00Z");
    expect(NEWSLETTER_COLUMNS).not.toContain("token"); expect(Object.values(exported)).not.toContain("secret");
  });
  it("never sends confirmation to active recipients or repeatedly within 24 hours", () => {
    const now = Date.parse("2026-11-23T15:00:00Z");
    expect(shouldIssueConfirmation({ status: "aktiv" }, now)).toBe(false);
    expect(shouldIssueConfirmation({ status: "vantar", confirmation_sent_at: "2026-11-23T14:00:00Z" }, now)).toBe(false);
    expect(shouldIssueConfirmation({ status: "avregistrerad", confirmation_sent_at: "2026-11-21T14:00:00Z" }, now)).toBe(true);
    expect(shouldIssueConfirmation(null, now)).toBe(true);
  });
});

const partnerPackage: NewsletterPackage = {
  format: "d365-newsletter/1", type: "partner", site: "d365.se", list: "partner", issue: "2026-12", period: "2026-11",
  subject: "Månadsbrev för {{partner_name}}", preheader: "", generatedAt: "2026-11-29T09:00:00Z",
  html: "<!doctype html><html><body><h1>{{partner_title}}</h1><p>{{greeting}}</p>{{#bc}}<p>BC-innehåll</p>{{/bc}}{{partner_section}}<a href=\"{{unsubscribe_url}}\">Avregistrera</a></body></html>",
  partner_sections: { columbus: "<tr><td>Bara för Columbus</td></tr>" }, bc_partner: { columbus: true }, partner_names: { columbus: "Columbus" }, partner_badges: {}, lead_texts: {}, partner_levels: {},
};

describe("Månadsbrevspaket från Claude CRM", () => {
  it("renders the selected partner section, BC block, greeting and unsubscribe link without changing section HTML", () => {
    const rendered = renderNewsletterIssue(partnerPackage, { partnerSlug: "columbus", firstName: "Thomas", unsubscribeUrl: "https://d365.se/nyhetsbrev/avregistrera/?t=abc&x=1" });
    expect(rendered.subject).toBe("Månadsbrev för Columbus");
    expect(rendered.html).toContain("Er månad på d365.se, Columbus");
    expect(rendered.html).toContain("Hej Thomas,");
    expect(rendered.html).toContain("<p>BC-innehåll</p>");
    expect(rendered.html).toContain("<tr><td>Bara för Columbus</td></tr>");
    expect(rendered.html).toContain("?t=abc&amp;x=1");
    expect(rendered.html).not.toMatch(/\{\{/);
  });
  it("removes BC content and missing sections for another partner and uses the required fallbacks", () => {
    const rendered = renderNewsletterIssue(partnerPackage, { partnerSlug: "annan", firstName: null, unsubscribeUrl: "https://d365.se/unsubscribe" });
    expect(rendered.subject).toBe("Månadsbrev för er");
    expect(rendered.html).toContain("Er månad på d365.se");
    expect(rendered.html).toContain("Hej,");
    expect(rendered.html).not.toContain("BC-innehåll");
    expect(rendered.html).not.toContain("Bara för Columbus");
  });
  it("blocks delivery when any placeholder remains", () => {
    expect(() => renderNewsletterIssue({ ...partnerPackage, html: `${partnerPackage.html}{{okand}}` }, { partnerSlug: "columbus", unsubscribeUrl: "https://d365.se/unsubscribe" })).toThrow("Kvarvarande platshållare");
  });
  it("inserts each partner's own badges and lead text as raw HTML, everywhere the placeholders occur", () => {
    const pack = {
      ...partnerPackage,
      html: partnerPackage.html.replace("<h1>", "{{partner_badges}}<h1>").replace("{{partner_section}}", "{{lead_text}}{{partner_section}}{{partner_badges}}"),
      partner_badges: { columbus: '<div class="b">Premiumpartner &amp; Verifierad partner</div>' },
      lead_texts: { columbus: "<p>Köpare som söker en bred partner</p>" },
    };
    const own = renderNewsletterIssue(pack, { partnerSlug: "columbus", unsubscribeUrl: "https://d365.se/u" }).html;
    expect(own.split('<div class="b">Premiumpartner &amp; Verifierad partner</div>').length - 1).toBe(2);
    expect(own).toContain("<p>Köpare som söker en bred partner</p>");
    for (const partnerSlug of ["finns-inte", null]) {
      const other = renderNewsletterIssue(pack, { partnerSlug, unsubscribeUrl: "https://d365.se/u" }).html;
      expect(other).not.toContain("Premiumpartner");
      expect(other).not.toContain("Köpare som söker");
      expect(other).not.toMatch(/\{\{/);
    }
  });
  it("warns when a placeholder is used but its field is missing from the package", () => {
    const html = `${partnerPackage.html}{{partner_badges}}{{lead_text}}`;
    expect(missingPersonalizationFields({ html })).toHaveLength(2);
    expect(missingPersonalizationFields({ html, partner_badges: { columbus: "<div></div>" }, lead_texts: {} })).toEqual([expect.stringContaining("lead_texts")]);
    expect(missingPersonalizationFields({ html: partnerPackage.html })).toEqual([]);
  });
  it("names the recipient and the placeholder that would stop the send", () => {
    const recipients = [{ email: "a@columbus.se", partner_slug: "columbus", unsubscribe_token: "t1" }, { email: "b@annan.se", partner_slug: "annan", unsubscribe_token: "t2" }];
    expect(findPlaceholderProblem(partnerPackage, recipients)).toBeNull();
    const broken = { ...partnerPackage, html: `${partnerPackage.html}{{partner_badges}}`, partner_badges: { annan: "<div>{{okand}}</div>" } };
    expect(findPlaceholderProblem(broken, recipients)).toEqual({ email: "b@annan.se", placeholders: "{{okand}}" });
  });
  it("accepts badge and lead text maps only in partner packages", () => {
    const ok = validateNewsletterPackage({ ...partnerPackage, partner_badges: { columbus: "<div>x</div>" }, lead_texts: { columbus: "<p>y</p>" } });
    expect(ok).toMatchObject({ ok: true, value: { partner_badges: { columbus: "<div>x</div>" }, lead_texts: { columbus: "<p>y</p>" } } });
    expect(validateNewsletterPackage({ ...partnerPackage, lead_texts: ["fel"] })).toMatchObject({ ok: false });
    expect(validateNewsletterPackage({ ...partnerPackage, type: "kund", list: "kopare", partner_sections: {}, partner_names: {}, bc_partner: {}, partner_badges: { columbus: "<div>x</div>" } })).toMatchObject({ ok: false });
  });
  it("rejects FPAA packages and packages without an unsubscribe placeholder", () => {
    const fpaa = validateNewsletterPackage({ ...partnerPackage, type: "fpaa", site: "fpaa.se", list: "nyhetsbrev", partner_sections: {}, partner_names: {}, bc_partner: {} });
    expect(fpaa).toEqual({ ok: false, error: "Paketet ska laddas upp på fpaa.se" });
    expect(validateNewsletterPackage({ ...partnerPackage, html: "<p>Utan länk</p>" })).toMatchObject({ ok: false });
  });
});

describe("Anonym filterstatistik", () => {
  it("uses exact catalog dimensions and values for selected filters", () => {
    expect(catalogFilterEvents({ bransch: "Tillverkningsindustri", produkt: ["Business Central"], geografi: "Sverige", storlek: "50-99" })).toEqual([
      { dimension: "bransch", value: "Tillverkningsindustri", kind: "filter" },
      { dimension: "produkt", value: "Business Central", kind: "filter" },
      { dimension: "geografi", value: "Sverige", kind: "filter" },
      { dimension: "storlek", value: "50-99", kind: "filter" },
    ]);
  });
  it("maps known search terms but never returns raw free text", () => {
    expect(matchCatalogSearch("Tillverkning")).toEqual([{ dimension: "bransch", value: "Tillverkningsindustri", kind: "search" }]);
    expect(matchCatalogSearch("bc")).toEqual([{ dimension: "produkt", value: "Business Central", kind: "search" }]);
    expect(matchCatalogSearch("Columbus Stockholm")).toEqual([]);
  });
});

describe("Partnerbrevet i två steg", () => {
  const rows = [
    { id: "a", level: partnerLevel({ columbus: "premium" }, "columbus"), already_sent: false },
    { id: "b", level: partnerLevel({ bisqo: "prov" }, "bisqo"), already_sent: false },
    { id: "c", level: partnerLevel({ columbus: "premium" }, "okand-partner"), already_sent: false },
    { id: "d", level: partnerLevel({ columbus: "premium" }, null), already_sent: false },
  ];
  it("treats a partner without a level, or a recipient without a partner, as Grundprofil", () => {
    expect(rows.map((row) => row.level)).toEqual(["premium", "prov", "grund", "grund"]);
  });
  it("selects only the chosen levels, and several levels together", () => {
    expect(selectByLevels(rows, ["premium"]).send.map((row) => row.id)).toEqual(["a"]);
    expect(selectByLevels(rows, ["premium", "prov"]).send.map((row) => row.id)).toEqual(["a", "b"]);
    expect(selectByLevels(rows, ["all"]).send).toHaveLength(4);
  });
  it("skips a recipient who already has the issue, and reports how many", () => {
    const after = rows.map((row) => (row.id === "a" ? { ...row, already_sent: true } : row));
    const again = selectByLevels(after, ["premium"]);
    expect(again.send).toHaveLength(0);
    expect(again.skipped.map((row) => row.id)).toEqual(["a"]);
  });
  it("sends step 2 only to those who have not had the letter", () => {
    const after = rows.map((row) => (row.level === "premium" ? { ...row, already_sent: true } : row));
    const step2 = selectByLevels(after, ["unsent"]);
    expect(step2.send.map((row) => row.id)).toEqual(["b", "c", "d"]);
    expect(step2.skipped).toHaveLength(0);
  });
  it("accepts partner_levels only with the three known values and only in partner packages", () => {
    const ok = validateNewsletterPackage({ ...partnerPackage, partner_levels: { columbus: "premium", bisqo: "prov" } });
    expect(ok.ok && ok.value.partner_levels).toEqual({ columbus: "premium", bisqo: "prov" });
    expect(validateNewsletterPackage({ ...partnerPackage, partner_levels: { columbus: "guld" } }).ok).toBe(false);
    const missing = validateNewsletterPackage({ ...partnerPackage, partner_levels: undefined });
    expect(missing.ok && missing.value.partner_levels).toEqual({});
  });
  it("rejects unknown recipient choices", () => {
    expect(parseLevelChoices("premium,prov")).toEqual(["premium", "prov"]);
    expect(parseLevelChoices("premium,vip")).toBeNull();
    expect(parseLevelChoices("")).toBeNull();
  });
});

describe("paket som anger en partners tidigare adress", () => {
  it("lägger nivå och innehåll på partnerns nuvarande adress", () => {
    const parsed = validateNewsletterPackage({ ...partnerPackage, partner_levels: { "update-affarssystem-ab": "prov" }, partner_sections: { "update-affarssystem-ab": "<tr><td>Update</td></tr>" }, partner_names: { "update-affarssystem-ab": "Update Affärssystem AB" }, bc_partner: {} });
    expect(parsed.ok && parsed.value.partner_levels).toEqual({ "update-affarssystem": "prov" });
    expect(parsed.ok && parsed.value.partner_sections).toEqual({ "update-affarssystem": "<tr><td>Update</td></tr>" });
    expect(parsed.ok && partnerLevel(parsed.value.partner_levels, "update-affarssystem")).toBe("prov");
  });
});
