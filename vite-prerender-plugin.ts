import type { Plugin } from 'vite';
import { build, loadEnv } from 'vite';
import { resolve, join } from 'path';
import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync, existsSync } from 'fs';
import { pathToFileURL } from 'url';
import react from '@vitejs/plugin-react-swc';
import { buildSeoTitle, truncateEncodedSeoTitle, encodeHtmlText } from './src/lib/seoTitle';
import { fitMetaDescription } from './src/lib/metaDescription';
import { ACTIVITY_REDIRECTS, activityRedirectHtml, isSignalPath, SIGNAL_PATHS, withSignalNoindex } from './src/lib/signalPaths';
import { ISOLATED_PREVIEW_PATHS } from './src/lib/previewPaths';

/**
 * Vite plugin that prerenders static HTML for all defined routes after the
 * client build completes.
 *
 * How it works:
 * 1. Builds a separate, isolated SSR bundle from src/entry-server.tsx
 * 2. Renders each route to static HTML with react-helmet SEO tags
 * 3. Links CSS files from the client build into each HTML file
 * 4. Writes route/index.html files into the dist directory
 * 5. Generates a sitemap.xml from the prerendered routes
 *
 * Loop prevention:
 * - Uses __VITE_PRERENDER env flag to prevent re-entry
 * - SSR build uses configFile: false to avoid loading this plugin again
 */
const SITEMAP_OWNED_BY_SCRIPT = true;

