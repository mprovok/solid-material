# Calculator: complete PWA precache

## Summary

Make a freshly installed calculator PWA work fully offline by replacing the
hand-written four-file precache list in `apps/calculator/src/sw.ts` with a
manifest derived from each production build's actual output. A small Vite
plugin in `apps/calculator/vite.config.ts` walks `dist/client/` in
`closeBundle`, writes `precache-manifest.json` (absolute URLs under the
`/calculator` base, excluding `sw.js` and the manifest itself), and stamps
`sw.js` with a content-derived revision comment so the browser reinstalls the
service worker whenever any precached file changes — not only on version
bumps. `install` then fetches the manifest and `cache.addAll`s it — overwriting the
previous set in place, so a failed install keeps the old worker active. The
fetch handling collapses to a single cache-first strategy: navigations are
answered from the precached `index.html` entry, everything else from its cache
entry. No workbox, `vite-plugin-pwa`, or other dependencies.

## Current state

- `apps/calculator/src/sw.ts` hardcodes `NO_HASH_FILES = ['/calculator/index.html',
  '/calculator/assets/favicon.svg']` and `PRECACHED_FILES = [...NO_HASH_FILES,
  manifest, fontRoboto, fontGoogle]`, where `manifest` is `../manifest.json?url`
  and the fonts are two direct `node_modules/@fontsource...woff2` imports.
  `install` calls `precache()` → `caches.open(SW_CACHE_NAME)` + `cache.addAll`,
  and also `self.skipWaiting()`; `activate` calls `upgrade()`, which deletes
  every cache whose name differs from `SW_CACHE_NAME` (= `APP_VERSION`,
  injected via `define` in the vite config). `fetch` splits on `isImmutable`
  between `cacheFirst` and `staleWhileRevalidate`.
- `apps/calculator/vite.config.ts` has the existing `withServiceWorkerEntry()`
  plugin (name `append-service-worker-entry`) after `solidPlugin({ start: true })`,
  whose `configEnvironment('client', config)` hook appends `'src/sw.ts'` to the
  client input; `base: '/calculator'`, `define.APP_VERSION`, and the
  `entryFileNames` override emitting the sw chunk as `sw.js` (everything else
  goes to `assets/[name]-[hash].js`).
- A production build emits `dist/client/` with: `index.html`, `sw.js`,
  `robots.txt`, and `assets/` holding the hashed entry JS
  (`virtual_solid-ssr-entry-client-<hash>.js`), one CSS bundle, two font
  families' subsets (`.woff2` plus one `.woff`, seven font files total, e.g.
  `roboto-flex-cyrillic-wght-normal-BJ-nQEdz.woff2`), `favicon.svg`, and the
  hashed webmanifest `manifest-Dckc-IhS.json`. The current precache list covers
  only two of these plus two font URLs; index.html and robots.txt are never
  precached.
- `apps/calculator/src/Document.tsx` registers `${BASE_URL}/sw.js` in an inline
  script at module scope — unchanged by this plan.
- Root `package.json`'s `site:copy-calculator` copies all of
  `apps/calculator/dist/client` to `apps/landing-page/dist/client/calculator`,
  so the manifest file is automatically picked up by site assembly.
- `docs/plans/12-calculator-start-mode.md` established the start-mode build,
  the second-entry sw setup, and the constraint that
  `withServiceWorkerEntry`'s `configEnvironment` hook must _append_, never
  replace, the plugin-owned input — this plan only adds a sibling plugin, it
  does not touch that hook.

## Task breakdown

The goal and file list are copied verbatim into the worker brief:

- [x] Step 1: Add a `generatePrecacheManifest()` plugin to `apps/calculator/vite.config.ts` with `apply: 'build'`, placed after `solidPlugin()` in the array, whose `closeBundle` hook runs only for the client environment, recursively walks the build's output directory (taken from the resolved environment build config, not a hard-coded path) using `node:fs`/`node:path`, collects every emitted file, excludes `sw.js` and `precache-manifest.json`, resolves each to an absolute URL under the Vite base (`base: '/calculator'` joined with `/`, mirroring `BASE_URL` usage in `apps/calculator/src/Document.tsx`), computes a sha256 revision over the collected URLs and file contents with `node:crypto`, writes `precache-manifest.json` into the output directory as a JSON array of URLs, and rewrites `sw.js` in place to carry that revision as a trailing comment so its bytes change whenever any covered file changes (`apps/calculator/vite.config.ts`)
- [x] Step 2: Rewrite `apps/calculator/src/sw.ts` to drop `NO_HASH_FILES`, the two `@fontsource` imports, and the `PRECACHED_FILES` constant (font URLs are now discovered from the build; `App.tsx` still imports the fonts so they remain in the graph). Collapse the fetch handling to one strategy by deleting `staleWhileRevalidate` and the `isImmutable`/`NO_HASH_FILES` split: answer `request.mode === 'navigate'` requests from the precached index.html cache entry (normalize so the bare `/calculator/` navigation and `/calculator/index.html` share a single cache key), and serve every other request via the existing `cacheFirst`. Keep `SW_CACHE_NAME = APP_VERSION`, `upgrade()`, and `skipWaiting` unchanged, and change `precache()` to `fetch` the manifest URL (`new URL('precache-manifest.json', self.registration.scope)`) with `cache: 'reload'`, parse it as a JSON array, and `cache.addAll` it so any single failed fetch rejects the whole install and the old worker stays active (`apps/calculator/src/sw.ts`)
- [x] Step 3: Run the verification matrix — `pnpm --filter calculator build` and inspect `apps/calculator/dist/client/precache-manifest.json` (lists the entry JS, the CSS bundle, all seven font files, `favicon.svg`, the hashed `manifest-*.json`, `index.html`, `robots.txt`; does not list `sw.js` or itself) and `sw.js` (carries the revision comment), then rebuild after touching a covered asset and a non-hashed file (`index.html` source comment) and confirm both the manifest listing and the `sw.js` bytes change, walk `pnpm preview` offline (fresh profile, install, then go offline before navigation) to confirm both a reload and a fresh navigation to the bare `/calculator/` URL serve the shell and fonts from cache, and check the sw registers without console errors; run `pnpm --filter calculator lint` and `pnpm format` before finishing (`apps/calculator/vite.config.ts`, `apps/calculator/src/sw.ts`); depends on Steps 1-2

