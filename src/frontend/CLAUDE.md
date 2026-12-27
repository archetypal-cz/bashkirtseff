# CLAUDE.md - Frontend Project

Instructions for Claude Code when working on the Bashkirtseff frontend.

> Docs drift fast here. Before trusting any claim below, verify it against the
> actual code (grep / open the file). If you find this file is wrong, fix it.

---

## Project Context

An **Astro 7** Progressive Web App for reading Marie Bashkirtseff's diary. Content
is loaded at build time from `../../content/` (no CMS, no database for content).
The frontend focuses on:

1. Excellent reading experience
2. Fast, mostly-static pages (the diary is the star; chrome fades back)
3. Accessibility and performance
4. Offline reading via the PWA

The site is a **static build** (`astro build` → `dist/`), served by nginx in a
container (`Dockerfile` + `nginx.conf`), behind Nginx Proxy Manager on the host.
Deployment is automatic via GitHub Actions on push to `main`.

---

## Technical Stack

> **Astro is pinned to an exact 7.4.1** and `@astrojs/vue` to 7.1.1 in the
> frontend `package.json`: astro ≥7.4.2 and `@astrojs/vue` ≥7.1.2 need Node
> ≥22.23.4, and the workspace runs Node 22.22. Move both pins together once
> every build host has that Node (astro ≥7.4.7 also clears the two astro
> advisories `npm audit` still lists). A plain `npm ci` resolves without
> `--legacy-peer-deps` since `@vite-pwa/astro` 2.

| Component | Technology |
|-----------|------------|
| Framework | **Astro 7** (static output) |
| UI Islands | **Vue 3** (Composition API), via `@astrojs/vue` |
| State | **Pinia** (`src/stores/`) |
| i18n | Own tiny `useI18n()` for islands (`src/i18n/index.ts`) + build-time `createT()` for `.astro` (`src/i18n/astro.ts`), both resolving through `src/i18n/messages.ts` (CLDR plurals). `vue-i18n` is a dependency but unused. |
| Styling | **Tailwind CSS v4** via `@tailwindcss/vite` (no `tailwind.config.*`) + `src/styles/branding.css` design tokens |
| PWA | **`@vite-pwa/astro` 2** (`generateSW`, on the `@vite-pwa/workbox-*` fork) |
| Auth | Custom GoTrue-style client (`src/lib/auth.ts`) against `PUBLIC_AUTH_URL` (default `https://auth.bashkirtseff.org`) — used only for the "report an issue" feature. **No `@supabase/supabase-js` SDK.** |

