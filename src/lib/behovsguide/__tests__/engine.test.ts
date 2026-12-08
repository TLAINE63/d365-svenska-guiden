import { describe, expect, it } from "vitest";
import { NEED_CARDS, type Answers } from "../config";
import { deepQuestions, deepScreens, engineData, evaluate, firstOpenScreen, level1Done, partnerRequestUrl, pruneAnswers, screensFor, statedData, summaryLines } from "../engine";
import { DEFAULT_RULES, parseGuideRules } from "../rules";

// Testpersonerna i instruktion 2.3. Värdena är personernas svar, uttryckta med alternativens id.
const base = (extra: Answers): Answers => ({ industry: ["tillverkning"], why: ["vaxer"], phase: ["jamfor_losningar"], timeline: ["6_12m"], ...extra });
const T1 = base({ g1: ["byta"], g2: ["erp"], erpScope: ["hela"], sysErp: ["fortnox"], employees: ["10_49"], users: ["10_49"], companies: ["ett"] });
const T2 = base({ g1: ["byta"], g2: ["erp"], erpScope: ["ekonomi", "lager", "produktion"], priority: ["ekonomi"], sysErp: ["ax"], employees: ["1000"], users: ["500"], companies: ["lander_olika"] });
const T2deep: Answers = { ...T2, a1: ["koncern", "valutor"], a2: ["flera_lager", "plock"], a3: ["recept"] };

describe("Behovsguiden 2.3: skärmflöde", () => {
  it("T1 når resultatet på högst sex skärmar, utan prioriteringsskärm när bara ett område är valt", () => {
    expect(screensFor(T1).map((s) => s.step)).toEqual(["skarm1", "skarm2A", "skarm3", "skarm5", "skarm6"]);
    expect(level1Done(T1)).toBe(true);
  });
  it("visar aldrig fler än sex skärmar, oavsett väg", () => {
    for (const a of [T2, base({ g1: ["problem"], g2: ["bada"], problems: ["bokslut", "leads_tappas", "tekniker"] }), base({ g1: ["utveckla"], g2: ["bada"], u1: ["saknas"], u2: ["ekonomi", "salj"] })]) {
      expect(screensFor(a).length).toBeLessThanOrEqual(6);
    }
  });
  it("T7: kortet Tillverkning förifyller skärm 1 och Produktion på skärm 2, och guiden börjar på skärm 3", () => {
    const card = NEED_CARDS.find((c) => c.key === "tillverkning")!;
    const a: Answers = { g1: [card.g1!], g2: [card.g2], erpScope: card.erpScope! };
    expect(a.erpScope).toEqual(["produktion"]);
    expect(screensFor(a)[firstOpenScreen(a)].step).toBe("skarm3");
  });
  it("korten Flera områden och Vet inte ännu börjar på skärm 1 med ämnet förvalt", () => {
    for (const key of ["flera", "vet_inte"]) {
      const card = NEED_CARDS.find((c) => c.key === key)!;
      expect(card.g1).toBeUndefined();
      expect(firstOpenScreen({ g2: [card.g2] })).toBe(0);
    }
  });
  it("T8: för Utveckla visas nuläget före frågorna om vad som ska utvecklas", () => {
    expect(screensFor({ g1: ["utveckla"], g2: ["erp"] }).map((s) => s.step).slice(0, 3)).toEqual(["skarm1", "skarm3", "skarm2D"]);
  });
  it("för AI ingår nuläget i skärm 2 och skärm 3 hoppas över", () => {
    expect(screensFor({ g1: ["utforska"], g2: ["ai"] }).map((s) => s.step)).toEqual(["skarm1", "skarm2E", "skarm5", "skarm6"]);
  });
  it("ändrat ämne på skärm 1 tar bort svar som hörde till den gamla vägen", () => {
    const a = pruneAnswers({ ...T1, g2: ["crm"] });
    expect(a.erpScope).toBeUndefined();
    expect(level1Done(a)).toBe(false);
  });
  it("fördjupningen har högst fem skärmar och frågar inte A4 när bedömningen redan är klar", () => {
    expect(deepScreens(T2).length).toBeLessThanOrEqual(5);
    expect(deepQuestions(T2).map((q) => q.id)).toEqual(["a1", "a2", "a3"]);
  });
});

