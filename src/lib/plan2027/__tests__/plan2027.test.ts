import { describe, expect, it, vi } from "vitest";

vi.mock("@/integrations/supabase/client", () => ({ supabase: { functions: { invoke: () => Promise.resolve({ data: null, error: null }) } } }));
import {
  type PlanState, artifactId, clearAll, copyItem, createInitiative, deleteInitiative, emptyPlan, itemId, mergeFields, mergePlans, migrateLegacy, moveItem, parsePlanState,
  removeItem, removeRef, saveArtifact, saveItem, shortlistedPartners, stamp, updateInitiative, updateItem, upsertSystem,
} from "../model";
import { CONTEXT_KEY, PLAN_V1_KEY, PROFILE_KEY, SHORTLIST_KEY, localOwnerAction, mergeAccountState } from "../accountMerge";

const T = (n: number) => `2026-12-08T10:${String(n).padStart(2, "0")}:00.000Z`;
const bc = { kind: "ms_app" as const, ref: "business-central", label: "Business Central", url: "/businesscentral/" };
const sales = { kind: "ms_app" as const, ref: "sales", label: "Dynamics 365 Sales", url: "/d365sales/" };
const exflow = { kind: "isv" as const, ref: "exflow-bc", label: "ExFlow", url: "/isv/produkt/exflow-bc/" };
const partner = (slug: string) => ({ kind: "partner" as const, ref: slug, label: slug, url: `/partner/${slug}/`, verified: true });

describe("Min plan 2027: sparade alternativ och initiativ", () => {
  it("X: en ny besökare sparar en produkt utan att initiativ eller verksamhetsuppgifter skapas", () => {
    const p = saveItem(emptyPlan(), exflow, null, T(1));
    expect(p.items).toHaveLength(1);
    expect(p.items[0]).toMatchObject({ kind: "isv", initiativeId: null, relation: "saved", origin: "explicit" });
    expect(p.initiatives).toEqual([]);
    expect(p.systems).toEqual([]);
  });

  it("samma produkt sparas bara en gång i samma sammanhang", () => {
    const p = saveItem(saveItem(emptyPlan(), exflow, null, T(1)), exflow, null, T(2));
    expect(p.items).toHaveLength(1);
  });

  it("O: samma tilläggsprodukt används idag och utvärderas i ett annat initiativ", () => {
    let p = saveItem(emptyPlan(), exflow, null, T(1));
    p = updateItem(p, itemId("isv", "exflow-bc", null), { relation: "used_today" }, T(2));
    p = createInitiative(p, "i1", "Koncerngemensam fakturahantering", "addon", T(3));
    p = copyItem(p, itemId("isv", "exflow-bc", null), "i1", T(4));
    expect(p.items.map((i) => [i.initiativeId, i.relation])).toEqual([[null, "used_today"], ["i1", "evaluating"]]);
  });

  it("H: samma produkt kan ligga i flera initiativ", () => {
    let p = createInitiative(createInitiative(emptyPlan(), "a", "Nytt CRM", undefined, T(1)), "b", "Kundservice", undefined, T(1));
    p = saveItem(saveItem(p, sales, "a", T(2)), sales, "b", T(2));
    expect(p.items.map((i) => i.initiativeId)).toEqual(["a", "b"]);
  });

  it("L: fler än tre partners kan sparas, kortlistan rymmer tre", () => {
    let p = emptyPlan();
    ["a", "b", "c", "d", "e"].forEach((s, n) => { p = saveItem(p, { ...partner(s), shortlisted: n < 3 }, null, T(n)); });
    expect(p.items).toHaveLength(5);
    expect(shortlistedPartners(p).map((x) => x.ref)).toEqual(["a", "b", "c"]);
  });

  it("initiativets typ, läge och aktiviteter är oberoende och får vara okända", () => {
    let p = createInitiative(emptyPlan(), "a", "  Nytt CRM  ", undefined, T(1));
    expect(p.initiatives[0]).toMatchObject({ title: "Nytt CRM", activities: [] });
    expect(p.initiatives[0].type).toBeUndefined();
    expect(p.initiatives[0].phase).toBeUndefined();
    p = updateInitiative(p, "a", { activities: ["products", "partners", "business_case"] }, T(2));
    expect(p.initiatives[0].activities).toHaveLength(3);
    expect(p.initiatives[0].phase).toBeUndefined();
  });

  it("ett raderat initiativ lämnar kvar sina alternativ som osorterade", () => {
    let p = createInitiative(emptyPlan(), "a", "Nytt CRM", undefined, T(1));
    p = saveItem(p, sales, "a", T(2));
    p = deleteInitiative(p, "a", T(3));
    expect(p.initiatives).toEqual([]);
    expect(p.items.map((i) => [i.ref, i.initiativeId])).toEqual([["sales", null]]);
  });

  it("P: två kalkyler för samma produkt sparas utan att den första skrivs över", () => {
    let p = saveArtifact(emptyPlan(), { toolId: "bc-roi", title: "Business Central", url: "/roi/", rows: [{ label: "Användare", value: "50" }] }, T(1));
    p = saveArtifact(p, { toolId: "bc-roi", title: "Business Central", url: "/roi/", rows: [{ label: "Användare", value: "150" }] }, T(2));
    p = saveArtifact(p, { toolId: "bc-roi", title: "Business Central", url: "/roi/", rows: [{ label: "Användare", value: "150" }] }, T(3));
    expect(p.artifacts.map((a) => a.rows[0].value)).toEqual(["150", "50"]);
  });

  it("nöjdhet och avsikt är skilda, frivilliga uppgifter och flera system får plats", () => {
    let p = upsertSystem(emptyPlan(), { id: "s:1", category: "erp", name: "Business Central", satisfaction: "satisfied", intention: "explore" }, T(1));
    p = upsertSystem(p, { id: "s:2", category: "erp", name: "Visma" }, T(2));
    expect(p.systems).toHaveLength(2);
    expect(p.systems[0]).toMatchObject({ satisfaction: "satisfied", intention: "explore" });
    expect(p.systems[1].satisfaction).toBeUndefined();
    expect(parsePlanState(JSON.stringify(p)).systems[1].intention).toBeUndefined();
  });
});

