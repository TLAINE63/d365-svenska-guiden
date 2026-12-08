/**
 * Min D365-plan 2027: gemensam informationsmodell (Etapp 3).
 * Ren logik utan lagring eller React, så att regler, migrering och sammanslagning kan testas direkt.
 *
 * Fem slags uppgifter hålls isär:
 *  - sparade alternativ (items): produkter, tilläggsprodukter och partners, med eller utan initiativ
 *  - utvecklingsinitiativ (initiatives): flera parallella, typ och fas är frivilliga och oberoende
 *  - beslutsunderlag (artifacts): egna id:n, en ny kalkyl ersätter aldrig en tidigare sparad
 *  - nuvarande systemmiljö (systems): flera system, nöjdhet och avsikt är skilda frivilliga uppgifter
 *  - tidsstämplar, raderingsmärken och avvikelser som gör att enheter kan slås ihop utan tyst förlust
 * Verksamhetsfakta (bransch, storlek, svar i frågebatteriet) ligger kvar i buyerProfile.
 */
export const PLAN_VERSION = 2;

export type ItemKind = "ms_app" | "isv" | "partner";
export type ProductRelation = "saved" | "used_today" | "evaluating" | "decided" | "develop" | "replace";
export type PartnerRelation = "candidate" | "existing" | "evaluating" | "chosen" | "switch_from" | "specialist";
export type Relation = ProductRelation | PartnerRelation;
/** explicit = besökaren sparade själv i den nya planen. legacy = fanns sparat tidigare, ursprunglig betydelse okänd. */
export type Origin = "explicit" | "legacy";

export const PRODUCT_RELATIONS: { value: ProductRelation; label: string }[] = [
  { value: "saved", label: "Sparat alternativ" },
  { value: "used_today", label: "Används idag" },
  { value: "evaluating", label: "Utvärderas" },
  { value: "decided", label: "Beslutad" },
  { value: "develop", label: "Ska vidareutvecklas" },
  { value: "replace", label: "Ska ersättas" },
];
export const PARTNER_RELATIONS: { value: PartnerRelation; label: string }[] = [
  { value: "candidate", label: "Sparad partnerkandidat" },
  { value: "existing", label: "Befintlig partner" },
  { value: "evaluating", label: "Utvärderas" },
  { value: "chosen", label: "Vald partner" },
  { value: "switch_from", label: "Övervägs för byte" },
  { value: "specialist", label: "Kompletterande specialist" },
];
export const relationLabel = (kind: ItemKind, r: Relation) =>
  (kind === "partner" ? PARTNER_RELATIONS : PRODUCT_RELATIONS).find((x) => x.value === r)?.label ?? "Sparat alternativ";
const isRelation = (kind: ItemKind, r: unknown): r is Relation =>
  (kind === "partner" ? PARTNER_RELATIONS : PRODUCT_RELATIONS).some((x) => x.value === r);

export interface PlanItem {
  /** Stabil nyckel: samma objekt i samma sammanhang får samma id på alla enheter, så dubbletter inte uppstår. */
  id: string;
  kind: ItemKind;
  /** Katalogens eget id: produktnyckel, ISV-produktens id eller partnerns slug. Inget eget produktregister. */
  ref: string;
  label: string;
  url: string;
  initiativeId: string | null;
  relation: Relation;
  origin: Origin;
  /** Partner: ingår i kortlistan för jämförelse och förfrågan (högst tre). */
  shortlisted?: boolean;
  verified?: boolean;
  /** Partner: relationen gäller en viss produkt (ref), inte hela lösningen. */
  productRef?: string;
  addedAt: string;
  updatedAt: string;
}