describe("Behovsguiden 2.3: rekommendation för testpersonerna", () => {
  it("T1: Business Central, Preliminär, med inköp, order och lager som omfattning att kartlägga", () => {
    const r = evaluate(T1);
    expect(r).toMatchObject({ kind: "product", title: "Dynamics 365 Business Central", strength: "preliminar" });
    expect(r.scopeToMap).toEqual(["Inköp och order", "Lager och logistik"]);
    expect(r.alternatives.map((x) => x.label)).toContain("Finance & Supply Chain Management");
    expect(r.actionPlan[0].label).toBe("Gör kravspecifikationen klar");
  });
  it("T2: Finance & Supply Chain Management, Preliminär efter nivå 1 och Stark efter fördjupningen", () => {
    expect(evaluate(T2)).toMatchObject({ title: "Dynamics 365 Finance & Supply Chain Management", strength: "preliminar" });
    expect(evaluate(T2deep)).toMatchObject({ title: "Dynamics 365 Finance & Supply Chain Management", strength: "stark", deepDone: true });
  });
  it("T3: Dynamics 365 passar kanske inte just nu", () => {
    const r = evaluate({ g1: ["utforska"], g2: ["vet_inte"], problems: ["rapporter"], sysErp: ["fortnox"], industry: ["annan"], employees: ["lt10"], users: ["lt10"], companies: ["ett"], why: ["inget"], phase: ["undersoker"] });
    expect(r).toMatchObject({ kind: "not_now", title: "Dynamics 365 passar kanske inte just nu", message: DEFAULT_RULES.notNow.textSmall });
    expect(r.messageLinks.map((l) => l.href)).toEqual(["/beslutsmognad/", "/upphandlingsguiden/"]);
  });
  it("3.5 b: tidigt i processen med bara ett område ger samma huvudbudskap, men inte med en konkret orsak", () => {
    const early = base({ g1: ["byta"], g2: ["erp"], erpScope: ["ekonomi"], sysErp: ["visma"], employees: ["50_249"], users: ["10_49"], companies: ["ett"], why: ["inget"], phase: ["undersoker"] });
    expect(evaluate(early)).toMatchObject({ kind: "not_now", message: DEFAULT_RULES.notNow.textEarly });
    expect(evaluate({ ...early, why: ["vaxer"] }).kind).toBe("product");
  });
  it("T4: Sales med Customer Insights som komplement", () => {
    const r = evaluate(base({ g1: ["byta"], g2: ["crm"], crmScope: ["salj", "marknad"], priority: ["salj"], sysErp: ["annat"], sysCrm: ["salesforce"], employees: ["50_249"], users: ["10_49"], companies: ["ett"], s1: ["b2b", "langa"], s2: ["overblick"], s3: ["20_49"] }));
    expect(r).toMatchObject({ kind: "product", title: "Dynamics 365 Sales" });
    expect(r.complements.map((c) => c.label)).toContain("Customer Insights");
  });
  it("T5: Project Operations efter fördjupningen, med branschlösningar som alternativ", () => {
    const a = base({ g1: ["byta"], g2: ["erp"], erpScope: ["projekt"], sysErp: ["visma"], industry: ["konsulttjanster"], employees: ["50_249"], users: ["50_149"], companies: ["ett"] });
    expect(evaluate(a).title).toBe("Projekt i Business Central");
    const r = evaluate({ ...a, a1: ["vanlig"], p1: ["konsult", "fastpris"], p2: ["bemanning"] });
    expect(r.title).toBe("Dynamics 365 Project Operations");
    expect(r.alternatives.map((x) => x.label)).toContain("Branschlösningar för projekt");
  });
  it("T6: lösning i åtanke som skiljer sig från rekommendationen förklaras med de två tyngsta svaren", () => {
    const r = evaluate({ ...T2, inMind: ["bc"] });
    expect(r.title).toBe("Dynamics 365 Finance & Supply Chain Management");
    expect(r.inMindComment).toContain("Ni nämnde Business Central.");
    expect(r.inMindComment).toContain("framför allt eftersom ni är 500 eller fler användare och ni har bolag i flera länder");
    expect(evaluate({ ...T1, inMind: ["bc"] }).inMindComment).toBe("Det stämmer med det ni redan tittar på.");
    expect(evaluate({ ...T1, inMind: ["annat"] }).inMindComment).toBeUndefined();
  });
  it("T8: utveckla nuvarande lösning, befintlig kund bekräftad och second opinion bland nästa steg", () => {
    const r = evaluate(base({ g1: ["utveckla"], g2: ["erp"], sysErp: ["bc"], u1: ["inte_fullt_ut"], u2: ["ekonomi"], employees: ["50_249"], users: ["10_49"], companies: ["ett"] }));
    expect(r).toMatchObject({ kind: "develop", title: "Utveckla er nuvarande lösning", existingCustomerConfirmed: true, secondOpinion: true });
    expect(r.actionPlan.map((x) => x.href)).toContain("/second-opinion/");
  });
  it("T9: se över partnerrelationen, med guiden om att byta partner", () => {
    const r = evaluate(base({ g1: ["utveckla"], g2: ["erp"], sysErp: ["bc"], u1: ["partnern"], u2: ["ekonomi"], employees: ["50_249"], users: ["10_49"], companies: ["ett"] }));
    expect(r).toMatchObject({ kind: "partner_review", title: "Se över partnerrelationen" });
    expect(r.messageLinks.map((l) => l.href)).toContain("/guider/byta-dynamics-partner/");
  });
  it("gammalt NAV ger modernisering till Business Central", () => {
    const r = evaluate(base({ g1: ["utveckla"], g2: ["erp"], sysErp: ["nav"], u1: ["gammalt"], u2: ["ekonomi"], employees: ["50_249"], users: ["10_49"], companies: ["ett"], phase: ["bestamt"] }));
    expect(r).toMatchObject({ kind: "modernize", title: "Modernisera till Business Central", existingCustomerConfirmed: false });
    expect(r.actionPlan[0].label).toBe("Kartlägg anpassningar och integrationer i nuvarande system");
  });
  it("T10: Business Central som huvudspår och Sales som alternativ, inte komplement", () => {
    const r = evaluate(base({ g1: ["byta"], g2: ["bada"], erpScope: ["ekonomi"], crmScope: ["salj"], priority: ["ekonomi"], sysErp: ["visma"], sysCrm: ["inget"], employees: ["10_49"], users: ["lt10"], companies: ["ett"] }));
    expect(r.title).toBe("Dynamics 365 Business Central");
    expect(r.alternatives.map((x) => x.label)).toContain("Sales");
    expect(r.complements.map((c) => c.label)).not.toContain("Sales");
    expect(r.why).toContain(DEFAULT_RULES.texts.bcSalesEnough);
  });
  it("T11: mest Vet inte ger Osäker rekommendation och fler frågor till partners", () => {
    const r = evaluate({ g1: ["problem"], g2: ["vet_inte"], problems: ["vet_inte"], sysErp: ["vet_inte"], industry: ["annan"], employees: ["50_249"], users: ["vet_inte"], companies: ["vet_inte"], why: ["annat"], phase: ["bestamt"], timeline: ["vet_inte"] });
    expect(r.strength).toBe("osaker");
    expect(r.openQuestions.length).toBeGreaterThanOrEqual(4);
  });
  const T13: Answers = { g1: ["utforska"], g2: ["ai"], aiUses: ["kundservice", "ekonomi"], sysErp: ["bc"], sysCrm: ["d365"], industry: ["tillverkning"], employees: ["50_249"], users: ["10_49"], companies: ["ett"], why: ["ai"], phase: ["undersoker"], ai2: ["m365"], ai3: ["spritt"], ai4: ["nej"] };
  it("T13: AI-spåret med underlaget som huvudbudskap, riktlinjer först och frågor om kostnad och behörigheter", () => {
    const r = evaluate(T13);
    expect(r).toMatchObject({ kind: "ai", title: "AI i er nuvarande miljö", message: DEFAULT_RULES.texts.aiDataFirst });
    expect(r.ai!.useCases.map((u) => u.suggestion)).toEqual(["Agenter och Copilot i Customer Service eller Contact Center", "Inbyggda Copilot-funktioner och agenter i Business Central, till exempel för utlägg och fakturor"]);
    expect(r.actionPlan[0].label).toBe("Ta fram riktlinjer för AI-användning");
    expect(r.openQuestions).toEqual(expect.arrayContaining(r.ai!.partnerQuestions));
    expect(partnerRequestUrl(T13, r)).toContain("kompetens=ai");
    expect(deepQuestions(T13).map((q) => q.id)).toEqual(["ai2", "ai3", "ai4"]);
  });
  it("T14: rakt besked när nuvarande system inte är Microsoft-baserade", () => {
    const r = evaluate({ ...T13, sysErp: ["visma"], sysCrm: ["hubspot"], ai3: ["samlat"], ai4: ["ja"] });
    expect(r.message).toBe(DEFAULT_RULES.texts.aiNotMicrosoft);
  });
  it("T15: Business Central som huvudspår, AI1 i fördjupningen, AI-sektion och sista punkt om första användningsfall", () => {
    const a = { ...T1, why: ["vaxer", "ai"] };
    const r = evaluate(a);
    expect(r.title).toBe("Dynamics 365 Business Central");
    expect(r.ai).toBeDefined();
    expect(deepQuestions(a).map((q) => q.id)).toContain("ai1");
    expect(r.actionPlan.at(-1)!.label).toBe("Välj ett första användningsfall för AI när grundlösningen är på plats");
    expect(evaluate(T1).ai).toBeUndefined();
  });
  it("3.2: två indikatorer är oklart, skiljefrågan A4 avgör och Vet inte ger Osäker", () => {
    const two = base({ g1: ["byta"], g2: ["erp"], erpScope: ["ekonomi"], sysErp: ["sap"], employees: ["250_999"], users: ["150_499"], companies: ["flera_sverige"] });
    expect(evaluate(two).title).toBe("Dynamics 365 Business Central eller Dynamics 365 Finance & Supply Chain Management");
    expect(deepQuestions(two).map((q) => q.id)).toEqual(["a1", "a4"]);
    expect(evaluate({ ...two, a1: ["vanlig"], a4: ["komplext"] }).title).toBe("Dynamics 365 Finance & Supply Chain Management");
    expect(evaluate({ ...two, a1: ["vanlig"], a4: ["snabbt"] }).title).toBe("Dynamics 365 Business Central");
    expect(evaluate({ ...two, a1: ["vanlig"], a4: ["vet_inte"] }).strength).toBe("osaker");
  });
  it("visar aldrig procent eller poäng i resultatet", () => {
    for (const a of [T1, T2deep, T13]) expect(JSON.stringify(evaluate(a))).not.toMatch(/\d\s?%|poäng/);
  });
});

