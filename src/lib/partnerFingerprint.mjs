/**
 * Fingeravtryck av de partneruppgifter som syns på den publicerade sajten. Bygget skriver ett avtryck per
 * partner och fält till public/partner-publication.json (scripts/generate-partner-data.mjs), och Redaktionen
 * räknar samma avtryck på registrets aktuella uppgifter (src/lib/partnerWorkQueue.ts). Skiljer de sig åt
 * har partnern ändrats sedan senaste publicering. Filen innehåller bara avtryck, aldrig uppgifterna själva.
 * Ren JavaScript eftersom både byggskriptet (node) och sajten läser den.
 */
export const PUBLISHED_FIELDS = [
  ["name", "Namn"],
  ["description", "Beskrivning"],
  ["website", "Webbplats"],
  ["logo_url", "Logotyp"],
  ["applications", "Produktområden"],
  ["industries", "Branscher"],
  ["secondary_industries", "Övriga branscher"],
  ["geography", "Geografi"],
  ["office_cities", "Kontorsorter"],
  ["product_filters", "Uppgifter per produktområde"],
  ["customer_examples", "Kundexempel"],
  ["industry_apps", "Branschlösningar"],
  ["industry_pitches", "Branschbeskrivningar"],
  ["extended_competencies", "Kompetenser"],
  ["contact_person", "Kontaktperson"],
  ["contact_photo_url", "Kontaktfoto"],
  ["team_size_sweden", "Antal konsulter"],
  ["team_size_per_app", "Konsulter per produktområde"],
  ["implementations_done", "Genomförda projekt"],
  ["implementations_per_app", "Projekt per produktområde"],
  ["positioning_statement", "Profilpåstående"],
  ["key_differentiators", "Styrkor"],
  ["best_fit_for", "Passar bäst för"],
  ["not_a_fit", "Passar mindre bra för"],
  ["delivery_profile", "Leveransprofil"],
  ["information_status", "Informationsstatus"],
  ["youtube_video_id", "Video"],
];

const PRIVATE_KEYS = new Set(["contactEmail", "contactPhone"]);

/** Tomt värde, tom lista och tomt objekt räknas som samma sak; nycklar sorteras och kontaktadresser utgår. */
function normalize(v) {
  if (v == null || v === "") return null;
  if (Array.isArray(v)) { const a = v.map(normalize).filter((x) => x !== null); return a.length ? a : null; }
  if (typeof v === "object") {
    const o = {};
    for (const k of Object.keys(v).sort()) { if (PRIVATE_KEYS.has(k)) continue; const n = normalize(v[k]); if (n !== null) o[k] = n; }
    return Object.keys(o).length ? o : null;
  }
  return typeof v === "string" ? v.trim() || null : v;
}

function hash(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(16).padStart(8, "0");
}

/** Ett avtryck per fält för en partner. */
export function partnerFingerprint(partner) {
  return Object.fromEntries(PUBLISHED_FIELDS.map(([field]) => [field, hash(JSON.stringify(normalize(partner?.[field])))]));
}

/** Namnen på de fält som skiljer sig mellan publicerat avtryck och aktuella uppgifter. */
export function changedFields(published, partner) {
  const now = partnerFingerprint(partner);
  return PUBLISHED_FIELDS.filter(([field]) => published?.[field] !== now[field]).map(([, label]) => label);
}