describe("Min plan 2027: migrering av äldre uppgifter", () => {
  const legacy = {
    shortlist: [{ slug: "nab-solutions", name: "NAB Solutions", url: "/partner/nab-solutions/", verified: true, addedAt: Date.parse(T(0)) }],
    calculations: [{ id: "bc-roi", product: "Business Central", url: "/roi/", savedAt: "2026-11-01", rows: [{ label: "Användare", value: "50" }] }],
    product: "Business Central",
  };

  it("N: äldre uppgifter blir neutrala sparade alternativ, aldrig initiativ, nuläge eller val", () => {
    const p = migrateLegacy(emptyPlan(), legacy, T(5));
    expect(p.initiatives).toEqual([]);
    expect(p.systems).toEqual([]);
    expect(p.items.map((i) => [i.kind, i.ref, i.relation, i.origin, i.initiativeId])).toEqual([
      ["partner", "nab-solutions", "candidate", "legacy", null],
      ["ms_app", "business-central", "saved", "legacy", null],
    ]);
    expect(p.artifacts[0]).toMatchObject({ origin: "legacy", initiativeIds: [], savedAt: "2026-11-01" });
  });

  it("U: migreringen kan köras flera gånger utan dubbletter", () => {
    const once = migrateLegacy(emptyPlan(), legacy, T(5));
    const twice = migrateLegacy(migrateLegacy(once, legacy, T(6)), legacy, T(7));
    expect(twice).toEqual(once);
  });

  it("en äldre uppgift som tagits bort kommer inte tillbaka vid nästa migrering", () => {
    let p = migrateLegacy(emptyPlan(), legacy, T(5));
    p = removeRef(p, "partner", "nab-solutions", T(6));
    p = migrateLegacy(p, legacy, T(7));
    expect(p.items.some((i) => i.kind === "partner")).toBe(false);
  });

  it("T: efter en rensning förs äldre kopior inte in igen", () => {
    const cleared = clearAll(migrateLegacy(emptyPlan(), legacy, T(5)), T(8));
    expect(cleared.items).toEqual([]);
    const other = { ...legacy, shortlist: [...legacy.shortlist, { slug: "bisqo", name: "Bisqo", url: "/partner/bisqo/", addedAt: Date.parse(T(1)) }] };
    expect(migrateLegacy(cleared, other, T(9)).items).toEqual([]);
    const later = { shortlist: [{ slug: "columbus", name: "Columbus", url: "/partner/columbus/", addedAt: Date.parse(T(20)) }] };
    expect(migrateLegacy(cleared, later, T(21)).items.map((i) => i.ref)).toEqual(["columbus"]);
  });
});

