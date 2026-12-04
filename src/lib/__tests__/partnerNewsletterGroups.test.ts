import { describe, expect, it } from "vitest";
import { deliverPartnerGroups, partnerMailContent, partnerMailGroups } from "../../../supabase/functions/_shared/partnerNewsletterGroups";
import type { RenderableIssue } from "../../../supabase/functions/_shared/newsletterIssue";

const issue: RenderableIssue = { type: "partner", subject: "Månadsbrev {{partner_name}}", html: "<p>{{greeting}}</p>{{partner_section}}<a href='{{unsubscribe_url}}'>Avregistrera</a>", partner_names: { alpha: "Alpha", beta: "Beta" }, partner_sections: { alpha: "Alpha statistik", beta: "Beta statistik" }, bc_partner: {} };
const row = (id: string, partner_slug: string | null, email = `${id}@example.se`) => ({ id, email, partner_slug, status: "aktiv", contact_optout: false });

describe("one partner letter per company", () => {
  it("places three people at one partner on a single To line", () => {
    const groups = partnerMailGroups([row("a", "alpha"), row("b", "alpha"), row("c", "alpha")]);
    expect(groups).toHaveLength(1);
    expect(partnerMailContent(issue, groups[0]).to).toEqual(["a@example.se", "b@example.se", "c@example.se"]);
  });
  it("never combines different partners or recipients without an explicit partner", () => {
    expect(partnerMailGroups([row("a", "alpha"), row("b", "beta"), row("c", null), row("d", null)]).map((group) => group.recipients.map((r) => r.id))).toEqual([["a"], ["b"], ["c"], ["d"]]);
  });
  it("deduplicates addresses on each To line", () => {
    expect(partnerMailContent(issue, { partner_slug: "alpha", recipients: [row("a", "alpha", "NAME@example.se"), row("b", "alpha", "name@example.se")] }).to).toEqual(["name@example.se"]);
  });
  it("renders only the company's own evidence without sharing personal unsubscribe tokens", () => {
    const content = partnerMailContent(issue, { partner_slug: "alpha", recipients: [row("a", "alpha")] });
    expect(content.html).toContain("Alpha statistik");
    expect(content.html).not.toContain("Beta statistik");
    expect(content.html).not.toContain("?t=");
    expect(content.html).toContain("list=partner");
  });
  it("calls the mail provider once per partner and does not resend a claimed company", async () => {
    const claimed = new Set<string>();
    const sent: string[][] = [];
    const rows = [row("a", "alpha"), row("b", "alpha"), row("c", "beta")];
    const actions = {
      async claim(group: { key: string }) { if (claimed.has(group.key)) return false; claimed.add(group.key); return true; },
      async current(group: { recipients: typeof rows }) { return group.recipients; },
      async send(message: { to: string[] }) { sent.push(message.to); return "message-id"; },
      async finish() {},
    };
    await deliverPartnerGroups(issue, rows, actions);
    await deliverPartnerGroups(issue, [...rows, row("d", "alpha")], actions);
    expect(sent).toEqual([["a@example.se", "b@example.se"], ["c@example.se"]]);
  });
  it("rechecks opt-out and partner membership before contacting the provider", async () => {
    const sent: string[][] = [];
    const rows = [row("a", "alpha"), row("b", "alpha"), row("c", "alpha"), row("d", "alpha")];
    await deliverPartnerGroups(issue, rows, {
      async claim() { return true; },
      async current() { return [rows[0], { ...rows[1], status: "avregistrerad" }, { ...rows[2], contact_optout: true }, { ...rows[3], partner_slug: "beta" }]; },
      async send(message) { sent.push(message.to); return "message-id"; },
      async finish() {},
    });
    expect(sent).toEqual([["a@example.se"]]);
  });
  it("sends nothing when all recipients opted out", async () => {
    let sends = 0;
    let failed = false;
    await deliverPartnerGroups(issue, [row("a", "alpha")], {
      async claim() { return true; },
      async current() { return [{ ...row("a", "alpha"), status: "avregistrerad" }]; },
      async send() { sends++; return null; },
      async finish(_group, _rows, _id, error) { failed = !!error; },
    });
    expect(sends).toBe(0);
    expect(failed).toBe(true);
  });
});