/** Generalplanens fem lägen. Inget eget parallellt stegsystem. */
export type Phase = "explore" | "frame" | "decide" | "act" | "evolve";
export const PHASES: { value: Phase; label: string }[] = [
  { value: "explore", label: "Vi vill förstå möjligheterna" },
  { value: "frame", label: "Vi definierar behoven" },
  { value: "decide", label: "Vi utvärderar och väljer" },
  { value: "act", label: "Vi går vidare med beslutet" },
  { value: "evolve", label: "Vi utvecklar det vi har" },
];
export type InitiativeType = "new_solution" | "modernization" | "partner_switch" | "extension" | "addon" | "ai" | "specialist" | "orientation";
export const INITIATIVE_TYPES: { value: InitiativeType; label: string }[] = [
  { value: "new_solution", label: "Nytt affärssystem eller CRM" },
  { value: "modernization", label: "Modernisering och migrering" },
  { value: "partner_switch", label: "Byte av partner" },
  { value: "extension", label: "Vidareutveckling av befintlig lösning" },
  { value: "addon", label: "Tilläggsprodukt" },
  { value: "ai", label: "AI och agenter" },
  { value: "specialist", label: "Specialistkompetens" },
  { value: "orientation", label: "Strategi och orientering" },
];
/** Aktiviteter kan pågå samtidigt och är inte faser. */
export type Activity = "products" | "partners" | "requirements" | "business_case";
export const ACTIVITIES: { value: Activity; label: string }[] = [
  { value: "products", label: "Jämför produkter" },
  { value: "partners", label: "Jämför partners" },
  { value: "requirements", label: "Arbetar med krav" },
  { value: "business_case", label: "Räknar på kostnad och nytta" },
];
export interface Initiative {
  id: string;
  title: string;
  type?: InitiativeType;
  phase?: Phase;
  activities: Activity[];
  /** Besökarens egen beskrivning av behovet (frivillig fritext). Stannar i planen: lämnar webbläsaren bara vid frivillig kontosynkning eller när besökaren själv väljer att dela den. */
  need?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ArtifactRow { label: string; value: string }
/** Typ av beslutsunderlag. Härleds alltid ur verktygets id, så att äldre sparade underlag och äldre versioner av sajten ger samma svar. */
export type ArtifactKind = "calculation" | "guide" | "requirements" | "analysis";
export const ARTIFACT_KINDS: { value: ArtifactKind; label: string; plural: string }[] = [
  { value: "guide", label: "Behovsguidens resultat", plural: "Behovsguidens resultat" },
  { value: "requirements", label: "Kravspecifikation", plural: "Kravspecifikationer" },
  { value: "calculation", label: "Kalkyl", plural: "Kalkyler" },
  { value: "analysis", label: "Analys", plural: "Analyser och tester" },
];
export const artifactKind = (toolId: string): ArtifactKind =>
  /^krav/.test(toolId) ? "requirements" : /^behovsguide/.test(toolId) ? "guide" : /^(behov_|match_|copilot_|optimize_|support_|d365_vs|what_is)/.test(toolId) ? "analysis" : "calculation";
export const artifactKindLabel = (kind: ArtifactKind) => ARTIFACT_KINDS.find((k) => k.value === kind)?.label ?? "Underlag";
export const NEED_MAX = 600;
export interface Artifact {
  id: string;
  kind: ArtifactKind;
  toolId: string;
  title: string;
  url: string;
  rows: ArtifactRow[];
  initiativeIds: string[];
  origin: Origin;
  savedAt: string;
  updatedAt: string;
}

export type Satisfaction = "satisfied" | "partly" | "dissatisfied";
export const SATISFACTION: { value: Satisfaction; label: string }[] = [
  { value: "satisfied", label: "Nöjd" }, { value: "partly", label: "Delvis nöjd" }, { value: "dissatisfied", label: "Missnöjd" },
];
export type Intention = "keep" | "develop" | "replace" | "explore";
export const INTENTIONS: { value: Intention; label: string }[] = [
  { value: "keep", label: "Behålla" }, { value: "develop", label: "Vidareutveckla" }, { value: "replace", label: "Ersätta" }, { value: "explore", label: "Undersöka alternativ" },
];
export type SystemCategory = "erp" | "crm" | "other";
/** Ett befintligt system. Alla uppgifter utom namnet är frivilliga; utelämnad uppgift betyder okänt. */
export interface SystemEntry {
  /** "profile:erp" och "profile:crm" kompletterar svaret i frågebatteriet (namnet läses därifrån); övriga har eget namn. */
  id: string;
  category: SystemCategory;
  name?: string;
  satisfaction?: Satisfaction;
  intention?: Intention;
  /** Befintlig partner: slug ur partnerregistret, eller "other" för annan leverantör. Ingen fritext. */
  partnerSlug?: string;
  partnerName?: string;
  partnerSatisfaction?: Satisfaction;
  updatedAt: string;
}

/** En uppgift som skilde sig mellan två enheter. Båda värdena finns kvar tills besökaren valt. */
export interface Conflict { id: string; field: string; label: string; kept: string; other: string; at: string }

export interface PlanState {
  version: number;
  items: PlanItem[];
  initiatives: Initiative[];
  artifacts: Artifact[];
  systems: SystemEntry[];
  /** id → när posten togs bort. Hindrar att borttaget återuppstår vid synkning eller ny migrering. */
  tombstones: Record<string, string>;
  /** Äldre uppgifter som redan förts över, så att migreringen kan köras om utan dubbletter. */
  imported: Record<string, true>;
  /** När enskilda verksamhets- och planuppgifter senast ändrades av besökaren (fält → tid). */
  stamps: Record<string, string>;
  conflicts: Conflict[];
  /** När hela planen senast rensades. Äldre uppgifter från andra enheter släpps inte in igen. */
  clearedAt?: string;
}

export const emptyPlan = (): PlanState => ({ version: PLAN_VERSION, items: [], initiatives: [], artifacts: [], systems: [], tombstones: {}, imported: {}, stamps: {}, conflicts: [] });

const s = (v: unknown, n = 160) => (typeof v === "string" ? v.trim().slice(0, n) : "");
const arr = (v: unknown): any[] => (Array.isArray(v) ? v : []);
const rec = (v: unknown): Record<string, any> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, any>) : {});
const pick = <T extends string>(list: { value: T }[], v: unknown): T | undefined => list.find((x) => x.value === v)?.value;
const KINDS: ItemKind[] = ["ms_app", "isv", "partner"];
export const itemId = (kind: ItemKind, ref: string, initiativeId: string | null) => `i:${kind}:${ref}:${initiativeId ?? "-"}`;
function hash(text: string) { let h = 5381; for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) >>> 0; return h.toString(36); }
export const artifactId = (toolId: string, rows: ArtifactRow[]) => `a:${toolId}:${hash(JSON.stringify(rows))}`;
const newer = (a?: string, b?: string) => (a || "") > (b || "");

