// Frivilligt köparkonto: speglar Min plan till buyer_saved_state så att den finns kvar på andra enheter.
// Utan inloggning förblir allt lokalt som tidigare.
// Den nya planen (plan2027) ligger i kolumnen plan_v2. Äldre versioner av sajten skriver bara kolumnen data
// och kan därför aldrig skriva över den nya planen. Sammanslagningen sker i plan2027/accountMerge.
import { supabase } from "@/integrations/supabase/client";
import { clearPlan2027, forgetPlan2027, getPlan2027, replacePlan2027 } from "@/lib/plan2027/store";
import { type PlanState, mergePlans, parsePlanState } from "@/lib/plan2027/model";
import { localOwnerAction, mergeAccountState } from "@/lib/plan2027/accountMerge";
import { clearD365Plan } from "@/lib/d365Plan";

export const SYNCED_KEYS = [
  "d365_plan_v1",
  "d365-shortlist",
  "d365-kalkylator-utkast-v1",
  "d365_buyer_context_v1",
  "d365_buyer_profile_v1",
  "d365_systemval_context_v1",
] as const;

const PULLED_FLAG = "d365_account_pulled";
// Kolumnen plan_v2 finns inte i de genererade typerna förrän de byggts om.
const table = () => supabase.from("buyer_saved_state") as any;

function readLocal(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const k of SYNCED_KEYS) {
    try {
      const v = localStorage.getItem(k);
      if (v !== null) out[k] = v;
    } catch { /* ignore */ }
  }
  return out;
}

let timer: number | null = null;
let lastPushed = "";
let currentUser: string | null = null;
let busy = false;

async function fetchRow(userId: string): Promise<{ data: Record<string, string>; plan: PlanState } | null> {
  const { data: row, error } = await table().select("data, plan_v2").eq("user_id", userId).maybeSingle();
  if (error) { console.error("Kunde inte läsa kontodata", error.message); return null; }
  return { data: (row?.data ?? {}) as Record<string, string>, plan: parsePlanState(row?.plan_v2 ?? null) };
}

async function push() {
  if (!currentUser || busy) return;
  const before = JSON.stringify({ data: readLocal(), plan: getPlan2027() });
  if (before === lastPushed) return;
  busy = true;
  try {
    const row = await fetchRow(currentUser);
    if (!row) return;
    // En rensning på en annan enhet gäller även här: hämta och slå ihop allt i stället för att skriva över den.
    if ((row.plan.clearedAt || "") > (getPlan2027().clearedAt || "")) { busy = false; await pullAndMerge(currentUser); return; }
    const merged = mergePlans(getPlan2027(), row.plan);
    if (JSON.stringify(merged) !== JSON.stringify(getPlan2027())) replacePlan2027(merged);
    const data = readLocal();
    const { error } = await table().upsert({ user_id: currentUser, data, plan_v2: merged, updated_at: new Date().toISOString() });
    if (!error) lastPushed = JSON.stringify({ data, plan: getPlan2027() });
    else console.error("Kunde inte spara kontodata", error.message);
  } finally { busy = false; }
}

async function pullAndMerge(userId: string) {
  const row = await fetchRow(userId);
  if (!row) return;
  const local = readLocal();
  const result = mergeAccountState({ keys: local, plan: getPlan2027() }, { keys: row.data, plan: row.plan }, new Date().toISOString());
  let changed = false;
  for (const [k, v] of Object.entries(result.keys)) {
    if ((v ?? undefined) === local[k]) continue;
    try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); changed = true; } catch { /* ignore */ }
  }
  replacePlan2027(result.plan);
  await push();
  // Lokala moduler läser vid start – ladda om en gång per inloggning när data hämtats.
  const flag = `${PULLED_FLAG}:${userId}`;
  if (changed && !sessionStorage.getItem(flag)) {
    sessionStorage.setItem(flag, "1");
    window.location.reload();
  } else {
    sessionStorage.setItem(flag, "1");
  }
}

/** Kontot som webbläsarens kopia av planen tillhör. Saknas uppgiften är planen anonym. */
const OWNER_KEY = "d365_account_owner";
const getOwner = () => { try { return localStorage.getItem(OWNER_KEY); } catch { return null; } };
function setOwner(id: string | null) { try { if (id) localStorage.setItem(OWNER_KEY, id); else localStorage.removeItem(OWNER_KEY); } catch { /* ignore */ } }

