/**
 * Skydd mot inaktuella redaktionella texter. d365.se:s rubrik, ingress, punkter och partnerspecifika frågor
 * (partnerBrandThemePrototype.ts) jämförs med partnerns aktuella registrerade uppgifter. Ett påstående om
 * produkt, bransch, kundstorlek, geografi eller kontor som saknar stöd i registret visas inte; i stället
 * används en reservformulering byggd enbart av registrerade uppgifter. Samma kontroll används av
 * scripts/check-editorial-partner-copy.ts, så att redaktionen ser exakt det besökaren inte längre får se.
 * Ingen text genereras med AI och partnerns uppgifter ändras aldrig.
 */
const TERMS: { re: RegExp; label: string; ok: (f: Facts) => boolean }[] = [
  { re: /business central/i, label: "Business Central", ok: (f) => f.apps.includes("business central") },
  { re: /f&scm|finance|supply chain/i, label: "F&SCM", ok: (f) => /finance|supply chain|f&scm/.test(f.apps) },
  { re: /\bcrm\b|\bsales\b|kundservice|customer service|field service/i, label: "CRM", ok: (f) => /sales|customer|field service|contact center|marketing/.test(f.apps) },
  { re: /power platform/i, label: "Power Platform", ok: (f) => f.apps.includes("power platform") || f.comp.includes("power platform") || f.comp.includes("power-platform") },
  { re: /tillverk|industri(?!lösning)/i, label: "tillverkning", ok: (f) => f.ind.includes("tillverkning") },
  { re: /grossist|distribution/i, label: "grossist/distribution", ok: (f) => f.ind.includes("grossist") },
  { re: /retail|detaljhandel|e-handel|\bhandel\b/i, label: "retail/handel", ok: (f) => f.ind.includes("retail") },
  { re: /\bmode\b|textil|\bsport\b/i, label: "mode/textil", ok: (f) => f.ind.includes("mode") },
  { re: /\bbygg\b|bygg(bransch|företag|sektor)|entreprenad|installation/i, label: "bygg", ok: (f) => f.ind.includes("bygg") },
  { re: /life science|medtech|läkemedel/i, label: "life science", ok: (f) => f.ind.includes("life science") },
  { re: /transport|logistik/i, label: "transport/logistik", ok: (f) => f.ind.includes("transport") },
  { re: /livsmedel|processindustri/i, label: "livsmedel", ok: (f) => f.ind.includes("livsmedel") },
  { re: /finans|försäkring/i, label: "finans/försäkring", ok: (f) => f.ind.includes("finans") },
  { re: /fastighet/i, label: "fastighet", ok: (f) => f.ind.includes("fastighet") },
  { re: /konsulttjänst|tjänsteföretag/i, label: "konsulttjänster", ok: (f) => f.ind.includes("konsult") },
  { re: /offentlig/i, label: "offentlig sektor", ok: (f) => f.ind.includes("offentlig") },
  { re: /medlems/i, label: "medlemsorganisationer", ok: (f) => f.ind.includes("medlems") },
  { re: /ideell|non-profit/i, label: "ideell sektor", ok: (f) => f.ind.includes("non-profit") || f.ind.includes("ideell") },
  { re: /uthyrning/i, label: "uthyrning", ok: (f) => f.ind.includes("uthyrning") },
  { re: /energi/i, label: "energi", ok: (f) => f.ind.includes("energi") },
  { re: /telekom/i, label: "telekom", ok: (f) => f.ind.includes("telekom") },
  { re: /skog|jordbruk/i, label: "jordbruk/skog", ok: (f) => f.ind.includes("jordbruk") },
  // Kundstorlek: partnerns egna intervall för antal anställda hos kunden (små under 50, medelstora 50–249, större från 250).
  { re: /\bsmå\b|mindre företag/i, label: "små företag", ok: (f) => f.sizes.includes("1-49") },
  { re: /medelstor/i, label: "medelstora företag", ok: (f) => /50-99|100-249/.test(f.sizes) },
  { re: /\bstora\b|större (företag|organisation)/i, label: "större företag", ok: (f) => /250-999|1\.000|5\.000/.test(f.sizes) },
  { re: /norden|nordisk/i, label: "Norden", ok: (f) => /norden|europa|globalt/.test(f.geo) },
  { re: /europ/i, label: "Europa", ok: (f) => /europa|globalt/.test(f.geo) },
  { re: /internationell|global/i, label: "internationellt", ok: (f) => /europa|globalt|norden/.test(f.geo) },
];
const WORD_NUM: Record<string, number> = { två: 2, tre: 3, fyra: 4, fem: 5, sex: 6, sju: 7, åtta: 8, nio: 9, tio: 10, elva: 11, tolv: 12 };