describe("Min plan 2027: sammanslagning mellan enheter", () => {
  it("Q: olika partnerkandidater som sparats på två enheter behålls båda, samma sparas en gång", () => {
    const a = saveItem(saveItem(emptyPlan(), partner("fellowmind"), null, T(1)), partner("bisqo"), null, T(2));
    const b = saveItem(saveItem(emptyPlan(), partner("sirocco"), null, T(3)), partner("bisqo"), null, T(4));
    expect(mergePlans(a, b).items.map((i) => i.ref).sort()).toEqual(["bisqo", "fellowmind", "sirocco"]);
  });

  it("S: en produkt som tagits bort på en enhet återkommer inte vid synkning", () => {
    const shared = saveItem(emptyPlan(), exflow, null, T(1));
    const a = removeItem(shared, itemId("isv", "exflow-bc", null), T(5));
    const merged = mergePlans(a, shared);
    expect(merged.items).toEqual([]);
    expect(mergePlans(shared, merged).items).toEqual([]);
  });

  it("en produkt som sparas på nytt efter borttagning finns kvar", () => {
    const shared = saveItem(emptyPlan(), exflow, null, T(1));
    const removed = removeItem(shared, itemId("isv", "exflow-bc", null), T(2));
    const again = saveItem(removed, exflow, null, T(3));
    expect(mergePlans(again, removed).items).toHaveLength(1);
  });

  it("T: en rensning gäller även uppgifter som en annan enhet fortfarande har kvar", () => {
    const old = saveItem(createInitiative(emptyPlan(), "a", "Nytt CRM", undefined, T(1)), sales, "a", T(2));
    const merged = mergePlans(old, clearAll(old, T(9)));
    expect(merged.items).toEqual([]);
    expect(merged.initiatives).toEqual([]);
    expect(merged.clearedAt).toBe(T(9));
    const after = saveItem(merged, bc, null, T(10));
    expect(mergePlans(old, after).items.map((i) => i.ref)).toEqual(["business-central"]);
  });

  it("två olika initiativ från två enheter behålls, och ett omdöpt initiativ visar det andra namnet som avvikelse", () => {
    const base = createInitiative(emptyPlan(), "a", "Nytt CRM", undefined, T(1));
    const a = updateInitiative(base, "a", { title: "Nytt CRM 2027" }, T(2));
    const b = createInitiative(updateInitiative(base, "a", { title: "Säljstöd" }, T(3)), "b", "Budget", undefined, T(3));
    const merged = mergePlans(a, b);
    expect(merged.initiatives.map((i) => i.title).sort()).toEqual(["Budget", "Säljstöd"]);
    expect(merged.conflicts).toHaveLength(1);
    expect(merged.conflicts[0]).toMatchObject({ kept: "Säljstöd", other: "Nytt CRM 2027" });
  });

  it("R: samma verksamhetsuppgift ändrad på två enheter: den senaste gäller och den andra sparas som avvikelse", () => {
    const r = mergeFields({ industry: "Grossist" }, { industry: "Tillverkning" }, "ctx.", { "ctx.industry": T(5) }, { "ctx.industry": T(3) }, undefined, () => "Bransch");
    expect(r.merged).toEqual({ industry: "Grossist" });
    expect(r.conflicts[0]).toMatchObject({ label: "Bransch", kept: "Grossist", other: "Tillverkning" });
  });

  it("en uppgift som besökaren tagit bort senare än kontots värde förblir borttagen", () => {
    const r = mergeFields({}, { industry: "Tillverkning" }, "ctx.", { "ctx.industry": T(5) }, { "ctx.industry": T(3) }, undefined);
    expect(r.merged).toEqual({});
    expect(r.conflicts).toEqual([]);
  });

  it("uppgifter utan tid: kontots värde gäller som tidigare, det lokala visas som avvikelse", () => {
    const r = mergeFields({ size: "1-49", industry: "Grossist" }, { size: "50-99" }, "ctx.", {}, {}, undefined);
    expect(r.merged).toEqual({ size: "50-99", industry: "Grossist" });
    expect(r.conflicts).toHaveLength(1);
  });
});

