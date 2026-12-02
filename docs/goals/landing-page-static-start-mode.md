# Landing page: static deploy from Solid start mode

## Problem

The landing page builds through start mode in its client-only flavor:
`solidPlugin({ start: true })` renders one shared HTML shell, so every route
presents the same baked document and produces its content in the browser only
after the JavaScript bundle loads and runs — visitors and crawlers see no
per-route content until then. The repository runs on Solid 2.0 /
`@solidjs/vite-plugin` 3.x, whose SSR start mode (the documented replacement
for SolidStart) plus `prerender-crawler/vite` make build-time static
generation of every route available without a runtime server or extra
frameworks.

## Goal

The landing page builds through SSR start mode —
`solidPlugin({ start: true, ssr: true })` — combined with
`prerender({ mode: 'static' })` from `prerender-crawler/vite`, so `vite build`
produces a `dist/client/` folder of complete, per-route HTML (with hydration
data) that deploys to the existing static host unchanged. Local development
serves streamed SSR; tests, lint, and the storybook/calculator site assembly
keep working.

## Non-goals

- **Live server-side rendering in production:** the deploy target stays static
  hosting; no `nodeServer`, no runtime handler.
- **Server functions:** no `serverFunctions: true`, no `@solidjs/start`, no
  `@solidjs/prerender` build-time artifacts.
- **`announceRoutes` / `x-prerender` hint header:** route discovery is handled
  by real anchor links instead.
- **Not-found handling (future work):** the `*404` wildcard route still renders
  `RouteHome` with a 200 status; replacing it with a real 404 route and a
  seeded `404.html` is a separate follow-up goal. This goal only keeps the
  crawl out of paths the wildcard answers wrongly (see crawl scope).
- **Calculator, storybook, material component features:** unaffected except
  where changes are required for server rendering (see constraints).

## Ideas & constraints

- **Build setup:** MUST switch the landing page to
  `solidPlugin({ start: true, ssr: true })` and add
  `prerender({ mode: 'static' })` (plus the `sitemap()` integration) in
  `apps/landing-page/vite.config.ts`; storybook/calculator copying still
  happens after the app build.
- **Server environment resolution:** the app declares
  `resolve.conditions: ['browser']` and `resolve.extensions` at the top level;
  they MUST be scoped to the client environment so the server build resolves
  `@solidjs/web`'s server entry.
- **Per-request router:** SSR MUST bind the router to the request via
  `start.serverRenderSetup` (`createRouter({ url })` + `await router.load()`),
  built from route definitions shared with the module-level router that stays
  client-side.
- **Calculator surfaces:** the site has two distinct calculator experiences.
  `/examples/calculator` is a landing-page route inside the SSG: it embeds
  `CalculatorApp` from `apps/calculator/src` and is baked and hydrated like any
  other page. `/calculator` in the top-right of the example page ("Open webapp")
  opens the standalone PWA — `apps/calculator`'s own build copied in by
  `site:copy-calculator`, with its own HTML, manifest, and service worker,
  served as plain static assets and never part of the Solid app.
- **Crawl discovery:** the component and example list items render as
  href-carrying anchors through `MaterialListItem`, so link discovery reaches
  the `/components/:name` and `/examples/:name` detail routes.
- **Crawl scope:** the crawl MUST only cover landing-page routes.
  `prerender({ filter })` MUST drop `/calculator` and `/storybook/` (and their
  sub-paths) — the "Open webapp" anchor renders an `/calculator` href and the
  Storybook nav link renders a same-origin `/storybook/` href, and the `*404`
  wildcard answers both with homepage HTML and a 200, which the crawl would
  otherwise bake over the copied PWA and storybook files. This MUST NOT rely
  on the later copies happening to overwrite the shadowed files.
- **Output layout:** the deployment root is a merge of the crawl's baked routes
  into `dist/client/` and the storybook/calculator artifacts copied in by
  `site:copy-storybook` / `site:copy-calculator` afterwards.
- **SSR-safety audit:** app tree and material components used by the pages
  (notably `MaterialSkeletonManager`, `MaterialTheme`'s `document` effects)
  MUST render server-side without errors; fixes land with the smallest
  possible footprint in the library.
- **Baked-HTML completeness:** a sample of each route type MUST be verified
  after the build for placeholder fallbacks/swap scripts; if found,
  `start.renderMode: 'async'` bakes complete documents.
- **Fail loudly:** the default `failOnError: true` crawl behavior SHOULD stay,
  so a broken route fails CI.

## Alternatives considered

- **`@solidjs/start` (SolidStart) with its `prerender()` API:** rejected —
  our versions of the packages replaced it; `@solidjs/vite-plugin` start mode
  is the built-in path.
- **SSR start mode without crawling (runtime SSR):** rejected —
  deploy target is static hosting.
- **Hand-rolled prerender script over `handleRequest`:** rejected —
  `prerender-crawler/vite` does exactly this with retries, redirects, and
  integrations already.
- **`announceRoutes` hint-header announcement:** skipped —
  its `solidRouterPages` enumeration excludes `:param` routes anyway; anchors
  cover discovery.

## References

- `apps/landing-page/vite.config.ts` — the client start-mode wiring the SSR
  setup extends.
- `apps/landing-page/src/router.ts` — module-level router; feeds the
  per-request SSR setup. The `*404` wildcard renders `RouteHome` — the reason
  known non-app paths must be crawl-filtered.
- `apps/landing-page/src/pages/components/ComponentList.tsx` (and
  `pages/examples/ExampleList.tsx`,
  `components/list/List.tsx`) — the href-carrying list anchors feeding crawl
  discovery.
- `apps/landing-page/src/examples/calculator/Calculator.tsx` — the `/calculator`
  "Open webapp" anchor; the example-vs-PWA distinction lives here.
- `package.json` (`site:copy-storybook` / `site:copy-calculator`) — the copied
  artifacts landing in `dist/client/`.
- `node_modules/@solidjs/vite-plugin/README.md` — start mode, `serverRenderSetup`,
  output layout.
- `prerender-crawler/vite` types (`docs`: `prerender-crawler@0.3.0`, npm) —
  crawl options, `mode: 'static'`, integrations.
