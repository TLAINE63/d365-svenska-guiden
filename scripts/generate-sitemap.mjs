import { writeFileSync, readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";

const BASE_URL = "https://d365.se";

const STATIC_ROUTES = [
  { path: "/businesscentral/matchningstest/", changefreq: "monthly", priority: "0.7" },
  { path: "/", changefreq: "weekly", priority: "1.0" },
  { path: "/crm/", changefreq: "monthly", priority: "0.9" },
  { path: "/businesscentral/", changefreq: "monthly", priority: "0.9" },
  { path: "/nav-till-business-central/", changefreq: "monthly", priority: "0.8" },
  { path: "/businesscentral/roi-kalkylator/", changefreq: "monthly", priority: "0.7" },
  { path: "/finance-supply-chain/roi-kalkylator/", changefreq: "monthly", priority: "0.7" },
  { path: "/d365customerservice/roi-kalkylator/", changefreq: "monthly", priority: "0.7" },
  { path: "/d365marketing/roi-kalkylator/", changefreq: "monthly", priority: "0.7" },
  { path: "/d365contactcenter/roi-kalkylator/", changefreq: "monthly", priority: "0.7" },
  { path: "/d365fieldservice/roi-kalkylator/", changefreq: "monthly", priority: "0.7" },
  { path: "/d365sales/matchningstest/", changefreq: "monthly", priority: "0.7" },
  { path: "/d365customerservice/matchningstest/", changefreq: "monthly", priority: "0.7" },
  { path: "/d365marketing/matchningstest/", changefreq: "monthly", priority: "0.7" },
  { path: "/d365fieldservice/matchningstest/", changefreq: "monthly", priority: "0.7" },
  { path: "/d365contactcenter/matchningstest/", changefreq: "monthly", priority: "0.7" },
  { path: "/d365sales/roi-kalkylator/", changefreq: "monthly", priority: "0.7" },
  { path: "/finance-supply-chain/", changefreq: "monthly", priority: "0.8" },
  { path: "/finance-supply-chain-management/matchningstest/", changefreq: "monthly", priority: "0.7" },
  { path: "/affarssystem/", changefreq: "monthly", priority: "0.9" },
  { path: "/copilot/", changefreq: "monthly", priority: "0.8" },
  { path: "/ai/", changefreq: "weekly", priority: "0.9" },
  { path: "/agents/", changefreq: "monthly", priority: "0.8" },
  { path: "/aioversikt/", changefreq: "monthly", priority: "0.8" },
  { path: "/ai/exempel/", changefreq: "monthly", priority: "0.7" },
  { path: "/ai-readiness/", changefreq: "monthly", priority: "0.8" },
  { path: "/qa/", changefreq: "weekly", priority: "0.7" },
  { path: "/kontakt/", changefreq: "monthly", priority: "0.7" },
  { path: "/forfragan/", changefreq: "monthly", priority: "0.8" },
  { path: "/valjdynamics365partner/", changefreq: "weekly", priority: "0.9" },
  { path: "/guider/", changefreq: "monthly", priority: "0.7" },
  { path: "/d365-inside/", changefreq: "weekly", priority: "0.7" },
  // Kompetensguider läggs till här först när de är publicerade (status published).
  { path: "/kompetens/", changefreq: "monthly", priority: "0.8" },
  { path: "/befintlig-kund/", changefreq: "monthly", priority: "0.7" },
  { path: "/guider/byta-dynamics-partner/", changefreq: "monthly", priority: "0.8" },
  { path: "/guider/kravspecifikation-crm/", changefreq: "monthly", priority: "0.8" },
  { path: "/guider/kravspecifikation-affarssystem/", changefreq: "monthly", priority: "0.8" },
  { path: "/second-opinion/", changefreq: "monthly", priority: "0.8" },
  { path: "/guider/optimera-dynamics-365/", changefreq: "monthly", priority: "0.8" },
  { path: "/guider/dynamics-365-support-forvaltning/", changefreq: "monthly", priority: "0.8" },
  { path: "/guider/budget-prognos-planering-dynamics-365/", changefreq: "monthly", priority: "0.8" },
  { path: "/vad-ar-dynamics-365/", changefreq: "monthly", priority: "0.8" },
  { path: "/guider/valja-dynamics-365-partner/", changefreq: "monthly", priority: "0.9" },
  { path: "/guider/valja-business-central-partner/", changefreq: "monthly", priority: "0.9" },
  { path: "/guider/valja-finance-supply-chain-partner/", changefreq: "monthly", priority: "0.9" },
  { path: "/guider/valja-dynamics-365-sales-partner/", changefreq: "monthly", priority: "0.9" },
  { path: "/guider/valja-customer-service-field-service-partner/", changefreq: "monthly", priority: "0.9" },
  { path: "/alla-d365-partners/", changefreq: "monthly", priority: "0.6" },
  { path: "/partners-per-bransch/", changefreq: "weekly", priority: "0.7" },
  { path: "/ERPbehovsanalys/", changefreq: "monthly", priority: "0.8" },
  { path: "/CRMbehovsanalys/", changefreq: "monthly", priority: "0.8" },
  { path: "/kundservice-behovsanalys/", changefreq: "monthly", priority: "0.8" },
  { path: "/beslutsmognad/", changefreq: "monthly", priority: "0.7" },
  { path: "/verksamhetsvardering/", changefreq: "monthly", priority: "0.7" },
  { path: "/kom-igang/", changefreq: "monthly", priority: "0.8" },
  { path: "/partnerprogram/", changefreq: "monthly", priority: "0.7" },
  { path: "/partnerprogram/affarsformedling/", changefreq: "monthly", priority: "0.6" },
  { path: "/isvprogram/", changefreq: "monthly", priority: "0.6" },
  { path: "/branscher/", changefreq: "monthly", priority: "0.8" },
  { path: "/d365sales/", changefreq: "monthly", priority: "0.8" },
  { path: "/business-central-partners-sverige/", changefreq: "monthly", priority: "0.7" },
  { path: "/dynamics-365-partners-in-sweden/", changefreq: "monthly", priority: "0.7" },
  { path: "/dynamics-365-crm-partners-sverige/", changefreq: "monthly", priority: "0.7" },
  { path: "/d365marketing/", changefreq: "monthly", priority: "0.8" },
  { path: "/d365customerservice/", changefreq: "monthly", priority: "0.8" },
  { path: "/d365fieldservice/", changefreq: "monthly", priority: "0.8" },
  { path: "/d365contactcenter/", changefreq: "monthly", priority: "0.8" },
  { path: "/dynamics-365-ai-copilot-partners-sverige/", changefreq: "monthly", priority: "0.7" },
  { path: "/finance-supply-chain-partners-sverige/", changefreq: "monthly", priority: "0.7" },
  { path: "/d365projectoperations/", changefreq: "monthly", priority: "0.8" },
  { path: "/d365commerce/", changefreq: "monthly", priority: "0.8" },
  { path: "/d365humanresources/", changefreq: "monthly", priority: "0.8" },
  { path: "/kunskapscenter/", changefreq: "weekly", priority: "0.8" },
  { path: "/kunskapscenter/business-central/", changefreq: "weekly", priority: "0.7" },
  { path: "/kunskapscenter/finance-supply-chain/", changefreq: "weekly", priority: "0.7" },
  { path: "/kunskapscenter/sales/", changefreq: "weekly", priority: "0.7" },
  { path: "/kunskapscenter/customer-service/", changefreq: "weekly", priority: "0.7" },
  { path: "/kunskapscenter/copilot/", changefreq: "weekly", priority: "0.7" },
  { path: "/kunskapscenter/partners/", changefreq: "weekly", priority: "0.7" },
  { path: "/kunskapscenter/business-central-tillagg/", changefreq: "weekly", priority: "0.7" },
  { path: "/tillagg/", changefreq: "weekly", priority: "0.8" },
  { path: "/tillagg/business-central/", changefreq: "weekly", priority: "0.7" },
  { path: "/tillagg/finance-supply-chain/", changefreq: "weekly", priority: "0.7" },
  { path: "/tillagg/crm/", changefreq: "weekly", priority: "0.7" },
  { path: "/customer-engagement/tillagg/cpq/", changefreq: "monthly", priority: "0.6" },
  { path: "/customer-engagement/tillagg/marketing-automation/", changefreq: "monthly", priority: "0.6" },
  { path: "/customer-engagement/tillagg/contact-center/", changefreq: "monthly", priority: "0.6" },
  { path: "/customer-engagement/tillagg/telephony-cti/", changefreq: "monthly", priority: "0.6" },
  { path: "/customer-engagement/tillagg/field-service/", changefreq: "monthly", priority: "0.6" },
  { path: "/customer-engagement/tillagg/territory-maps/", changefreq: "monthly", priority: "0.6" },
  { path: "/customer-engagement/tillagg/crm-datakvalitet/", changefreq: "monthly", priority: "0.6" },
  { path: "/customer-engagement/tillagg/e-signatur-avtal/", changefreq: "monthly", priority: "0.6" },
  { path: "/business-central/tillagg/ap-automation/", changefreq: "monthly", priority: "0.6" },
  { path: "/business-central/tillagg/wms/", changefreq: "monthly", priority: "0.6" },
  { path: "/business-central/tillagg/edi-e-faktura/", changefreq: "monthly", priority: "0.6" },
  { path: "/business-central/tillagg/ehandel/", changefreq: "monthly", priority: "0.6" },
  { path: "/business-central/tillagg/rapportering-fpa/", changefreq: "monthly", priority: "0.6" },
  { path: "/business-central/tillagg/planering-produktion/", changefreq: "monthly", priority: "0.6" },
  { path: "/business-central/tillagg/dokument-frakt/", changefreq: "monthly", priority: "0.6" },
  { path: "/business-central/tillagg/branschlosningar/", changefreq: "monthly", priority: "0.6" },
  { path: "/upphandlingsguiden/", changefreq: "monthly", priority: "0.8" },
  { path: "/kundservicesystem/", changefreq: "monthly", priority: "0.8" },
  { path: "/faltservicesystem/", changefreq: "monthly", priority: "0.8" },
  { path: "/kunskapscenter/video/byta-affarssystem/", changefreq: "monthly", priority: "0.6" },
  { path: "/kunskapscenter/video/crm-affarssystem-byte/", changefreq: "monthly", priority: "0.6" },
  { path: "/kunskapscenter/video/inspirerad-personal/", changefreq: "monthly", priority: "0.6" },
  { path: "/kunskapscenter/video/partners-skillnader/", changefreq: "monthly", priority: "0.6" },
  { path: "/events/", changefreq: "weekly", priority: "0.7" },
  { path: "/webinar/", changefreq: "weekly", priority: "0.8" },
  { path: "/miljonfragan/", changefreq: "weekly", priority: "0.7" },
  { path: "/kravspecifikation/", changefreq: "monthly", priority: "0.7" },
  { path: "/kravspecifikation-sales/", changefreq: "monthly", priority: "0.7" },
  { path: "/kravspecifikation-marketing/", changefreq: "monthly", priority: "0.7" },
  { path: "/kravspecifikation-kundservice/", changefreq: "monthly", priority: "0.7" },
  { path: "/agande-och-intressen/", changefreq: "yearly", priority: "0.5" },
  { path: "/om-oss/", changefreq: "yearly", priority: "0.5" },
  { path: "/om-thomas-laine/", changefreq: "yearly", priority: "0.5" },
  { path: "/om-michael-uhman/", changefreq: "yearly", priority: "0.5" },
  { path: "/priser/", changefreq: "monthly", priority: "0.8" },
  { path: "/kostnad/", changefreq: "monthly", priority: "0.8" },
  { path: "/implementationskalkylator/", changefreq: "monthly", priority: "0.8" },
  { path: "/partners-sitemap/", changefreq: "weekly", priority: "0.5" },
  { path: "/jamfor-partners/", changefreq: "monthly", priority: "0.7" },
  { path: "/partnernytt/", changefreq: "daily", priority: "0.8" },
  { path: "/aktuellt/", changefreq: "weekly", priority: "0.7" },
  { path: "/jamfor/", changefreq: "monthly", priority: "0.7" },
  { path: "/jamfor/dynamics-365-vs-salesforce/", changefreq: "monthly", priority: "0.8" },
  { path: "/dataskydd/", changefreq: "yearly", priority: "0.5" },
  { path: "/friskrivning/", changefreq: "yearly", priority: "0.5" },
  { path: "/lankar-till-d365/", changefreq: "monthly", priority: "0.4" },
];

function readText(p) {
  try { return readFileSync(resolve(p), "utf8"); } catch { return ""; }
}
function uniqueSlugs(content) {
  const slugs = new Set();
  for (const m of content.matchAll(/slug:\s*"([^"]+)"/g)) slugs.add(m[1]);
  return [...slugs];
}

// ---- Build entry lists per sub-sitemap ----

// Pages (static + tool)
const pagesEntries = STATIC_ROUTES.map((e) => ({ ...e }));

// Industries
const industrySrc = "src/data/standardIndustries.ts";
const industryEntries = uniqueSlugs(readText(industrySrc)).map((slug) => ({
  path: `/branscher/${slug}/`,
  changefreq: "monthly",
  priority: "0.7",
}));

// Articles (deep-dive + blog)
const blogSrc = "src/data/blogArticles.tsx";
const blogEntries = uniqueSlugs(readText(blogSrc)).map((slug) => ({
  path: `/artiklar/${slug}/`,
  changefreq: "monthly",
  priority: "0.6",
}));

const articleFiles = readdirSync("src/data").filter(
  (f) => /Articles\.tsx$/.test(f) && f !== "blogArticles.tsx"
);
const deepDiveEntries = [];
const seenDeep = new Set();
for (const f of articleFiles) {
  const full = `src/data/${f}`;
  const src = readText(full);
  const blocks = src.split(/\{\s*\n/);
  for (const b of blocks) {
    const slug = b.match(/slug:\s*"([^"]+)"/)?.[1];
    const productSlug = b.match(/productSlug:\s*"([^"]+)"/)?.[1];
    if (slug && productSlug) {
      const key = `${productSlug}/${slug}`;
      if (!seenDeep.has(key)) {
        seenDeep.add(key);
        deepDiveEntries.push({
          path: `/kunskapscenter/${productSlug}/${slug}/`,
          changefreq: "monthly",
          priority: "0.6",
        });
      }
    }
  }
}
const articleEntries = [...deepDiveEntries, ...blogEntries];

