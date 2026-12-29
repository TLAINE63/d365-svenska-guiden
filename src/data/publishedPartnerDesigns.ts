import { useEffect, useSyncExternalStore } from "react";
import { supabase } from "@/integrations/supabase/client";
import { checkPartnerDesign, type PartnerDesign } from "@/lib/partnerDesign";
import snapshot from "@/data/partnerProfileDesigns.json";

/**
 * Designer som Thomas aktiverat i Redaktionen. Ögonblicksbilden (scripts/generate-partner-data.mjs) ger rätt
 * design i förrenderad HTML; den publika läsfunktionen håller öppna sidor aktuella mellan publiceringar.
 */
type Row = { partner_slug: string; theme: unknown };
const toMap = (rows: Row[]) => new Map(rows.flatMap((r) => {
  const { design, errors } = checkPartnerDesign(r.theme);
  return errors.length ? [] : [[r.partner_slug, design] as [string, PartnerDesign]];
}));

let designs = toMap(snapshot as Row[]);
const listeners = new Set<() => void>();
let loaded: Promise<void> | null = null;

export const publishedPartnerDesign = (slug: string) => designs.get(slug);

export function refreshPublishedPartnerDesigns(): Promise<void> {
  loaded = (async () => {
    try {
      const { data, error } = await supabase.rpc("public_partner_profile_designs");
      if (error || !Array.isArray(data)) return;
      designs = toMap(data as Row[]);
      listeners.forEach((l) => l());
    } catch { /* ögonblicksbilden gäller */ }
  })();
  return loaded;
}

const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

/** Ritar om komponenten när aktuella designer har hämtats. */
export function usePublishedPartnerDesigns() {
  useEffect(() => { if (!loaded) void refreshPublishedPartnerDesigns(); }, []);
  return useSyncExternalStore(subscribe, () => designs, () => designs);
}
