import { useEffect, useState } from "react";
import { stampFields } from "@/lib/plan2027/store";

/**
 * Besökarens egna, uttryckliga val, sparade lokalt. Skrivs bara när besökaren själv anger eller bekräftar en uppgift
 * (Min plan, Behovsguiden, frågebatteriet). En sidvisning, en länk eller ett filter får aldrig skriva hit:
 * sådant hör hemma i besökets tillfälliga sammanhang (setVisitContext), som inte sparas mellan besök.
 */
export interface BuyerContext {
  industry?: string | null;
  product?: string | null;
  size?: string | null;
}

const KEY = "buyer_context";
const PERSIST_KEY = "d365_buyer_context_v1";
const EVENT = "buyer-context-change";
let memoryContext: BuyerContext = {};

export function getBuyerContext(): BuyerContext {
  try {
    if (typeof window === "undefined") return {};
    const raw = localStorage.getItem(PERSIST_KEY) || sessionStorage.getItem(KEY);
    if (!raw) return memoryContext;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return {};
    return Object.fromEntries(["industry", "product", "size"].filter((k) => typeof parsed[k] === "string").map((k) => [k, parsed[k]]));
  } catch {
    return memoryContext;
  }
}

export function updateBuyerContext(patch: BuyerContext): void {
  try {
    if (typeof window === "undefined") return;
    const current = getBuyerContext();
    const next: BuyerContext = { ...current };
    for (const [k, v] of Object.entries(patch) as [keyof BuyerContext, string | null | undefined][]) {
      if (v === undefined) continue;
      if (v === null || v === "" || v === "Vet inte ännu") delete next[k];
      else next[k] = v;
    }
    if (JSON.stringify(next) === JSON.stringify(current)) return;
    stampFields((Object.keys(patch) as (keyof BuyerContext)[]).filter((k) => patch[k] !== undefined && (next[k] ?? null) !== (current[k] ?? null)).map((k) => `ctx.${k}`));
    memoryContext = next;
    try { sessionStorage.setItem(KEY, JSON.stringify(next)); } catch { /* memory fallback */ }
    try { localStorage.setItem(PERSIST_KEY, JSON.stringify(next)); } catch { /* memory fallback */ }
    window.dispatchEvent(new Event(EVENT));
  } catch {
    /* ignore */
  }
}

/** Fyller bara i uppgifter som saknas. Används av verktyg, så att ett verktygssvar aldrig ersätter något besökaren redan sparat. */
export function fillBuyerContext(patch: BuyerContext): void {
  const current = getBuyerContext();
  const missing = Object.fromEntries(Object.entries(patch).filter(([k, v]) => v && !current[k as keyof BuyerContext])) as BuyerContext;
  if (Object.keys(missing).length) updateBuyerContext(missing);
}

const VISIT_KEY = "d365_visit_context";
/** Besökets tillfälliga sammanhang (t.ex. produkt i en inkommande länk). Finns bara under besöket och ändrar inget sparat. */
export function setVisitContext(patch: BuyerContext): void {
  try {
    const next = { ...getVisitContext(), ...Object.fromEntries(Object.entries(patch).filter(([, v]) => typeof v === "string" && v)) };
    sessionStorage.setItem(VISIT_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(EVENT));
  } catch { /* ignore */ }
}
export function getVisitContext(): BuyerContext {
  try {
    const v = JSON.parse(sessionStorage.getItem(VISIT_KEY) || "{}");
    return Object.fromEntries(["industry", "product", "size"].filter((k) => typeof v?.[k] === "string").map((k) => [k, v[k]]));
  } catch { return {}; }
}
/** Sammanhang för presentation: det sparade gäller, besökets tillfälliga sammanhang fyller bara luckor. */
export function useViewContext(): BuyerContext {
  const saved = useBuyerContext();
  const [visit, setVisit] = useState<BuyerContext>({});
  useEffect(() => {
    const sync = () => setVisit(getVisitContext());
    sync();
    window.addEventListener(EVENT, sync);
    return () => window.removeEventListener(EVENT, sync);
  }, []);
  return { ...visit, ...saved };
}