// Partners
const partnerRoutesSrc = "src/data/partnerRoutes.json";
const partners = JSON.parse(readText(partnerRoutesSrc));
const partnerEntries = partners.map((p) => ({
  path: `/partner/${p.slug}/`,
  changefreq: "monthly",
  priority: "0.6",
}));
// Egna sökbara produktsidor (godkända av Thomas); övriga produktadresser pekar på huvudprofilen och står inte här.
const partnerSlugs = new Set(partners.map((p) => p.slug));
// En godkänd produktsida står bara i sajtkartan så länge partnern har produktområdet registrerat.
const PRODUCT_PAGE_KEYS = { "business-central": ["bc"], "finance-supply-chain": ["fsc"], crm: ["sales", "service", "crm"] };
const partnerFilters = Object.fromEntries(JSON.parse(readText("src/data/partnerData.json")).map((p) => [p.slug, p.product_filters || {}]));
for (const key of JSON.parse(readText("src/data/partnerProductPages.json"))) {
  const [pSlug, product] = key.split("/");
  const registered = (PRODUCT_PAGE_KEYS[product] || []).some((k) => partnerFilters[pSlug]?.[k]);
  if (partnerSlugs.has(pSlug) && registered) partnerEntries.push({ path: `/partner/${key}/`, changefreq: "monthly", priority: "0.6" });
}

