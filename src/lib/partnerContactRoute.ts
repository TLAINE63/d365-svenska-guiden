/**
 * Partner utan bekräftad mottagare för köparförfrågningar. En förfrågan dit kan inte levereras,
 * så ingen direktkontakt erbjuds; besökaren hänvisas till rådgivning via d365.se.
 * Ta bort sluggen när partnern har en registrerad och bekräftad kontaktadress.
 */
export const NO_CONFIRMED_CONTACT_ROUTE: readonly string[] = ["united-hours"];

export function hasContactRoute(slug: string | null | undefined, blocked: readonly string[] = NO_CONFIRMED_CONTACT_ROUTE): boolean {
  return !slug || !blocked.includes(slug);
}

/** Delar valda mottagare i dem som kan nås och dem som saknar bekräftad kontaktväg. */
export function splitRecipients<T extends { slug: string }>(list: T[], blocked: readonly string[] = NO_CONFIRMED_CONTACT_ROUTE): { reachable: T[]; unreachable: T[] } {
  return { reachable: list.filter((r) => hasContactRoute(r.slug, blocked)), unreachable: list.filter((r) => !hasContactRoute(r.slug, blocked)) };
}