/** Läser sparat tillstånd. Okända eller trasiga delar släpps, resten behålls. */
export function parsePlanState(raw: string | null | undefined | object): PlanState {
  let v: Record<string, any>;
  try { v = rec(typeof raw === "string" ? JSON.parse(raw) : raw); } catch { return emptyPlan(); }
  const strMap = (m: unknown) => Object.fromEntries(Object.entries(rec(m)).filter(([k, x]) => k && typeof x === "string")) as Record<string, string>;
  return {
    version: PLAN_VERSION,
    items: arr(v.items).filter((i) => i && KINDS.includes(i.kind) && s(i.ref) && s(i.label)).map((i): PlanItem => {
      const initiativeId = s(i.initiativeId) || null;
      return {
        id: itemId(i.kind, s(i.ref), initiativeId), kind: i.kind, ref: s(i.ref), label: s(i.label), url: s(i.url, 300).startsWith("/") ? s(i.url, 300) : "",
        initiativeId, relation: isRelation(i.kind, i.relation) ? i.relation : i.kind === "partner" ? "candidate" : "saved",
        origin: i.origin === "legacy" ? "legacy" : "explicit",
        ...(i.kind === "partner" ? { shortlisted: Boolean(i.shortlisted), verified: Boolean(i.verified) } : {}),
        ...(s(i.productRef) ? { productRef: s(i.productRef) } : {}),
        addedAt: s(i.addedAt, 40), updatedAt: s(i.updatedAt, 40) || s(i.addedAt, 40),
      };
    }),
    initiatives: arr(v.initiatives).filter((i) => i && s(i.id) && s(i.title)).map((i): Initiative => ({
      id: s(i.id), title: s(i.title, 80), type: pick(INITIATIVE_TYPES, i.type), phase: pick(PHASES, i.phase),
      activities: arr(i.activities).filter((a) => ACTIVITIES.some((x) => x.value === a)), ...(s(i.need, NEED_MAX) ? { need: s(i.need, NEED_MAX) } : {}), createdAt: s(i.createdAt, 40), updatedAt: s(i.updatedAt, 40) || s(i.createdAt, 40),
    })),
    artifacts: arr(v.artifacts).filter((a) => a && s(a.id) && s(a.toolId) && Array.isArray(a.rows)).map((a): Artifact => ({
      id: s(a.id), kind: artifactKind(s(a.toolId, 80)), toolId: s(a.toolId, 80), title: s(a.title), url: s(a.url, 300),
      rows: arr(a.rows).filter((r) => r && typeof r.label === "string" && typeof r.value === "string").slice(0, 30).map((r) => ({ label: r.label, value: r.value })),
      initiativeIds: arr(a.initiativeIds).filter((x) => typeof x === "string"), origin: a.origin === "legacy" ? "legacy" : "explicit",
      savedAt: s(a.savedAt, 40), updatedAt: s(a.updatedAt, 40) || s(a.savedAt, 40),
    })),
    systems: arr(v.systems).filter((x) => x && s(x.id) && ["erp", "crm", "other"].includes(x.category)).map((x): SystemEntry => ({
      id: s(x.id), category: x.category, ...(s(x.name) ? { name: s(x.name, 80) } : {}),
      satisfaction: pick(SATISFACTION, x.satisfaction), intention: pick(INTENTIONS, x.intention),
      ...(s(x.partnerSlug) ? { partnerSlug: s(x.partnerSlug), partnerName: s(x.partnerName) } : {}), partnerSatisfaction: pick(SATISFACTION, x.partnerSatisfaction),
      updatedAt: s(x.updatedAt, 40),
    })),
    tombstones: strMap(v.tombstones),
    imported: Object.fromEntries(Object.keys(rec(v.imported)).map((k) => [k, true])) as Record<string, true>,
    stamps: strMap(v.stamps),
    conflicts: arr(v.conflicts).filter((c) => c && s(c.id) && s(c.field)).slice(-20).map((c): Conflict => ({ id: s(c.id), field: s(c.field), label: s(c.label), kept: s(c.kept, 300), other: s(c.other, 300), at: s(c.at, 40) })),
    ...(s(v.clearedAt, 40) ? { clearedAt: s(v.clearedAt, 40) } : {}),
  };
}

