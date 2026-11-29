export const NEWSLETTER_PACKAGE_FORMAT = "d365-newsletter/1";
export const TEST_UNSUBSCRIBE_URL = "https://d365.se/nyhetsbrev/avregistrera/?test=1";

export type NewsletterIssueType = "kund" | "partner" | "fpaa";
export type NewsletterIssueList = "kopare" | "partner" | "nyhetsbrev";
export type NewsletterIssueStatus = "inlast" | "testad" | "skickas" | "skickad";

export interface NewsletterPackage {
  format: typeof NEWSLETTER_PACKAGE_FORMAT;
  type: NewsletterIssueType;
  site: "d365.se" | "fpaa.se";
  list: NewsletterIssueList;
  issue: string;
  period: string;
  subject: string;
  preheader: string;
  generatedAt: string;
  html: string;
  partner_sections: Record<string, string>;
  bc_partner: Record<string, boolean>;
  partner_names: Record<string, string>;
}

export interface NewsletterIssueRow {
  id: string;
  type: NewsletterIssueType;
  list: NewsletterIssueList;
  issue: string;
  period: string | null;
  subject: string;
  preheader: string;
  html: string;
  partner_sections: Record<string, string>;
  bc_partner: Record<string, boolean>;
  partner_names: Record<string, string>;
  generated_at: string | null;
  status: NewsletterIssueStatus;
  uploaded_at: string;
  test_sent_at: string | null;
  sent_at: string | null;
  recipients: number;
  sent_count: number;
  failed_count: number;
}

type ValidationResult = { ok: true; value: NewsletterPackage } | { ok: false; error: string };
const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;
const PLACEHOLDER = /\{\{[^{}]+\}\}/g;

function objectRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null;
}
function stringMap(value: unknown, maxValueLength: number): Record<string, string> | null {
  if (value === undefined) return {};
  const record = objectRecord(value);
  if (!record || Object.keys(record).length > 500) return null;
  const result: Record<string, string> = {};
  for (const [key, item] of Object.entries(record)) {
    if (!/^[a-z0-9][a-z0-9-]{0,149}$/.test(key) || typeof item !== "string" || item.length > maxValueLength) return null;
    result[key] = item;
  }
  return result;
}
function booleanMap(value: unknown): Record<string, boolean> | null {
  if (value === undefined) return {};
  const record = objectRecord(value);
  if (!record || Object.keys(record).length > 500) return null;
  const result: Record<string, boolean> = {};
  for (const [key, item] of Object.entries(record)) {
    if (!/^[a-z0-9][a-z0-9-]{0,149}$/.test(key) || typeof item !== "boolean") return null;
    result[key] = item;
  }
  return result;
}
function text(value: unknown, max: number, required = true): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if ((required && !trimmed) || value.length > max) return null;
  return required ? trimmed : value;
}