// Basic partners: fetch slugs live from Supabase (observed data only)
function loadEnvFile() {
  try {
    const txt = readFileSync(resolve(".env"), "utf8");
    const out = {};
    for (const line of txt.split(/\r?\n/)) {
      const m = line.match(/^([A-Z0-9_]+)\s*=\s*"?([^"\n]*)"?\s*$/);
      if (m) out[m[1]] = m[2];
    }
    return out;
  } catch { return {}; }
}
const _env = { ...loadEnvFile(), ...process.env };
const _supaUrl = _env.VITE_SUPABASE_URL;
const _supaKey = _env.VITE_SUPABASE_PUBLISHABLE_KEY;
let basicPartnerEntries = [];
if (_supaUrl && _supaKey) {
  try {
    const res = await fetch(
      `${_supaUrl}/rest/v1/partners_basic_public?select=slug,updated_at&order=name.asc`,
      { headers: { apikey: _supaKey, Authorization: `Bearer ${_supaKey}` } },
    );
    if (res.ok) {
      const rows = await res.json();
      basicPartnerEntries = (rows || [])
        .filter((r) => r && r.slug)
        .map((r) => ({
          path: `/basic/${r.slug}/`,
          changefreq: "monthly",
          priority: "0.4",
          lastmod: (r.updated_at || "").slice(0, 10) || undefined,
        }));
    }
  } catch (e) {
    console.warn(`[sitemap] basic partners fetch failed: ${e.message}`);
  }
}
const allPartnerEntries = [...partnerEntries, ...basicPartnerEntries];

