/**
 * Gemensamt redaktionellt bildval (Editorial Image System v1).
 * Ordning: 1) artikelns egen giltiga bild, 2) manuellt vald biblioteksbild, 3) automatisk
 * ämnes- eller produktmatchning, 4) generell standardbild. Valet är deterministiskt: samma
 * artikel får alltid samma bild. Inget lagras och inga artikeldata ändras.
 */
import type { SyntheticEvent } from "react";
import { EDITORIAL_IMAGES, EDITORIAL_IMAGE_KEYS, type EditorialImageKey } from "@/data/editorialImages";

const SITE = "https://d365.se";

export interface EditorialImageInput {
  /** Artikelns egen bild (image_url, heroImage). */
  image?: string | null;
  /** Manuellt vald bildnyckel ur biblioteket. */
  manualKey?: string | null;
  /** Strukturerad produkttillhörighet: product_keys, products, product_areas. */
  products?: (string | null | undefined)[] | null;
  /** Kategori, ämne och taggar. */
  topics?: (string | null | undefined)[] | null;
  title?: string | null;
  /** Stabil identitet (slug eller id) som väljer bild när en kategori har flera. */
  seed?: string | null;
}

export interface EditorialImage {
  /** Bild för sajten. */
  src: string;
  /** Absolut HTTPS-adress för social delning. */
  og: string;
  alt: string;
  key: EditorialImageKey | null;
  source: "own" | "manual" | "auto" | "default";
}

export const isValidImageUrl = (u: string | null | undefined): u is string => {
  const s = (u ?? "").trim();
  return /^https?:\/\/[^\s/]+\.[^\s]+$/i.test(s) || /^\/[^\s/][^\s]*$/.test(s) || /^data:image\//.test(s);
};

const absolute = (u: string) => (u.startsWith("/") ? `${SITE}${u}` : u);
const isKey = (k: string | null | undefined): k is EditorialImageKey => (EDITORIAL_IMAGE_KEYS as readonly string[]).includes(k ?? "");

/** Biblioteksbild som redaktören valt: sparas som bildens adress i artikelns vanliga bildfält. */
export function editorialKeyOfUrl(url: string | null | undefined): EditorialImageKey | null {
  const u = (url ?? "").trim();
  if (!u) return null;
  for (const key of EDITORIAL_IMAGE_KEYS)
    if (EDITORIAL_IMAGES[key].images.some((i) => u.endsWith(i.src) || u.endsWith(i.og))) return key;
  return null;
}

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

function fileOf(key: EditorialImageKey, seed: string) {
  const own = EDITORIAL_IMAGES[key].images;
  const resolvedKey: EditorialImageKey = own.length ? key : "editorial-default";
  const list = EDITORIAL_IMAGES[resolvedKey].images;
  return { key: resolvedKey, file: list[hash(seed) % list.length] };
}

/** Adress som sparas i artikelns bildfält när redaktören väljer en biblioteksbild. */
export function editorialLibraryUrl(key: EditorialImageKey): string {
  return absolute(fileOf(key, "").file.src);
}

const norm = (s: string | null | undefined) => (s ?? "").toLowerCase().replace(/[\u00A0\s]+/g, " ").trim();

type Key = EditorialImageKey;
/** Strukturerade produktvärden (nycklar och visningsnamn) till bildkategori. */
const PRODUCT: Record<string, Key> = {
  "business-central": "editorial-bc", "business central": "editorial-bc",
  finance: "editorial-finance",
  "supply-chain": "editorial-scm", "supply chain": "editorial-scm",
  "finance-scm": "editorial-erp", "finance & scm": "editorial-erp", "project-operations": "editorial-erp", "project operations": "editorial-erp",
  commerce: "editorial-erp", "human-resources": "editorial-erp", "human resources": "editorial-erp",
  sales: "editorial-crm", "crm-sales": "editorial-crm", crm: "editorial-crm", "customer-insights": "editorial-crm", "customer insights": "editorial-crm",
  "customer-service": "editorial-service", "customer service": "editorial-service", "crm-service": "editorial-service",
  "contact-center": "editorial-service", "contact center": "editorial-service",
  copilot: "editorial-ai", "copilot-studio": "editorial-ai", "microsoft-ai": "editorial-ai", "ai/copilot/agents": "editorial-ai",
};
const ERP_FAMILY: Key[] = ["editorial-bc", "editorial-finance", "editorial-scm", "editorial-erp"];
const CRM_FAMILY: Key[] = ["editorial-crm", "editorial-service"];

/** Specifik produkt i rubriken går före ett brett ämne. */
const TITLE_PRODUCT: [RegExp, Key][] = [
  [/business central/, "editorial-bc"],
  [/supply chain|\bscm\b|lagerstyrning|logistik/, "editorial-scm"],
  // Field Service (fältservice) har ännu ingen egen bild och får därför standardbilden.
  [/customer service|contact center|service agent|kundservice/, "editorial-service"],
  [/dynamics 365 sales|customer insights/, "editorial-crm"],
  [/dynamics 365 finance|\bfinance\b/, "editorial-finance"],
];
const TOPIC: [RegExp, Key][] = [
  [/partnerval|partnerurval|partner|implementeringspartner/, "editorial-partner"],
  [/\bisv\b|tillägg|appsource/, "editorial-isv"],
  [/guide|verktyg|kravspec|behovsanalys|upphandling|checklista/, "editorial-guide"],
  [/\bai\b|copilot|agent|work iq/, "editorial-ai"],
];
const BROAD: [RegExp, Key][] = [
  [/\berp\b|affärssystem|project operations/, "editorial-erp"],
  [/\bcrm\b|försäljning|säljstöd/, "editorial-crm"],
];
const firstMatch = (text: string, rules: [RegExp, Key][]) => rules.find(([re]) => re.test(text))?.[1] ?? null;

