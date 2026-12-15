import { PARTNER_SLUG_RENAMES, partnerSlugTarget } from "@/data/partnerSlugRenames";
import { AKTUELLT_SLUG_RENAMES, aktuelltSlugTarget } from "@/data/aktuelltSlugRenames";
/**
 * Legacy URL redirect registry.
 *
 * Lovable's static hosting does NOT expose HTTP-header redirects, so we cannot
 * literally emit a `301 Moved Permanently` response. Instead, for each legacy
 * path we prerender a tiny HTML file that combines the strongest signals
 * Google treats as a permanent redirect:
 *
 *   - `<meta http-equiv="refresh" content="0; url=…">`  (Googlebot: 301-equivalent)
 *   - `<link rel="canonical" href="…">`                 (consolidates ranking)
 *   - `<meta name="robots" content="noindex,follow">`   (drop legacy from index)
 *   - `<script>location.replace(…)</script>`            (instant client redirect)
 *   - `<meta name="x-redirect-status" content="301">`   (documented intent / test hook)
 *
 * The matching `<Route path="…" element={<Navigate replace />} />` in
 * `App.tsx` + `entry-server.tsx` covers the SPA fallback case where a user
 * navigates client-side after the bundle is loaded.
 *
 * `intendedStatus` is the HTTP status we WOULD return on a host that supports
 * it (Vercel/Netlify/etc.). Used by tests to assert intent and to render the
 * documentation marker.
 */
export type LegacyRedirect = {
  from: string;
  to: string;
  /** Documented intent – 301 (permanent) for renamed canonical URLs. */
  intendedStatus: 301 | 308;
  /** Behåller frågedelen (?losning=, ?kategori=, ?produkt=) vid direktbesök, så att djuplänkar överlever flytten. */
  keepQuery?: boolean;
};