// Event-detaljsidor (approved) från databasen
let eventEntries = [];
if (_supaUrl && _supaKey) {
  try {
    const res = await fetch(
      `${_supaUrl}/rest/v1/partner_events_public?select=id,updated_at&status=eq.approved&order=event_date.desc`,
      { headers: { apikey: _supaKey, Authorization: `Bearer ${_supaKey}` } },
    );
    if (res.ok) {
      const rows = await res.json();
      eventEntries = (rows || [])
        .filter((r) => r && r.id)
        .map((r) => ({
          path: `/events/${r.id}/`,
          changefreq: "weekly",
          priority: "0.5",
          lastmod: (r.updated_at || "").slice(0, 10) || undefined,
        }));
    }
  } catch (e) {
    console.warn(`[sitemap] events fetch failed: ${e.message}`);
  }
}

// d365.se:s egna webinar, inklusive genomförda med inspelning.
let webinarEntries = [];
if (_supaUrl && _supaKey) {
  try {
    const res = await fetch(
      `${_supaUrl}/rest/v1/webinars_public?select=slug,updated_at,created_at&order=starts_at.desc`,
      { headers: { apikey: _supaKey, Authorization: `Bearer ${_supaKey}` } },
    );
    if (res.ok) {
      const rows = await res.json();
      webinarEntries = (rows || []).filter((r) => r?.slug).map((r) => ({
        path: `/webinar/${r.slug}/`,
        changefreq: "weekly",
        priority: "0.7",
        lastmod: (r.updated_at || r.created_at || "").slice(0, 10) || undefined,
      }));
    }
  } catch (e) {
    console.warn(`[sitemap] webinars fetch failed: ${e.message}`);
  }
}