const withoutTomb = (t: Record<string, string>, id: string) => { const { [id]: _drop, ...rest } = t; return rest; };

// ── Sparade alternativ ────────────────────────────────────────────────────────────────────────
export interface SaveInput { kind: ItemKind; ref: string; label: string; url: string; verified?: boolean; relation?: Relation; origin?: Origin; shortlisted?: boolean; addedAt?: string }
/** Sparar ett alternativ. Samma objekt i samma sammanhang sparas bara en gång. Skapar aldrig initiativ eller verksamhetsuppgifter. */
export function saveItem(state: PlanState, input: SaveInput, initiativeId: string | null, now: string): PlanState {
  const id = itemId(input.kind, input.ref, initiativeId);
  if (state.items.some((i) => i.id === id)) return state;
  const item: PlanItem = {
    id, kind: input.kind, ref: input.ref, label: input.label, url: input.url, initiativeId,
    relation: input.relation && isRelation(input.kind, input.relation) ? input.relation : input.kind === "partner" ? "candidate" : "saved",
    origin: input.origin ?? "explicit",
    ...(input.kind === "partner" ? { shortlisted: Boolean(input.shortlisted), verified: Boolean(input.verified) } : {}),
    addedAt: input.addedAt || now, updatedAt: now,
  };
  return { ...state, items: [...state.items, item], tombstones: withoutTomb(state.tombstones, id) };
}
export function removeItem(state: PlanState, id: string, now: string): PlanState {
  if (!state.items.some((i) => i.id === id)) return state;
  return { ...state, items: state.items.filter((i) => i.id !== id), tombstones: { ...state.tombstones, [id]: now } };
}
/** Tar bort ett objekt ur alla sammanhang, t.ex. en partner som besökaren inte längre vill ha sparad. */
export function removeRef(state: PlanState, kind: ItemKind, ref: string, now: string): PlanState {
  return state.items.filter((i) => i.kind === kind && i.ref === ref).reduce((st, i) => removeItem(st, i.id, now), state);
}
export function updateItem(state: PlanState, id: string, patch: Partial<Pick<PlanItem, "relation" | "shortlisted" | "origin" | "productRef">>, now: string): PlanState {
  return { ...state, items: state.items.map((i) => (i.id === id ? { ...i, ...patch, relation: patch.relation && isRelation(i.kind, patch.relation) ? patch.relation : i.relation, updatedAt: now } : i)) };
}
/** Flyttar ett sparat alternativ till ett initiativ, eller tillbaka till osorterat (null). */
export function moveItem(state: PlanState, id: string, initiativeId: string | null, now: string): PlanState {
  const item = state.items.find((i) => i.id === id);
  if (!item || item.initiativeId === initiativeId) return state;
  const targetId = itemId(item.kind, item.ref, initiativeId);
  const rest = state.items.filter((i) => i.id !== id);
  const moved: PlanItem = { ...item, id: targetId, initiativeId, origin: "explicit", updatedAt: now };
  return {
    ...state,
    items: rest.some((i) => i.id === targetId) ? rest : [...rest, moved],
    tombstones: { ...withoutTomb(state.tombstones, targetId), [id]: now },
  };
}
/** Lägger samma objekt även i ett annat initiativ. Originalet ligger kvar, så en produkt kan ha flera relationer. */
export function copyItem(state: PlanState, id: string, initiativeId: string, now: string): PlanState {
  const item = state.items.find((i) => i.id === id);
  if (!item) return state;
  return saveItem(state, { kind: item.kind, ref: item.ref, label: item.label, url: item.url, verified: item.verified, relation: item.kind === "partner" ? "candidate" : "evaluating" }, initiativeId, now);
}
export const KORTLISTA_MAX = 3;
/** Kortlistan: de partners (högst tre) som används för jämförelse och förfrågan. Fler kan vara sparade. */
export function shortlistedPartners(state: PlanState): PlanItem[] {
  const seen = new Set<string>();
  return state.items.filter((i) => i.kind === "partner" && i.shortlisted && !seen.has(i.ref) && seen.add(i.ref)).slice(0, KORTLISTA_MAX);
}
export const isSaved = (state: PlanState, kind: ItemKind, ref: string) => state.items.some((i) => i.kind === kind && i.ref === ref);

