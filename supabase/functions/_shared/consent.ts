// Samtyckesmätning: tillåtna värden och månadssummering till samtycke.csv.
// Bara antal per dag, sajt och textversion. Aldrig IP, cookie-id eller användaragent.
export const CONSENT_SITES = ["d365.se"] as const;
export const CONSENT_VERSIONS = ["samtycke-2026-12"] as const;
export const CONSENT_EVENTS = ["shown", "accepted", "declined", "custom_on", "custom_off"] as const;
export const CONSENT_CSV_COLUMNS = ["month", "site", "consent_version", "banner_shown", "marketing_accepted", "declined", "no_choice"];

export interface ConsentDailyRow {
  day: string;
  site: string;
  consent_version: string;
  shown: number;
  accepted: number;
  declined: number;
  custom: number;
  custom_marketing: number;
}

export function validConsentEvent(body: unknown): { site: string; event: string; consent_version: string } | null {
  if (!body || typeof body !== "object") return null;
  const { site, event, consent_version } = body as Record<string, unknown>;
  if (!(CONSENT_SITES as readonly unknown[]).includes(site)) return null;
  if (!(CONSENT_EVENTS as readonly unknown[]).includes(event)) return null;
  if (!(CONSENT_VERSIONS as readonly unknown[]).includes(consent_version)) return null;
  return { site: site as string, event: event as string, consent_version: consent_version as string };
}

/** En rad per sajt, textversion och månad. no_choice blir aldrig negativt. */
export function consentMonthlyRows(rows: ConsentDailyRow[]): Record<string, string>[] {
  const sums = new Map<string, { month: string; site: string; version: string; shown: number; accepted: number; declined: number; custom: number; customMarketing: number }>();
  for (const r of rows) {
    const month = String(r.day).slice(0, 7);
    const key = `${month}|${r.site}|${r.consent_version}`;
    const s = sums.get(key) || { month, site: r.site, version: r.consent_version, shown: 0, accepted: 0, declined: 0, custom: 0, customMarketing: 0 };
    s.shown += r.shown || 0;
    s.accepted += r.accepted || 0;
    s.declined += r.declined || 0;
    s.custom += r.custom || 0;
    s.customMarketing += r.custom_marketing || 0;
    sums.set(key, s);
  }
  return [...sums.values()]
    .sort((a, b) => a.month.localeCompare(b.month) || a.site.localeCompare(b.site) || a.version.localeCompare(b.version))
    .map((s) => ({
      month: s.month,
      site: s.site,
      consent_version: s.version,
      banner_shown: String(s.shown),
      marketing_accepted: String(s.accepted + s.customMarketing),
      declined: String(s.declined + (s.custom - s.customMarketing)),
      no_choice: String(Math.max(0, s.shown - s.accepted - s.declined - s.custom)),
    }));
}
