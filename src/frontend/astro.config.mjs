import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
// @ts-check
import { defineConfig } from 'astro/config';

import tailwindcss from '@tailwindcss/vite';
import vue from '@astrojs/vue';
import sitemap from '@astrojs/sitemap';
import { execSync } from 'child_process';
import { readFileSync } from 'fs';
import { AstroPWAIntegration as AstroPWA } from '@vite-pwa/astro';

// Workbox PrecacheFallbackPlugin: a page that is neither online nor cached
// opens the precached offline page instead of the browser's blank error.
const OFFLINE_FALLBACK = { fallbackURL: '/offline/index.html' };

// `${carnet}/${entry}` of the modern French edition's finished entries
// (frontmatter `edition_complete: true`), for the sitemap filter below.
const FR_EDITION_COMPLETE = (() => {
  const set = new Set();
  const root = fileURLToPath(new URL('../../content/fr/', import.meta.url));
  if (!fs.existsSync(root)) return set;
  for (const carnet of fs.readdirSync(root)) {
    if (!/^\d{3}$/.test(carnet)) continue;
    for (const file of fs.readdirSync(path.join(root, carnet))) {
      if (!file.endsWith('.md') || file === 'README.md') continue;
      const head = fs.readFileSync(path.join(root, carnet, file), 'utf8').slice(0, 3000);
      const fm = head.startsWith('---') ? head.split('\n---')[0] : '';
      if (/^\s*edition_complete:\s*true\s*$/m.test(fm)) set.add(`${carnet}/${file.slice(0, -3)}`);
    }
  }
  return set;
})();