// ── Initiativ ─────────────────────────────────────────────────────────────────────────────────
export function createInitiative(state: PlanState, id: string, title: string, type: InitiativeType | undefined, now: string, need?: string): PlanState {
  const t = s(title, 80);
  if (!t || state.initiatives.some((i) => i.id === id)) return state;
  return { ...state, initiatives: [...state.initiatives, { id, title: t, ...(type ? { type } : {}), ...(s(need, NEED_MAX) ? { need: s(need, NEED_MAX) } : {}), activities: [], createdAt: now, updatedAt: now }] };
}
export function updateInitiative(state: PlanState, id: string, patch: Partial<Pick<Initiative, "title" | "type" | "phase" | "activities" | "need">>, now: string): PlanState {
  return { ...state, initiatives: state.initiatives.map((i) => {
    if (i.id !== id) return i;
    const { need: _old, ...rest } = { ...i, ...patch, title: patch.title !== undefined ? s(patch.title, 80) || i.title : i.title, updatedAt: now };
    const need = "need" in patch ? s(patch.need, NEED_MAX) : i.need;
    return need ? { ...rest, need } : rest;
  }) };
}
/** Raderar initiativet. Det som låg i initiativet försvinner inte utan blir osorterade sparade alternativ och underlag. */
export function deleteInitiative(state: PlanState, id: string, now: string): PlanState {
  if (!state.initiatives.some((i) => i.id === id)) return state;
  const moved = state.items.filter((i) => i.initiativeId === id).reduce((st, i) => moveItem(st, i.id, null, now), state);
  return {
    ...moved,
    initiatives: moved.initiatives.filter((i) => i.id !== id),
    artifacts: moved.artifacts.map((a) => (a.initiativeIds.includes(id) ? { ...a, initiativeIds: a.initiativeIds.filter((x) => x !== id), updatedAt: now } : a)),
    tombstones: { ...moved.tombstones, [id]: now },
  };
}

// ── Beslutsunderlag ───────────────────────────────────────────────────────────────────────────
export interface ArtifactInput { toolId: string; title: string; url: string; rows: ArtifactRow[]; origin?: Origin; savedAt?: string }
/** Sparar ett underlag som en egen version. Bara ett exakt likadant underlag från samma verktyg räknas som samma. */
export function saveArtifact(state: PlanState, input: ArtifactInput, now: string): PlanState {
  const id = artifactId(input.toolId, input.rows);
  if (state.artifacts.some((a) => a.id === id)) return state;
  const a: Artifact = { id, kind: artifactKind(input.toolId), toolId: input.toolId, title: input.title, url: input.url, rows: input.rows.slice(0, 30), initiativeIds: [], origin: input.origin ?? "explicit", savedAt: input.savedAt || now.slice(0, 10), updatedAt: now };
  return { ...state, artifacts: [a, ...state.artifacts].slice(0, 40), tombstones: withoutTomb(state.tombstones, id) };
}
export function removeArtifact(state: PlanState, id: string, now: string): PlanState {
  if (!state.artifacts.some((a) => a.id === id)) return state;
  return { ...state, artifacts: state.artifacts.filter((a) => a.id !== id), tombstones: { ...state.tombstones, [id]: now } };
}
export function linkArtifact(state: PlanState, id: string, initiativeIds: string[], now: string): PlanState {
  const valid = initiativeIds.filter((x) => state.initiatives.some((i) => i.id === x));
  return { ...state, artifacts: state.artifacts.map((a) => (a.id === id ? { ...a, initiativeIds: valid, origin: "explicit", updatedAt: now } : a)) };
}

