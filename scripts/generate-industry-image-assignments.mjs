#!/usr/bin/env node
/**
 * Ger varje publicerad Premiumpartner ett eget nummer per fokusbransch, så att två partner aldrig
 * får samma bild ur branschbiblioteket. Filen fylls bara på: en partner som redan har ett nummer
 * behåller det, så bilden byts inte när nya partner tillkommer.
 */
import { readFileSync, writeFileSync, readdirSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = resolve(root, "src/data/industryImageAssignments.json");
const partners = JSON.parse(readFileSync(resolve(root, "src/data/partnerData.json"), "utf8"));
const slugByName = Object.fromEntries(
  [...readFileSync(resolve(root, "src/data/standardIndustries.ts"), "utf8").matchAll(/slug: "([^"]+)", name: "([^"]+)"/g)].map((m) => [m[2], m[1]]),
);
const out = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")) : {};

for (const p of [...partners].sort((a, b) => a.slug.localeCompare(b.slug))) {
  for (const filter of Object.values(p.product_filters || {})) {
    for (const name of filter?.industries || []) {
      const slug = slugByName[name];
      if (!slug) continue;
      const list = (out[slug] ||= []);
      if (!list.includes(p.slug)) list.push(p.slug);
    }
  }
}

const images = {};
for (const f of readdirSync(resolve(root, "src/assets/industry-library"))) {
  const slug = f.match(/^([a-z0-9-]+)--\d+\./)?.[1];
  if (slug) images[slug] = (images[slug] || 0) + 1;
}
for (const [slug, list] of Object.entries(out)) {
  if (list.length > (images[slug] || 0)) {
    console.warn(`[industry-images] ${slug}: ${list.length} partner men ${images[slug] || 0} bilder. Lägg till fler bilder så att varje partner får en egen.`);
  }
}
writeFileSync(OUT, JSON.stringify(Object.fromEntries(Object.entries(out).sort()), null, 2) + "\n");
console.log(`[industry-images] Wrote assignments for ${Object.keys(out).length} industries`);
