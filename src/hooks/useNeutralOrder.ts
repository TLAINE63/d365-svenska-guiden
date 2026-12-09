import { useEffect, useMemo, useState } from "react";
import { seededShuffle, getSessionSeed } from "@/hooks/usePartnerFilters";

let hydrated = false;

/**
 * Neutral ordning för partnerlistor: samma slumpade ordning under hela besöket,
 * oberoende av avtal och betalning. Serverns HTML och första klientrenderingen
 * behåller den inskickade ordningen, så förgenererade sidor hydreras utan fel.
 */
export function useNeutralOrder<T>(list: T[]): T[] {
  const [seed, setSeed] = useState<number | null>(() => (hydrated ? getSessionSeed() : null));
  useEffect(() => {
    hydrated = true;
    setSeed(getSessionSeed());
  }, []);
  return useMemo(() => (seed === null ? list : seededShuffle(list, seed)), [list, seed]);
}

export default useNeutralOrder;
