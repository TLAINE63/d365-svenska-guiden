/**
 * Sammanslagning av Min plan mellan webbläsaren och kontot. Ren logik, testas utan nätverk.
 * Regler (Etapp 3, kontosynkning):
 *  - oberoende poster från två enheter behålls båda, samma post sparas en gång
 *  - det som tagits bort kommer inte tillbaka, och en rensning av hela planen gäller på alla enheter
 *  - ändras samma uppgift på två enheter gäller den senaste, och det andra värdet visas som en avvikelse
 *  - en äldre version av sajten kan bara skriva de äldre nycklarna; den nya planen ligger i en egen kolumn
 *    som äldre versioner aldrig rör, och äldre uppgifter förs in en gång som neutrala sparade alternativ
 */
import { type Conflict, type PlanState, mergeFields, mergePlans, migrateLegacy } from "./model";

export const PROFILE_KEY = "d365_buyer_profile_v1";
export const CONTEXT_KEY = "d365_buyer_context_v1";
export const PLAN_V1_KEY = "d365_plan_v1";
export const SHORTLIST_KEY = "d365-shortlist";
/** Nycklar utan egna tider (kalkylutkast, guidens överlämning): kontots värde gäller, utom efter en rensning. */
export const PLAIN_KEYS = ["d365-kalkylator-utkast-v1", "d365_systemval_context_v1"] as const;

/**
 * Vems webbläsarens kopia av planen är. owner = kontot kopian senast speglades till (null = anonym plan), user = den som är inloggad nu.
 *  - adopt: en anonym plan följer med in i kontot som besökaren själv loggar in på
 *  - wipe: kopian tillhör ett annat konto, eller kontot har lämnats; den tas bort ur webbläsaren och ligger kvar på sitt konto
 *  - keep: inget att göra
 */
export function localOwnerAction(owner: string | null, user: string | null): "adopt" | "wipe" | "keep" {
  if (owner) return owner === user ? "keep" : "wipe";
  return user ? "adopt" : "keep";
}

export interface AccountSide { keys: Record<string, string | undefined>; plan: PlanState }
export interface AccountMerge { keys: Record<string, string | null>; plan: PlanState }

const obj = (raw: string | undefined): Record<string, any> => { try { const v = JSON.parse(raw || "{}"); return v && typeof v === "object" && !Array.isArray(v) ? v : {}; } catch { return {}; } };
const list = (raw: string | undefined): any[] => { try { const v = JSON.parse(raw || "[]"); return Array.isArray(v) ? v : []; } catch { return []; } };
const out = (v: Record<string, unknown>) => (Object.keys(v).length ? JSON.stringify(v) : null);
const newer = (a?: string, b?: string) => (a || "") > (b || "");
const FIELD_LABEL: Record<string, string> = { "ctx.industry": "Bransch", "ctx.size": "Företagsstorlek", "ctx.product": "Produkt i fokus", "plan.area": "Område som utreds", "profile.company.industry": "Bransch", "profile.company.employees": "Antal anställda", "profile.current_erp.erp": "Nuvarande affärssystem", "profile.current_erp.crm": "Nuvarande CRM" };

export function mergeAccountState(local: AccountSide, server: AccountSide, now: string, since?: string): AccountMerge {
  let plan = mergePlans(local.plan, server.plan, since);
  const clearedAt = plan.clearedAt;
  const ls = local.plan.stamps, ss = server.plan.stamps;
  const conflicts: Conflict[] = [];
  const fields = (l: Record<string, unknown>, s: Record<string, unknown>, prefix: string) => {
    const r = mergeFields(l, s, prefix, ls, ss, clearedAt, (k) => FIELD_LABEL[prefix + k] ?? "Sparad uppgift", since);
    conflicts.push(...r.conflicts);
    return r.merged;
  };

  // Sammanhanget först: dess värden är läsbara namn, så avvikelsen visas med namn i stället för intern nyckel.
  const context = fields(obj(local.keys[CONTEXT_KEY]), obj(server.keys[CONTEXT_KEY]), "ctx.");
  const lp = obj(local.keys[PROFILE_KEY]), sp = obj(server.keys[PROFILE_KEY]);
  const profile: Record<string, unknown> = {};
  for (const sec of new Set([...Object.keys(lp), ...Object.keys(sp)])) {
    const merged = fields(obj(JSON.stringify(lp[sec] ?? {})), obj(JSON.stringify(sp[sec] ?? {})), `profile.${sec}.`);
    if (Object.keys(merged).length) profile[sec] = merged;
  }
  const lv1 = obj(local.keys[PLAN_V1_KEY]), sv1 = obj(server.keys[PLAN_V1_KEY]);
  const planV1 = fields(lv1, sv1, "plan.");

  // Äldre kortlista och kalkyler från en enhet med tidigare version förs in en gång som neutrala alternativ.
  plan = migrateLegacy(plan, {
    shortlist: [...list(server.keys[SHORTLIST_KEY]), ...list(local.keys[SHORTLIST_KEY])],
    calculations: [...(Array.isArray(sv1.calculations) ? sv1.calculations : []), ...(Array.isArray(lv1.calculations) ? lv1.calculations : [])],
  }, now);

  // Bransch och storlek finns i både profil och sammanhang: bara en avvikelse per uppgift, och bara för det besökaren ser.
  const shown = new Map<string, Conflict>();
  for (const c of conflicts) {
    if (!FIELD_LABEL[c.field] || plan.tombstones[`c:${c.id}`]) continue;
    if (![...shown.values()].some((x) => x.label === c.label)) shown.set(c.id, c);
  }
  plan = { ...plan, conflicts: [...new Map([...plan.conflicts, ...shown.values()].map((c) => [c.id, c])).values()].slice(-20) };

  const keys: Record<string, string | null> = { [PROFILE_KEY]: out(profile), [CONTEXT_KEY]: out(context), [PLAN_V1_KEY]: out(planV1) };
  const localReset = newer(local.plan.clearedAt, server.plan.clearedAt), remoteReset = newer(server.plan.clearedAt, local.plan.clearedAt);
  for (const k of PLAIN_KEYS) {
    const s = localReset ? undefined : server.keys[k], l = remoteReset ? undefined : local.keys[k];
    keys[k] = s ?? l ?? null;
  }
  return { keys, plan };
}
