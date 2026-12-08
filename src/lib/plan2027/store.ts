/**
 * Lagring för Min D365-plan 2027. Ett tillstånd i webbläsaren (d365_plan_2027_v1) som alla sparfunktioner går genom.
 * Äldre nycklar läses bara för att föra över tidigare sparade uppgifter; de skrivs inte om, förutom kortlistan
 * (d365-shortlist) som speglas så att äldre versioner av sajten och andra enheter ser samma tre partners.
 * Inget här skickar mätdata eller kontaktuppgifter.
 */
import { useSyncExternalStore } from "react";
import {
  type Activity, type ArtifactInput, type InitiativeType, type ItemKind, type LegacyData, type Phase, type PlanItem, type PlanState, type SaveInput, type SystemEntry,
  clearAll, copyItem, createInitiative, deleteInitiative, dismissConflict, emptyPlan, linkArtifact, migrateLegacy, moveItem, parsePlanState, removeArtifact, removeItem,
  removeRef, removeSystem, saveArtifact, saveItem, shortlistedPartners, stamp, updateInitiative, updateItem, upsertSystem,
} from "./model";

export const PLAN_2027_KEY = "d365_plan_2027_v1";
const LEGACY_SHORTLIST = "d365-shortlist";
const EMPTY = emptyPlan();
let state: PlanState = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();
const now = () => new Date().toISOString();
const newId = () => (typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`);

function readJson(key: string): any { try { return JSON.parse(localStorage.getItem(key) || "null"); } catch { return null; } }
/** Det som fanns sparat innan den nya planen. Läses som det är, utan tolkning. */
export function readLegacy(): LegacyData {
  const shortlist = readJson(LEGACY_SHORTLIST), plan = readJson("d365_plan_v1"), ctx = readJson("d365_buyer_context_v1");
  return {
    shortlist: Array.isArray(shortlist) ? shortlist : [],
    calculations: Array.isArray(plan?.calculations) ? plan.calculations : [],
    product: typeof ctx?.product === "string" ? ctx.product : null,
  };
}
function persist() {
  try {
    localStorage.setItem(PLAN_2027_KEY, JSON.stringify(state));
    localStorage.setItem(LEGACY_SHORTLIST, JSON.stringify(shortlistedPartners(state).map((p) => ({ slug: p.ref, name: p.label, url: p.url, verified: Boolean(p.verified), addedAt: Date.parse(p.addedAt) || undefined }))));
  } catch { /* planen fungerar i minnet utan lagring */ }
}
function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const stored = parsePlanState(localStorage.getItem(PLAN_2027_KEY));
    const migrated = migrateLegacy(stored, readLegacy(), now());
    state = migrated;
    if (migrated !== stored) persist();
  } catch { state = emptyPlan(); }
}
function snapshot() { load(); return state; }
function set(next: PlanState) {
  if (next === state) return;
  state = next;
  persist();
  listeners.forEach((l) => l());
}
function subscribe(l: () => void) { listeners.add(l); return () => { listeners.delete(l); }; }

export function usePlan2027(): PlanState { return useSyncExternalStore(subscribe, snapshot, () => EMPTY); }
export const getPlan2027 = () => snapshot();
/** Ersätter hela tillståndet, t.ex. efter sammanslagning med kontot. */
export function replacePlan2027(next: PlanState) { load(); set(next); }
/** Läser om från lagringen och för över äldre uppgifter som tillkommit, t.ex. efter att kontots data hämtats. */
export function reloadPlan2027() { loaded = false; const before = state; load(); if (state !== before) listeners.forEach((l) => l()); }

const partnerMark = (input: SaveInput, st: PlanState): PlanState => (input.kind === "partner" ? { ...st, imported: { ...st.imported, [`shortlist:${input.ref}`]: true } } : st);
export function savePlanItem(input: SaveInput, initiativeId: string | null = null) { set(partnerMark(input, saveItem(snapshot(), input, initiativeId, now()))); }
export function removePlanItem(id: string) { set(removeItem(snapshot(), id, now())); }
export function removePlanRef(kind: ItemKind, ref: string) { set(removeRef(snapshot(), kind, ref, now())); }
export function updatePlanItem(id: string, patch: Partial<Pick<PlanItem, "relation" | "shortlisted" | "origin">>) { set(updateItem(snapshot(), id, patch, now())); }
export function movePlanItem(id: string, initiativeId: string | null) { set(moveItem(snapshot(), id, initiativeId, now())); }
export function copyPlanItem(id: string, initiativeId: string) { set(copyItem(snapshot(), id, initiativeId, now())); }
export function createPlanInitiative(title: string, type?: InitiativeType, need?: string): string { const id = newId(); set(createInitiative(snapshot(), id, title, type, now(), need)); return id; }
export function updatePlanInitiative(id: string, patch: { title?: string; type?: InitiativeType; phase?: Phase; activities?: Activity[]; need?: string }) { set(updateInitiative(snapshot(), id, patch, now())); }
export function deletePlanInitiative(id: string) { set(deleteInitiative(snapshot(), id, now())); }
export function savePlanArtifact(input: ArtifactInput) { set(saveArtifact(snapshot(), input, now())); }
export function removePlanArtifact(id: string) { set(removeArtifact(snapshot(), id, now())); }
export function linkPlanArtifact(id: string, initiativeIds: string[]) { set(linkArtifact(snapshot(), id, initiativeIds, now())); }
export function upsertPlanSystem(entry: Omit<SystemEntry, "updatedAt" | "id"> & { id?: string }): string { const id = entry.id || `s:${newId()}`; set(upsertSystem(snapshot(), { ...entry, id }, now())); return id; }
export function removePlanSystem(id: string) { set(removeSystem(snapshot(), id, now())); }
export function dismissPlanConflict(id: string) { set(dismissConflict(snapshot(), id, now())); }
/** Noterar när besökaren själv ändrade en uppgift, så att enheter kan slås ihop utan att en nyare ändring går förlorad. */
export function stampFields(fields: string[]) { if (typeof window !== "undefined" && fields.length) set(stamp(snapshot(), fields, now())); }
/** Glömmer webbläsarens kopia utan raderingsmärken eller rensningstid, t.ex. när kontot lämnas. Kontots plan påverkas inte. */
export function forgetPlan2027() {
  state = emptyPlan(); loaded = true;
  try { localStorage.removeItem(PLAN_2027_KEY); localStorage.removeItem(LEGACY_SHORTLIST); } catch { /* ignore */ }
  listeners.forEach((l) => l());
}
/** Rensar hela den nya planen och minns när, så att inget äldre kommer tillbaka. */
export function clearPlan2027() { set(clearAll(snapshot(), now())); }