// Glossary ids of retired stubs (frontmatter `status: retired`), for the
// sitemap filter below: their pages redirect to the replacement entry or are
// noindex stubs, so they are not sitemap URLs.
const RETIRED_GLOSSARY = (() => {
  const set = new Set();
  const root = fileURLToPath(new URL('../../content/_original/_glossary/', import.meta.url));
  const walk = (dir) => {
    if (!fs.existsSync(dir)) return;
    for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
      if (item.name.startsWith('_')) continue;
      const full = path.join(dir, item.name);
      if (item.isDirectory()) walk(full);
      else if (item.name.endsWith('.md')) {
        const head = fs.readFileSync(full, 'utf8').slice(0, 2000);
        const fm = head.startsWith('---') ? head.split('\n---')[0] : '';
        if (/^status:\s*["']?retired["']?\s*$/m.test(fm)) set.add(item.name.slice(0, -3));
      }
    }
  };
  walk(root);
  return set;
})();

// https://astro.build/config
// Get git commit hash for version display
function getGitCommitHash(full = false) {
  // Deploys pass the commit in as a build arg (GIT_COMMIT = github.sha); the
  // .git copied into the image is not reliable (it showed a commit that does
  // not exist on main).
  if (process.env.GIT_COMMIT) return full ? process.env.GIT_COMMIT : process.env.GIT_COMMIT.slice(0, 9);
  try {
    // Try current directory first, then parent (for Docker builds)
    return execSync(full ? 'git rev-parse HEAD 2>/dev/null || git -C .. rev-parse HEAD 2>/dev/null' : 'git rev-parse --short HEAD 2>/dev/null || git -C .. rev-parse --short HEAD 2>/dev/null').toString().trim();
  } catch {
    return 'dev';
  }
}

// Regenerate public/data/filter-index.json from content/ before the build (and
// before `astro dev` serves it). The production image only runs `astro build`,
// so without this the deployed filter index is whatever was last committed —
// glossary tags added since then filter to 0 entries ("Show in diary" bug).
// Failures are non-fatal: the committed index is still served.
/** @returns {import('astro').AstroIntegration} */
function filterIndexIntegration() {
  return {
    name: 'bashkirtseff:filter-index',
    hooks: {
      'astro:config:setup': async ({ logger }) => {
        try {
          const { writeFilterIndex } = await import('./src/lib/filter-index-builder.ts');
          const { index, changed } = writeFilterIndex();
          logger.info(
            `filter-index.json: ${index.totalEntries} entries, ` +
            `${index.categories.reduce((s, c) => s + c.tags.length, 0)} tags` +
            `${changed ? '' : ' (unchanged)'}`
          );
        } catch (err) {
          logger.warn(`filter index not regenerated: ${err instanceof Error ? err.message : err}`);
        }
      },
    },
  };
}

// Stamp public/data/offline-manifest.json with the commit being built, so the
// PWA can tell readers their offline download is out of date (stores/offline.ts
// compares the stored commit against this file). Same reason as above: the
// production image only runs `astro build`, so the deployed stamp used to be
// whatever a developer last committed and nobody's download was ever flagged
// stale. Build-only — `astro dev` has nothing to invalidate, and rewriting the
// hash on every dev start would dirty a committed file. Non-fatal on failure.
/** @returns {import('astro').AstroIntegration} */
function offlineManifestIntegration() {
  return {
    name: 'bashkirtseff:offline-manifest',
    hooks: {
      'astro:config:setup': async ({ command, logger }) => {
        if (command !== 'build') return;
        try {
          const { writeOfflineManifest } = await import('./src/lib/offline-manifest-builder.ts');
          const { manifest, changed, skipped } = writeOfflineManifest();
          logger.info(
            `offline-manifest.json: commit ${manifest.commit}, v${manifest.version}` +
            `${skipped ? ' (no git commit resolved — kept existing)' : changed ? '' : ' (unchanged)'}`
          );
        } catch (err) {
          logger.warn(`offline manifest not regenerated: ${err instanceof Error ? err.message : err}`);
        }
      },
    },
  };
}

// Entry URLs that moved when a carnet was rebuilt and renumbered
// (src/scripts/rebuild-carnet.ts writes content/_renumber/redirects.json;
// docs/REBUILD_CARNET.md). Missing or unreadable file = no extra redirects.
function renumberRedirects() {
  try {
    return JSON.parse(readFileSync(new URL('../../content/_renumber/redirects.json', import.meta.url), 'utf-8'));
  } catch {
    return {};
  }
}

export default defineConfig({
  // Site URL for canonical links, sitemaps, and proper HTTPS handling
  site: 'https://bashkirtseff.org',

  // Astro 7 changed the compressHTML default from `true` to `'jsx'`, which
  // strips whitespace between inline elements (React-style). For literary prose
  // with inline glossary links and footnote markers, meaningful spaces between
  // inline elements matter — keep Astro 6's HTML-aware compression.
  compressHTML: true,

  redirects: {
    // Legacy redirects from old 2-digit to new 3-digit carnet URLs
    // (Targets end in `/`: the pages are directories, so a slash-less target
    // costs one more server redirect.)
    '/original/00': '/original/000/',
    '/original/00/preface': '/original/000/',
    '/cz/00': '/cz/000/',
    '/cz/00/preface': '/cz/000/',
    '/original/01': '/original/001/',
    '/original/02': '/original/002/',
    '/cz/01': '/cz/001/',
    '/cz/02': '/cz/002/',
    // Redirect bare /glossary/ to /original/glossary/
    '/glossary': '/original/glossary/',
    // Glossary index pages of the stray "letters" the A–Z index had before
    // src/lib/glossary-index.ts: accents and Cyrillic to the letter that holds
    // those entries now, punctuation to the glossary index. Remove the uk
    // Cyrillic ones if the Ukrainian glossary ever gets a Cyrillic index.
    ...Object.fromEntries(['cz', 'en', 'fr', 'original', 'uk'].flatMap(l =>
      Object.entries({ 'é': 'e/', 'î': 'i/', 'з': 'z/', 'г': 'g/', '"': '', '«': '', '(': '' })
        .map(([from, to]) => [`/${l}/glossary/${from}`, `/${l}/glossary/${to}`]))),
    ...renumberRedirects(),
    // Overrides of content/_renumber/redirects.json (written by rebuild-carnet;
    // kept here so a regenerated file cannot drop them). The range stub
    // 1876-10-09-11 went to the carnet page; its text now opens 1876-10-09.
    ...Object.fromEntries(['cz', 'en', 'fr', 'original', 'uk'].map(l => [`/${l}/066/1876-10-09-11`, `/${l}/066/1876-10-09/`])),
  },

  build: {
    concurrency: 4,
  },

  vite: {
    plugins: [tailwindcss()],
    define: {
      __APP_VERSION__: JSON.stringify(process.env.npm_package_version || '0.1.0'),
      __GIT_COMMIT__: JSON.stringify(getGitCommitHash()),
      __GIT_COMMIT_FULL__: JSON.stringify(getGitCommitHash(true)),
      __BUILD_DATE__: JSON.stringify(process.env.BUILD_DATE || new Date().toISOString()),
      __VUE_PROD_DEVTOOLS__: false,
      __VUE_I18N_FULL_INSTALL__: true,
      __VUE_I18N_LEGACY_API__: false
    }
  },

  integrations: [
    filterIndexIntegration(),
    offlineManifestIntegration(),
    vue({
      appEntrypoint: '/src/vue-app'
    }),
    // Sitemap. Default output is /sitemap-index.xml + /sitemap-0.xml (sharded
    // automatically above entryLimit=45000; the ~35k-page site fits in one
    // chunk for now). robots.txt references /sitemap-index.xml.
    //
    // The `filter` drops pages that must not be indexed so they never reach the
    // sitemap. Pure-redirect routes (Astro.redirect, e.g. bare /glossary/:id)
    // emit no HTML in a static build and are already absent — but the
    // language-detection JS stubs (/ , /about, /marie) DO emit noindex HTML, as
    // do /offline (PWA fallback), /404 (error page) and /admin (noindex
    // dashboard). Exclude them explicitly so the sitemap only advertises real,
    // indexable content.
    sitemap({
      // Google caps a sitemap file at 50,000 URLs; one file held ~39k and the
      // Spanish diary would cross it. 10k per file keeps every shard well under.
      entryLimit: 10000,
      filter: (page) => {
        // `page` is the absolute URL string, e.g. https://bashkirtseff.org/about/
        const path = new URL(page).pathname.replace(/\/$/, '');
        // The modern French edition (/fr/) canonicalises to /original/ until an
        // entry's edition text is finished (diarySeoLinks), so only its finished
        // entries are sitemap URLs.
        if (path === '/fr' || path.startsWith('/fr/')) return FR_EDITION_COMPLETE.has(path.slice(4));
        const glossaryId = path.match(/\/glossary\/([^/]+)$/)?.[1];
        if (glossaryId && RETIRED_GLOSSARY.has(glossaryId)) return false;
        const excluded = ['', '/about', '/marie', '/privacy', '/offline', '/404', '/admin'];
        // private "My stars" page (noindex): /{cs|en|fr|uk|es}/stars
        if (/^\/(cs|en|fr|uk|es)\/stars$/.test(path)) return false;
        return !excluded.includes(path);
      },
    }),
    AstroPWA({
      mode: 'production',
      base: '/',
      scope: '/',
      // BaseLayout registers the worker through virtual:pwa-register; without
      // this, v2 also emits (and precaches) an unused registerSW.js.
      injectRegister: false,
      includeManifestIcons: false,
      registerType: 'autoUpdate',
      manifest: {
        name: 'Marie Bashkirtseff — The Complete Diary',
        short_name: 'Bashkirtseff',
        description: 'The complete, unabridged diary of Marie Bashkirtseff',
        lang: 'en',
        theme_color: '#9A4707',  // brand accent (A11y WS-A darkened value)
        background_color: '#FFF8F0',
        display: 'standalone',
        // No `orientation`: a portrait lock kept tablets and landscape readers
        // from turning the installed app.
        // `id` pins the app's identity, so a later start_url change does not
        // make browsers treat it as a different app.
        id: '/',
        start_url: '/?source=pwa',
        // Lets navigator.getInstalledRelatedApps() (Chromium) see that this
        // web app is already installed, so InstallPrompt.vue stays hidden.
        related_applications: [
          { platform: 'webapp', url: 'https://bashkirtseff.org/manifest.webmanifest' },
        ],
        icons: [
          { src: 'favicon.svg', sizes: 'any', type: 'image/svg+xml' },
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ]
      },
      generateSW: {
        // NO navigateFallback here: with Workbox generateSW it registers a
        // NavigationRoute BEFORE the runtimeCaching routes, which serves the
        // fallback for EVERY navigation (even online) on a multi-page site.
        // This took down the whole site once the SW got registered.
        // The offline page comes from `precacheFallback` on the page routes
        // below instead: Workbox serves it only when the network fails AND the
        // page is not cached (OFFLINE_FALLBACK).
        navigateFallback: null,
        // v1 defaulted this to true, v2 does not
        cleanupOutdatedCaches: true,
        // offline/index.html: the page OFFLINE_FALLBACK serves, so it must be precached
        globPatterns: ['**/*.{css,js,svg,png,ico,txt,woff,woff2}', 'offline/index.html'],
        // Keep the 512px PWA icons out of the precache (~280 KB that every
        // installing visitor would download); the browser fetches manifest
        // icons itself when it needs them. includeManifestIcons: false below
        // stops vite-pwa from adding them back.
        globIgnores: ['**/node_modules/**/*', 'icons/icon-512.png', 'icons/icon-maskable-512.png'],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-cache',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365 // 1 year
              },
              cacheableResponse: {
                statuses: [0, 200]
              }
            }
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'gstatic-fonts-cache',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365 // 1 year
              },
              cacheableResponse: {
                statuses: [0, 200]
              }
            }
          },
          {
            // Cache diary index pages (year and carnet) for offline
            urlPattern: /\/(cz|original|en|uk|fr|es)\/(\d{3}|\d{4})\/?$/,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'diary-entries-cache',
              precacheFallback: OFFLINE_FALLBACK,
              expiration: {
                maxEntries: 500,
                maxAgeSeconds: 60 * 60 * 24 * 90
              },
              cacheableResponse: {
                statuses: [0, 200]
              }
            }
          },
          {
            // Cache section-based entries (e.g., /original/000/000-01/)
            urlPattern: /\/(cz|original|en|uk|fr|es)\/\d{3}\/\d{3}-\d{2}\/?$/,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'diary-entries-cache',
              precacheFallback: OFFLINE_FALLBACK,
              expiration: {
                maxEntries: 200,
                maxAgeSeconds: 60 * 60 * 24 * 90
              },
              cacheableResponse: {
                statuses: [0, 200]
              }
            }
          },
          {
            // Cache diary entries for offline reading (also used by offline download feature).
            // Allows date-suffixed IDs like 1877-01-07-09 or 1878-10-04-evening.
            urlPattern: /\/(cz|original|en|uk|fr|es)\/\d{3}\/\d{4}-\d{2}-\d{2}[^/]*\/?$/,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'diary-entries-cache',
              precacheFallback: OFFLINE_FALLBACK,
              expiration: {
                maxEntries: 5000,
                maxAgeSeconds: 60 * 60 * 24 * 90 // 90 days
              },
              cacheableResponse: {
                statuses: [0, 200]
              }
            }
          },
          {
            // The "My stars" page itself (/{cs|en|fr|uk|es}/stars/), so a visited page
            // opens offline and renders from the stars cache + the cached index files.
            urlPattern: /\/(cs|en|fr|uk|es)\/stars\/?$/,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'stars-page-cache',
              precacheFallback: OFFLINE_FALLBACK,
              expiration: {
                maxEntries: 5,
                maxAgeSeconds: 60 * 60 * 24 * 90
              },
              cacheableResponse: {
                statuses: [0, 200]
              }
            }
          },
          {
            // Paragraph index for "My stars" (/data/paragraphs/{lang}/{carnet}.json).
            // Own cache: ~500 small files, which would evict the few generic data
            // files (maxEntries 20). MUST stay before the generic /data/ route
            // below: Workbox uses the first route that matches.
            urlPattern: /\/data\/paragraphs\//,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'diary-paragraph-index-cache',
              expiration: {
                maxEntries: 600,
                maxAgeSeconds: 60 * 60 * 24 * 30
              },
              cacheableResponse: {
                statuses: [0, 200]
              }
            }
          },
          {
            // Cache JSON data files (filter index, offline freshness manifest,
            // and the nested per-day "this day" files under /data/this-day/.../...)
            // so the filter, offline-status and home-page UIs keep working offline.
            urlPattern: /\/data\/.*\.json$/,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'diary-data-cache',
              expiration: {
                maxEntries: 20,
                maxAgeSeconds: 60 * 60 * 24 * 30
              },
              cacheableResponse: {
                statuses: [0, 200]
              }
            }
          },
          {
            // Every other page (glossary, home, about…): straight to the
            // network, and the offline page when that fails. Last, so the
            // cached diary routes above match their pages first.
            urlPattern: ({ request }) => request.mode === 'navigate',
            handler: 'NetworkOnly',
            options: {
              precacheFallback: OFFLINE_FALLBACK,
            }
          }
        ]
      },
      devOptions: {
        enabled: false
      },
      experimental: {
        directoryAndTrailingSlashHandler: true
      }
    })
  ]
});