// Tidsresan: bara publicerade delar; samlingssidan följer med först när en del är publicerad.
const tidsresanParts = (JSON.parse(readText("src/data/tidsresan.json") || '{"parts":[]}').parts || []).filter((p) => p.status === "published");
const tidsresanEntries = tidsresanParts.length
  ? [
      { path: "/tidsresan/", changefreq: "monthly", priority: "0.6", lastmod: tidsresanParts.map((p) => p.updatedAt || p.publishedAt).sort().pop() },
      ...tidsresanParts.map((p) => ({ path: `/tidsresan/${p.slug}/`, changefreq: "monthly", priority: "0.6", lastmod: p.updatedAt || p.publishedAt })),
    ]
  : [];
// llms.txt: raderna för Tidsresan skrivs om från samma källa, så utkast aldrig nämns där.
{
  const llmsPath = resolve("public/llms.txt");
  const before = readText("public/llms.txt");
  if (before) {
    const lines = before.split("\n").filter((l) => !l.includes("https://d365.se/tidsresan/"));
    if (tidsresanParts.length) {
      const at = lines.findIndex((l) => l.startsWith("- [Kunskapscenter]"));
      const add = [
        "- [Tidsresan](https://d365.se/tidsresan/): Artikelserie om samma företag 2006, idag och 2036. Intervjuerna är påhittade, faktadelen om dagens teknik är kontrollerad",
        ...tidsresanParts.map((p) => `- [Tidsresan del ${p.number}: ${p.heading}](https://d365.se/tidsresan/${p.slug}/): ${p.description}`),
      ];
      lines.splice(at >= 0 ? at + 1 : lines.length, 0, ...add);
    }
    const after = lines.join("\n");
    if (after !== before) writeFileSync(llmsPath, after);
  }
}