// ── Nuvarande systemmiljö ─────────────────────────────────────────────────────────────────────
export function upsertSystem(state: PlanState, entry: Omit<SystemEntry, "updatedAt">, now: string): PlanState {
  const next: SystemEntry = { ...entry, updatedAt: now };
  const exists = state.systems.some((x) => x.id === entry.id);
  return { ...state, systems: exists ? state.systems.map((x) => (x.id === entry.id ? next : x)) : [...state.systems, next], tombstones: withoutTomb(state.tombstones, entry.id) };
}
export function removeSystem(state: PlanState, id: string, now: string): PlanState {
  if (!state.systems.some((x) => x.id === id)) return state;
  return { ...state, systems: state.systems.filter((x) => x.id !== id), tombstones: { ...state.tombstones, [id]: now } };
}

// ── Tidsstämplar, avvikelser och rensning ─────────────────────────────────────────────────────
export function stamp(state: PlanState, fields: string[], now: string): PlanState {
  if (!fields.length) return state;
  return { ...state, stamps: { ...state.stamps, ...Object.fromEntries(fields.map((f) => [f, now])) } };
}
export function dismissConflict(state: PlanState, id: string, now: string): PlanState {
  return { ...state, conflicts: state.conflicts.filter((c) => c.id !== id), tombstones: { ...state.tombstones, [`c:${id}`]: now } };
}
/** Rensar hela planen. Tidpunkten sparas så att äldre uppgifter från andra enheter eller säkerhetskopior inte kommer tillbaka. */
/** Rensar allt innehåll. Kvar blir bara tidpunkten, som hindrar äldre kopior från att komma tillbaka; inga märken som namnger det som var sparat. */
export function clearAll(_state: PlanState, now: string): PlanState { return { ...emptyPlan(), clearedAt: now }; }
/** Antal unika sparade produkter och partners. Samma objekt i flera initiativ räknas en gång. */
export const savedOptionCount = (p: PlanState) => new Set(p.items.map((i) => `${i.kind}:${i.ref}`)).size;
export const isEmptyPlan = (p: PlanState) => !p.items.length && !p.initiatives.length && !p.artifacts.length && !p.systems.length;

// ── Sammanslagning mellan enheter ─────────────────────────────────────────────────────────────
function mergeById<T extends { id: string; updatedAt: string }>(a: T[], b: T[], tomb: Record<string, string>, clearedAt: string | undefined, onDiff?: (kept: T, other: T) => void): T[] {
  const out = new Map<string, T>();
  for (const x of [...a, ...b]) {
    const cur = out.get(x.id);
    if (!cur) { out.set(x.id, x); continue; }
    const keep = newer(x.updatedAt, cur.updatedAt) ? x : cur;
    const other = keep === x ? cur : x;
    if (onDiff && JSON.stringify(keep) !== JSON.stringify(other)) onDiff(keep, other);
    out.set(x.id, keep);
  }
  return [...out.values()].filter((x) => !(tomb[x.id] && tomb[x.id] >= x.updatedAt) && !(clearedAt && x.updatedAt <= clearedAt));
}
/**
 * Slår ihop planen från två enheter. Oberoende poster behålls från båda, samma post sparas en gång,
 * borttaget förblir borttaget och en rensning gäller allt som är äldre än rensningen.
 * Skiljer sig namnet på samma initiativ behålls det senaste och det andra visas som en avvikelse.
 */
/**
 * since = när den här enheten senast synkade med kontot. Anges den räknas en skillnad som avvikelse bara när båda sidor
 * har ändrat uppgiften efter den tidpunkten; har bara en sida ändrat den är den andra sidans värde en äldre kopia, ingen avvikelse.
 */
