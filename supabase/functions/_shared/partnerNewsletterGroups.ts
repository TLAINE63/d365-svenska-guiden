import { renderNewsletterIssue, type RenderableIssue } from "./newsletterIssue.ts";

export const PARTNER_UNSUBSCRIBE_URL = "https://d365.se/nyhetsbrev/avregistrera/?list=partner";
export interface PartnerMailRecipient { id: string; email: string; partner_slug: string | null }

/** Only an explicit partner link can put two people on the same To line. */
export function partnerMailGroups<T extends PartnerMailRecipient>(rows: T[]) {
  const groups = new Map<string, { key: string; partner_slug: string | null; recipients: T[] }>();
  for (const row of rows) {
    const key = row.partner_slug ? `partner:${row.partner_slug}` : `subscriber:${row.id}`;
    const group = groups.get(key) || { key, partner_slug: row.partner_slug, recipients: [] };
    group.recipients.push(row);
    groups.set(key, group);
  }
  return [...groups.values()];
}

export function partnerMailContent(issue: RenderableIssue, group: { partner_slug: string | null; recipients: PartnerMailRecipient[] }) {
  const rendered = renderNewsletterIssue(issue, { partnerSlug: group.partner_slug, firstName: null, unsubscribeUrl: PARTNER_UNSUBSCRIBE_URL });
  return { ...rendered, to: [...new Set(group.recipients.map((row) => row.email.trim().toLowerCase()))] };
}

export interface ActivePartnerRecipient extends PartnerMailRecipient { status: string; contact_optout: boolean }
type Group<T extends PartnerMailRecipient> = ReturnType<typeof partnerMailGroups<T>>[number];

/** Claims each company once, rechecks consent, then calls the provider once. */
export async function deliverPartnerGroups<T extends ActivePartnerRecipient>(issue: RenderableIssue, rows: T[], actions: {
  claim(group: Group<T>): Promise<boolean>;
  current(group: Group<T>): Promise<T[]>;
  send(message: ReturnType<typeof partnerMailContent>, group: Group<T>): Promise<string | null>;
  finish(group: Group<T>, recipients: T[], messageId: string | null, error: unknown): Promise<void>;
}) {
  for (const group of partnerMailGroups(rows)) {
    if (!(await actions.claim(group))) continue;
    let current: T[] = [];
    let messageId: string | null = null;
    let error: unknown = null;
    try {
      const ids = new Set(group.recipients.map((row) => row.id));
      current = (await actions.current(group)).filter((row) => ids.has(row.id) && row.partner_slug === group.partner_slug && row.status === "aktiv" && !row.contact_optout);
      if (!current.length) throw new Error("Inga aktiva mottagare återstår hos partnern.");
      messageId = await actions.send(partnerMailContent(issue, { ...group, recipients: current }), group);
    } catch (caught) { error = caught; }
    await actions.finish(group, current, messageId, error);
  }
}