export function clearBuyerContext(): void {
  stampFields(Object.keys(getBuyerContext()).map((k) => `ctx.${k}`));
  memoryContext = {};
  try {
    sessionStorage.removeItem(KEY);
    sessionStorage.removeItem(VISIT_KEY);
    localStorage.removeItem(PERSIST_KEY);
  } catch {
    /* ignore */
  }
  if (typeof window !== "undefined") window.dispatchEvent(new Event(EVENT));
}

export function useBuyerContext(): BuyerContext {
  const [ctx, setCtx] = useState<BuyerContext>({});
  useEffect(() => {
    const sync = () => setCtx(getBuyerContext());
    sync();
    window.addEventListener(EVENT, sync);
    return () => window.removeEventListener(EVENT, sync);
  }, []);
  return ctx;
}

export const hasBuyerContext = (c: BuyerContext) => Boolean(c.industry || c.product || c.size);

/** Kort produktnamn för rubriker. */
export function shortProductName(product?: string | null): string | null {
  if (!product) return null;
  if (["Finance & SCM", "Finance & Supply Chain", "Finance & Supply Chain Management (F&O)"].includes(product)) return "F&SCM";
  if (product === "Customer Insights (Marketing)") return "Customer Insights";
  return product;
}

export function productKeyFor(product?: string | null): "bc" | "fsc" | "sales" | "service" | null {
  if (!product) return null;
  if (product === "Business Central") return "bc";
  if (["Finance & SCM", "Finance & Supply Chain", "Finance & Supply Chain Management (F&O)", "Commerce", "Human Resources"].includes(product)) return "fsc";
  if (["Sales", "Customer Insights (Marketing)"].includes(product)) return "sales";
  if (["Customer Service", "Field Service", "Contact Center", "Project Operations"].includes(product)) return "service";
  return null;
}

export function sizeLabel(size?: string | null): string | null {
  if (!size) return null;
  const map: Record<string, string> = {
    "1-49": "1–49 anställda",
    "50-99": "50–99 anställda",
    "100-249": "100–249 anställda",
    "250-999": "250–999 anställda",
    "1.000-4.999": "1\u00A0000–4\u00A0999 anställda",
    ">5.000": "över 5\u00A0000 anställda",
  };
  return map[size] || size;
}

type FilterMap = Record<string, { industries?: string[]; companySize?: string[] } | undefined>;
interface CountablePartner {
  industries?: string[];
  product_filters?: unknown;
}

/** Antal partners som matchar val. Storlek används bara om det ger träffar. */
export function countMatchingPartners(partners: CountablePartner[], c: BuyerContext): number {
  const key = productKeyFor(c.product);
  const base = partners.filter((p) => {
    const filters = (p.product_filters || {}) as FilterMap;
    if (key) {
      const f = filters[key];
      if (!f) return false;
      if (c.industry && !f.industries?.includes(c.industry)) return false;
      return true;
    }
    if (Object.keys(filters).length === 0) return false;
    if (c.industry) {
      return (p.industries || []).includes(c.industry) ||
        Object.values(filters).some((f) => c.industry ? f?.industries?.includes(c.industry) : false);
    }
    return true;
  });
  if (!c.size || !key) return base.length;
  const size = c.size;
  const sized = base.filter((p) => (p.product_filters as FilterMap | undefined)?.[key]?.companySize?.includes(size));
  return sized.length > 0 ? sized.length : base.length;
}

/** "Se F&SCM-partners för ett företag inom Tillverkning i er storlek" */
export function contextualPartnerPhrase(c: BuyerContext): string {
  const prod = shortProductName(c.product);
  let s = prod ? `Se ${prod}-partners` : "Se partners";
  if (c.industry) s += ` för ett företag inom ${c.industry.toLowerCase()}`;
  if (c.size) s += c.industry ? " i er storlek" : " för ett företag i er storlek";
  return s;
}