export function mergePlans(local: PlanState, remote: PlanState, since?: string): PlanState {
  const clearedAt = newer(local.clearedAt, remote.clearedAt) ? local.clearedAt : remote.clearedAt;
  const tombstones: Record<string, string> = {};
  for (const src of [local.tombstones, remote.tombstones]) for (const [k, t] of Object.entries(src)) if (!(clearedAt && t <= clearedAt) && newer(t, tombstones[k])) tombstones[k] = t;
  const conflicts: Conflict[] = [];
  const initiatives = mergeById(local.initiatives, remote.initiatives, tombstones, clearedAt, (kept, other) => {
    if (kept.title !== other.title && (since === undefined || (newer(kept.updatedAt, since) && newer(other.updatedAt, since)))) conflicts.push({ id: `init:${kept.id}:${hash(other.title)}`, field: `initiative:${kept.id}`, label: "Namn på initiativ", kept: kept.title, other: other.title, at: kept.updatedAt });
  });
  const alive = new Set(initiatives.map((i) => i.id));
  const stamps: Record<string, string> = {};
  // Tider från före en rensning behövs inte: rensningstiden gäller för allt äldre.
  for (const src of [local.stamps, remote.stamps]) for (const [k, t] of Object.entries(src)) if (!(clearedAt && t <= clearedAt) && newer(t, stamps[k])) stamps[k] = t;
  const allConflicts = new Map<string, Conflict>();
  for (const c of [...local.conflicts, ...remote.conflicts, ...conflicts]) if (!tombstones[`c:${c.id}`] && !(clearedAt && c.at <= clearedAt)) allConflicts.set(c.id, c);
  return {
    version: PLAN_VERSION,
    items: mergeById(local.items, remote.items, tombstones, clearedAt).filter((i) => !i.initiativeId || alive.has(i.initiativeId)),
    initiatives,
    artifacts: mergeById(local.artifacts, remote.artifacts, tombstones, clearedAt).map((a) => ({ ...a, initiativeIds: a.initiativeIds.filter((x) => alive.has(x)) })),
    systems: mergeById(local.systems, remote.systems, tombstones, clearedAt),
    tombstones,
    // Efter en rensning gäller bara märkena från sidan som rensade; den andra sidans märken hör till det som togs bort.
    imported: (local.clearedAt || "") === (remote.clearedAt || "") ? { ...remote.imported, ...local.imported } : newer(local.clearedAt, remote.clearedAt) ? local.imported : remote.imported,
    stamps,
    conflicts: [...allConflicts.values()].slice(-20),
    ...(clearedAt ? { clearedAt } : {}),
  };
}

export interface FieldMerge { merged: Record<string, unknown>; conflicts: Conflict[] }
const show = (v: unknown) => (Array.isArray(v) ? v.join(", ") : typeof v === "object" && v ? "sparat innehåll" : String(v));
/**
 * Slår ihop enskilda uppgifter (t.ex. bransch) från två enheter.
 *  - Uppgifter som är äldre än en rensning, eller saknar tid efter en rensning, tas inte med.
 *  - Den sida som besökaren ändrade senast gäller, även när ändringen var en borttagning.
 *  - Finns ingen tid på någon sida gäller kontots värde (samma regel som tidigare).
 *  - Skiljer sig två ifyllda värden behålls det ena och det andra sparas som en avvikelse i stället för att försvinna.
 */
export function mergeFields(local: Record<string, unknown>, server: Record<string, unknown>, prefix: string, localStamps: Record<string, string>, serverStamps: Record<string, string>, clearedAt: string | undefined, labels: (key: string) => string = (k) => k, since?: string): FieldMerge {
  const merged: Record<string, unknown> = {};
  const conflicts: Conflict[] = [];
  const has = (v: unknown) => v !== undefined && v !== null;
  for (const key of new Set([...Object.keys(local), ...Object.keys(server)])) {
    const ls = localStamps[prefix + key], ss = serverStamps[prefix + key];
    const lv = clearedAt && !newer(ls, clearedAt) ? undefined : local[key];
    const sv = clearedAt && !newer(ss, clearedAt) ? undefined : server[key];
    let value: unknown, other: unknown;
    if (ls || ss) { const localWins = newer(ls, ss); value = localWins ? lv : sv; other = localWins ? sv : lv; }
    else { value = has(sv) ? sv : lv; other = has(sv) ? lv : undefined; }
    if (has(value)) merged[key] = value;
    // Med since: uppgifter utan tid behandlas som förut, annars krävs att båda sidor ändrat uppgiften sedan enheten senast synkade.
    const bothChanged = since === undefined || !(ls || ss) || (newer(ls, since) && newer(ss, since));
    if (bothChanged && has(value) && has(other) && JSON.stringify(value) !== JSON.stringify(other)) {
      conflicts.push({ id: `${prefix}${key}:${hash(JSON.stringify(other))}`, field: prefix + key, label: labels(key), kept: show(value), other: show(other), at: (newer(ls, ss) ? ls : ss) || "" });
    }
  }
  return { merged, conflicts };
}

