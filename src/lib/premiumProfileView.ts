import { STANDARD_INDUSTRIES } from "@/data/standardIndustries";
import { REVENUE_BANDS, contiguousGroups } from "@/lib/segmentRange";
/**
 * Skrivskyddat presentationslager för Premiumprofil 2027 (prototyp).
 * Sammanställer bara partnerns redan registrerade uppgifter: inget skrivs tillbaka,
 * inget hämtas från ett annat produktområde och inget påverkar urval eller ordning.
 */

export interface CustomerCase {
  customer: string;
  url: string;
}

export interface CaseSplit {
  /** Namngiven kund med länk till partnerns eget kundcase. */
  cases: CustomerCase[];
  /** Namngivna kundreferenser utan registrerat kundcase. */
  references: string[];
  /** Länk som inte hör till en enskild kund, t.ex. partnerns kundsida. */
  overviewUrl: string | null;
}

const slugify = (v: string) =>
  v.toLowerCase().replace(/\b(ab|group|sweden|sverige)\b/g, " ").replace(/[åä]/g, "a").replace(/ö/g, "o").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

/** Skiljer fullständiga kundcase (namn + länk) från namngivna referenser. Kopplar bara ihop det som bevisligen hör ihop. */
export function splitCasesAndReferences(examples: string[] | null | undefined, links: string[] | null | undefined): CaseSplit {
  const names = Array.from(new Set((examples || []).map((n) => n.trim()).filter(Boolean)));
  const urls = Array.from(new Set((links || []).map((u) => u.trim()).filter((u) => /^https?:\/\//.test(u))));
  const cases: CustomerCase[] = [];
  const unmatched: string[] = [];
  for (const url of urls) {
    let path = "";
    try { path = new URL(url).pathname.toLowerCase(); } catch { continue; }
    const customer = names.find((n) => slugify(n).length > 2 && path.includes(slugify(n)) && !cases.some((c) => c.customer === n));
    if (customer) cases.push({ customer, url }); else unmatched.push(url);
  }
  return { cases, references: names.filter((n) => !cases.some((c) => c.customer === n)), overviewUrl: unmatched[0] ?? null };
}

export interface EvidenceItem { kind: "case" | "reference"; customer: string; url: string | null }

/** Kunderfarenheter i visningsordning: fullständiga kundcase först, sedan namngivna referenser. Typen följer med så att de aldrig blandas ihop. */
export function customerEvidence(split: CaseSplit): EvidenceItem[] {
  return [...split.cases.map((c) => ({ kind: "case" as const, customer: c.customer, url: c.url })), ...split.references.map((r) => ({ kind: "reference" as const, customer: r, url: null }))];
}

export type ProfileModule = "produktbredd" | "branschlosning" | "erbjudande" | "leverans" | "bransch" | "tillagg" | "forvaltning" | "ai";

/** Modulordning efter partnerns faktiska erbjudande: egen branschlösning först, annars produktbredd, annars erbjudande och leveransmodell. */
export function moduleOrder(input: { productAreas: number; hasIndustrySolution: boolean }): ProfileModule[] {
  const single = input.productAreas <= 1;
  const lead: ProfileModule[] = input.hasIndustrySolution ? ["branschlosning", "erbjudande"] : single ? ["erbjudande", "leverans"] : ["produktbredd", "erbjudande"];
  const rest: ProfileModule[] = ["bransch", "tillagg", "leverans", "forvaltning", "ai"];
  return [...lead, ...rest.filter((m) => !lead.includes(m))];
}

export interface QuestionInput {
  productLabel: string;
  productAreas: number;
  caseCount: number;
  referenceCount: number;
  industrySolutionName: string | null;
  /** Partnerns egna texter för produktområdet; används bara för att välja fråga, aldrig för att påstå något. */
  partnerText: string;
  international: boolean;
  hasAiProfile: boolean;
}

/** d365.se:s frågor att ställa inför partnerbeslutet. Fast, redaktionellt underhållen lista; uppgifterna styr bara vilka som visas. */
export function editorialQuestions(i: QuestionInput): string[] {
  const q: string[] = [];
  if (i.caseCount === 0 && i.referenceCount === 0) q.push("Be om två till tre referenskunder i er bransch och storlek. Inga kundcase är registrerade på profilen.");
  else if (i.caseCount === 0) q.push("Be att få tala med en av de namngivna referenskunderna om hur införandet gick.");
  if (i.industrySolutionName) q.push(`Vad ingår i standard i ${i.industrySolutionName}, och vad kräver anpassning eller tillägg hos er?`);
  if (/fast pris|fast scope|paketera/i.test(i.partnerText)) q.push("Vad ingår i fast pris och fast omfattning, och hur hanteras ändringar under projektet?");
  if (i.productAreas > 1) q.push(`Vilket team ansvarar för ${i.productLabel}, och hur samarbetar det med partnerns övriga produktområden?`);
  q.push("Vilka konsulter skulle bemanna just ert projekt, och vilken erfarenhet har de av er bransch?");
  if (i.international) q.push("I vilka länder levererar partnern med eget team, och var används underleverantörer?");
  if (i.hasAiProfile) q.push("Vilka AI- och Copilot-funktioner har partnern infört hos kund, och vad blev effekten?");
  q.push("Hur ser förvaltningen ut efter driftstart: svarstider, namngivet team och kostnad?");
  return q.slice(0, 5);
}

export type NextStep = "spara" | "jamfor" | "radgivning" | "kontakt";

/** Primärt nästa steg efter sammanhang: jämför när flera partner är sparade, kontakt när partnern redan är sparad, annars spara. */
export function primaryNextStep(input: { saved: boolean; savedCount: number }): NextStep {
  if (input.savedCount >= 2) return "jamfor";
  return input.saved ? "kontakt" : "spara";
}

/** Första meningen ur en längre partnertext, som kort sammanfattning före fördjupning. */
export function firstSentence(text?: string | null, max = 220): string | null {
  const t = (text || "").replace(/\s+/g, " ").trim();
  if (!t) return null;
  const m = t.match(/^.*?[.!?](?=\s|$)/);
  const s = (m ? m[0] : t).trim();
  return s.length > max ? `${s.slice(0, max - 1).replace(/\s+\S*$/, "")}…` : s;
}

const REVENUE_BOUNDS: [string, number, number | null][] = [["1-24 MSEK", 1, 25], ["25-99 MSEK", 25, 100], ["100-499 MSEK", 100, 500], ["500-999 MSEK", 500, 1000], ["1.000-4.999 MSEK", 1000, 5000], [">5.000 MSEK", 5000, null]];
const mkr = (n: number) => (n >= 1000 ? `${String(n / 1000).replace(".", ",")}\u00A0Mdkr` : `${n}\u00A0Mkr`);

/** Sammanhängande omsättningsintervall visas som ett spann ("100 Mkr–5 Mdkr"). Luckor eller okända värden ger null, så listan visas som den är. */
export function revenueSpan(bands: string[] | null | undefined): string | null {
  const groups = contiguousGroups(REVENUE_BANDS, bands);
  const idx = groups[0] || [];
  if (groups.length !== 1 || idx.length < 2 || (bands || []).some((b) => !REVENUE_BANDS.includes(b))) return null;
  const from = REVENUE_BOUNDS[idx[0]][1];
  const to = REVENUE_BOUNDS[idx[idx.length - 1]][2];
  return to === null ? `Från ${mkr(from)}` : `${mkr(from)}–${mkr(to)}`;
}

export interface ShowcaseIndustry {
  name: string;
  /** Sajtens branschsida; null när branschen inte finns i standardlistan. */
  slug: string | null;
  summary: string | null;
  /** Hela beskrivningen, bara när den är längre än sammanfattningen. */
  pitch: string | null;
  apps: { name: string; url?: string }[];
}

/**
 * Fokusbranscher för valt produktområde (högst tre). Tar bara emot produktens egna branscher;
 * beskrivning och branschlösning kopplas på exakt branschnamn och hittas aldrig på.
 */
export function industryShowcase(
  industries: string[] | null | undefined,
  pitches: { industry: string; text: string }[],
  apps: { name: string; url?: string; industry?: string }[],
): ShowcaseIndustry[] {
  return Array.from(new Set((industries || []).filter(Boolean))).slice(0, 3).map((name) => {
    const text = pitches.find((x) => x.industry === name)?.text?.trim() || null;
    const summary = firstSentence(text, 200);
    return {
      name,
      slug: STANDARD_INDUSTRIES.find((i) => i.name === name)?.slug ?? null,
      summary,
      pitch: text && summary !== text ? text : null,
      apps: apps.filter((a) => a.industry === name).map((a) => ({ name: a.name, url: a.url })),
    };
  });
}

/** Väljer samma bildvariant varje gång för samma nyckel (partner och bransch), jämnt spritt över antalet varianter. */
export function pickVariant(seed: string, count: number): number {
  if (count <= 1) return 0;
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return h % count;
}

/** Varumärkesnamnet i rubriker: bolagsformen "AB" tas bort, allt annat lämnas orört. */
export function brandName(name: string): string {
  return name.trim().replace(/\s+AB$/i, "") || name.trim();
}

/** Svensk genitiv för partnernamn: "Bisqos", men "Columbus" och "4PS" utan extra s. */
export function genitive(name: string): string {
  return /[sxz]$/i.test(name) ? name : `${name}s`;
}

export interface ProfileContact { name: string; email: string; phone: string; photo: string }
export interface ContactEntry { contact: ProfileContact; roles: string[] }

/**
 * Partnerns kontaktpersoner utan upprepning: huvudkontakten först, sedan en per produktområde.
 * Samma person med flera roller visas en gång med alla sina roller.
 */
export function profileContacts(main: ProfileContact | null, areas: { label: string; contact: ProfileContact | null }[]): ContactEntry[] {
  const key = (c: ProfileContact) => (c.name || c.email || c.phone).toLowerCase().replace(/\s+/g, " ").trim();
  const out: ContactEntry[] = [];
  const add = (c: ProfileContact | null, role: string) => {
    if (!c || !key(c)) return;
    const hit = out.find((e) => key(e.contact) === key(c));
    if (!hit) { out.push({ contact: c, roles: [role] }); return; }
    if (!hit.roles.includes(role)) hit.roles.push(role);
    (["email", "phone", "photo"] as const).forEach((f) => { if (!hit.contact[f] && c[f]) hit.contact = { ...hit.contact, [f]: c[f] }; });
  };
  add(main, "Huvudkontakt");
  areas.forEach((a) => add(a.contact, a.label));
  return out;
}

export interface DeliveryPhase { title: string; summary: string; full: string | null }

/** Samarbetet i tidsordning: införande, efter driftstart, vidareutveckling. Bara faser som partnern har beskrivit visas, utan antaganden. */
export function deliveryPhases(dp: { deliveryModel?: string; managedServices?: string; furtherDevelopment?: string }): DeliveryPhase[] {
  return ([["Införandet", dp.deliveryModel], ["Efter driftstart", dp.managedServices], ["När behoven förändras", dp.furtherDevelopment]] as const).flatMap(([title, text]) => {
    const kept = supportedText(text);
    const summary = firstSentence(kept);
    return kept && summary ? [{ title, summary, full: kept !== summary ? kept : null }] : [];
  });
}

/** Formuleringar som visar att en mening är en slutsats ur ett underlag, inte en uppgift från partnern. */
const UNSUPPORTED = /\b(troligen|sannolikt|förmodligen|indikerar|tyder på|bedöms|kan antas|antas)\b|i underlaget|ur underlaget|beskrivs inte|framgår inte|specificeras inte|saknas i/i;

/** Behåller bara meningar som är rena uppgifter. Antaganden och noteringar om vad som saknas visas aldrig som partnerns ord. */
export function supportedText(text?: string | null): string | null {
  const kept = (text || "").replace(/\s+/g, " ").trim().split(/(?<=[.!?])\s+/).filter((s) => s && !UNSUPPORTED.test(s));
  return kept.length ? kept.join(" ") : null;
}

const words = (v: string) => new Set(v.toLowerCase().replace(/[^a-zåäö0-9& ]+/g, " ").split(/\s+/).filter((w) => w.length > 2));

/**
 * Kompetenspunkter under inledningen: så många som partnern faktiskt har, utan dem som redan står i inledningen
 * och utan uppgifter som säger emot registrerade kontorsorter.
 */
export function distinctPoints(points: string[] | null | undefined, shownAbove: string[], officeCount: number): string[] {
  const above = shownAbove.map(words);
  return Array.from(new Set((points || []).map((p) => p.trim()).filter(Boolean))).filter((p) => {
    if (officeCount <= 1 && /flera orter|flera kontor/i.test(p)) return false;
    const w = words(p);
    return !above.some((a) => { const shared = [...w].filter((x) => a.has(x)).length; return shared / Math.max(1, Math.min(w.size, a.size)) >= 0.8 && Math.abs(w.size - a.size) <= 2; });
  });
}

/** AI-avsnittet visas bara när partnern har registrerat innehåll i sin AI-profil; en tom profil räknas inte. */
export function hasAiContent(profile: unknown): boolean {
  const p = (profile || {}) as { use_cases?: unknown[]; capabilities?: unknown[]; description?: string | null };
  return Boolean(p.use_cases?.length || p.capabilities?.length || p.description?.trim());
}

/** Branschen på en egen lösning visas bara när den är en av sajtens standardbranscher; annars är kopplingen inte fastställd. */
export function knownIndustry(name?: string | null): string | null {
  return name && STANDARD_INDUSTRIES.some((i) => i.name === name) ? name : null;
}