export function validateNewsletterPackage(input: unknown, expectedSite: "d365.se" | "fpaa.se" = "d365.se"): ValidationResult {
  const raw = objectRecord(input);
  if (!raw) return { ok: false, error: "Paketet måste vara ett JSON-objekt." };
  if (raw.format !== NEWSLETTER_PACKAGE_FORMAT) return { ok: false, error: "Ogiltigt paketformat. Förväntat format är d365-newsletter/1." };
  if (raw.site !== "d365.se" && raw.site !== "fpaa.se") return { ok: false, error: "Paketet saknar en giltig sajt." };
  if (raw.site !== expectedSite) return { ok: false, error: `Paketet ska laddas upp på ${raw.site}` };
  const type = raw.type;
  if (type !== "kund" && type !== "partner" && type !== "fpaa") return { ok: false, error: "Paketet har en ogiltig brevtyp." };
  if ((expectedSite === "d365.se" && type === "fpaa") || (expectedSite === "fpaa.se" && type !== "fpaa")) {
    return { ok: false, error: expectedSite === "d365.se" ? "Paketet ska laddas upp på fpaa.se" : "Paketet ska laddas upp på d365.se" };
  }
  const expectedList = type === "kund" ? "kopare" : type === "partner" ? "partner" : "nyhetsbrev";
  if (raw.list !== expectedList) return { ok: false, error: `Brevtypen ${type} måste använda listan ${expectedList}.` };
  if (typeof raw.issue !== "string" || !MONTH.test(raw.issue)) return { ok: false, error: "Numret måste anges som ÅÅÅÅ-MM." };
  if (typeof raw.period !== "string" || !MONTH.test(raw.period)) return { ok: false, error: "Perioden måste anges som ÅÅÅÅ-MM." };
  const subject = text(raw.subject, 300);
  const preheader = text(raw.preheader, 500, false);
  const html = text(raw.html, 1_000_000);
  if (!subject || preheader === null || !html) return { ok: false, error: "Ämnesrad, förhandstext och HTML måste ha giltiga värden." };
  if (!html.includes("{{unsubscribe_url}}")) return { ok: false, error: "HTML-koden måste innehålla {{unsubscribe_url}}." };
  if (typeof raw.generatedAt !== "string" || !Number.isFinite(Date.parse(raw.generatedAt))) return { ok: false, error: "Paketet saknar en giltig skapad tidpunkt." };
  const partnerSections = stringMap(raw.partner_sections, 150_000);
  const partnerNames = stringMap(raw.partner_names, 200);
  const bcPartner = booleanMap(raw.bc_partner);
  if (!partnerSections || !partnerNames || !bcPartner) return { ok: false, error: "Partnersektioner, BC-markeringar eller partnernamn har ett ogiltigt format." };
  if (type !== "partner" && (Object.keys(partnerSections).length || Object.keys(partnerNames).length || Object.keys(bcPartner).length)) {
    return { ok: false, error: "Partnerfält får bara finnas i partnerpaket." };
  }
  return { ok: true, value: {
    format: NEWSLETTER_PACKAGE_FORMAT, type, site: raw.site, list: expectedList, issue: raw.issue,
    period: raw.period, subject, preheader, generatedAt: raw.generatedAt, html,
    partner_sections: partnerSections, bc_partner: bcPartner, partner_names: partnerNames,
  } };
}

export function escapeNewsletterText(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character] ?? character);
}
function replaceAll(html: string, marker: string, value: string): string {
  return html.split(marker).join(value);
}

export function renderNewsletterIssue(
  issue: Pick<NewsletterPackage, "type" | "subject" | "html" | "partner_sections" | "bc_partner" | "partner_names">,
  context: { unsubscribeUrl: string; firstName?: string | null; partnerSlug?: string | null },
): { subject: string; html: string } {
  const slug = context.partnerSlug || "";
  const partnerName = issue.partner_names[slug]?.trim() || "";
  const section = slug ? issue.partner_sections[slug] || "" : "";
  const greeting = context.firstName?.trim() ? `Hej ${context.firstName.trim()},` : "Hej,";
  const title = partnerName ? `Er månad på d365.se, ${partnerName}` : "Er månad på d365.se";
  const bc = issue.type === "partner" && !!slug && issue.bc_partner[slug] === true;
  let html = issue.html.replace(/\{\{#bc\}\}([\s\S]*?)\{\{\/bc\}\}/g, bc ? "$1" : "");
  html = replaceAll(html, "{{partner_section}}", section);
  html = replaceAll(html, "{{greeting}}", escapeNewsletterText(greeting));
  html = replaceAll(html, "{{partner_title}}", escapeNewsletterText(title));
  html = replaceAll(html, "{{partner_name}}", escapeNewsletterText(partnerName || "er"));
  html = replaceAll(html, "{{unsubscribe_url}}", escapeNewsletterText(context.unsubscribeUrl));
  let subject = replaceAll(issue.subject, "{{partner_name}}", partnerName || "er");
  subject = replaceAll(subject, "{{partner_title}}", title);
  subject = replaceAll(subject, "{{greeting}}", greeting);
  const remaining = [...`${subject}\n${html}`.matchAll(PLACEHOLDER)].map((match) => match[0]);
  if (remaining.length) throw new Error(`Kvarvarande platshållare: ${[...new Set(remaining)].join(", ")}`);
  return { subject, html };
}

export function subscriberUnsubscribeUrl(token: string): string {
  return `https://d365.se/nyhetsbrev/avregistrera/?t=${encodeURIComponent(token)}`;
}