describe("Min plan 2027: konto och äldre versioner", () => {
  const side = (plan: PlanState, keys: Record<string, string> = {}) => ({ keys, plan });

  it("V: en äldre version skriver bara äldre nycklar; nytt sparat finns kvar och äldre uppgifter förs in neutralt", () => {
    const local = saveItem(createInitiative(emptyPlan(), "a", "Nytt CRM", undefined, T(1)), sales, "a", T(2));
    const oldClient = { [SHORTLIST_KEY]: JSON.stringify([{ slug: "bisqo", name: "Bisqo", url: "/partner/bisqo/", verified: true, addedAt: Date.parse(T(3)) }]), [CONTEXT_KEY]: JSON.stringify({ industry: "Grossist & distribution" }) };
    const r = mergeAccountState(side(local), side(emptyPlan(), oldClient), T(9));
    expect(r.plan.initiatives.map((i) => i.title)).toEqual(["Nytt CRM"]);
    expect(r.plan.items.map((i) => [i.ref, i.origin, i.initiativeId])).toEqual([["sales", "explicit", "a"], ["bisqo", "legacy", null]]);
    expect(JSON.parse(r.keys[CONTEXT_KEY]!)).toEqual({ industry: "Grossist & distribution" });
  });

  it("R: motstridig bransch på två enheter ger en enda avvikelse, inget försvinner tyst", () => {
    const local = stamp(emptyPlan(), ["ctx.industry", "profile.company.industry"], T(5));
    const server = stamp(emptyPlan(), ["ctx.industry", "profile.company.industry"], T(7));
    const r = mergeAccountState(
      side(local, { [CONTEXT_KEY]: JSON.stringify({ industry: "Grossist" }), [PROFILE_KEY]: JSON.stringify({ company: { industry: "grossist" } }) }),
      side(server, { [CONTEXT_KEY]: JSON.stringify({ industry: "Tillverkning" }), [PROFILE_KEY]: JSON.stringify({ company: { industry: "tillverkning" } }) }),
      T(9),
    );
    expect(JSON.parse(r.keys[CONTEXT_KEY]!).industry).toBe("Tillverkning");
    expect(JSON.parse(r.keys[PROFILE_KEY]!).company.industry).toBe("tillverkning");
    expect(r.plan.conflicts).toHaveLength(1);
    expect(r.plan.conflicts[0]).toMatchObject({ label: "Bransch", kept: "Tillverkning", other: "Grossist" });
  });

  it("T: en rensning på kontot tömmer även den här enhetens äldre uppgifter", () => {
    const local = saveItem(emptyPlan(), bc, null, T(1));
    const keys = { [CONTEXT_KEY]: JSON.stringify({ industry: "Grossist" }), [PLAN_V1_KEY]: JSON.stringify({ area: "erp" }), "d365-kalkylator-utkast-v1": "[1]", [SHORTLIST_KEY]: JSON.stringify([{ slug: "bisqo", name: "Bisqo", url: "/partner/bisqo/", addedAt: Date.parse(T(0)) }]) };
    const r = mergeAccountState(side(local, keys), side(clearAll(emptyPlan(), T(8))), T(9));
    expect(r.plan.items).toEqual([]);
    expect(r.keys[CONTEXT_KEY]).toBeNull();
    expect(r.keys[PLAN_V1_KEY]).toBeNull();
    expect(r.keys["d365-kalkylator-utkast-v1"]).toBeNull();
  });

  it("artifactId är stabilt för samma siffror", () => {
    expect(artifactId("x", [{ label: "a", value: "1" }])).toBe(artifactId("x", [{ label: "a", value: "1" }]));
    expect(moveItem(saveItem(emptyPlan(), bc, null, T(1)), itemId("ms_app", "business-central", null), null, T(2)).items).toHaveLength(1);
  });
});