/** Automatisk kategori utifrån befintlig produkttillhörighet, kategori, taggar och rubrik. */
export function matchEditorialKey(input: Pick<EditorialImageInput, "products" | "topics" | "title">): EditorialImageKey {
  const structured = [...new Set((input.products ?? []).map((p) => PRODUCT[norm(p)]).filter(Boolean))] as Key[];
  const products = structured.filter((k) => k !== "editorial-ai");
  if (products.length === 1) return products[0];
  const title = norm(input.title);
  const topics = (input.topics ?? []).map(norm).filter(Boolean).join(" | ");
  return (
    firstMatch(title, TITLE_PRODUCT)
    ?? firstMatch(topics, TOPIC)
    ?? (structured.includes("editorial-ai") && products.length === 0 ? "editorial-ai" : null)
    ?? (products.length > 1 && products.every((k) => ERP_FAMILY.includes(k)) ? "editorial-erp" : null)
    ?? (products.length > 1 && products.every((k) => CRM_FAMILY.includes(k)) ? "editorial-crm" : null)
    ?? firstMatch(topics, BROAD)
    ?? firstMatch(title, TOPIC)
    ?? firstMatch(title, BROAD)
    ?? (structured.includes("editorial-ai") ? "editorial-ai" : null)
    ?? "editorial-default"
  );
}

export function resolveEditorialImage(input: EditorialImageInput): EditorialImage {
  const seed = input.seed || input.title || "";
  const fromLibrary = (key: EditorialImageKey, source: EditorialImage["source"]): EditorialImage => {
    const picked = fileOf(key, seed);
    return { src: picked.file.src, og: absolute(picked.file.og), alt: EDITORIAL_IMAGES[picked.key].alt, key: picked.key, source: picked.key === "editorial-default" && source === "auto" ? "default" : source };
  };
  const own = (input.image ?? "").trim();
  const chosen = isKey(input.manualKey) ? input.manualKey : editorialKeyOfUrl(own);
  if (chosen) return fromLibrary(chosen, "manual");
  const auto = fromLibrary(matchEditorialKey(input), "auto");
  // Delningsbilden måste vara en absolut HTTPS-adress: en egen bild som inte går att dela ersätts där av biblioteksbilden.
  const shareable = /^https:\/\//i.test(own) || own.startsWith("/");
  if (isValidImageUrl(own)) return { src: own, og: shareable ? absolute(own) : auto.og, alt: "", key: null, source: "own" };
  return auto;
}

/** Trasig bildadress: byt en gång till den bild artikeln annars skulle ha fått. */
export function editorialImageOnError(input: EditorialImageInput) {
  return (e: SyntheticEvent<HTMLImageElement>) => {
    swapOnce(e.currentTarget, resolveEditorialImage({ ...input, image: null }).src);
  };
}
function swapOnce(img: HTMLImageElement, fallback: string) {
  if (img.dataset.editorialFallback) return;
  img.dataset.editorialFallback = "1";
  img.src = fallback;
}
/** Samma skydd för kort som bara bär den färdiga reservadressen. */
export const editorialFallbackOnError = (fallback: string | null | undefined) => (e: SyntheticEvent<HTMLImageElement>) => {
  if (fallback) swapOnce(e.currentTarget, fallback);
};

/**
 * Bild för listkort. `keepEmpty` gäller poster som utan bild ska visa något annat
 * (Thomas porträtt eller partnerns logotyp): de får ingen standardbild, bara reservadressen.
 */
export function editorialCardImage(input: EditorialImageInput, keepEmpty = false): { image: string | null; fallback: string } {
  const resolved = resolveEditorialImage(input);
  const fallback = resolveEditorialImage({ ...input, image: null }).src;
  return { image: resolved.source === "own" || resolved.source === "manual" || !keepEmpty ? resolved.src : null, fallback };
}

/** Rad ur artikelregistret (Aktuellt-analys eller Word-artikel) som underlag för bildvalet. */
export interface EditorialArticleFields {
  id?: string | null; slug?: string | null; title?: string | null; image_url?: string | null;
  product_keys?: string[] | null; tags?: string[] | null; topic?: string | null; article_section?: string | null;
}
export const articleImageInput = (a: EditorialArticleFields): EditorialImageInput => ({
  image: a.image_url, products: a.product_keys, topics: [a.topic, a.article_section, ...(a.tags ?? [])], title: a.title, seed: a.slug || a.id,
});
/** Partnernytt och Microsofts nyheter: produktområden och rubrik. */
export const newsImageInput = (n: { id?: string; image_url?: string | null; product_area?: string | null; product_areas?: string[] | null; editorial_title?: string | null }): EditorialImageInput => ({
  image: n.image_url, products: n.product_areas?.length ? n.product_areas : [n.product_area], title: n.editorial_title, seed: n.id,
});