// ── Migrering av äldre sparade uppgifter ──────────────────────────────────────────────────────
export interface LegacyData {
  shortlist?: { slug?: string; name?: string; url?: string; verified?: boolean; addedAt?: number }[];
  calculations?: { id?: string; product?: string; url?: string; savedAt?: string; rows?: ArtifactRow[] }[];
  /** Tidigare "Vald produkt". Kan ha satts av en guide, en länk eller besökaren själv, så betydelsen är okänd. */
  product?: string | null;
}
/** Produktnyckel och adress för tidigare sparade produktnamn. Okända namn sparas med namnet som nyckel och utan länk. */
export const LEGACY_PRODUCTS: Record<string, { ref: string; label: string; url: string }> = {
  "Business Central": { ref: "business-central", label: "Business Central", url: "/businesscentral/" },
  "Finance & SCM": { ref: "finance-scm", label: "Finance & Supply Chain Management", url: "/finance-supply-chain/" },
  "Finance & Supply Chain": { ref: "finance-scm", label: "Finance & Supply Chain Management", url: "/finance-supply-chain/" },
  Sales: { ref: "sales", label: "Dynamics 365 Sales", url: "/d365sales/" },
  "Customer Insights (Marketing)": { ref: "customer-insights", label: "Dynamics 365 Customer Insights", url: "/d365marketing/" },
  "Customer Service": { ref: "customer-service", label: "Dynamics 365 Customer Service", url: "/d365customerservice/" },
  "Field Service": { ref: "field-service", label: "Dynamics 365 Field Service", url: "/d365fieldservice/" },
  "Contact Center": { ref: "contact-center", label: "Dynamics 365 Contact Center", url: "/d365contactcenter/" },
  "Project Operations": { ref: "project-operations", label: "Dynamics 365 Project Operations", url: "/d365projectoperations/" },
  Commerce: { ref: "commerce", label: "Dynamics 365 Commerce", url: "/d365commerce/" },
  "Human Resources": { ref: "human-resources", label: "Dynamics 365 Human Resources", url: "/d365humanresources/" },
};
/**
 * För över äldre sparade uppgifter som neutrala sparade alternativ och underlag.
 * Inga initiativ skapas och inget tolkas som nuvarande system, vald produkt eller vald partner.
 * Varje äldre uppgift förs över en gång: det som redan förts över eller senare tagits bort kommer inte tillbaka.
 * De äldre nycklarna lämnas orörda, så en återgång till tidigare version hittar sina uppgifter.
 */
export function migrateLegacy(state: PlanState, legacy: LegacyData, now: string): PlanState {
  let st = state;
  const cleared = state.clearedAt;
  const mark = (key: string) => { st = { ...st, imported: { ...st.imported, [key]: true } }; };
  const kortlista = shortlistedPartners(st).length;
  let added = 0;
  for (const p of legacy.shortlist || []) {
    const slug = s(p?.slug), key = `shortlist:${slug}`;
    if (!slug || st.imported[key]) continue;
    const id = itemId("partner", slug, null);
    const addedAt = typeof p.addedAt === "number" && p.addedAt > 0 ? new Date(p.addedAt).toISOString() : "";
    // Efter en rensning släpps bara det som bevisligen sparats senare in.
    if (cleared && !newer(addedAt, cleared)) { mark(key); continue; }
    if (!st.tombstones[id] && !isSaved(st, "partner", slug)) {
      st = saveItem(st, { kind: "partner", ref: slug, label: s(p.name) || slug, url: s(p.url, 300), verified: Boolean(p.verified), origin: "legacy", shortlisted: kortlista + added < KORTLISTA_MAX, addedAt: addedAt || now }, null, now);
      added++;
    }
    mark(key);
  }
  for (const c of legacy.calculations || []) {
    const toolId = s(c?.id, 80), rows = arr(c?.rows).filter((r) => r && typeof r.label === "string" && typeof r.value === "string");
    const key = `calc:${toolId}:${hash(JSON.stringify(rows))}`;
    if (!toolId || st.imported[key]) continue;
    if (cleared && !(s(c.savedAt, 40) > cleared.slice(0, 10))) { mark(key); continue; }
    if (!st.tombstones[artifactId(toolId, rows)]) st = saveArtifact(st, { toolId, title: s(c.product) || toolId, url: s(c.url, 300), rows, origin: "legacy", savedAt: s(c.savedAt, 40) || now.slice(0, 10) }, now);
    mark(key);
  }
  const product = s(legacy.product);
  // En produkt som besökaren själv valt i den nya planen (har tid) är inget äldre arv, och efter en rensning förs inget över.
  if (product && !cleared && !st.stamps["ctx.product"] && !st.imported[`product:${product}`]) {
    const known = LEGACY_PRODUCTS[product] ?? { ref: product.toLowerCase().replace(/[^a-z0-9]+/g, "-"), label: product, url: "" };
    if (!st.tombstones[itemId("ms_app", known.ref, null)] && !isSaved(st, "ms_app", known.ref)) st = saveItem(st, { kind: "ms_app", ...known, origin: "legacy" }, null, now);
    mark(`product:${product}`);
  }
  return st;
}