describe("Skydd mot överskrivning: verktyg fyller bara luckor", () => {
  it("fillBuyerContext ersätter aldrig en sparad bransch men fyller i en saknad storlek", async () => {
    const { fillBuyerContext, getBuyerContext, updateBuyerContext, setVisitContext, clearBuyerContext } = await import("@/lib/buyerContext");
    clearBuyerContext();
    updateBuyerContext({ industry: "Grossist & Distribution" });
    fillBuyerContext({ industry: "Tillverkningsindustri", size: "50-99" });
    expect(getBuyerContext()).toEqual({ industry: "Grossist & Distribution", size: "50-99" });
    // En inkommande länk gäller bara besöket och ändrar inget sparat.
    setVisitContext({ product: "Business Central" });
    expect(getBuyerContext().product).toBeUndefined();
  });
});

describe("Slutkontroll Etapp 3: kontobyte, rensning och förslag", () => {
  it("A: en plan som tillhör ett konto följer aldrig med till ett annat konto eller ligger kvar efter utloggning", () => {
    expect(localOwnerAction("konto-a", "konto-b")).toBe("wipe");
    expect(localOwnerAction("konto-a", null)).toBe("wipe");
    expect(localOwnerAction("konto-a", "konto-a")).toBe("keep");
  });

  it("A: en anonym plan följer med in i kontot som besökaren själv loggar in på", () => {
    expect(localOwnerAction(null, "konto-b")).toBe("adopt");
    expect(localOwnerAction(null, null)).toBe("keep");
  });

  it("B: en rensning lämnar bara tidpunkten kvar, inga märken som namnger det som var sparat", () => {
    const legacy = { shortlist: [{ slug: "nab-solutions", name: "NAB Solutions", url: "/partner/nab-solutions/", addedAt: Date.parse(T(0)) }], product: "Business Central" };
    let p = migrateLegacy(emptyPlan(), legacy, T(1));
    p = removeItem(saveItem(createInitiative(p, "a", "Hemligt initiativ", undefined, T(2)), exflow, "a", T(3)), itemId("isv", "exflow-bc", "a"), T(4));
    const cleared = clearAll(p, T(9));
    expect(cleared).toEqual({ ...emptyPlan(), clearedAt: T(9) });
    expect(JSON.stringify(cleared)).not.toMatch(/nab-solutions|Hemligt|exflow|Business Central/);
  });

  it("B: kontots äldre kopia för inte tillbaka märken eller innehåll efter en rensning, och upprepad migrering återställer inget", () => {
    const legacy = { shortlist: [{ slug: "nab-solutions", name: "NAB Solutions", url: "/partner/nab-solutions/", addedAt: Date.parse(T(0)) }], calculations: [{ id: "bc-roi", product: "Business Central", url: "/roi/", savedAt: "2026-11-01", rows: [{ label: "Användare", value: "50" }] }], product: "Business Central" };
    const before = saveItem(migrateLegacy(emptyPlan(), legacy, T(1)), sales, null, T(2));
    const merged = mergePlans(clearAll(before, T(9)), before);
    expect(merged).toEqual({ ...emptyPlan(), clearedAt: T(9) });
    expect(migrateLegacy(migrateLegacy(merged, legacy, T(10)), legacy, T(11)).items).toEqual([]);
    expect(migrateLegacy(merged, legacy, T(10)).artifacts).toEqual([]);
  });

  it("C: ett tests förslag sparas som bedömning och aldrig som besökarens svar, även när svaret är tomt", async () => {
    const { clearProfile, getBuyerProfile, setAnswer, suggestScopeApps, viewApps } = await import("@/lib/buyerProfile");
    clearProfile();
    suggestScopeApps(["finance", "scm"]);
    expect(getBuyerProfile().scope.apps).toBeUndefined();
    expect(viewApps(getBuyerProfile())).toEqual(["finance", "scm"]);
    setAnswer("scope", "apps", ["sales"]);
    suggestScopeApps(["customer_service"]);
    expect(getBuyerProfile().scope.apps).toEqual(["sales"]);
    expect(viewApps(getBuyerProfile())).toEqual(["sales", "finance", "scm", "customer_service"]);
  });

  it("D: bara en uppgift som ändrats på båda enheterna sedan senaste synkning är en avvikelse, en äldre kopia är det inte", () => {
    const base = createInitiative(emptyPlan(), "a", "Nytt CRM", undefined, T(1));
    const renamed = updateInitiative(base, "a", { title: "Nytt CRM 2027" }, T(5));
    // Enheten synkade T(3), har inte ändrat något sedan dess och får den andra enhetens nya namn.
    expect(mergePlans(base, renamed, T(3))).toMatchObject({ initiatives: [{ title: "Nytt CRM 2027" }], conflicts: [] });
    // Enheten bytte själv namn och kontot har kvar det gamla: också bara en äldre kopia.
    expect(mergePlans(renamed, base, T(3)).conflicts).toEqual([]);
    // Båda bytte namn efter T(3): senaste gäller och det andra visas.
    const other = updateInitiative(base, "a", { title: "Säljstöd" }, T(6));
    expect(mergePlans(renamed, other, T(3)).conflicts).toMatchObject([{ kept: "Säljstöd", other: "Nytt CRM 2027" }]);

    const field = (ls: string, ss: string) => mergeFields({ industry: "Grossist" }, { industry: "Tillverkning" }, "ctx.", { "ctx.industry": ls }, { "ctx.industry": ss }, undefined, () => "Bransch", T(3));
    expect(field(T(1), T(5))).toMatchObject({ merged: { industry: "Tillverkning" }, conflicts: [] });
    expect(field(T(5), T(1))).toMatchObject({ merged: { industry: "Grossist" }, conflicts: [] });
    expect(field(T(4), T(5))).toMatchObject({ merged: { industry: "Tillverkning" }, conflicts: [{ kept: "Tillverkning", other: "Grossist" }] });
  });
});