There is **no Supabase JS client, no AdSense / ad system, and no React** in this
codebase. (If you think you need one, grep first — you almost certainly don't.)

---

## Dev server & AI agents (Astro 7 gotcha)

Astro 7 auto-detects AI coding agents (via env vars like `AI_AGENT` / `CLAUDECODE`)
and tries to start `astro dev` as a **background process** — see `astro dev
--background`, `astro dev status`, `astro dev stop`, `astro dev logs`. In sandboxes
that can't spawn a detached process this fails with *"Failed to spawn background dev
server process."*

- A normal human terminal (`just fe-dev`) is **unaffected** — it runs in the foreground.
- To force foreground in an agent shell, unset the detection vars:
  `env -u AI_AGENT -u CLAUDECODE npx astro dev`.

---

## Design System (branding.css)

`src/styles/branding.css` is the **single source of truth** for colors,
typography, spacing and theme variables (light / dark / sepia via
`[data-theme]`). Use its CSS custom properties (e.g. `var(--color-accent)`,
`var(--text-primary)`, `var(--font-serif)`) instead of hardcoding values.
Tailwind utility classes map onto these tokens; component-scoped `<style>` blocks
should reference the variables so theming keeps working.

**Brand variants (`?brand=`):** `branding.css` §6 defines opt-in alternate
palettes via `[data-brand="atelier|deuil|riviera"]` (all forward through the
`--brand-*` tokens, so light/sepia re-theme automatically; dark is explicit).
The pre-paint script in `BaseLayout.astro` reads `?brand=<name>`, persists it to
localStorage `reading-brand`, and applies `data-brand`; `?brand=default`/empty/
unknown clears it. No attribute = the default identity, unchanged.

## Design previews (`?design=<name>`)

A design experiment can run on the live site without changing what readers
see: it is switched on per browser with a URL parameter, so the owner can
compare it with the normal design on real pages, phone and installed PWA
included. The first one, `next` (December 2026), was approved and folded into
the normal stylesheets; the mechanism stays, dormant.

**How it works**

- `src/lib/design-variants.ts` lists the variants (`DESIGN_VARIANTS`; empty
  when no experiment runs).
- The pre-paint script in `layouts/BaseLayout.astro` reads `?design=<name>`:
  a listed name is stored in `localStorage['reading-design']` and set as
  `<html data-design="<name>">` before first paint; `?design=default` shows
  the normal design but keeps the comparison bar; `?design=off` (or any unknown
  name) leaves preview mode. The parameter is then removed from the address
  (reloads, shares and the offline cache use the clean URL), and the root
  redirect in `pages/index.astro` forwards it. A stored name that is no longer
  listed — a retired experiment — is cleared: no attribute, no bar.
- `components/layout/DesignPreviewBar.astro` is the small "current / <name> / ×"
  bar. It is rendered only while `DESIGN_VARIANTS` is non-empty and shown only
  in preview mode (`<html data-design-bar>`); its CSS is inline in the
  component, so nothing ships when the list is empty.

**Adding a variant**

1. Add the name to `DESIGN_VARIANTS`.
2. Write its rules in `src/styles/design-<name>.css`, **every selector
   starting with `html[data-design="<name>"]`** (that also outranks
   component-scoped styles; keep the file unlayered so it outranks Tailwind
   utilities), and import it in `BaseLayout.astro` after `global.css`. Without
   the attribute the site must stay pixel-identical — check with screenshots
   of the default site before and after.
3. If a rule needs a hook the markup lacks, add a class that carries no style
   of its own. If markup must differ, render both and hide one per design
   (the paragraph flip label was done this way).
4. Check phone, tablet and desktop, light/sepia/dark, and the `?brand=`
   palettes; a variant must not introduce horizontal overflow.

**Adopting or dropping a variant**

Dropping: delete the stylesheet and its import, remove the name from the
list. Adopting: move the rules into the stylesheets and components that own
the selectors (merge them into the rules they override — do not keep a file
of overrides), delete the hooks or give them real names, then remove the
variant as above. The new default must render exactly as the variant did:
compare a full screenshot matrix of the variant with one of the new default.

## Project Structure

```
frontend/
├── CLAUDE.md              # This file
├── astro.config.mjs       # Integrations: vue, sitemap, @vite-pwa/astro
├── nginx.conf             # Container server config (try_files =404, 404.html, glossary 301, relative redirects)
├── nginx-security-headers.conf # Security headers, `include`d in every location with add_header
├── Dockerfile
├── package.json
├── src/
│   ├── components/        # UI components (.astro static + .vue islands)
│   ├── layouts/           # BaseLayout.astro, ReadingLayout.astro
│   ├── pages/             # Routes (see URL Structure)
│   │   └── data/          # JSON data endpoints (see below)
│   ├── lib/               # content.ts (build-time loader), auth.ts, offline.ts, ...
│   ├── stores/            # Pinia stores (auth, filter, offline)
│   ├── i18n/              # Locale dicts + helpers (astro.ts build-time t(), index.ts)
│   ├── scripts/           # Per-page client scripts (e.g. footnote-popover.ts)
│   └── styles/            # branding.css + globals
└── public/
    └── data/              # Prebuilt JSON (filter-index.json, etc.) — generated, do not hand-edit
```

---

## URL Structure

All diary pages use unified `[lang]` routes driven by `src/lib/diary-lang-config.ts`
(the single source of truth for multi-language routing — path↔content mapping,
locales, feature flags). `DIARY_LANGUAGES` drives `getStaticPaths`.

| Route | Description |
|-------|-------------|
| `/{lang}/` | Year overview (1873-1884) with Marie's age |
| `/{lang}/1873/` | Carnets from 1873 |
| `/{lang}/001/` | Entries in Carnet 001 |
| `/{lang}/001/1873-01-11/` | Individual diary entry |
| `/{lang}/000/` | **Preface (special carnet — see below)** |
| `/{lang}/carnets/` | Flat list of all carnets (translations only) |
| `/{lang}/glossary/` | Glossary index |
| `/{lang}/glossary/NICE/` | Glossary entry |
| `/{lang}/glossary/a/` | Glossary letter page (letters and name order: `src/lib/glossary-index.ts`) |

**Internal links end in `/`.** Pages are built as directories, so a slash-less
link costs a server redirect per click, and hreflang targets must be the final
URL. Build links with `diaryUrl()` / `glossaryUrl()` (both slash-terminated) or
wrap them in `withTrailingSlash()` from `src/lib/url.ts`.

`{lang}` is `cz`, `original`, `en`, `uk`, or `fr`. Spanish (`es`) is **staged but
disabled**: the UI locale is live, but its `DIARY_LANGUAGES` entry is commented out
(`PILOT es` markers, see below) until the first es carnet is conductor-approved.

### Carnet 000 special-casing

Carnet 000 is the editorial **preface**. Its files are *sections* (`000-01.md`,
`000-02.md`, …), not dated entries. It is rendered as **one merged page** at
`/[lang]/000/index.astro` (all sections inline with `#p-…` anchors). Consequently:

- `[lang]/[carnet]/[entry].astro` and `[lang]/[carnet]/index.astro` **both skip
  carnet 000** in `getStaticPaths` — there are **no `/{lang}/000/000-01/` pages**.
- `lib/offline.ts` filters out section ids (`/^\d{3}-\d{2}$/`) when building cache
  URL lists, so "download for offline" never queues nonexistent section pages.
- The section-vs-date mismatch branch in `[carnet]/index.astro` is defensive only
  (000 never reaches that route).

### Glossary link paths

Each language has its own glossary at `/{lang}/glossary/`. **Rule:** use
`glossaryUrl(lang, id)` from `diary-lang-config.ts` for glossary links so they
match the current language context. Bare `/glossary/<id>` URLs are redirected to
`/original/glossary/<id>` by a **301 in `nginx.conf`** (not by a build-generated
redirect page). The bare `/glossary` → `/original/glossary` redirect lives in
`astro.config.mjs` `redirects`.

### Retired glossary stubs

About 500 glossary files carry `status: retired` (most with `replaced_by: ID`):
merged or emptied entries kept so old links and tags still resolve. They never
appear in a listing: `getGlossaryEntries()` / `getMergedGlossaryEntries()` drop
them unless called with `{ includeRetired: true }` (only the `[id]` route does),
so the index, letter pages, search data, category tree, `/api/glossary/*` and
the filter index leave them out, and the sitemap filter in `astro.config.mjs`
skips their URLs. `/{lang}/glossary/{RETIRED}/` is an `Astro.redirect` to the
replacement (static build: meta-refresh page with canonical + noindex); a stub
without a replacement keeps its page, marked noindex. Diary, summary and
glossary-paragraph tags, in-prose glossary links and usage counts resolve a
retired id to its replacement through `resolveGlossaryId()`; chains collapse and
dead ends stay put (`lib/glossary-retirement.ts`, tested in
`glossary-retirement.test.ts`).

---

## Content Loading (`src/lib/content.ts`)

`content.ts` is the build-time content loader (`getCarnets`, `getCarnetEntries`,
`getEntry`, `getGlossaryEntry`, `getThisDayEntries`, …). It reads markdown from
`../../content/` and parses paragraph clusters (`%% XXX.YYYY %%`), glossary tags,
footnotes and `%%`-comment annotations.

**Build caching (PROD-gated):** module-level caches (`_carnetsCache`,
`_entryCache`, glossary file/parse caches, …) make the ~35k-page build tractable.
Parsed-content caching is gated on `import.meta.env.PROD` (`CACHE_PARSED`) so that
**`astro dev` stays live when you edit content** — otherwise the dev server would
serve stale text until restart. Keep that gate in mind if you touch the caches.

---

## Data Endpoints (`src/pages/data/`)

Static JSON emitted at build time, fetched by islands at runtime (keeps heavy data
out of inlined island props / per-page HTML):

- `/data/i18n/{locale}.json` — locale dictionary, fetched by the i18n patch
  instead of inlining ~100 KB per page.
- `/data/this-day/{lang}/{MM-DD}.json` — per-day "this day in Marie's life"
  previews; `ThisDayEntry.vue` fetches only today's file.

Prebuilt data also lives in `public/data/` — do not hand-edit.

- `filter-index.json` is built by `src/lib/filter-index-builder.ts`, run from an
  Astro integration in `astro.config.mjs` at `astro:config:setup`, so **every**
  `astro dev` / `astro build` regenerates it from `content/`. It has to live
  inside the frontend: the production image (`Dockerfile`) only copies
  `src/shared`, `src/frontend` and `content/` and only runs `astro build`, so a
  `src/scripts/` generator never ran on deploy and the shipped index silently
  went stale (new glossary tags → "Show in diary" filtered to 0 entries).
  `src/scripts/build-filter-index.ts` (`just fe-filter-index`) is a thin CLI
  wrapper around the same module. The write is skipped when only the `built`
  timestamp would change, so rebuilds don't produce git noise.
- `offline-manifest.json` is built the same way, by `src/lib/offline-manifest-builder.ts`
  from a sibling integration — but **only on `astro build`**, not `astro dev`:
  dev has no offline download to invalidate and rewriting the hash on every dev
  start would dirty a committed file. `stores/offline.ts` is its only consumer
  and reads only `commit` (stamped onto each download, then compared in
  `checkFreshness()` to flag stale downloads — `built`/`version` are
  informational), so the manifest is rewritten only when `commit` or `version`
  changes. Every deploy is a new commit, so per-deploy freshness holds while
  same-commit rebuilds stay diff-free. The commit comes from `git rev-parse`
  (walking up from `src/frontend`, which reaches `/app/.git` in the image — the
  Dockerfile already copies `.git` and installs git), overridable via
  `OFFLINE_MANIFEST_COMMIT` / `GIT_COMMIT` / `GITHUB_SHA`. If no commit resolves,
  the existing file is kept rather than stamped with a wrong hash. The committed
  copy is only a fallback seed; the shipped one comes from the deploy build.
  `src/scripts/build-offline-manifest.ts` (`just fe-offline-manifest`) is a thin
  CLI wrapper around the same module.

---

## PWA (`@vite-pwa/astro`)

Configured in `astro.config.mjs` (`AstroPWA({...})`, `generateSW` options; the
v1 name of that key was `workbox`).
Registration happens in **`BaseLayout.astro`** via the virtual module:

```js
import { registerSW } from 'virtual:pwa-register';
registerSW({ immediate: true });
```

The manifest `<link>` is emitted from `pwaInfo` (`virtual:pwa-info`) in
`BaseLayout.astro` — do **not** hardcode `/manifest.json` (vite-pwa emits
`/manifest.webmanifest`). There is **no `public/sw.js` and no
`public/manifest.json`**; both are generated. Re-baking those old static files is
the exact mistake that produced the dead-PWA bug — don't.

> **⚠️ `navigateFallback`:** keep it `null` (see the comment in `astro.config.mjs`).
> With Workbox `generateSW`, a `navigateFallback` registers a NavigationRoute
> *before* the runtime caching routes and serves the fallback for **every**
> navigation — even online — on this multi-page site. That took the whole site
> down once. The offline page comes from `precacheFallback: OFFLINE_FALLBACK`
> on the page routes instead (Workbox's PrecacheFallbackPlugin: used only when
> the network fails *and* the page is not cached), plus a last catch-all
> `request.mode === 'navigate'` NetworkOnly route for every other page.
> `offline/index.html` is in `globPatterns` so the fallback is precached.

Runtime caching routes (diary index/entry/section pages, `/data/*.json`, fonts)
are in `astro.config.mjs` `generateSW.runtimeCaching`. The offline-download feature
(`stores/offline.ts`, `lib/offline.ts`) writes into the same `diary-entries-cache`
so the SW serves those pages offline.

---

## Components: Astro vs Vue

- **`.astro`** for static content, layouts, anything without client-side state.
- **`.vue`** islands for interactivity (paragraph toolbar, language switcher,
  filter, offline download, auth/report). Hydrate with the right directive:
  `client:load` (immediate), `client:idle`, `client:visible`, `client:media`.

Vue app entrypoint: `src/vue-app.ts` (registers Pinia, i18n).

---

## Performance Guidelines

- Keep per-page JS small; heavy data goes to `/data/*.json` endpoints, not inline
  island props or inlined `<script>`.
- The build is large (~35k pages); rely on the `content.ts` caches and avoid
  re-walking the content tree per page.

---

## Language Code Mapping

The app uses two language-code systems:

| System | Czech | French | English | Ukrainian | Spanish | Original |
|--------|-------|--------|---------|-----------|---------|----------|
| UI Locale (ISO 639-1) | `cs` | `fr` | `en` | `uk` | `es` | N/A |
| Content Path / URL | `cz` | `fr` | `en` | `uk` | `es` (staged, disabled) | `original` |

Enabling the Spanish diary once content exists is a two-line change plus three
commented list entries — grep for `PILOT es`: uncomment the `es` block in
`src/lib/diary-lang-config.ts` and add `'es'` to `activeTranslations` in
`src/i18n/index.ts`, then uncomment `es` in `LanguageSwitcher.vue`,
`ContentLanguageSwitcher.vue` and `pages/[lang]/index.astro`.

While a language is staged, `/home/{lang}` and `/{lang}/{marie,about,privacy}`
still exist. They must **not** hardcode a locale→content map: they call
`localeToContentPath()` (mirrored in `i18n/astro.ts`) and gate diary links on
`findDiaryLang()`, so a staged language links to `/original/` and flips to its own
tree by itself. An inline map that forgot `es` is what made the Spanish landing
page render Czech diary text under Spanish chrome. Same rule in
`getTranslationHref()`: an inactive locale falls back to `/original`, never to
another translation. "This Day" previews follow suit — `ThisDayEntry.vue` labels
any excerpt that is the French original (`previewIsOriginal` from `content.ts`)
and points its link at the text actually shown.

URLs use `/cz/` (not `/cs/`) for historical link stability; the UI locale system
uses ISO `cs`. Helpers in `src/i18n/index.ts`:

```ts
localeToContentPath('cs')  // → 'cz'
contentPathToLocale('cz')  // → 'cs'
```

See [docs/LOCALE_MAPPING.md](docs/LOCALE_MAPPING.md). Covered by
`src/i18n/__tests__/locale-mapping.test.ts`, run with `npm test` (vitest).

---

## UI locale, plurals and typography

- Every page renders its chrome in its **own UI locale** (`DiaryLanguageConfig.uiLocale`,
  the `[lang]` of home/about pages) and writes it to `<html data-ui-locale>`
  (BaseLayout `uiLocale` prop). A reader's stored `ui-language` preference is applied
  on top: by `I18nPatch` for `data-t` elements, and by `useI18n()` in islands.
- Islands: pass `pageLocale` (the page's UI locale) wherever the .astro parent knows
  it, e.g. `<HeaderNav client:idle pageLocale={locale} />` → `useI18n(props.pageLocale)`.
  `useI18n` renders in that locale until mounted and only then switches to the
  stored preference — Vue does not repair mismatched *attributes* on hydration,
  which is how Czech `title`/`aria-label`s used to stick on /en/ pages.
- Counted strings are CLDR plural objects in `locales/*.json`
  (`{"one": "{count} sešit", "few": "{count} sešity", "other": "{count} sešitů"}`),
  resolved with `Intl.PluralRules`; `{count}` is locale-grouped. Always include `other`.
  For a static count use `data-t="diary.entryCount" data-t-params={JSON.stringify({ count })}`.
- Diary text gets locale quotes/apostrophes/French spacing at render time
  (`lib/typography.ts`, applied in `content.ts`), never in `content/`. The French
  flip panel is `Paragraph.originalHtml` (`lib/original-html.ts`, escaped inline
  markdown), falling back to the `_original` paragraph when a translation file
  lost its embedded French.

---

## Design Principles

1. **Reading first** — the diary content is the star; UI fades into the background.
2. **Marie's aesthetic** — elegant, 19th-century-inspired, but modern and clean.
3. **Accessibility** — screen readers, keyboard, high contrast, focus management.
4. **Performance** — fast on mobile especially.
5. **Privacy** — minimal tracking.