export interface Facts { apps: string; ind: string; geo: string; comp: string; sizes: string; offices: number }

export function partnerFacts(p: any): Facts {
  const pf = Object.values(p.product_filters || {}) as any[];
  const all = (field: string) => pf.flatMap((x) => (Array.isArray(x?.[field]) ? x[field] : x?.[field] ? [x[field]] : []));
  return {
    apps: (p.applications || []).join(" | ").toLowerCase(),
    ind: [...(p.industries || []), ...(p.secondary_industries || []), ...all("industries")].join(" | ").toLowerCase(),
    geo: [...(p.geography || []), ...all("geography")].join(" | ").toLowerCase(),
    comp: JSON.stringify([p.extended_competencies, p.platform_competencies, p.competencies]).toLowerCase(),
    sizes: all("companySize").join(" | "),
    offices: (p.office_cities || []).length,
  };
}


/** Påståenden i en redaktionell text som inte längre har stöd i partnerns registrerade uppgifter. */
export function unsupportedClaims(text: string, f: Facts): string[] {
  const notes = TERMS.filter((term) => term.re.test(text) && !term.ok(f)).map((term) => `"${term.label}" saknas i registret`);
  const m = text.match(/(\d+|två|tre|fyra|fem|sex|sju|åtta|nio|tio|elva|tolv)\s+(kontor|orter|kontorsorter)/i);
  if (m) { const n = WORD_NUM[m[1].toLowerCase()] ?? Number(m[1]); if (n !== f.offices) notes.push(`Antal kontor (${n}) stämmer inte med registret (${f.offices})`); }
  return notes;
}

const joinSv = (items: string[]) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} och ${items[items.length - 1]}`);

export interface HeroCopy { headline?: string | null; intro?: string | null; differentiators?: string[]; questions?: string[] }
export interface GuardedHeroCopy { headline: string | null; intro: string | null; differentiators: string[]; questions: string[]; hidden: { text: string; reasons: string[] }[] }

/**
 * Släpper bara igenom redaktionell text som stöds av partnerns aktuella uppgifter. En dold rubrik eller ingress
 * ersätts av en neutral formulering av registrerade produktområden och geografi; dolda punkter och frågor utgår.
 */
export function guardHeroCopy(copy: HeroCopy, partner: unknown, registered: { products: string[]; geography: string[] }): GuardedHeroCopy {
  const f = partnerFacts(partner);
  const hidden: GuardedHeroCopy["hidden"] = [];
  const ok = (text?: string | null): text is string => {
    if (!text) return false;
    const reasons = unsupportedClaims(text, f);
    if (reasons.length) hidden.push({ text, reasons });
    return reasons.length === 0;
  };
  const headline = ok(copy.headline) ? copy.headline : copy.headline && registered.products.length ? `Partner för ${joinSv(registered.products)}.` : null;
  const intro = ok(copy.intro) ? copy.intro : copy.intro && registered.geography.length ? `Levererar i ${joinSv(registered.geography)}, enligt partnerns registrerade uppgifter.` : null;
  return { headline, intro, differentiators: (copy.differentiators || []).filter(ok), questions: (copy.questions || []).filter(ok), hidden };
}