## Acceptance criteria

- After Step 1: a production build emits `dist/client/precache-manifest.json` containing every file under `dist/client/` as an absolute `/calculator/...` URL except `sw.js` and the manifest itself; the emitted `sw.js` ends with a revision comment derived from the manifest's content hashes, so any change to a covered asset (hashed or not) changes `sw.js` bytes and triggers a browser sw update; the plugin adds no dependency and the existing `withServiceWorkerEntry` input-append hook is untouched; in dev (`pnpm dev`) no manifest is written and the config loads without errors.
- After Step 2: `apps/calculator/src/sw.ts` no longer hardcodes any precache URL and contains a single fetch strategy — navigations respond from the precached index.html cache entry (the bare `/calculator/` navigation included, sharing one cache key), all other requests cache-first, with `staleWhileRevalidate` and the `isImmutable` split gone. `SW_CACHE_NAME`, `upgrade()`'s old→new cache swap, and `skipWaiting` are unchanged; `install` fetches `precache-manifest.json` with `cache: 'reload'` and `cache.addAll`s the parsed list, overwriting same-name cache entries so same-version rebuilds refresh the cached set; a manifest fetch or subresource failure rejects the install so the previously active worker keeps controlling the page.
- After Step 3: the manifest lists the entry JS, CSS, all seven font subsets, favicon, webmanifest, `index.html`, and `robots.txt`; `sw.js` bytes differ between a version-identical rebuild that changes any covered asset and the previous build; a fresh-install-then-offline `vite preview` session renders the calculator shell, fonts, and static assets from cache with no network 404s, both on a reload of `/calculator/index.html` and on a fresh navigation to the bare `/calculator/` URL; `pnpm --filter calculator lint` passes and the tree is oxfmt-clean; calculator parser/tokenizer/evaluate tests still pass unchanged.

## Risks and open questions

- **`closeBundle` availability and ordering under Vite 8 / Rolldown:** plan 12 validated `configEnvironment` on this stack, but not `closeBundle` on the client environment; if the hook fires before public files (`robots.txt`, `favicon.svg`) are copied into the out dir or fires for the temporary ssr environment with a wrong dir, the walk misses or over-collects. Mitigation: derive the out dir from `this.environment` and gate on the client environment name; if `closeBundle` proves unreliable on Rolldown Vite 8, fall back to `writeBundle` (same plugin shape) — the implementer verifies against an actual `pnpm --filter calculator build` output listing before finishing Step 1.
- **Reading from disk vs the build bundle:** walking the output directory in `closeBundle` (after `writeBundle`) reads final files including the copied `public/` contents and lets `node:crypto` hash real bytes; using the in-memory bundle instead would miss public copies. The plan fixes the disk-walk approach; no question remains, but the implementer must not "simplify" to the bundle in a way that drops `robots.txt`.
- **`index.html` hashing churn:** prerendered `index.html` embeds hashed asset URLs, so most builds change it and thus the revision — effectively every deploy reinstalls the sw even when only the shell changed. This is the intended behavior per the goal (re-caching the new set before activation), and cache size is bounded by the non-goal on size tuning; no open question.
- **Content-derived revision is load-bearing:** the rev marker MUST hash file contents, not just paths. With uniform cache-first serving there is no stale-while-revalidate backstop, so a changed `index.html` whose URL set stayed identical (path-only rev) would be stranded in cache until the next version bump. Step 1 fixes the hashing; reviewers should reject any simplification to a URL-only digest.
- **Stale unhashed files under a same-name cache:** `SW_CACHE_NAME` stays `APP_VERSION`, so a precache update with an unchanged version re-`addAll`s over a shared cache; entries no longer emitted (a dropped font subset) would linger until the next version bump's `upgrade()` sweep. Accepted as within the existing cleanup contract; flag to the orchestrator only if a reviewer disagrees.
- **`self.registration.scope` as the manifest URL base:** the sw registers at `/calculator/sw.js` with the default scope (`/calculator/`), so `new URL('precache-manifest.json', scope)` resolves correctly in both `vite preview` and the assembled landing-page site; verify in Step 3's offline walk on the preview build specifically.