export default function prerenderPlugin(): Plugin {
  let outDir: string;
  let root: string;
  let isSsr = false;

  return {
    name: 'vite-prerender-ssg',
    apply: 'build',

    configResolved(config) {
      outDir = config.build.outDir;
      root = config.root;
      isSsr = !!config.build.ssr;
    },

    // CSS lämnas render-blockerande med avsikt. Tidigare laddades den asynkront
    // (preload + onload) vilket gav en osminkad första rendering (FOUC) och var
    // grundorsaken till layouthoppen (CLS ~0,35). Stilmallen är kritisk för hela
    // ovan-vikten-ytan, så den ska vara på plats innan första målningen.


    async closeBundle() {
      // Guard: skip if this IS the SSR build or if env flag is set (prevents loops)
      if (isSsr || process.env.__VITE_PRERENDER === '1') return;

      // Check that entry-server.tsx exists
      const entryPath = resolve(root, 'src/entry-server.tsx');
      if (!existsSync(entryPath)) {
        console.warn('⚠️  Prerender skipped: src/entry-server.tsx not found');
        return;
      }

      process.env.__VITE_PRERENDER = '1';
      const tempDir = resolve(root, '.prerender-temp');

      console.log('\n🔄 Prerendering routes...\n');

      try {
        // ── 1. Load environment variables for dynamic route fetching ─────
        const env = loadEnv('production', root, '');
        Object.assign(process.env, env);

        // ── 1b. Polyfill browser globals for SSR ─────────────────────────
        setupBrowserGlobals();

        // ── 2. Build the SSR bundle (completely isolated) ────────────────
        await build({
          configFile: false,
          root,
          plugins: [react()],
          resolve: {
            alias: { '@': resolve(root, 'src') },
          },
          build: {
            ssr: entryPath,
            outDir: tempDir,
            // Match the client build: never inline assets. Otherwise the SSR
            // pass emits `data:image/svg+xml,…&#x27;…` URIs for small icons,
            // which then get baked into the prerendered HTML.
            assetsInlineLimit: 0,
            rollupOptions: {
              output: { format: 'esm' },
              // Externalize node builtins to avoid bundling issues
              external: ['stream', 'http', 'https', 'url', 'zlib', 'crypto'],
            },
          },
          logLevel: 'warn',
        });

        // ── 3. Import the built SSR module ───────────────────────────────
        const modulePath = pathToFileURL(resolve(tempDir, 'entry-server.js')).href;
        const mod = await import(modulePath);
        const { render, routes, getDynamicRoutes, LEGACY_REDIRECTS, buildRedirectHtml } = mod;

        if (!render || !routes) {
          console.error('❌ Prerender: entry-server.js missing render() or routes export');
          return;
        }

        // ── 3b. Fetch dynamic routes (partner profiles etc.) ─────────────
        let allRoutes = [...routes];
        if (typeof getDynamicRoutes === 'function') {
          try {
            const dynamicRoutes = await getDynamicRoutes();
            console.log(`  📦 Found ${dynamicRoutes.length} dynamic partner routes`);
            allRoutes = [...routes, ...dynamicRoutes];
          } catch (err: any) {
            console.warn(`  ⚠️  Dynamic routes failed: ${err.message}`);
          }
        }

        // ── 4. Read the client-built index.html as template ──────────────
        const templatePath = resolve(root, outDir, 'index.html');
        if (!existsSync(templatePath)) {
          console.error('❌ Prerender: dist/index.html not found');
          return;
        }
        let template = readFileSync(templatePath, 'utf-8');

        // ── 5. Discover CSS files from the build output ──────────────────
        const assetsDir = resolve(root, outDir, 'assets');
        let cssFiles: string[] = [];
        try {
          cssFiles = readdirSync(assetsDir)
            .filter(f => f.endsWith('.css'))
            .map(f => `/assets/${f}`);
        } catch {
          /* assets dir might not exist */
        }

        const baseUrl = 'https://d365.se';
        const today = new Date().toISOString().split('T')[0];
        const sitemapEntries: string[] = [];
        const sitemapBuckets: Record<string, string[]> = {
          pages: [],
          partners: [],
          events: [],
          articles: [],
        };
        const seoLintResults: Array<{ path: string; errors: string[]; warnings: string[] }> = [];
        let successCount = 0;

        // ── 6. Render each route ─────────────────────────────────────────
        for (const route of allRoutes) {
          try {
            const start = Date.now();
            const { html: appHtml, head } = render(route.path);
            const elapsed = Date.now() - start;

            // Diagnostic logging
            console.log(`    📊 ${route.path}: appHtml=${appHtml.length} chars, title=${head.title ? 'YES' : 'NO'}, meta=${head.meta ? 'YES' : 'NO'} (${elapsed}ms)`);
            if (appHtml.length === 0) {
              console.warn(`  ⚠️  Empty render output for ${route.path}`);
            }
            if (elapsed > 5000) {
              console.warn(`  ⚠️  Slow render: ${route.path} took ${elapsed}ms`);
            }

            let page = template;

            // Sidor som anger eget språk (t.ex. engelska landningssidor) får rätt <html lang>.
            const langMatch = typeof head.htmlAttributes === 'string' ? head.htmlAttributes.match(/lang="([a-zA-Z-]+)"/) : null;
            if (langMatch) page = page.replace(/<html lang="[^"]*"/, `<html lang="${langMatch[1]}"`);

            // Strip existing SEO tags from the template to avoid duplicates
            page = page.replace(/<title>.*?<\/title>/gs, '');
            page = page.replace(/<meta\s+name="description"[^>]*\/?>/g, '');
            page = page.replace(/<meta\s+name="keywords"[^>]*\/?>/g, '');
            page = page.replace(/<meta\s+name="robots"[^>]*\/?>/g, '');
            page = page.replace(/<meta\s+name="author"[^>]*\/?>/g, '');
            page = page.replace(/<meta\s+property="og:[^"]*"[^>]*\/?>/g, '');
            page = page.replace(/<meta\s+name="twitter:[^"]*"[^>]*\/?>/g, '');
            page = page.replace(/<link\s+rel="canonical"[^>]*\/?>/g, '');

            // Ensure all CSS files from the client build are linked (non-render-blocking)
            for (const cssFile of cssFiles) {
              if (!page.includes(cssFile)) {
                page = page.replace(
                  '</head>',
                  `    <link rel="stylesheet" href="${cssFile}" />\n  </head>`
                );
              }
            }

            // Inject route-specific head tags from react-helmet
            let headTags = [head.title, head.meta, head.link, head.script]
              .filter(Boolean)
              .join('\n    ');

            // Helmet output is the source of truth. Fall back to
            // route.meta only when Helmet didn't produce a usable
            // <title> (e.g. partner pages where SEOHead can't run
            // synchronously during SSR). Crucially, do NOT override
            // when Helmet's title differs from route.meta.title –
            // that would discard SEOHead's og:image, twitter:* and
            // article:* tags on /artiklar/* and product routes.
            const helmetHasUsefulTitle =
              head.title && !head.title.includes('></title>') && head.title.includes('</title>');
            if (route.meta && !helmetHasUsefulTitle) {
              const metaTitle = encodeHtmlText(buildSeoTitle(route.meta.title));
              const metaDesc = encodeHtmlText(fitMetaDescription(route.meta.description));
              const trailing = route.path.endsWith('/') ? route.path : route.path + '/';
              const isArticle = route.path.startsWith('/artiklar/') || route.path.startsWith('/kunskapscenter/');
              const ogImage = 'https://d365.se/og-default.png';
              const customHead = [
                `<title>${metaTitle}</title>`,
                `<meta name="description" content="${metaDesc}" />`,
                `<link rel="canonical" href="https://d365.se${trailing}" />`,
                `<meta property="og:title" content="${metaTitle}" />`,
                `<meta property="og:description" content="${metaDesc}" />`,
                `<meta property="og:url" content="https://d365.se${trailing}" />`,
                `<meta property="og:type" content="${isArticle ? 'article' : 'website'}" />`,
                `<meta property="og:image" content="${ogImage}" />`,
                `<meta property="og:image:width" content="1200" />`,
                `<meta property="og:image:height" content="630" />`,
                `<meta property="og:site_name" content="d365.se" />`,
                `<meta property="og:locale" content="sv_SE" />`,
                `<meta name="twitter:card" content="summary_large_image" />`,
                `<meta name="twitter:title" content="${metaTitle}" />`,
                `<meta name="twitter:description" content="${metaDesc}" />`,
                `<meta name="twitter:image" content="${ogImage}" />`,
              ].join('\n    ');
              headTags = customHead;
            }


            if (headTags) {
              page = page.replace('</head>', `    ${headTags}\n  </head>`);
            }

            // Säkerhetsnät: förkorta titlar som ändå blivit för långa.
            // Helmet-taggar (data-rh) har redan förkortats av SEOHead med
            // sidans eventuella titleMaxLength och lämnas orörda. Övriga
            // avkodas före mätning så att "&amp;" inte räknas som fem tecken
            // eller kapas mitt i entiteten.
            page = page.replace(
              /<title([^>]*)>([\s\S]*?)<\/title>/gi,
              (m, attrs, inner) => (/data-rh/.test(attrs) ? m : `<title${attrs}>${truncateEncodedSeoTitle(inner)}</title>`)
            );
            page = page.replace(
              /(<meta\s+property="og:title"\s+content=")([^"]*)("\s*\/?>)/gi,
              (_m, pre, val, post) => `${pre}${truncateEncodedSeoTitle(val)}${post}`
            );
            page = page.replace(
              /(<meta\s+name="twitter:title"\s+content=")([^"]*)("\s*\/?>)/gi,
              (_m, pre, val, post) => `${pre}${truncateEncodedSeoTitle(val)}${post}`
            );

            // Inject rendered HTML into the root div
            // Use indexOf-based approach instead of regex to avoid:
            // 1. Regex not matching due to quote style variations (id="root" vs id='root' vs id=root)
            // 2. String.replace() interpreting $ patterns in appHtml as backreferences
            const rootMarkers = ['<div id="root">', "<div id='root'>", '<div id=root>'];
            let rootStart = -1;
            let usedMarker = '';
            for (const marker of rootMarkers) {
              rootStart = page.indexOf(marker);
              if (rootStart !== -1) {
                usedMarker = marker;
                break;
              }
            }

            if (rootStart !== -1) {
              const contentStart = rootStart + usedMarker.length;
              const closingDiv = page.indexOf('</div>', contentStart);
              if (closingDiv !== -1) {
                page = page.substring(0, contentStart) + appHtml + page.substring(closingDiv);
                console.log(`    💉 Injected ${appHtml.length} chars into root div (marker: ${usedMarker})`);
              } else {
                console.warn(`  ⚠️  Could not find closing </div> for root div on ${route.path}`);
              }
            } else {
              console.warn(`  ⚠️  Could not find <div id="root"> in template for ${route.path}`);
              // Log template snippet for debugging
              const bodySnippet = page.substring(page.indexOf('<body'), Math.min(page.indexOf('<body') + 300, page.length));
              console.warn(`  📊 Body snippet: ${bodySnippet}`);
            }

            // Clean up excessive blank lines
            page = page.replace(/\n{3,}/g, '\n\n');


            // Write the file
            const routePath = route.path === '/' ? '' : route.path.replace(/^\//, '');
            const dir = routePath
              ? resolve(root, outDir, routePath)
              : resolve(root, outDir);

            if (routePath) {
              mkdirSync(dir, { recursive: true });
            }

            if (isSignalPath(route.path)) page = withSignalNoindex(page);
            const filePath = join(dir, 'index.html');
            writeFileSync(filePath, page, 'utf-8');

            // Also emit an extensionless-friendly HTML sibling (e.g.
            // /partner/point-taken.html) for hosts that resolve
            // /partner/point-taken before checking /partner/point-taken/.
            // Without this, some no-trailing-slash partner URLs can fall back
            // to the root SPA snapshot, which gives crawlers the homepage
            // title/canonical even though the trailing-slash URL is correct.
            if (routePath && !routePath.includes('.')) {
              const htmlSibling = resolve(root, outDir, `${routePath}.html`);
              writeFileSync(htmlSibling, page, 'utf-8');
            }
            successCount++;
            console.log(`  ✅ ${route.path} → ${routePath || '/'}/index.html`);

            // ── SEO lint on the rendered HTML ─────────────────────────────
            const seoIssues = lintSeo(page, route.path);
            if (seoIssues.errors.length || seoIssues.warnings.length) {
              seoLintResults.push({ path: route.path, ...seoIssues });
            }

            if (route.sitemap === false) {
              continue;
            }

            // Collect sitemap entry
            const trailingPath = route.path === '/' ? '/' : (route.path.endsWith('/') ? route.path : `${route.path}/`);
            const lastmod = route.lastmod;
            const entry = [
              '  <url>',
              `    <loc>${baseUrl}${trailingPath}</loc>`,
              ...(lastmod ? [`    <lastmod>${lastmod}</lastmod>`] : []),
              `    <changefreq>${route.changefreq}</changefreq>`,
              `    <priority>${route.priority}</priority>`,
              '  </url>',
            ].join('\n');
            sitemapEntries.push(entry);

            let bucket = 'pages';
            if (route.path.startsWith('/partner/')) bucket = 'partners';
            else if (route.path.startsWith('/events/') || route.path.startsWith('/webinar/')) bucket = 'events';
            else if (route.path.startsWith('/kunskapscenter/') || route.path.startsWith('/artiklar/') || route.path.startsWith('/aktuellt/') || route.path.startsWith('/guider/')) bucket = 'articles';
            sitemapBuckets[bucket].push(entry);
          } catch (err: any) {
            console.warn(`  ⚠️  Skipped ${route.path}: ${err.message}`);
          }
        }

        // ── 7. Generate split sitemaps + sitemap index ───────────────────
        const MAX_PER_FILE = 40000; // safely under 50k limit
        const writtenSitemaps: string[] = [];
        const wrap = (entries: string[]) => [
          '<?xml version="1.0" encoding="UTF-8"?>',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
          ...entries,
          '</urlset>',
          '',
        ].join('\n');

        // Sajtkartorna ägs av scripts/generate-sitemap.mjs (körs i prebuild och
        // kopieras från public/). Prerendern skriver inte längre över dem, så
        // branscher-, jämför- och eventkartorna försvinner inte ur indexet.
        for (const [name, entries] of (SITEMAP_OWNED_BY_SCRIPT ? [] : Object.entries(sitemapBuckets))) {
          if (!entries.length) continue;
          if (entries.length <= MAX_PER_FILE) {
            const file = `sitemap-${name}.xml`;
            writeFileSync(resolve(root, outDir, file), wrap(entries), 'utf-8');
            writtenSitemaps.push(file);
            console.log(`  ✅ ${file} (${entries.length} urls)`);
          } else {
            for (let i = 0; i < entries.length; i += MAX_PER_FILE) {
              const chunk = entries.slice(i, i + MAX_PER_FILE);
              const idx = Math.floor(i / MAX_PER_FILE) + 1;
              const file = `sitemap-${name}-${idx}.xml`;
              writeFileSync(resolve(root, outDir, file), wrap(chunk), 'utf-8');
              writtenSitemaps.push(file);
              console.log(`  ✅ ${file} (${chunk.length} urls)`);
            }
          }
        }

        if (writtenSitemaps.length > 0) {
          const indexXml = [
            '<?xml version="1.0" encoding="UTF-8"?>',
            '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
            ...writtenSitemaps.map((f) => [
              '  <sitemap>',
              `    <loc>${baseUrl}/${f}</loc>`,
              `    <lastmod>${today}</lastmod>`,
              '  </sitemap>',
            ].join('\n')),
            '</sitemapindex>',
            '',
          ].join('\n');
          writeFileSync(resolve(root, outDir, 'sitemap_index.xml'), indexXml, 'utf-8');
          writeFileSync(resolve(root, outDir, 'sitemap.xml'), indexXml, 'utf-8');
          console.log(`  ✅ sitemap_index.xml (${writtenSitemaps.length} sitemaps)`);
          console.log('  ✅ sitemap.xml (mirrors index for backwards compatibility)');
        }

        // ── 8. Generate a real prerendered 404.html (noindex) ────────────
        try {
          const { html: nfHtml, head: nfHead } = render('/__not-found__');
          let page = template;
          page = page.replace(/<title>.*?<\/title>/gs, '');
          page = page.replace(/<meta\s+name="description"[^>]*\/?>/g, '');
          page = page.replace(/<meta\s+name="robots"[^>]*\/?>/g, '');
          page = page.replace(/<meta\s+property="og:[^"]*"[^>]*\/?>/g, '');
          page = page.replace(/<meta\s+name="twitter:[^"]*"[^>]*\/?>/g, '');
          page = page.replace(/<link\s+rel="canonical"[^>]*\/?>/g, '');
          for (const cssFile of cssFiles) {
            if (!page.includes(cssFile)) {
              page = page.replace(
                '</head>',
                `    <link rel="stylesheet" href="${cssFile}" />\n  </head>`
              );
            }
          }
          let nfTags = [nfHead.title, nfHead.meta, nfHead.link, nfHead.script].filter(Boolean).join('\n    ');
          // Ta bort tomma <title></title> som annars ger tom titel på 404-sidan
          nfTags = nfTags.replace(/<title[^>]*>\s*<\/title>/gi, '');
          const hasTitle = /<title[^>]*>\s*\S[\s\S]*?<\/title>/i.test(nfTags);
          const titleTag = hasTitle ? '' : '<title>Sidan hittades inte | d365.se</title>\n    ';
          page = page.replace(
            '</head>',
            `    ${titleTag}${nfTags}\n    <meta name="robots" content="noindex, follow" />\n  </head>`
          );
          const marker = '<div id="root">';
          const rootStart = page.indexOf(marker);
          if (rootStart !== -1) {
            const contentStart = rootStart + marker.length;
            const closingDiv = page.indexOf('</div>', contentStart);
            if (closingDiv !== -1) {
              page = page.substring(0, contentStart) + nfHtml + page.substring(closingDiv);
            }
          }
          writeFileSync(resolve(root, outDir, '404.html'), page, 'utf-8');
          console.log('  ✅ 404.html (prerendad NotFound, noindex)');
        } catch (err) {
          console.warn('  ⚠️  Could not generate 404.html', err);
        }


        // ── 8b. Signaladresser: noindex, follow i levererad HTML ─────────
        // Tack-, resultat- och nedladdningsadresser renderas i webbläsaren. Saknas en
        // förrenderad fil skrivs ett skal av mallen med noindex så att servern aldrig
        // levererar indexerbar HTML för dem; befintliga filer får taggen tillagd.
        for (const sp of SIGNAL_PATHS) {
          try {
            const rel = sp.replace(/^\/|\/$/g, '');
            const dir = resolve(root, outDir, rel);
            const file = join(dir, 'index.html');
            let html = existsSync(file) ? readFileSync(file, 'utf-8') : template;
            html = withSignalNoindex(html);
            mkdirSync(dir, { recursive: true });
            writeFileSync(file, html, 'utf-8');
            writeFileSync(resolve(root, outDir, `${rel}.html`), html, 'utf-8');
          } catch (err) {
            console.warn(`  ⚠️  Could not write signal page ${sp}`, err);
          }
        }
        console.log(`  ✅ ${SIGNAL_PATHS.length} signaladresser med noindex`);

        // ── 8b2. Isolerade förhandsvisningar: noindex, nofollow i levererad HTML ──
        // Renderas bara i webbläsaren. Ett eget skal av mallen gör att servern aldrig
        // levererar indexerbar HTML för dem, även innan JavaScript har körts.
        for (const pp of ISOLATED_PREVIEW_PATHS) {
          try {
            const rel = pp.replace(/^\/|\/$/g, '');
            const dir = resolve(root, outDir, rel);
            const html = withSignalNoindex(template).replace('content="noindex, follow"', 'content="noindex, nofollow"');
            mkdirSync(dir, { recursive: true });
            writeFileSync(join(dir, 'index.html'), html, 'utf-8');
            writeFileSync(resolve(root, outDir, `${rel}.html`), html, 'utf-8');
          } catch (err) {
            console.warn(`  ⚠️  Could not write preview page ${pp}`, err);
          }
        }
        console.log(`  ✅ ${ISOLATED_PREVIEW_PATHS.length} förhandsvisningar med noindex`);

        // ── 8c. Aktivitetsadresser (köpresan Del F) ──────────────────────
        // Påbörjad- och resultatadresser nås bara via pushState. Ett direkt anrop får en
        // vidarebefordran till verktygets huvudsida, utan sajtens skript, så att varken
        // besöksmätningen eller Snitcher registrerar en genomförd aktivitet.
        for (const r of ACTIVITY_REDIRECTS) {
          try {
            const rel = r.from.replace(/^\/|\/$/g, '');
            const dir = resolve(root, outDir, rel);
            const html = activityRedirectHtml(r.to);
            mkdirSync(dir, { recursive: true });
            writeFileSync(join(dir, 'index.html'), html, 'utf-8');
            writeFileSync(resolve(root, outDir, `${rel}.html`), html, 'utf-8');
            console.log(`  ↪️  ${r.from} → ${r.to} (aktivitetsadress)`);
          } catch (err) {
            console.warn(`  ⚠️  Could not write activity redirect ${r.from}`, err);
          }
        }

        // ── 9. Generate .nojekyll for GitHub Pages ───────────────────────
        writeFileSync(resolve(root, outDir, '.nojekyll'), '', 'utf-8');
        console.log('  ✅ .nojekyll');

        // ── 9b. Emit legacy-redirect HTML pages ──────────────────────────
        // Lovable's static hosting can't issue HTTP 301 headers, so we
        // prerender a tiny HTML file at each legacy path containing meta
        // refresh + canonical + noindex + JS redirect. Google treats this
        // combination as a permanent (301-equivalent) redirect.
        if (Array.isArray(LEGACY_REDIRECTS) && typeof buildRedirectHtml === 'function') {
          for (const redirect of LEGACY_REDIRECTS) {
            try {
              const html = buildRedirectHtml(redirect);
              const legacyDir = resolve(root, outDir, redirect.from.replace(/^\//, ''));
              mkdirSync(legacyDir, { recursive: true });
              writeFileSync(join(legacyDir, 'index.html'), html, 'utf-8');
              console.log(`  ↪️  ${redirect.from} → ${redirect.to} (intended ${redirect.intendedStatus})`);
            } catch (err: any) {
              console.warn(`  ⚠️  Legacy redirect ${redirect.from} failed: ${err.message}`);
            }
          }
        }

        // ── 10. Generate CNAME for custom domain ─────────────────────────
        writeFileSync(resolve(root, outDir, 'CNAME'), 'd365.se', 'utf-8');
        console.log('  ✅ CNAME (d365.se)');

        // ── 11. SEO lint report ─────────────────────────────────────────
        if (seoLintResults.length > 0) {
          const totalErrors = seoLintResults.reduce((n, r) => n + r.errors.length, 0);
          const totalWarnings = seoLintResults.reduce((n, r) => n + r.warnings.length, 0);
          console.log(`\n🔍 SEO lint: ${totalErrors} errors, ${totalWarnings} warnings across ${seoLintResults.length} pages`);
          for (const r of seoLintResults) {
            for (const e of r.errors) console.error(`  ❌ ${r.path}: ${e}`);
            for (const w of r.warnings) console.warn(`  ⚠️  ${r.path}: ${w}`);
          }
          // Write JSON report for CI/inspection
          try {
            writeFileSync(
              resolve(root, outDir, 'seo-lint-report.json'),
              JSON.stringify({ generatedAt: new Date().toISOString(), totalErrors, totalWarnings, results: seoLintResults }, null, 2),
              'utf-8'
            );
            console.log('  📝 seo-lint-report.json');
          } catch {/* ignore */}
        } else {
          console.log('\n🔍 SEO lint: ✅ all pages passed');
        }

        // ── 12. Guard: every /partner/ och /basic/ route MUST have HTML ──
        // Utan detta kan en route som kastar fel tyst hoppas över och då
        // serveras SPA-skalet (startsidans title/canonical) till crawlers.
        const missingProfiles: string[] = [];
        for (const route of allRoutes) {
          if (!route.path.startsWith('/partner/') && !route.path.startsWith('/basic/')) continue;
          const rel = route.path.replace(/^\//, '');
          if (!existsSync(resolve(root, outDir, rel, 'index.html'))) {
            missingProfiles.push(route.path);
          }
        }
        if (missingProfiles.length) {
          console.error(`\n❌ Prerender: ${missingProfiles.length} partnerprofil(er) saknar statisk HTML och skulle serveras som startsidan:`);
          for (const p of missingProfiles) console.error(`  ❌ ${p}`);
        } else {
          console.log('  ✅ Alla partnerprofiler har statisk HTML');
        }

        console.log(`\n✅ Prerendering complete – ${successCount}/${allRoutes.length} routes\n`);

      } catch (err: any) {
        console.error('❌ Prerender failed:', err?.stack || err);
        // Don't throw - let the build succeed even if prerendering fails
      } finally {
        delete process.env.__VITE_PRERENDER;
        try {
          rmSync(tempDir, { recursive: true, force: true });
        } catch {
          /* ignore */
        }
        // Force exit to prevent dangling SSR module connections (Supabase auth refresh etc.)
        setTimeout(() => process.exit(0), 500);
      }
    },
  };
}

// ─── Browser global polyfills for SSR ────────────────────────────────────────
function setupBrowserGlobals() {
  const g = globalThis as Record<string, any>;
  if (typeof g.window !== 'undefined' && g.window.__SSR_POLYFILLED) return;

  // Preserve the real Node.js fetch before polyfills overwrite it
  const realFetch = globalThis.fetch;

  const noop = () => {};
  const noopMediaQuery = {
    matches: false,
    media: '',
    addListener: noop,
    removeListener: noop,
    addEventListener: noop,
    removeEventListener: noop,
    dispatchEvent: () => true,
    onchange: null,
  };

  const storage = {
    getItem: () => null,
    setItem: noop,
    removeItem: noop,
    clear: noop,
    length: 0,
    key: () => null,
  };

  const createMockElement = (tag: string) => ({
    tagName: tag.toUpperCase(),
    style: new Proxy({}, { get: () => '', set: () => true }),
    dataset: {},
    setAttribute: noop,
    getAttribute: () => null,
    removeAttribute: noop,
    appendChild: function(child: any) { return child; },
    removeChild: function(child: any) { return child; },
    insertBefore: function(child: any) { return child; },
    replaceChild: noop,
    addEventListener: noop,
    removeEventListener: noop,
    classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
    children: [],
    childNodes: [],
    innerHTML: '',
    textContent: '',
    firstChild: null,
    lastChild: null,
    nextSibling: null,
    previousSibling: null,
    parentNode: null,
    parentElement: null,
    ownerDocument: null,
    nodeType: 1,
    nodeName: tag.toUpperCase(),
    cloneNode: () => createMockElement(tag),
    contains: () => false,
    matches: () => false,
    closest: () => null,
    getBoundingClientRect: () => ({ top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0, x: 0, y: 0, toJSON: noop }),
    getClientRects: () => [],
    hasAttribute: () => false,
    hasAttributes: () => false,
    hasChildNodes: () => false,
    normalize: noop,
    isEqualNode: () => false,
    isSameNode: () => false,
    compareDocumentPosition: () => 0,
    focus: noop,
    blur: noop,
    click: noop,
    scrollIntoView: noop,
    querySelectorAll: () => [],
    querySelector: () => null,
    getElementsByTagName: () => [],
    getElementsByClassName: () => [],
    // For Radix UI
    role: null,
    id: '',
    className: '',
    tabIndex: -1,
  });

  g.window = {
    __SSR_POLYFILLED: true,
    matchMedia: () => noopMediaQuery,
    localStorage: storage,
    sessionStorage: storage,
    location: {
      href: 'https://d365.se/',
      pathname: '/',
      search: '',
      hash: '',
      origin: 'https://d365.se',
      hostname: 'd365.se',
      protocol: 'https:',
      host: 'd365.se',
      port: '',
      assign: noop,
      replace: noop,
      reload: noop,
    },
    history: { pushState: noop, replaceState: noop, back: noop, forward: noop, go: noop, length: 0, state: null },
    addEventListener: noop,
    removeEventListener: noop,
    dispatchEvent: () => true,
    innerWidth: 1280,
    innerHeight: 800,
    outerWidth: 1280,
    outerHeight: 800,
    devicePixelRatio: 1,
    screen: { width: 1280, height: 800, availWidth: 1280, availHeight: 800, colorDepth: 24, pixelDepth: 24, orientation: { type: 'landscape-primary', angle: 0 } },
    navigator: { userAgent: 'prerender-bot', language: 'sv-SE', languages: ['sv-SE', 'sv'], platform: 'Linux', vendor: '', cookieEnabled: true, onLine: true },
    getComputedStyle: () => new Proxy({}, { get: (_target, prop) => typeof prop === 'string' ? '' : undefined }),
    scrollTo: noop,
    scroll: noop,
    scrollBy: noop,
    requestAnimationFrame: (cb: any) => { setTimeout(cb, 0); return 0; },
    cancelAnimationFrame: noop,
    setTimeout: globalThis.setTimeout,
    clearTimeout: globalThis.clearTimeout,
    setInterval: globalThis.setInterval,
    clearInterval: globalThis.clearInterval,
    ResizeObserver: class { observe = noop; unobserve = noop; disconnect = noop; },
    IntersectionObserver: class {
      observe = noop; unobserve = noop; disconnect = noop;
      root = null; rootMargin = ''; thresholds = [];
      takeRecords = () => [];
    },
    MutationObserver: class { observe = noop; disconnect = noop; takeRecords = () => []; },
    fetch: () => Promise.resolve({ ok: true, json: () => Promise.resolve({}), text: () => Promise.resolve(''), headers: new Map() }),
    Image: class { src = ''; onload = noop; onerror = noop; width = 0; height = 0; },
    CustomEvent: class { type = ''; detail = null; constructor(t: string, o?: any) { this.type = t; this.detail = o?.detail; } },
    HTMLElement: class {},
    SVGElement: class {},
    Element: class {},
    Node: class {},
    Event: class { type = ''; constructor(t: string) { this.type = t; } preventDefault = noop; stopPropagation = noop; },
    DOMParser: class { parseFromString = () => null; },
    URL: globalThis.URL,
    URLSearchParams: globalThis.URLSearchParams,
    AbortController: globalThis.AbortController || class { signal = {}; abort = noop; },
    TextEncoder: globalThis.TextEncoder,
    TextDecoder: globalThis.TextDecoder,
    crypto: globalThis.crypto || { getRandomValues: (arr: any) => arr, randomUUID: () => 'ssr-uuid' },
  };

  g.document = {
    querySelector: () => null,
    querySelectorAll: () => [],
    getElementById: () => null,
    getElementsByClassName: () => [],
    getElementsByTagName: () => [],
    createElement: (tag: string) => createMockElement(tag),
    createElementNS: (_ns: string, tag: string) => createMockElement(tag),
    createTextNode: (text: string) => ({ textContent: text, nodeType: 3, nodeName: '#text' }),
    createDocumentFragment: () => ({ appendChild: (child: any) => child, children: [], childNodes: [], nodeType: 11, querySelectorAll: () => [] }),
    createComment: (text: string) => ({ textContent: text, nodeType: 8 }),
    head: { appendChild: (child: any) => child, removeChild: noop, querySelectorAll: () => [], insertBefore: noop, children: [], contains: () => false },
    body: { appendChild: (child: any) => child, removeChild: noop, classList: { add: noop, remove: noop, toggle: noop, contains: () => false }, contains: () => false, querySelectorAll: () => [], querySelector: () => null, style: {} },
    documentElement: {
      style: new Proxy({}, { get: () => '', set: () => true }),
      classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
      setAttribute: noop,
      getAttribute: () => null,
      removeAttribute: noop,
      lang: 'sv',
      dir: 'ltr',
      scrollTop: 0,
      scrollLeft: 0,
      clientWidth: 1280,
      clientHeight: 800,
    },
    cookie: '',
    title: '',
    readyState: 'complete',
    addEventListener: noop,
    removeEventListener: noop,
    dispatchEvent: () => true,
    createRange: () => ({
      setStart: noop,
      setEnd: noop,
      commonAncestorContainer: {},
      createContextualFragment: (html: string) => ({ childNodes: [], children: [], innerHTML: html }),
      selectNode: noop,
      selectNodeContents: noop,
      collapse: noop,
      cloneRange: () => ({}),
      getBoundingClientRect: () => ({ top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0 }),
    }),
    implementation: { createHTMLDocument: () => g.document },
    createTreeWalker: () => ({ nextNode: () => null, currentNode: null }),
    activeElement: null,
    defaultView: null,
    nodeType: 9,
  };

  // Set defaultView after document is created
  g.document.defaultView = g.window;
  g.document.body.ownerDocument = g.document;

  // Use Object.defineProperty for properties that may be read-only in newer Node.js
  const safeSet = (obj: any, key: string, value: any) => {
    try {
      obj[key] = value;
    } catch {
      try {
        Object.defineProperty(obj, key, { value, writable: true, configurable: true });
      } catch {
        /* skip if truly locked */
      }
    }
  };

  safeSet(g, 'localStorage', g.window.localStorage);
  safeSet(g, 'sessionStorage', g.window.sessionStorage);
  safeSet(g, 'navigator', g.window.navigator);
  safeSet(g, 'matchMedia', g.window.matchMedia);
  safeSet(g, 'ResizeObserver', g.window.ResizeObserver);
  safeSet(g, 'IntersectionObserver', g.window.IntersectionObserver);
  safeSet(g, 'MutationObserver', g.window.MutationObserver);
  safeSet(g, 'requestAnimationFrame', g.window.requestAnimationFrame);
  safeSet(g, 'cancelAnimationFrame', g.window.cancelAnimationFrame);
  safeSet(g, 'getComputedStyle', g.window.getComputedStyle);
  safeSet(g, 'fetch', realFetch);
  safeSet(g, 'Image', g.window.Image);
  safeSet(g, 'CustomEvent', g.window.CustomEvent);
  safeSet(g, 'HTMLElement', g.window.HTMLElement);
  safeSet(g, 'SVGElement', g.window.SVGElement);
  safeSet(g, 'Element', g.window.Element);
  safeSet(g, 'Node', g.window.Node);
  safeSet(g, 'Event', g.window.Event);
  safeSet(g, 'DOMParser', g.window.DOMParser);
  safeSet(g, 'location', g.window.location);
  safeSet(g, 'history', g.window.history);
  safeSet(g, 'screen', g.window.screen);
  safeSet(g, 'innerWidth', g.window.innerWidth);
  safeSet(g, 'innerHeight', g.window.innerHeight);
}

// ─── SEO lint for prerendered HTML ──────────────────────────────────────────
interface SeoLint { errors: string[]; warnings: string[]; }

function lintSeo(html: string, path: string): SeoLint {
  const errors: string[] = [];
  const warnings: string[] = [];

  const headMatch = html.match(/<head[^>]*>([\s\S]*?)<\/head>/i);
  const head = headMatch ? headMatch[1] : '';

  const isNoIndex = /<meta\b(?=[^>]*\bname=["']robots["'])(?=[^>]*\bcontent=["'][^"']*noindex)[^>]*>/i.test(head);

  // <title>
  const titleMatch = head.match(/<title\b[^>]*>([^<]*)<\/title>/i);
  const title = titleMatch ? titleMatch[1].trim() : '';
  if (!title) errors.push('Missing <title>');
  else {
    if (title.length < 30) warnings.push(`Title too short (${title.length} chars): "${title}"`);
    if (title.length > 65) warnings.push(`Title too long (${title.length} chars): "${title}"`);
  }

  // meta description
  const descMatch = head.match(/<meta\b(?=[^>]*\bname=["']description["'])(?=[^>]*\bcontent=["']([^"']*)["'])[^>]*>/i);
  const desc = descMatch ? descMatch[1].trim() : '';
  if (!desc) errors.push('Missing meta description');
  else {
    if (desc.length < 70) warnings.push(`Description too short (${desc.length} chars)`);
    if (desc.length > 160) warnings.push(`Description too long (${desc.length} chars)`);
  }

  // canonical (skip on noindex)
  if (!isNoIndex) {
    const canonMatch = head.match(/<link\b(?=[^>]*\brel=["']canonical["'])(?=[^>]*\bhref=["']([^"']+)["'])[^>]*>/i);
    if (!canonMatch) errors.push('Missing canonical link');
    else if (!canonMatch[1].startsWith('https://d365.se')) {
      errors.push(`Canonical not absolute https://d365.se: ${canonMatch[1]}`);
    }
  }

  // Open Graph
  const ogRequired = ['og:title', 'og:description', 'og:url', 'og:type', 'og:image'];
  for (const prop of ogRequired) {
    const re = new RegExp(`<meta\\b(?=[^>]*\\bproperty=["']${prop}["'])(?=[^>]*\\bcontent=["']([^"']*)["'])[^>]*>`, 'i');
    const m = head.match(re);
    if (!m || !m[1].trim()) warnings.push(`Missing/empty ${prop}`);
  }

  // Twitter card
  if (!/<meta\b(?=[^>]*\bname=["']twitter:card["'])[^>]*>/i.test(head)) {
    warnings.push('Missing twitter:card');
  }

  // JSON-LD: validate parseability if present
  const ldMatches = [...head.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  for (const m of ldMatches) {
    try {
      const parsed = JSON.parse(m[1].trim());
      const items = Array.isArray(parsed) ? parsed : [parsed];
      for (const item of items) {
        if (!item['@context']) warnings.push('JSON-LD missing @context');
        if (!item['@type']) warnings.push('JSON-LD missing @type');
      }
    } catch (e: any) {
      errors.push(`Invalid JSON-LD: ${e.message}`);
    }
  }

  return { errors, warnings };
}
