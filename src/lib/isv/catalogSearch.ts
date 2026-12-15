import { ISV_BUYER_NEEDS } from "@/lib/isvBuyerNeeds";

/** Editorial search vocabulary, not evidence of a product's capabilities. */
export const ISV_PROBLEM_SEARCHES = [
  { label: "För mycket manuell fakturahantering", pattern: /\b(faktur\w*|leverantorsreskontra)\b.*\b(manuell\w*|tid|automatis\w*|registr\w*)\b|\b(manuell\w*|automatis\w*|registr\w*)\b.*\bfaktur\w*\b/, categories: ["AP automation", "EDI / e-faktura"] },
  { label: "Svårt att planera lagret", pattern: /\b(lager\w*|lagret|varor)\b.*\b(planer\w*|brist|slut|overskott|optim\w*)\b|\b(planer\w*|slut|brist)\b.*\b(lager\w*|lagret|varor)\b/, categories: ["Inventory planning", "WMS"] },
  { label: "Bättre uppföljning av projekt", pattern: /\b(projekt\w*)\b.*\b(uppfolj\w*|kostnad\w*|lonsam\w*|budget\w*|oversikt)\b|\b(uppfolj\w*|lonsam\w*|oversikt)\b.*\bprojekt\w*\b/, categories: ["Projekt", "Rapportering / FP&A"] },
  { label: "Dubbletter i kundregistret", pattern: /\b(dubbl\w*|dubbla)\b.*\b(kund\w*|kontakt\w*|register\w*|data)\b|\b(kund\w*|kontakt\w*|data)\b.*\b(dubbl\w*|kvalitet\w*)\b/, categories: ["MDM & datakvalitet", "CRM datakvalitet"] },
  { label: "Samla data från flera system", pattern: /\b(samla|koppla|synka|synkronis\w*|integrer\w*)\b.*\b(data|system\w*)\b/, categories: ["Integration / iPaaS", "MDM & datakvalitet"] },
  { label: "Snabbare svar till kunder", pattern: /\b(snabb\w*|svar\w*|hanter\w*)\b.*\b(kund\w*|arende\w*)\b|\b(kund\w*|arende\w*)\b.*\b(svar\w*|vant\w*)\b/, categories: ["Digital engagement / chat", "Contact Center / CCaaS", "Telephony / CTI"] },
  { label: "Mindre manuellt arbete med rapporter", pattern: /\b(rapport\w*|prognos\w*|budget\w*)\b.*\b(manuell\w*|excel|sammanstall\w*|tid)\b|\b(manuell\w*|excel|sammanstall\w*)\b.*\b(rapport\w*|prognos\w*|budget\w*)\b/, categories: ["Rapportering / FP&A"] },
  { label: "Enklare planering av servicebesök", pattern: /\b(planer\w*|boka\w*)\b.*\b(service\w*|tekniker\w*|arbetsorder\w*)\b/, categories: ["Field Service mobility", "Field Service extensions", "Field service", "Territory & Maps"] },
];

export const normalizeSearch = (value: string) => value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9&]+/g, " ").trim();
const STOP = new Set("vi jag ni var vara vart vill behover har att och i pa till med for av en ett det som hur kan kunna fa mer battre mindre mycket svart problem losning losningar hjalp oss inte ar blir bli fran efter".split(" "));
const words = (value: string) => normalizeSearch(value).split(" ").filter(Boolean);

export function catalogueSearch(query: string) {
  const normalized = normalizeSearch(query);
  const tokens = words(query).filter((word) => !STOP.has(word));
  const problems = ISV_PROBLEM_SEARCHES.filter((problem) => problem.pattern.test(normalized));
  const categories = new Set(problems.flatMap((problem) => problem.categories));
  // Short vocabulary queries may expand to a buyer need, but product names and
  // longer unknown phrases must not accidentally match a whole need group.
  if (!problems.length && tokens.length === 1 && tokens[0].length >= 2) {
    for (const need of ISV_BUYER_NEEDS) {
      if (need.synonyms.some((synonym) => {
        const term = normalizeSearch(synonym);
        return term === tokens[0] || term.startsWith(tokens[0]);
      })) need.categories.forEach((category) => categories.add(category));
    }
  }
  return { normalized, tokens, categories, problems };
}

export function matchesCatalogueSearch(search: ReturnType<typeof catalogueSearch>, text: string, category: string) {
  if (!search.normalized) return true;
  const hay = normalizeSearch(text);
  if (hay.includes(search.normalized)) return true;
  if (search.categories.has(category)) return true;
  if (!search.tokens.length) return false;
  const terms = words(text);
  return search.tokens.every((token) => terms.some((term) => term === token || (token.length >= 4 && term.startsWith(token))));
}