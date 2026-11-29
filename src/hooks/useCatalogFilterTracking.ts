import { useEffect, useMemo, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { isExcludedFromTracking } from "@/hooks/useVisitorTracking";
import { catalogFilterEvents, matchCatalogSearch, type CatalogFilterDimension } from "@/lib/catalogFilterTracking";

const COOKIE_CONSENT_KEY = "cookie-consent-accepted";

interface Options {
  pagePath: string;
  filters: Partial<Record<CatalogFilterDimension, string | string[] | null | undefined>>;
  search?: string;
  enabled?: boolean;
}

/** Anonymous catalog choices only. Raw names, search text, sessions and IP addresses are never sent. */
export function useCatalogFilterTracking({ pagePath, filters, search = "", enabled = true }: Options) {
  const serializedFilters = JSON.stringify(filters);
  const filterEvents = useMemo(() => catalogFilterEvents(JSON.parse(serializedFilters)), [serializedFilters]);
  const searchEvents = useMemo(() => matchCatalogSearch(search), [search]);
  const events = useMemo(() => [...filterEvents, ...searchEvents], [filterEvents, searchEvents]);
  const signature = JSON.stringify(events);
  const previous = useRef("");

  useEffect(() => {
    if (!enabled || typeof window === "undefined" || pagePath.startsWith("/admin") || isExcludedFromTracking()) return;
    if (localStorage.getItem(COOKIE_CONSENT_KEY) !== "true" || !events.length || signature === previous.current) return;
    previous.current = signature;
    const timer = window.setTimeout(() => {
      supabase.functions.invoke("track-catalog-filter", { body: { page_path: pagePath, events } }).catch(() => {});
    }, 900);
    return () => window.clearTimeout(timer);
  }, [enabled, pagePath, signature, events]);
}
