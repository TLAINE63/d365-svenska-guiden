/**
 * Redaktionell bevakning (körs för hand: `bun scripts/check-editorial-partner-copy.ts`).
 * Jämför d365.se:s redaktionella inledningstexter (partnerBrandThemePrototype.ts) med partnerns egna
 * registrerade uppgifter i den senaste ögonblicksbilden (src/data/partnerData.json) och listar ord om
 * produkt, bransch, geografi och antal som inte längre har stöd i registret. Ändrar ingenting.
 * Reglerna ligger i src/lib/editorialCopyCheck.ts, som också döljer samma texter för besökaren.
 */
import { PARTNER_BRAND_THEMES } from "../src/data/partnerBrandThemePrototype";
import partners from "../src/data/partnerData.json";
import { partnerFacts, unsupportedClaims } from "../src/lib/editorialCopyCheck";

let flagged = 0;
for (const [slug, theme] of Object.entries(PARTNER_BRAND_THEMES)) {
  const c = theme.compact; const p = (partners as any[]).find((x) => x.slug === slug);
  if (!c || !p) continue;
  const f = partnerFacts(p);
  const texts = [c.headline, c.intro, ...(c.differentiators || []), ...(c.questions || [])].filter(Boolean) as string[];
  const uniq = [...new Set(texts.flatMap((t) => unsupportedClaims(t, f).map((n) => `${n}: ${t}`)))];
  if (uniq.length) { flagged++; console.log(`\n${p.name} (${slug})`); for (const n of uniq) console.log(`  - ${n}`); }
}
console.log(`\n${flagged} partner har redaktionell text som inte längre visas och behöver ses över.`);
// Med --strict avbryts körningen när något flaggas, för användning i en kontroll före publicering.
if (flagged && process.argv.includes("--strict")) process.exit(1);
