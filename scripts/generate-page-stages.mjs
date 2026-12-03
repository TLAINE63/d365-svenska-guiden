#!/usr/bin/env node
/** Hämtar aktiva stadieregler (page_stage_rules) till src/data/pageStageRules.json vid bygget. Behåller befintlig fil om hämtning misslyckas. */
import { writeFileSync, readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(__dirname, "../src/data/pageStageRules.json");

function loadEnv() {
  try {
    const out = {};
    for (const line of readFileSync(resolve(__dirname, "../.env"), "utf8").split(/\r?\n/)) {
      const m = line.match(/^([A-Z0-9_]+)\s*=\s*"?([^"\n]*)"?\s*$/);
      if (m) out[m[1]] = m[2];
    }
    return out;
  } catch { return {}; }
}
const env = { ...loadEnv(), ...process.env };
const URL_ = env.VITE_SUPABASE_URL, KEY = env.VITE_SUPABASE_PUBLISHABLE_KEY;
if (!URL_ || !KEY) { console.warn("[generate-page-stages] env saknas, behåller befintlig fil"); process.exit(0); }
try {
  const res = await fetch(`${URL_}/rest/v1/page_stage_rules?select=pattern,stage,priority,existing_customer_context&active=eq.true&order=priority.asc,pattern.asc`, { headers: { apikey: KEY, Authorization: `Bearer ${KEY}` } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const rows = await res.json();
  if (!Array.isArray(rows) || rows.length === 0) throw new Error("inga regler");
  writeFileSync(OUT, JSON.stringify(rows, null, 2) + "\n");
  console.log(`[generate-page-stages] ${rows.length} regler → src/data/pageStageRules.json`);
} catch (e) {
  console.warn("[generate-page-stages] hämtning misslyckades, behåller befintlig fil:", e.message);
}
