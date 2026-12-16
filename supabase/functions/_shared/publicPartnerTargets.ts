/** Resolve only identities exposed by the site's two public partner views. */
export async function publicPartnerTargets(db: any, slugs: string[]): Promise<{ id: string; slug: string; name: string }[]> {
  const selected = [...new Set(slugs)].slice(0, 200);
  if (!selected.length) return [];
  const results = await Promise.all(['partners_public', 'partners_basic_public'].map(view =>
    db.from(view).select('id, slug, name').in('slug', selected)));
  for (const result of results) if (result.error) throw result.error;
  return results.flatMap(result => result.data ?? []);
}

/** Caller-selected IDs are discarded; unknown or hidden slugs never create exposure rows. */
export function bindPublicExposures<T extends { partner_slug: string; partner_id?: unknown }>(exposures: T[], targets: { id: string; slug: string }[]) {
  const ids = new Map(targets.map(target => [target.slug, target.id]));
  return exposures.filter(exposure => ids.has(exposure.partner_slug)).map(exposure => ({ ...exposure, partner_id: ids.get(exposure.partner_slug)! }));
}
