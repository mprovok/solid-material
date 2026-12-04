# Landing page: start mode

## Problem

The landing page is a plain Solid SPA: `index.html` hosts an empty `#root`, and
`src/index.tsx` mounts the app client-side with `render()`. That hand-wired entry
is what the repository's Solid 2.0 / `@solidjs/vite-plugin` 3.x start mode
replaces: the plugin owns the entries, dev serving, and build. Moving the landing
page onto it is the prerequisite for rendering it on the server later.

## Goal

The landing page runs through start mode in client mode —
`solidPlugin({ start: true })` — with `src/App.tsx` as the app root and
`src/Document.tsx` as the document shell, instead of `index.html` and
`src/index.tsx`. `vite build` emits a static `dist/client/` with a prerendered
`index.html` shell and hashed assets; dev and preview serve that shell for deep
links; tests, lint, and the storybook/calculator site assembly keep working. The
app itself stays client-rendered: each route is still rendered in the browser,
not baked per route.

## Non-goals

- **Server-side rendering:** no `ssr: true`, server bundle, `serverRenderSetup`,
  per-request router, server functions, or `nodeServer` — the follow-up goal.
- **Per-route static HTML:** no `prerender-crawler`, crawl, sitemap, or crawl
  filter; `dist/client` holds one shell `index.html`, not baked routes.
- **SSR-safety work:** no request-aware storybook URL helper, no
  `SectionColorSchemes` meta/`document` changes, no server-render fixes in
  material components, no color-scheme CSS relocation.
- **Crawl-driven navigation:** `ComponentList`/`ExampleList` stay on
  `useNavigate`; no anchor rewrite.
- **Not-found handling:** the `*404` wildcard keeps rendering `RouteHome` with a
  200; a real 404 route is separate.
- **Calculator, storybook, material component features:** unaffected beyond the
  output-folder move in site assembly.

## Ideas & constraints

- **Mode:** MUST configure client start mode (`start: true`, no `ssr`). The
  plugin documents client mode as experimental; it is the intermediate step,
  and its output is replaced by SSR in the next goal.
- **Build setup:** MUST add `start: true` to the existing `solidPlugin()` call
  in `apps/landing-page/vite.config.ts`; keep `solidSvg`, the server port,
  build options, and resolve conditions as they are. MUST NOT add `ssr` or
  prerender plugins.
- **Entries:** MUST delete `apps/landing-page/index.html` and
  `apps/landing-page/src/index.tsx` and add:
  - `src/App.tsx` — default-exported component holding today's `RootLayout`
    content and the module-level `Router`, with the font and `index.css`
    imports moved here;
  - `src/Document.tsx` — default-exported full document shell that renders
    `props.children`, carrying `lang`, charset, viewport, description,
    referrer, `theme-color`, `color-scheme`, and the `@layer` bootstrap block.
    SHOULD include `<HydrationScript />`; client mode strips its script from the
    served shell, so the SSR goal can flip one boolean without rewriting the
    document.
- **Mount:** the generated client entry MUST render `App` into `document.body`;
  no `#root` element and no manual `render()` call remain.
- **Router:** MUST stay module-level `createRouter`; `App` mounts it exactly as
  `src/index.tsx` did.
- **Output layout:** the build output becomes `dist/client/`; root
  `site:copy-storybook` / `site:copy-calculator` MUST target
  `apps/landing-page/dist/client/{storybook,calculator}`, and
  `public/_redirects` MUST keep its `/* /index.html 200` fallback pointing at
  the shell.
- **Deep links:** client-mode dev and preview serve the shell for HTML
  navigations (history fallback), so existing routes stay reachable without a
  server.
- **Tests:** `apps/landing-page/vitest.config.ts` keeps its plain
  `solidPlugin()`; app browser tests import components directly and MUST NOT
  depend on `index.html` or `#root`.
- **Verify:** `pnpm dev`, build, preview, `site:build`, lint, and the landing-page
  browser tests.

## Alternatives considered

- **Keep the hand-wired SPA and add SSR directly:** rejected — start mode is the
  plugin's application layer and the documented migration path; splitting the
  work lets the entry/ownership change land without server work.
- **SSR start mode in this goal:** rejected — deferred to the follow-up goal.
- **Authored `src/entry-client.tsx`:** rejected — generated entries are
  zero-config; authored entries are only needed for server rendering or server
  functions.
- **`@solidjs/start` (SolidStart):** rejected — our package versions replaced
  it; `@solidjs/vite-plugin` start mode is the built-in path.

## References

- `apps/landing-page/vite.config.ts`, `index.html`, `src/index.tsx` — the SPA
  wiring being replaced.
- `apps/landing-page/src/router.ts` — module-level router that `App` mounts.
- `package.json` (`site:copy-storybook` / `site:copy-calculator`) — copy
  targets moving to `dist/client/`.
- `apps/landing-page/public/_redirects` — static-host fallback to the shell.
- `node_modules/@solidjs/vite-plugin/README.md` — start mode, client mode,
  entries, output layout, and the SPA/SSR migration story.
