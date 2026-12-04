# Calculator: start mode

## Problem

The calculator is the remaining plain Solid SPA: `index.html` hosts an empty
`#root` plus the service-worker registration script, and `src/index.tsx`
mounts the app client-side with `render()`. The repository's Solid 2.0 /
`@solidjs/vite-plugin` 3.x start mode replaces that hand-wired entry, and the
landing page already moved onto it (commit 823a5e70, with follow-up 3c3822df
dropping the theme-color/color-scheme metas in favor of material's reset
layer). The calculator's move is less mechanical than the landing page's
because it also carries a PWA service worker built as a second rollup input,
an inline registration script in `index.html`, and a `/calculator` base path
that the root site assembly copies through.

## Goal

The calculator runs through start mode in client mode —
`solidPlugin({ start: true })` — with the existing `src/App.tsx` as the app
root and a new `src/Document.tsx` as the document shell, instead of
`index.html` and `src/index.tsx`. `vite build` emits a static `dist/client/`
with a prerendered shell and hashed assets; dev and preview serve that shell
for deep links (`/`, `/about`, `/settings`). The PWA keeps working end to
end: the service worker still builds as `sw.js`, registers, and precaches the
new shell, manifest, favicon, and fonts. Site assembly continues to place the
calculator under the landing page's `dist/client/calculator`. The app itself
stays client-rendered; no server, no per-route baking.

## Non-goals

- **Server-side rendering:** no `ssr: true`, server bundle, server functions,
  or `nodeServer`.
- **Per-route static HTML:** one prerendered shell `index.html`, not baked
  routes.
- **Service-worker behavior changes:** the worker's caching strategy, precache
  list intent, version-gated cache, and sw logic stay as they are; only the
  build wiring and registration home may change.
- **PWA feature work:** no manifest, icon, offline, or installability
  improvements; manifest.json keeps its `theme_color` (only the HTML metas
  were dropped upstream).
- **Landing-page, material, storybook features:** unaffected beyond the
  calculator copy target in site assembly.
- **Colors/theme behavior:** material's reset layer now owns `color-scheme`
  (3c3822df); no additional CSS or meta work here.

## Ideas & constraints

- **Mode:** MUST configure client start mode (`start: true`, no `ssr`), the
  same experimental installer the landing page already ships.
- **Build setup:** MUST add `start: true` to the existing `solidPlugin()` call
  in `apps/calculator/vite.config.ts`; keep `solidSvg`, `base: '/calculator'`,
  the server port, build options (`license`, `es2025` target,
  `assetsInlineLimit`, `cssMinify: 'esbuild'`), the `APP_VERSION` define, and
  `resolve.conditions`. MUST NOT add `ssr` or prerender plugins.
- **Entries:** MUST delete `apps/calculator/index.html` and
  `apps/calculator/src/index.tsx`. `src/App.tsx` already default-exports the
  app root and mounts the module-level `Router` (base `/calculator`) and is
  the start-mode root; it keeps font/`index.css` imports, persisted theme
  signals, contexts, and `enableViewTransitions()` unchanged.
- **Document:** MUST add `src/Document.tsx` — default-exported full document
  shell rendering `props.children` in `<body>`, carrying from the old
  `index.html`: `lang`, charset, the `Calculator` title, viewport
  (`initial-scale=1, user-scalable=no`), description, referrer, the
  `@layer` bootstrap style, the manifest link, and the favicon link (a
  plain-JSX shell gets no Vite HTML rewriting, so public-asset URLs MUST
  respect `base`). SHOULD include `<HydrationScript />`; client mode strips
  its script, so a future SSR flip needs no document rewrite. MUST NOT
  include `theme-color` or `color-scheme` metas — dropped in 3c3822df.
- **Mount:** the generated client entry renders `App` into `document.body`;
  no `#root` element or manual `render()` call remains.
- **Service worker:** the `sw` build input (`src/sw.ts`), its `sw.js` output
  name, the registration (`/calculator/sw.js`), and the precache targets must
  keep working. The old index.html's inline registration script MUST find a
  home in the new wiring. How a second rollup input coexists with the
  inputs the plugin now owns MUST be resolved deliberately against the plugin
  rather than by silently relying on config merging — if plugin-owned inputs
  push the sw input out, the fix belongs in the start-mode wiring, not in
  falling back to `index.html`.
- **Output layout:** the build output becomes `dist/client/`. Root
  `site:copy-calculator` MUST copy `apps/calculator/dist/client` to
  `apps/landing-page/dist/client/calculator` — copying `dist` wholesale would
  nest a `client` directory. `AGENTS.md` already documents the
  `dist/client/calculator` destination.
- **Tests:** `apps/calculator/vitest.config.ts` keeps its plain
  `solidPlugin()`; the parser/tokenizer/evaluate tests import modules
  directly and MUST NOT depend on `index.html` or `#root`.
- **Verify:** `pnpm dev`, build (inspect `dist/client/`: shell `index.html`,
  `sw.js`, manifest, hashed assets, favicon), preview with a deep-link reload
  of `/about` and `/settings`, a smoke test that the service worker registers
  and serves from cache, `site:build`, lint, and the calculator tests.

## Alternatives considered

- **Keep the hand-wired SPA:** rejected — start mode is the plugin's
  application layer and the documented migration path; the service-worker
  complexity is wiring, not a reason to stay on `index.html`.
- **Adopt SSR start mode in this goal:** rejected — the calculator has no
  server-render need today; client mode is the landing page's proven
  intermediate step.
- **Authored `src/entry-client.tsx`:** rejected — generated entries are
  zero-config; authored entries are for server rendering or server functions.
- **Drop the service worker to simplify the entry story:** rejected — the
  offline behavior is a feature of the app; the goal must not trade it away
  for a cleaner build.

## References

- `docs/goals/landing-page-start-mode.md` and
  `docs/plans/9-landing-page-start-mode.md` — the prior, proven migration and
  its risks (CSS layer ordering vs. the injected shell, prerender with
  resolve conditions).
- `docs/plans/10-landing-page-drop-theme-color-color-scheme.md` and
  `packages/material/src/styling/index.css` — the meta drop the Document MUST
  follow.
- `apps/calculator/vite.config.ts`, `index.html`, `src/index.tsx` — the SPA
  wiring being replaced, including the sw input and registration script.
- `apps/calculator/src/App.tsx`, `src/router.ts` — the start-mode root and
  module-level router that carry over.
- `apps/calculator/src/sw.ts`, `manifest.json` — the PWA pieces that must
  survive the move.
- `package.json` (`site:copy-calculator`) and `AGENTS.md` — site assembly
  target moving to `dist/client/calculator`.
- `node_modules/@solidjs/vite-plugin/README.md` — start mode, client mode
  entries, `Document` contract, and `dist/client` output layout.