export const LEGACY_REDIRECTS: LegacyRedirect[] = [
  // Shareable guide names; keep the existing canonical guide address.
  { from: "/behovsguide", to: "/kom-igang/", intendedStatus: 301, keepQuery: true },
  { from: "/behovsguiden", to: "/kom-igang/", intendedStatus: 301, keepQuery: true },
  // Renamed needs-analysis tools
  { from: "/behovsanalys",              to: "/ERPbehovsanalys", intendedStatus: 301 },
  { from: "/salj-marknad-behovsanalys", to: "/CRMbehovsanalys", intendedStatus: 301 },

  // Hyphenated → canonical non-hyphenated product URLs
  { from: "/business-central",          to: "/businesscentral",     intendedStatus: 301 },
  { from: "/ai-oversikt",               to: "/aioversikt",          intendedStatus: 301 },
  { from: "/d365-sales",                to: "/d365sales",           intendedStatus: 301 },
  { from: "/d365-marketing",            to: "/d365marketing",       intendedStatus: 301 },
  { from: "/d365-customer-service",     to: "/d365customerservice", intendedStatus: 301 },
  { from: "/d365-field-service",        to: "/d365fieldservice",    intendedStatus: 301 },
  { from: "/d365-contact-center",       to: "/d365contactcenter",   intendedStatus: 301 },

  // Felaktiga interna länkar som legat publicerade (produktsidor)
  { from: "/customer-service",                     to: "/d365customerservice", intendedStatus: 301 },
  { from: "/field-service",                        to: "/d365fieldservice",    intendedStatus: 301 },
  { from: "/customer-insights",                    to: "/d365marketing",       intendedStatus: 301 },
  { from: "/ai-mognadsanalys",                     to: "/ai-readiness",        intendedStatus: 301 },
  { from: "/dynamics365-sales",                    to: "/d365sales",           intendedStatus: 301 },
  { from: "/dynamics365-customer-service",         to: "/d365customerservice", intendedStatus: 301 },
  { from: "/dynamics365-customer-insights",        to: "/d365marketing",       intendedStatus: 301 },
  { from: "/dynamics365-contact-center",           to: "/d365contactcenter",   intendedStatus: 301 },
  { from: "/dynamics365-field-service",            to: "/d365fieldservice",    intendedStatus: 301 },
  { from: "/kravspecifikation-customer-service",   to: "/kravspecifikation-kundservice", intendedStatus: 301 },

  // Partnerväljare aliases
  { from: "/valj-partner",              to: "/valjdynamics365partner", intendedStatus: 301 },
  { from: "/partner",                   to: "/valjdynamics365partner", intendedStatus: 301 },

  // Partnernamnbyte: Goodfellows → Modia
  { from: "/partner/goodfellows",       to: "/partner/modia/",        intendedStatus: 301 },

  // Partnernamnbyte: Dynamicskonsult → DevCore. Den gamla grundprofilen rankar
  // fortfarande i Google; besökarna leds till partnerväljaren (beslut 2026-10-24).
  { from: "/kunskapscenter/d365fieldservice/remote-assist-och-mixed-reality", to: "/d365fieldservice/", intendedStatus: 301 },
  { from: "/basic/dynamicskonsult",     to: "/valjdynamics365partner/", intendedStatus: 301 },
  // Konsultguiden konkurrerade med partnerväljaren om samma sökningar (beslut 2026-10-30).
  { from: "/dynamicskonsult",           to: "/valjdynamics365partner/", intendedStatus: 301 },

  // Tilläggskatalogen flyttad till egen huvudadress (Thomas 2026-12-10); /tillagg/ flyttar ?produkt= till systemvyns adress.
  { from: "/kunskapscenter/dynamics-365-tillagg", to: "/tillagg/", intendedStatus: 301, keepQuery: true },

  // Branscher (gammalt namn)
  { from: "/branschlosningar",          to: "/branscher",           intendedStatus: 301 },

  // ERP-pelaren konsoliderad in i /affarssystem/ (huvud-URL, beslut 2026-10-05)
  { from: "/dynamics-365-sales-partners-sverige", to: "/dynamics-365-crm-partners-sverige/", intendedStatus: 301 },
  { from: "/dynamics-365-marketing-partners-sverige", to: "/dynamics-365-crm-partners-sverige/", intendedStatus: 301 },
  { from: "/dynamics-365-customer-service-partners-sverige", to: "/dynamics-365-crm-partners-sverige/", intendedStatus: 301 },
  { from: "/dynamics-365-field-service-partners-sverige", to: "/dynamics-365-crm-partners-sverige/", intendedStatus: 301 },
  { from: "/dynamics-365-contact-center-partners-sverige", to: "/dynamics-365-crm-partners-sverige/", intendedStatus: 301 },
  { from: "/erp",                       to: "/affarssystem/",       intendedStatus: 301 },
  { from: "/kunskapscenter/fragor-och-svar", to: "/qa/", intendedStatus: 301 },
  // Kort adress för 4PS-artikeln (delas i LinkedIn/INSIDE); artikeln bor kvar under /artiklar/.
  { from: "/affarssystem-bygg-installation", to: "/artiklar/affarssystem-bygg-installation/", intendedStatus: 301 },

  // Upphandlingssidorna sammanslagna till /upphandlingsguiden/ (7 stadier, beslut 2026-10-05)
  { from: "/kunskapscenter/upphandling",     to: "/upphandlingsguiden/", intendedStatus: 301 },
  { from: "/kunskapscenter/upphandlingsresan", to: "/upphandlingsguiden/", intendedStatus: 301 },

  // Tidigare admin-paths
  { from: "/partner-admin",             to: "/admin",               intendedStatus: 301 },
  { from: "/lead-admin",                to: "/admin",               intendedStatus: 301 },

  // Kontakt
  { from: "/kontakta-oss",              to: "/kontakt",             intendedStatus: 301 },

  // Sekretess
  { from: "/sekretesspolicy",           to: "/dataskydd",           intendedStatus: 301 },

  // Sök
  { from: "/AIsok",                     to: "/fraga",               intendedStatus: 301 },
  { from: "/AI-sok",                    to: "/fraga",               intendedStatus: 301 },
  { from: "/sok",                       to: "/fraga",               intendedStatus: 301 },
  { from: "/search",                    to: "/fraga",               intendedStatus: 301 },

  // Events / nyheter
  { from: "/nyheter",                   to: "/events",              intendedStatus: 301 },
  { from: "/evenemang",                 to: "/events",              intendedStatus: 301 },
  // /aktuellt används sedan 2026-10-22 av d365.se:s analyser (Aktuellt), inte längre som alias för /events.

  // Tidigare hemsidesidor som konsoliderats till /
  { from: "/start",                     to: "/",                    intendedStatus: 301 },
  { from: "/vara-tjanster",             to: "/",                    intendedStatus: 301 },
  { from: "/konfigurator",              to: "/",                    intendedStatus: 301 },
  { from: "/projektpaket",              to: "/",                    intendedStatus: 301 },
  { from: "/dynamics-365-introduktion", to: "/",                    intendedStatus: 301 },
  { from: "/dynamics-365-demos",        to: "/",                    intendedStatus: 301 },

  // Tidigare produktlandningssidor
  { from: "/dynamics-365-customer-engagement-crm", to: "/crm",            intendedStatus: 301 },
  { from: "/dynamics-365-erp-business-central",    to: "/businesscentral", intendedStatus: 301 },

  // Gammal BC-kostnadsadress som fortfarande finns i Google (404-loggen 2026-11)
  { from: "/businesscentral/kostnad", to: "/kostnad", intendedStatus: 301 },

  // Beslutsmognad – kortat namn (gammalt: beslutsmognadsindex)
  { from: "/beslutsmognadsindex",            to: "/beslutsmognad",           intendedStatus: 301 },
  { from: "/beslutsmognadsindex/diagnostik", to: "/beslutsmognad/diagnostik", intendedStatus: 301 },
  { from: "/beslutsmognadsindex/tack",       to: "/beslutsmognad/tack",       intendedStatus: 301 },

  // (adbriq-profilen är återpublicerad – ingen redirect längre)

  // Avpublicerade partnerprofiler → motsvarande Basic-profil.
  // Dessa /partner/-sidor saknade data och renderade tom "Laddar…"-HTML.
  { from: "/partner/cegeka",          to: "/basic/cegeka",          intendedStatus: 301 },
  { from: "/partner/cepheo",          to: "/basic/cepheo",          intendedStatus: 301 },
  { from: "/partner/cosmo-consult",   to: "/basic/cosmo-consult",   intendedStatus: 301 },
  // (dizparc-profilen är publicerad igen, ingen redirect längre)
  { from: "/partner/hay-it",          to: "/basic/hay-it",          intendedStatus: 301 },
  // (implema-profilen är återpublicerad, ingen redirect längre)
  { from: "/partner/navcite",         to: "/basic/navcite",         intendedStatus: 301 },
  { from: "/partner/nemely",          to: "/basic/nemely",          intendedStatus: 301 },
  { from: "/partner/releye",          to: "/basic/releye",          intendedStatus: 301 },
  { from: "/partner/sopra-steria",    to: "/basic/sopra-steria",    intendedStatus: 301 },
];

