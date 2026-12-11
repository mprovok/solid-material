# Calculator: complete PWA precache

## Problem

The calculator's service worker (`apps/calculator/src/sw.ts`) precaches a
hand-written list of four files, but the production build emits far more: the
hashed entry JS chunk, the CSS bundle, seven font subsets not named in the
list, and `index.html` (which is only stale-while-revalidated, never
precached). A user who installs the PWA and goes offline too early — before
enough online navigations have populated the runtime caches — gets a blank or
broken app. Because hashed names change every build, a hand-maintained list
can never be complete; the precache set must be derived from each build's
output.

## Goal

A freshly installed calculator PWA works fully offline. The service worker
precaches every file of each production build — discovered from the build
output itself, not a hand-written list — and a build that changes any precached
file triggers a service worker update that re-caches the new set before it
becomes active.

## Non-goals

- **Other apps:** landing-page is unaffected; this is calculator-only.
- **Update UX:** no update prompts, banners, or skip-waiting policy changes;
  the existing background update flow stays.
- **Advanced serving:** no navigation preload, background sync, push, or
  cache-eviction policies; one precache plus cache-first serving is the whole
  model.
- **Precache size tuning:** no splitting into on-demand caches; everything
  emitted under `client/` is precached except the service worker itself.

## Ideas & constraints

- **Build-time manifest:** a Vite plugin in `apps/calculator/vite.config.ts`
  MUST generate the precache list (`precache-manifest.json`) from the emitted
  build output in `closeBundle`, with absolute URLs under the Vite base.
  Only `sw.js` and the manifest file itself are excluded from the list.
- **Zero dependencies:** the plugin SHOULD use `node:fs`/`node:crypto` style
  built-ins; MUST NOT add workbox, `vite-plugin-pwa`, or any precache library.
- **Update trigger:** `sw.js` MUST gain a content-derived revision marker
  (e.g. a hash over the manifest's file paths _and_ contents) so the browser
  reinstalls the service worker whenever any precached file changes or is
  added/removed — not only on version bumps.
- **Service worker:** `install` MUST fetch the manifest (`cache: 'reload'`)
  and `cache.addAll` it, overwriting same-name cache entries; a failed install
  MUST keep the old worker active. Serving MUST be cache-first only:
  navigations MUST resolve to the precached `index.html` entry, and
  stale-while-revalidate MUST be removed.
- **Cache identity:** `APP_VERSION` remains the cache name; the existing
  `upgrade()` cleanup and atomic old→new swap MUST NOT change.
- **Verify:** a production build emits `precache-manifest.json` listing the
  entry JS, CSS, all fonts, favicon, index.html, robots.txt, and manifest;
  `sw.js` bytes change when any covered asset changes; the preview build is
  fully usable offline after install.

## Alternatives considered

- **Runtime caching only (status quo):** rejected — coverage depends on the
  user having navigated online with a controlling service worker first;
  install-then-offline still breaks.
- **Keeping stale-while-revalidate for the shell:** rejected — with a
  content-derived revision, the install's `addAll` overwrite already delivers
  the new `index.html` during the same online visit; SWR only duplicates that
  freshness mechanism.
- **`workbox-build` injectManifest:** rejected for this goal — proper, but adds
  a dependency where a ~40-line Vite hook covers the need.
- **`vite-plugin-pwa`:** rejected — wants to own SW building and registration;
  risky to integrate with the start-mode client/ssr entry split on Rolldown
  Vite 8.

## References

- `apps/calculator/src/sw.ts` — service worker with the hand-written precache
  list to replace.
- `apps/calculator/vite.config.ts` — home of the existing
  `withServiceWorkerEntry` plugin that gains the `closeBundle` hook.
- `apps/calculator/src/Document.tsx` — SW registration script (unchanged).
- `docs/goals/calculator-start-mode.md` — prior work establishing the
  start-mode build and the `sw.js` second-entry setup.