// Miljonfrågan: publicerade frågor (vyn döljer utkast).
let miljonfragaEntries = [];
if (_supaUrl && _supaKey) {
  try {
    const res = await fetch(
      `${_supaUrl}/rest/v1/miljonfragor_public?select=slug,updated_at&order=published_at.desc`,
      { headers: { apikey: _supaKey, Authorization: `Bearer ${_supaKey}` } },
    );
    if (res.ok) {
      const rows = await res.json();
      miljonfragaEntries = (rows || []).filter((r) => r?.slug).map((r) => ({
        path: `/miljonfragan/${r.slug}/`,
        changefreq: "weekly",
        priority: "0.6",
        lastmod: (r.updated_at || "").slice(0, 10) || undefined,
      }));
    }
  } catch (e) {
    console.warn(`[sitemap] miljonfragan fetch failed: ${e.message}`);
  }
}

// Aktuellt: d365.se:s publicerade analyser (endast is_published, egna URL:er)
let aktuelltEntries = [];
if (_supaUrl && _supaKey) {
  try {
    const res = await fetch(
      `${_supaUrl}/rest/v1/knowledge_articles?select=slug,fact_checked_at,updated_at&content_type=eq.aktuellt&is_published=eq.true&order=published_at.desc`,
      { headers: { apikey: _supaKey, Authorization: `Bearer ${_supaKey}` } },
    );
    if (res.ok) {
      const rows = await res.json();
      aktuelltEntries = (rows || [])
        .filter((r) => r && r.slug)
        .map((r) => ({
          path: `/aktuellt/${r.slug}/`,
          changefreq: "monthly",
          priority: "0.6",
          lastmod: (r.fact_checked_at || r.updated_at || "").slice(0, 10) || undefined,
        }));
    }
  } catch (e) {
    console.warn(`[sitemap] aktuellt fetch failed: ${e.message}`);
  }
}

// Word-artiklar som redaktionen publicerat i /redaktion (egna sidor på /artiklar/<adress>/)
let editorArticleEntries = [];
if (_supaUrl && _supaKey) {
  try {
    const res = await fetch(
      `${_supaUrl}/rest/v1/knowledge_articles?select=slug,updated_at,published_at&content_type=eq.artikel&is_published=eq.true&body_html=not.is.null&order=published_at.desc`,
      { headers: { apikey: _supaKey, Authorization: `Bearer ${_supaKey}` } },
    );
    if (res.ok) {
      const rows = await res.json();
      editorArticleEntries = (rows || [])
        .filter((r) => r && r.slug)
        .map((r) => ({
          path: `/artiklar/${r.slug}/`,
          changefreq: "monthly",
          priority: "0.7",
          lastmod: (r.updated_at || r.published_at || "").slice(0, 10) || undefined,
        }));
    }
  } catch (e) {
    console.warn(`[sitemap] word articles fetch failed: ${e.message}`);
  }
}

