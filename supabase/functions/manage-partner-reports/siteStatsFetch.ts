/** Fetches the sister site's protected monthly partner export. Import-free so the rules are testable. */
export const BC_EXPORT_URL = 'https://businesscentral.se/api/public/partner-statistics?format=csv';
export const BC_EXPORT_SCHEMA = 'bc-partner-monthly-v1';
export const BC_EXPORT_TOKEN_NAME = 'BC_PARTNER_STATS_EXPORT_TOKEN';

type Fetch = (url: string, init: { headers: Record<string, string>; signal?: AbortSignal }) => Promise<Response>;

/** Returns the CSV text, or throws a Swedish message that never contains the key or the remote body. */
export async function fetchSiteStatsCsv(token: string | undefined, fetcher: Fetch = fetch): Promise<string> {
  if (!token || token.length < 16) throw new Error('Skyddsnyckeln för businesscentral.se saknas eller är kortare än 16 tecken. Spara samma nyckel på båda sajterna och försök igen.');
  let res: Response;
  try { res = await fetcher(BC_EXPORT_URL, { headers: { Authorization: `Bearer ${token}`, Accept: 'text/csv' }, signal: AbortSignal.timeout(25_000) }); }
  catch { throw new Error('businesscentral.se svarade inte. Försök igen om en stund.'); }
  if (res.status === 401) throw new Error('businesscentral.se godkände inte skyddsnyckeln. Kontrollera att samma nyckel är sparad på båda sajterna.');
  if (!res.ok) throw new Error('businesscentral.se kunde inte lämna statistiken just nu.');
  if (res.headers.get('X-Export-Schema') !== BC_EXPORT_SCHEMA) throw new Error('businesscentral.se svarade i ett okänt format, så inget lästes in.');
  const csv = await res.text();
  if (!csv.trim() || csv.length > 2_000_000) throw new Error('businesscentral.se lämnade ingen läsbar statistik.');
  return csv;
}
