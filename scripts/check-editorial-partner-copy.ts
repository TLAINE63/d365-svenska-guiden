/**
 * Redaktionell bevakning (körs för hand: `bun scripts/check-editorial-partner-copy.ts`).
 * Jämför d365.se:s redaktionella inledningstexter (partnerBrandThemePrototype.ts) med partnerns egna
 * registrerade uppgifter i den senaste ögonblicksbilden (src/data/partnerData.json) och listar ord om
 * produkt, bransch, geografi och antal som inte längre har stöd i registret. Ändrar ingenting.
 */
import { PARTNER_BRAND_THEMES } from "../src/data/partnerBrandThemePrototype";
import partners from "../src/data/partnerData.json";

const TERMS: { re: RegExp; label: string; ok: (f: Facts) => boolean }[] = [
  { re: /business central/i, label: "Business Central", ok: (f) => f.apps.includes("business central") },
  { re: /f&scm|finance|supply chain/i, label: "F&SCM", ok: (f) => /finance|supply chain|f&scm/.test(f.apps) },
  { re: /\bcrm\b|\bsales\b|kundservice|customer service|field service/i, label: "CRM", ok: (f) => /sales|customer|field service|contact center|marketing/.test(f.apps) },
  { re: /power platform/i, label: "Power Platform", ok: (f) => f.apps.includes("power platform") || f.comp.includes("power platform") || f.comp.includes("power-platform") },
  { re: /tillverk|industri(?!lösning)/i, label: "tillverkning", ok: (f) => f.ind.includes("tillverkning") },
  { re: /grossist|distribution/i, label: "grossist/distribution", ok: (f) => f.ind.includes("grossist") },
  { re: /retail|detaljhandel|e-handel|\bhandel\b/i, label: "retail/handel", ok: (f) => f.ind.includes("retail") },
  { re: /\bmode\b|textil|\bsport\b/i, label: "mode/textil", ok: (f) => f.ind.includes("mode") },
  { re: /bygg|entreprenad|installation/i, label: "bygg", ok: (f) => f.ind.includes("bygg") },
  { re: /life science|medtech|läkemedel/i, label: "life science", ok: (f) => f.ind.includes("life science") },
  { re: /transport|logistik/i, label: "transport/logistik", ok: (f) => f.ind.includes("transport") },
  { re: /livsmedel|processindustri/i, label: "livsmedel", ok: (f) => f.ind.includes("livsmedel") },
  { re: /finans|försäkring/i, label: "finans/försäkring", ok: (f) => f.ind.includes("finans") },
  { re: /fastighet/i, label: "fastighet", ok: (f) => f.ind.includes("fastighet") },
  { re: /konsultbolag|konsulttjänst|tjänsteföretag/i, label: "konsulttjänster", ok: (f) => f.ind.includes("konsult") },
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

interface Facts { apps: string; ind: string; geo: string; comp: string; sizes: string; offices: number }

function facts(p: any): Facts {
  const pf = Object.values(p.product_filters || {}) as any[];
  const all = (field: string) => pf.flatMap((x) => (Array.isArray(x?.[field]) ? x[field] : x?.[field] ? [x[field]] : []));
  return {
    apps: (p.applications || []).join(" | ").toLowerCase(),
    ind: [...(p.industries || []), ...(p.secondary_industries || []), ...all("industries")].join(" | ").toLowerCase(),
    geo: [...(p.geography || []), ...all("geography")].join(" | ").toLowerCase(),
    comp: JSON.stringify([p.extended_competencies, p.platform_competencies, p.competencies] ?? "").toLowerCase(),
    sizes: all("companySize").join(" | "),
    offices: (p.office_cities || []).length,
  };
}

let flagged = 0;
for (const [slug, theme] of Object.entries(PARTNER_BRAND_THEMES)) {
  const c = theme.compact; const p = (partners as any[]).find((x) => x.slug === slug);
  if (!c || !p) continue;
  const f = facts(p);
  const texts = [c.headline, c.intro, ...(c.differentiators || [])].filter(Boolean) as string[];
  const notes: string[] = [];
  for (const t of texts) {
    for (const term of TERMS) if (term.re.test(t) && !term.ok(f)) notes.push(`"${term.label}" saknas i registret: ${t}`);
    const m = t.match(/(\d+|två|tre|fyra|fem|sex|sju|åtta|nio|tio|elva|tolv)\s+(kontor|orter|kontorsorter)/i);
    if (m) { const n = WORD_NUM[m[1].toLowerCase()] ?? Number(m[1]); if (n !== f.offices) notes.push(`Antal kontor (${n}) stämmer inte med registret (${f.offices}): ${t}`); }
  }
  const uniq = [...new Set(notes)];
  if (uniq.length) { flagged++; console.log(`\n${p.name} (${slug})`); for (const n of uniq) console.log(`  - ${n}`); }
}
console.log(`\n${flagged} partner har redaktionell text att se över.`);
