# Landing page: static deploy from Solid start mode

## Summary

The landing page builds through `@solidjs/vite-plugin` 3.x start mode in its client-only flavor
(`solidPlugin({ start: true })`), serving one shared HTML shell with all rendering happening in the
browser, so visitors and crawlers get no per-route content until JavaScript runs. This plan adds
SSR (`solidPlugin({ start: true, ssr: true })`) combined with `prerender({ mode: 'static' })` from
`prerender-crawler/vite`, so `vite build` bakes complete, per-route HTML (with hydration data) into
`dist/client/` that deploys to the existing static host unchanged. Local development serves streamed
SSR; tests, lint, and the storybook/calculator site assembly keep working. Based on
`docs/goals/landing-page-static-start-mode.md`.

## Current state

- `apps/landing-page/vite.config.ts` — start mode without SSR (`solidPlugin({ start: true })`),
  top-level `resolve.conditions: ['browser']` (must be scoped to the client environment so the server
  build resolves `@solidjs/web`'s server entry), `ssr.noExternal` for
  `@material/material-color-utilities`, `server.port: 4000`.
- `apps/landing-page/src/App.tsx` — the start-mode app entry (default export), rendering `RootLayout`
  (MaterialTheme + theme contexts + `MaterialSkeletonManager` + `NavigationLayout`) under the
  module-level router. `apps/landing-page/src/Document.tsx` — the document shell: `lang`, charset,
  viewport, description and `referrer` metas, font `preload` links, typography styles, and
  `<HydrationScript />`.
- `apps/landing-page/src/router.ts` — module-level `Router` from `createRouter({ routes: [...] })`;
  routes `/`, `/get-started`, `/components/:name?`, `/examples/:name?`, and a `*404` wildcard that
  renders `RouteHome` (why the crawl must be filtered). Route definitions are inline in the
  `createRouter` call, not exported separately.
- `apps/landing-page/src/components/list/List.tsx` renders each item as an href-carrying anchor,
  passing `getItemHref(item.name)` to `MaterialListItem`'s existing `href` prop, so crawls can
  discover the `:name` detail pages;
  `apps/landing-page/src/pages/components/ComponentList.tsx` and
  `apps/landing-page/src/pages/examples/ExampleList.tsx` supply the `/components/<name>` /
  `/examples/<name>` hrefs and keep the transition-state navigation working from the click handler.
  `MaterialListItem` supports `href` + `target`
  (renders an `<a>`, see `packages/material/src/components/list/MaterialListItem.tsx`).
- `apps/landing-page/src/examples/calculator/Calculator.tsx` — the `/examples/calculator` route embeds
  `CalculatorApp` from `apps/calculator/src`; its "Open webapp" `MaterialIconButton` renders an
  `/calculator` href pointing at the standalone PWA that `site:copy-calculator` copies in.
  `apps/landing-page/src/NavigationLayout.tsx` renders a same-origin `/storybook/` nav link in
  production; `apps/landing-page/src/routes/components/[[name]].tsx` builds storybook iframe URLs from
  `globalThis.location` at render time.
- Root `package.json` — `site:copy-storybook`/`site:copy-calculator` copy into
  `apps/landing-page/dist/client/storybook` and `apps/landing-page/dist/client/calculator` (the
  start-mode client output dir).
- `packages/material/src/styling/material-theme/MaterialTheme.tsx` — writes
  `document.documentElement.dataset['theme'] = mode` (`light`/`dark`) in a `createEffect`; exports
  `DEFAULT_MATERIAL_THEME_COLOR` (`#6750a4`).
- `packages/material/src/styling/index.css` — `@layer material.reset` block with the `color-scheme`
  defaults keyed on the `data-theme` attribute.
- `apps/landing-page/vitest.config.ts` — separate config using plain `solidPlugin()`; tests are
  unaffected by the SSR switch. `turbo.json` build outputs `dist/**` covers `dist/client/`.
- Installed versions: `@solidjs/vite-plugin` 3.0.1 (start mode, `src/App.tsx` + `src/Document.tsx`
  conventions, `serverRenderSetup`, `renderMode`, client output `dist/client`, server bundle
  `dist/server/server.js` exporting `handleRequest`), `@solidjs/router` 2.0.1, Vite 8.3.8.
- `prerender-crawler` is not yet installed; 0.3.0 (published 2026-10-20, older than
  `minimumReleaseAge`) provides `prerender-crawler/vite` with `mode: 'static'`, `filter: (path) =>
  boolean` (drops a discovered path before it's fetched), `integrations: [sitemap({ hostname })]`,
  and default `failOnError: true`. The plugin crawls the built `dist/server/server.js` handler
  in-process and writes pages into the client output dir.

## Task breakdown

- [x] Step 1: Share the route tree and add the SSR setup hook — extract the route definitions from
      `src/router.ts` into an exported `routes` const (`defineRoutes`) that the module-level
      `Router` reuses, and create `src/server-render-setup.tsx` as a `StartServerRenderSetup`.
      The module-level `Router` binds to the ambient request event on the server, so `App` renders
      as-is on both sides and the setup stays empty — a wrapper component returning
      `<App router={...} />` would add a server-only tree level that shifts positional hydration
      ids and breaks lazy-route hydration
      (`apps/landing-page/src/router.ts`, `apps/landing-page/src/server-render-setup.tsx`)
- [x] Step 2: Add `prerender-crawler@0.3.0` as an exact devDependency of the landing page
      (`apps/landing-page/package.json`)
- [x] Step 3: Switch the landing-page build to SSR start mode with static prerendering — in
      `apps/landing-page/vite.config.ts` use `solidPlugin({ start: true, ssr: true })` with
      `start.serverRenderSetup` pointing at `src/server-render-setup.tsx`, add
      `prerender({ mode: 'static', origin, filter, integrations: [sitemap({ hostname })] })` where
      `filter` drops `/calculator` and `/storybook` and their sub-paths, move the top-level
      `resolve.conditions`/`resolve.extensions` into `environments.client.resolve` so the server
      build resolves `@solidjs/web`'s server entry, and add a preview middleware that serves the
      copied apps' `index.html` for directory paths the start-mode handler would 404
      (`apps/landing-page/vite.config.ts`); depends on Step 1, Step 2
- [x] Step 4: Audit the app tree and material components for SSR safety and land the smallest
      possible library fixes — verify that the app tree, `MaterialTheme`, the calculator example
      (`Breakpoints`/`isMobile()`), and the storybook URL helpers render server-side without
      errors, compensate for hydration-id drift from primitives that return early on `isServer`,
      and fix whatever else the audit surfaces
      (`packages/material/src/**`); depends on Step 3
- [x] Step 5: Verify the baked site end-to-end — run `pnpm dev` (streamed SSR on deep links),
      `pnpm site:build`, `pnpm test`, `pnpm lint`, and `pnpm format:check`; inspect a sample of each
      route type in `dist/client/` for placeholder fallbacks or swap scripts, and if any are found set
      `start.renderMode: 'async'` in the vite config so documents bake complete (`apps/landing-page/vite.config.ts`);
      depends on Step 3, Step 4

## Acceptance criteria

- `pnpm --filter @solidmaterial/landing-page build` produces `dist/client/` with baked HTML for `/`,
  `/get-started`, `/components`, every `/components/:name` item across `COMPONENTS`, `BUTTONS`,
  `CONTROLS`, `NAVIGATION`, `LAYOUT`, and `UTILITIES`, `/examples`, `/examples/todo`, and
  `/examples/calculator`, plus `sitemap.xml` — each baked file contains the real page content (not an
  empty shell).
- The crawl writes nothing under `/calculator` or `/storybook` (no crawl-baked file shadows the
  copied PWA or storybook): after `pnpm site:build`, `dist/client/calculator/` holds the calculator
  PWA's own `index.html`, manifest, and service worker, and `dist/client/storybook/` holds the
  storybook build.
- Sampled baked routes contain no placeholder fallbacks or swap scripts — or, if streaming artifacts
  are unavoidable, `start.renderMode: 'async'` is set and the sampled documents are complete.
- A failing route fails the build: `failOnError` stays on (the `prerender-crawler` default), and a
  deliberately broken route is shown to fail `vite build` (or the criterion is confirmed from the
  crawl report during Step 5).
- `pnpm dev` serves streamed SSR — a deep link such as `/components/button` returns rendered HTML
  from the dev server before any client JavaScript runs.
- `pnpm --filter @solidmaterial/landing-page test`, `pnpm lint`, and `pnpm format:check` pass;
  `@solidmaterial/material` tests are unaffected by the library changes.
- Release intents are recorded for the `packages/material/src/**` changes (the SSR-audit fixes) via
  the changeset flow before committing.

## Risks and open questions

- **Web components in the server tree:** ripple, focus ring, and `@material/web` form controls are
  used by every page; unknown SSR hazards beyond the audited set may surface as crawl failures —
  which is exactly what `failOnError: true` is there to catch in CI.