// Jämför (ERP comparisons)
const jamforSrc = "src/data/erpComparisons.ts";
const jamforSlugs = [...readText(jamforSrc).matchAll(/slug:\s*"([^"]+)"/g)].map((m) => m[1]);
const jamforEntries = jamforSlugs.map((slug) => ({
  path: `/jamfor/${slug}/`,
  changefreq: "monthly",
  priority: "0.7",
}));

// ---- XML helpers ----
// Adresser som 301:as vidare ska aldrig ligga i sajtkartan.
const REDIRECT_SOURCES = new Set(
  [readText("src/lib/legacy-redirects.ts"), readText("src/entry-server.tsx")]
    .flatMap((t) => [...t.matchAll(/from:\s*["']([^"']+)["']/g)].map((m) => m[1].replace(/\/+$/, "")))
);
const isRedirectSource = (loc) => REDIRECT_SOURCES.has(String(loc).replace(/^https?:\/\/[^/]+/, "").replace(/\/+$/, ""));

function urlset(entries) {
  entries = entries.filter((e) => !isRedirectSource(e.loc ?? e.path ?? ""));
  const urls = entries.map((e) =>
    [
      "  <url>",
      `    <loc>${BASE_URL}${e.path}</loc>`,
      e.lastmod ? `    <lastmod>${e.lastmod}</lastmod>` : null,
      e.changefreq ? `    <changefreq>${e.changefreq}</changefreq>` : null,
      e.priority ? `    <priority>${e.priority}</priority>` : null,
      "  </url>",
    ].filter(Boolean).join("\n")
  );
  return [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
    ...urls,
    `</urlset>`,
    "",
  ].join("\n");
}

function sitemapindex(items) {
  const blocks = items.map((it) =>
    [
      "  <sitemap>",
      `    <loc>${BASE_URL}/${it.file}</loc>`,
      "  </sitemap>",
    ].join("\n")
  );
  return [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
    ...blocks,
    `</sitemapindex>`,
    "",
  ].join("\n");
}

// ---- Write sub-sitemaps + index ----
const groups = [
  { file: "sitemap-pages.xml", entries: [...pagesEntries, ...JSON.parse(readText('src/data/isvPublicSnapshot.json')).products.filter(s => !['power-bi', 'fabric'].includes(s.solution_id)).map(s => ({ path: `/isv/produkt/${s.solution_id}/`, changefreq: 'monthly', priority: '0.6', lastmod: s.updated_at?.slice(0, 10) || undefined })), ...(() => { const d = JSON.parse(readText('src/data/isvPublicSnapshot.json')); return d.vendors.filter(v => v.premium_vendor === true && d.products.some(p => p.vendor_slug === v.slug)).map(v => ({ path: `/isv/leverantor/${v.slug}/`, changefreq: 'monthly', priority: '0.6' })); })()] },
  { file: "sitemap-branscher.xml", entries: industryEntries },
  { file: "sitemap-articles.xml", entries: [...articleEntries, ...editorArticleEntries, ...aktuelltEntries, ...miljonfragaEntries, ...tidsresanEntries] },
  { file: "sitemap-partners.xml", entries: allPartnerEntries },
  { file: "sitemap-jamfor.xml", entries: jamforEntries },
  { file: "sitemap-events.xml", entries: [...eventEntries, ...webinarEntries] },
];

let total = 0;
for (const g of groups) {
  writeFileSync(resolve(`public/${g.file}`), urlset(g.entries));
  total += g.entries.length;
}
writeFileSync(
  resolve("public/sitemap.xml"),
  sitemapindex(groups.map((g) => ({ file: g.file })))
);

console.log(
  `sitemap index written with ${groups.length} sub-sitemaps (${total} URLs total).`
);
