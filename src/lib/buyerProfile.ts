/**
 * Anonymt köparunderlag (ingen inloggning, inga personuppgifter).
 * buyer_id sparas i localStorage; profilen cachas lokalt och sparas via
 * serverfunktionen buyer-profile. Varje svar sparas direkt.
 */
import { useSyncExternalStore } from "react";
import { supabase } from "@/integrations/supabase/client";
import { updateBuyerContext } from "@/lib/buyerContext";
import { stampFields } from "@/lib/plan2027/store";
import { STANDARD_INDUSTRIES } from "@/data/standardIndustries";

export const SECTIONS = ["company", "current_erp", "scope", "fscm", "crm", "contact_center", "integrations", "project", "assessment"] as const;
export type SectionKey = (typeof SECTIONS)[number];
export type ProfileValue = string | number | boolean | string[];
export type BuyerProfile = Record<SectionKey, Record<string, ProfileValue>>;

const ID_KEY = "d365_buyer_id";
/** Hemlig ägarnyckel för serverkopian; lämnar aldrig webbläsaren utom till buyer-profile. */
const TOKEN_KEY = "d365_buyer_owner_token";
const CACHE_KEY = "d365_buyer_profile_v1";

export const emptyProfile = (): BuyerProfile =>
  Object.fromEntries(SECTIONS.map((s) => [s, {}])) as BuyerProfile;

const isBrowser = () => typeof window !== "undefined";

/** true när ett nytt id/nyckelpar skapats och serverkopian behöver hela den lokala profilen. */
let needsFullSync = false;

function getCredentials(): { buyer_id: string; owner_token: string } | null {
  if (!isBrowser()) return null;
  try {
    let id = localStorage.getItem(ID_KEY);
    let token = localStorage.getItem(TOKEN_KEY);
    if (!id || !token) {
      // Äldre id utan ägarnyckel ersätts, eftersom deras serverkopia inte kan ägas säkert.
      id = crypto.randomUUID();
      token = `${crypto.randomUUID()}${crypto.randomUUID()}`.replace(/-/g, "");
      localStorage.setItem(ID_KEY, id);
      localStorage.setItem(TOKEN_KEY, token);
      needsFullSync = true;
    }
    return { buyer_id: id, owner_token: token };
  } catch {
    return null;
  }
}

export function getBuyerId(): string | null {
  return getCredentials()?.buyer_id ?? null;
}

let state: BuyerProfile = emptyProfile();
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || !isBrowser()) return;
  loaded = true;
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      state = emptyProfile();
      for (const section of SECTIONS) {
        const values = parsed?.[section];
        if (values && typeof values === "object" && !Array.isArray(values)) state[section] = values;
      }
    }
  } catch {
    /* ignore */
  }
}

function emit() {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(state));
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}
const EMPTY = emptyProfile();
function getSnapshot() {
  load();
  return state;
}

export function useBuyerProfile(): BuyerProfile {
  return useSyncExternalStore(subscribe, getSnapshot, () => EMPTY);
}

export function getBuyerProfile(): BuyerProfile {
  load();
  return state;
}

/** Sparar en eller flera sektioner. null tar bort ett svar. */
export function saveProfile(patch: Partial<Record<SectionKey, Record<string, ProfileValue | null>>>): void {
  load();
  const next = { ...state };
  for (const [sec, vals] of Object.entries(patch) as [SectionKey, Record<string, ProfileValue | null>][]) {
    const merged = { ...next[sec] };
    for (const [k, v] of Object.entries(vals)) {
      if (v === null || (Array.isArray(v) && v.length === 0)) delete merged[k];
      else merged[k] = v;
    }
    next[sec] = merged;
  }
  state = next;
  emit();
  stampFields(Object.entries(patch).flatMap(([sec, vals]) => Object.keys(vals || {}).map((k) => `profile.${sec}.${k}`)));
  if (patch.company) {
    const industry = patch.company.industry;
    updateBuyerContext({
      industry: typeof industry === "string" ? STANDARD_INDUSTRIES.find((i) => i.slug === industry)?.name || industry : industry === null ? null : undefined,
      size: typeof patch.company.employees === "string" ? patch.company.employees : patch.company.employees === null ? null : undefined,
    });
  }
  const creds = getCredentials();
  if (!creds) return;
  // Nytt id/nyckelpar: skicka hela den lokala profilen så serverkopian blir komplett.
  const body = needsFullSync ? { ...state } : patch;
  needsFullSync = false;
  void supabase.functions.invoke("buyer-profile", { body: { action: "save", ...creds, patch: body } }).catch(() => {});
}

export function setAnswer(section: SectionKey, key: string, value: ProfileValue | null) {
  saveProfile({ [section]: { [key]: value } });
}

/** Fyller bara i svar som saknas. Används av verktyg, så att de aldrig ersätter ett svar besökaren redan sparat. */
export function fillProfile(patch: Partial<Record<SectionKey, Record<string, ProfileValue>>>): void {
  load();
  const missing: Partial<Record<SectionKey, Record<string, ProfileValue>>> = {};
  for (const [sec, vals] of Object.entries(patch) as [SectionKey, Record<string, ProfileValue>][]) {
    const add = Object.fromEntries(Object.entries(vals).filter(([k]) => state[sec]?.[k] === undefined));
    if (Object.keys(add).length) missing[sec] = add;
  }
  if (Object.keys(missing).length) saveProfile(missing);
}

export function clearProfile() {
  load();
  stampFields(SECTIONS.flatMap((sec) => Object.keys(state[sec] || {}).map((k) => `profile.${sec}.${k}`)));
  const creds = getCredentials();
  state = emptyProfile();
  emit();
  needsFullSync = false;
  if (creds) void supabase.functions.invoke("buyer-profile", { body: { action: "clear", ...creds } }).catch(() => {});
}

export function hasAnyAnswer(p: BuyerProfile): boolean {
  return SECTIONS.some((s) => Object.keys(p[s] || {}).length > 0);
}

/**
 * Områden som ett test eller en bedömning föreslagit. Ett förslag är inte besökarens svar: det sparas bland bedömningarna
 * och aldrig som svar på frågan om vilka områden som ska utvärderas, även när den frågan är obesvarad.
 */
export function suggestScopeApps(apps: string[]) {
  const cur = (getBuyerProfile().assessment.suggested_apps as string[]) || [];
  const next = Array.from(new Set([...cur, ...apps]));
  if (next.length !== cur.length) setAnswer("assessment", "suggested_apps", next);
}
/** Områden för visning och förifyllnad: besökarens egna val tillsammans med testens förslag. Används aldrig för att spara. */
export const viewApps = (p: BuyerProfile): string[] => Array.from(new Set([...((p.scope?.apps as string[]) || []), ...((p.assessment?.suggested_apps as string[]) || [])]));

/** Lägger till områden som besökaren själv har angett, utan att ta bort befintliga. */
export function addScopeApps(apps: string[]) {
  const cur = (getBuyerProfile().scope.apps as string[]) || [];
  const next = Array.from(new Set([...cur, ...apps]));
  if (next.length !== cur.length) setAnswer("scope", "apps", next);
}