// Bytta partneradresser (2026-11-05)
for (const r of PARTNER_SLUG_RENAMES) {
  for (const base of ["/partner/", "/basic/"]) LEGACY_REDIRECTS.push({ from: `${base}${r.from}`, to: partnerSlugTarget(r), intendedStatus: 301 });
}

// Bytta adresser för Aktuellt-inlägg (2026-12-03)
for (const r of AKTUELLT_SLUG_RENAMES) LEGACY_REDIRECTS.push({ from: `/aktuellt/${r.from}`, to: aktuelltSlugTarget(r), intendedStatus: 301 });

const SITE_ORIGIN = "https://d365.se";

/** Always ensure trailing slash for canonical URLs (matches sitemap convention). */
function withTrailingSlash(path: string): string {
  return path.endsWith("/") ? path : `${path}/`;
}

/**
 * Build the static HTML for a legacy redirect page. Shared between the
 * prerender plugin (build-time emission) and the E2E test (verification).
 */
export function buildRedirectHtml(redirect: LegacyRedirect): string {
  const targetPath = withTrailingSlash(redirect.to);
  const canonical = `${SITE_ORIGIN}${targetPath}`;
  const status = redirect.intendedStatus;

  return `<!DOCTYPE html>
<html lang="sv">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Flyttad: ${redirect.from} → ${redirect.to} | d365.se</title>
  <meta name="robots" content="noindex,follow" />
  <meta name="x-redirect-status" content="${status}" />
  <meta http-equiv="refresh" content="0; url=${targetPath}" />
  <link rel="canonical" href="${canonical}" />
  <meta property="og:url" content="${canonical}" />
</head>
<body>
  <p>Den här sidan har flyttat till <a href="${targetPath}">${targetPath}</a>.</p>
  <script>
    // Fallback för användare där meta-refresh inte triggar (sällsynt). Körs
    // efter att Googlebot redan tolkat meta-refresh som 301-ekvivalent, så
    // det räknas inte längre som en sekundär redirect i renderingen.
    ${redirect.keepQuery ? `window.location.replace(${JSON.stringify(targetPath)} + window.location.search + window.location.hash);` : `setTimeout(function(){ window.location.replace(${JSON.stringify(targetPath)}); }, 50);`}
  </script>
</body>
</html>
`;
}