describe("Etapp 4B: verksamhetsbehov, underlagstyper och sparräknare", () => {
  const T1 = "2026-12-08T10:00:00.000Z", T2 = "2026-12-08T11:00:00.000Z";
  it("ett initiativ kan skapas utan behov och få ett behov senare, som också kan tas bort", async () => {
    const m = await import("../model");
    let st = m.createInitiative(m.emptyPlan(), "i1", "Modernare budget och prognos", undefined, T1);
    expect(st.initiatives[0].need).toBeUndefined();
    st = m.updateInitiative(st, "i1", { need: "  Vi arbetar med många Excel-filer.  " }, T2);
    expect(st.initiatives[0].need).toBe("Vi arbetar med många Excel-filer.");
    expect(m.parsePlanState(JSON.stringify(st)).initiatives[0].need).toBe("Vi arbetar med många Excel-filer.");
    st = m.updateInitiative(st, "i1", { phase: "frame" }, T2);
    expect(st.initiatives[0].need).toBe("Vi arbetar med många Excel-filer.");
    st = m.updateInitiative(st, "i1", { need: "" }, T2);
    expect("need" in st.initiatives[0]).toBe(false);
    const withNeed = m.createInitiative(m.emptyPlan(), "i2", "Nytt CRM", "new_solution", T1, "x".repeat(900));
    expect(withNeed.initiatives[0].need).toHaveLength(m.NEED_MAX);
  });
  it("behovet följer med vid sammanslagning mellan enheter", async () => {
    const m = await import("../model");
    const base = m.createInitiative(m.emptyPlan(), "i1", "Nytt CRM", undefined, T1);
    const other = m.updateInitiative(base, "i1", { need: "Säljarna saknar överblick." }, T2);
    expect(m.mergePlans(base, other).initiatives[0].need).toBe("Säljarna saknar överblick.");
  });
  it("underlagets typ följer verktyget: Behovsguiden, kravspecifikation, analys och kalkyl", async () => {
    const m = await import("../model");
    expect(m.artifactKind("behovsguide")).toBe("guide");
    expect(m.artifactKind("krav_sales")).toBe("requirements");
    expect(m.artifactKind("match_bc")).toBe("analysis");
    expect(m.artifactKind("roi_bc")).toBe("calculation");
    expect(m.artifactKind("kostnad")).toBe("calculation");
    // Ett underlag sparat före Etapp 4B, då alla hette kalkyl, får rätt typ när det läses.
    const old = { artifacts: [{ id: "a:krav_erp:1", kind: "calculation", toolId: "krav_erp", title: "Kravspecifikation", url: "/kravspecifikation", rows: [], savedAt: "2026-12-01" }] };
    expect(m.parsePlanState(JSON.stringify(old)).artifacts[0].kind).toBe("requirements");
  });
  it("ett nytt resultat från Behovsguiden blir en ny version och aldrig ett valt alternativ", async () => {
    const m = await import("../model");
    const first = { toolId: "behovsguide", title: "Behovsguiden: Business Central", url: "/kom-igang/", rows: [{ label: "Guidens förslag", value: "Business Central" }] };
    let st = m.saveArtifact(m.emptyPlan(), first, T1);
    st = m.saveArtifact(st, first, T2);
    expect(st.artifacts).toHaveLength(1);
    st = m.saveArtifact(st, { ...first, rows: [{ label: "Guidens förslag", value: "Finance & Supply Chain Management" }] }, T2);
    expect(st.artifacts.map((a) => a.kind)).toEqual(["guide", "guide"]);
    expect(st.artifacts.map((a) => a.rows[0].value)).toContain("Business Central");
    expect(st.items).toHaveLength(0);
    expect(st.systems).toHaveLength(0);
    st = m.removeArtifact(st, st.artifacts[0].id, T2);
    expect(st.artifacts).toHaveLength(1);
  });
  it("räknaren visar unika sparade alternativ: samma produkt i två initiativ räknas en gång, underlag och initiativ räknas inte", async () => {
    const m = await import("../model");
    expect(m.savedOptionCount(m.emptyPlan())).toBe(0);
    const sales = { kind: "ms_app" as const, ref: "sales", label: "Dynamics 365 Sales", url: "/d365sales/" };
    let st = m.createInitiative(m.createInitiative(m.emptyPlan(), "i1", "Nytt CRM", undefined, T1), "i2", "Kundservice", undefined, T1);
    st = m.saveItem(st, sales, "i1", T1);
    st = m.saveItem(st, sales, "i2", T1);
    st = m.saveItem(st, { kind: "partner", ref: "nab", label: "NAB Solutions", url: "/partner/nab/" }, null, T1);
    st = m.saveArtifact(st, { toolId: "roi_sales", title: "Kalkyl", url: "/x", rows: [{ label: "a", value: "1" }] }, T1);
    expect(st.items).toHaveLength(3);
    expect(m.savedOptionCount(st)).toBe(2);
    expect(m.savedOptionCount(m.removeRef(st, "ms_app", "sales", T2))).toBe(1);
    expect(m.savedOptionCount(m.clearAll(st, T2))).toBe(0);
  });
});