describe("Behovsguiden 2.3: data och regler", () => {
  it("håller uppgivet och härlett isär med prefixen stated_ och engine_", () => {
    const stated = statedData(T1), engine = engineData(evaluate(T1));
    expect(Object.keys(stated).every((k) => k.startsWith("stated_"))).toBe(true);
    expect(Object.keys(engine).every((k) => k.startsWith("engine_"))).toBe(true);
    expect(stated).toMatchObject({ stated_stage: "5", stated_systems: "Affärssystem: Fortnox" });
    expect(engine).toMatchObject({ engine_recommendation: "Dynamics 365 Business Central", engine_strength: "Preliminär" });
    expect(Object.keys(stated).length).toBeLessThanOrEqual(12);
  });
  it("förifyller partnerförfrågan bara med entydiga värden, och aldrig med svar utöver de fasta fälten", () => {
    const url = partnerRequestUrl(T1, evaluate(T1));
    expect(url).toContain("produkt=business-central");
    expect(url).toContain("bransch=tillverkning");
    expect(url).toContain("tidplan=6-12+m%C3%A5n");
    expect(url).not.toContain("storlek="); // 10–49 anställda spänner över två av formulärets val
    expect(partnerRequestUrl({ ...T1, employees: ["lt10"] }, evaluate(T1))).toContain("storlek=1-24");
  });
  it("resultatmejlets rader börjar med huvudspår och styrka", () => {
    expect(summaryLines(evaluate(T1))[0]).toBe("Dynamics 365 Business Central (Preliminär rekommendation)");
  });
  it("regler från admin ersätter startvärdena, och ogiltiga värden ignoreras", () => {
    const rules = parseGuideRules(JSON.stringify({ fscm: { bcMax: 0, fscmMin: 1, userBands: "fel" }, notNow: { textSmall: "kort" } }));
    expect(rules.fscm).toMatchObject({ bcMax: 0, fscmMin: 1, userBands: DEFAULT_RULES.fscm.userBands });
    expect(rules.notNow.textSmall).toBe(DEFAULT_RULES.notNow.textSmall);
    const one = base({ g1: ["byta"], g2: ["erp"], erpScope: ["ekonomi"], sysErp: ["sap"], employees: ["50_249"], users: ["10_49"], companies: ["ett"] });
    expect(evaluate(one).title).toBe("Dynamics 365 Business Central");
    expect(evaluate(one, rules).title).toBe("Dynamics 365 Finance & Supply Chain Management");
    expect(parseGuideRules({ fscm: { bcMax: 5, fscmMin: 2 } }).fscm).toMatchObject({ bcMax: 1, fscmMin: 3 });
    expect(parseGuideRules("inte json")).toBe(DEFAULT_RULES);
  });
});

describe("bransch från branschsidans länk", () => {
  it("godtar bara sajtens standardbranscher", async () => {
    const { industryFromParam } = await import("../prefill");
    expect(industryFromParam("livsmedel-processindustri")).toBe("livsmedel-processindustri");
    expect(industryFromParam(" Tillverkning ")).toBe("tillverkning");
    expect(industryFromParam("finns-inte")).toBeUndefined();
    expect(industryFromParam("<script>")).toBeUndefined();
    expect(industryFromParam("annan")).toBeUndefined();
    expect(industryFromParam(null)).toBeUndefined();
  });
});