/**
 * Tar bort webbläsarens kopia av ett kontos plan när kontot lämnas eller byts, så att nästa person i samma webbläsare
 * varken ser den eller får den sparad på sitt konto. Kontots egen plan rörs inte: inga raderingsmärken, ingen rensningstid.
 * Det anonyma profil-id:t tas också bort, så att nästa person inte delar den tidigare personens serverkopia.
 */
function dropLocalCopy() {
  forgetPlan2027();
  for (const k of [...SYNCED_KEYS, ...LOCAL_RESET_KEYS, "d365_buyer_id", "d365_buyer_owner_token"]) {
    try { localStorage.removeItem(k); } catch { /* ignore */ }
  }
  for (const k of [...SESSION_RESET_KEYS, "buyer_context", "partner-compare-selection", "partner-compare-filters", "d365_inquiry_partners"]) {
    try { sessionStorage.removeItem(k); } catch { /* ignore */ }
  }
}

function start(userId: string) {
  if (currentUser === userId) return;
  if (localOwnerAction(getOwner(), userId) === "wipe") {
    // Kopian tillhör ett annat konto. Ta bort den och läs in sidan på nytt, så att inget av den finns kvar i minnet.
    dropLocalCopy(); setOwner(userId); window.location.reload(); return;
  }
  setOwner(userId);
  currentUser = userId;
  lastPushed = "";
  void pullAndMerge(userId);
  if (timer) window.clearInterval(timer);
  timer = window.setInterval(() => { void push(); }, 4000);
}

function stop() {
  currentUser = null;
  if (timer) window.clearInterval(timer);
  timer = null;
  // Utloggad: kontots plan finns kvar på kontot men ska inte ligga kvar i en webbläsare som andra kan använda.
  if (localOwnerAction(getOwner(), null) === "wipe") { dropLocalCopy(); setOwner(null); window.location.reload(); }
}

let initialized = false;
export function initAccountSync() {
  if (initialized || typeof window === "undefined") return;
  initialized = true;
  supabase.auth.onAuthStateChange((_e, session) => {
    if (session?.user) start(session.user.id);
    else stop();
  });
  supabase.auth.getSession().then(({ data }) => {
    if (data.session?.user) start(data.session.user.id);
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") void push();
  });
}

export async function flushAccountSync() { await push(); }

/** Lokala guidesvar som inte synkas men ska rensas vid nollställning. */
export const LOCAL_RESET_KEYS = [
  "d365_systemval_v1",
  "d365_systemval_deep_v1",
  "d365_systemval_handover_v1",
  "d365_sales_matchningstest_v1",
  "d365_marketing_matchningstest_v1",
  "d365_customerservice_matchningstest_v1",
  "d365_fieldservice_matchningstest_v1",
  "d365_contactcenter_matchningstest_v1",
  "d365_lead_profile_v1",
  "beslutsmognadsindex_draft",
  "d365_behovsguide_v2",
  "fscm_matchningstest_answers_v1",
  "partner-compare-selection",
  "partner-compare-filters",
] as const;

const SESSION_RESET_KEYS = [
  "d365_partner_need",
  "d365_expert_requirement",
  "d365_partner_search_started",
  "d365_expert_search_started",
  "d365_solution_journey_started",
  "d365_cost_journey_started",
  "d365_visit_context",
  "d365_tool_context",
];

/**
 * Rensar hela planen: svar, sammanhang, initiativ, sparade alternativ, underlag, kortlista, kalkylutkast och guidesvar,
 * lokalt och på kontot. Tidpunkten för rensningen sparas, så att äldre uppgifter från en annan enhet,
 * en äldre version av sajten eller en äldre kopia inte kommer tillbaka.
 */
export async function resetBuyerState() {
  clearD365Plan();
  clearPlan2027();
  for (const k of [...SYNCED_KEYS, ...LOCAL_RESET_KEYS]) {
    try { localStorage.removeItem(k); } catch { /* ignore */ }
  }
  for (const k of SESSION_RESET_KEYS) {
    try { sessionStorage.removeItem(k); } catch { /* ignore */ }
  }
  await push();
}
