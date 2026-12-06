# Landing page: font preload

## Summary

Add three `<link rel="preload" as="font">` hints to the landing page's document
shell for Google Sans Flex latin 400/500 and Roboto Flex latin variable, using
Vite asset URLs so the same hashed assets referenced by the existing
`@fontsource` `@font-face` CSS are fetched in parallel with the stylesheets.
The fonts start downloading at first paint instead of after CSS parsing, with
no change to font selection, `font-display`, or delivery.

## Current state

- `apps/landing-page/src/Document.tsx` — the document shell consumed by the
  `@solidjs/vite-plugin` `start: true` pipeline (`apps/landing-page/vite.config.ts`).
  Its `<head>` currently holds only meta tags, a `<style>` for the material
  cascade layers, and `<HydrationScript />`. Nothing imports it; the plugin
  picks up `src/Document.tsx` by convention.
- `apps/landing-page/src/App.tsx` imports the two Google Sans Flex faces:
  `@fontsource/google-sans-flex/latin-400.css` and `.../latin-500.css`.
- `packages/material/src/styling/material-theme/MaterialTheme.tsx` imports
  `@fontsource-variable/roboto-flex/wght.css`; `MaterialTheme` is rendered by
  `RootLayout` in `App.tsx`, so Roboto Flex reaches the page through the
  `@solidmaterial/material` dependency. `packages/material/package.json`
  declares `"@fontsource-variable/roboto-flex": "^5.2.8"`.
- The landing page does **not** currently depend on
  `@fontsource-variable/roboto-flex` (`apps/landing-page/package.json`), and the
  isolated node linker (`node_modules/.modules.yaml`, `nodeLinker: isolated`,
  `hoistPattern: ["*"])`) means `apps/landing-page/src/**` cannot resolve it
  today — only `@fontsource/google-sans-flex` is linked in
  `apps/landing-page/node_modules/@fontsource/`.
- Both fontsource packages expose the woff2 files themselves:
  `./files/*.woff2` maps to the raw files (`apps/landing-page/node_modules/@fontsource/google-sans-flex/package.json`,
  `packages/material/node_modules/@fontsource-variable/roboto-flex/package.json`),
  so a Vite `?url` import resolves. The files referenced by the `@font-face`
  rules are `files/google-sans-flex-latin-400-normal.woff2`,
  `files/google-sans-flex-latin-500-normal.woff2` (see
  `apps/landing-page/node_modules/@fontsource/google-sans-flex/latin-400.css`)
  and `files/roboto-flex-latin-wght-normal.woff2` (see
  `packages/material/node_modules/@fontsource-variable/roboto-flex/wght.css`).
- Precedent for asset-query imports exists: `App.tsx` imports an SVG with
  `?raw` from `@solidmaterial/icons`.
- Built/preview surfaces: the app is a Vite client build (`vite build` in
  `apps/landing-page/package.json`); fonts render only after the imported CSS
  is parsed today.

## Task breakdown

The goal and file list are copied verbatim into the worker brief:

- [x] Step 1: Declare `@fontsource-variable/roboto-flex` as a landing-page dependency with the same caret range material uses (`^5.2.8`) so both packages resolve the identical store instance, and run `pnpm install` to relink the isolated node_modules (`apps/landing-page/package.json`, `pnpm-lock.yaml`)
- [x] Step 2: Add three preload hints to `<head>` in `Document.tsx` via Vite `?url` imports of exactly `@fontsource/google-sans-flex/files/google-sans-flex-latin-400-normal.woff2`, `@fontsource/google-sans-flex/files/google-sans-flex-latin-500-normal.woff2`, and `@fontsource-variable/roboto-flex/files/roboto-flex-latin-wght-normal.woff2`; render each link before the existing `<style>` with `rel="preload"`, `as="font"`, `type="font/woff2"`, and `crossorigin`, using the imported URL as `href` (`apps/landing-page/src/Document.tsx`); depends on Step 1
- [x] Step 3: Verify the dev server and the production build emit the hints — three `<link rel="preload">` elements in the served head, each asset returning 200 and each font fetched exactly once (including in the `dist/` build output, where the preload `href`s must equal the URLs the emitted `@font-face` CSS requests); run landing-page lint and browser tests (`apps/landing-page/dist/index.html`); depends on Step 2

## Acceptance criteria

Checkable at the assembled whole (Step 3):

- `pnpm dev` serves a document head containing exactly three preload links, for
  `google-sans-flex-latin-400-normal.woff2`,
  `google-sans-flex-latin-500-normal.woff2`, and
  `roboto-flex-latin-wght-normal.woff2` — no `.woff` fallbacks, no non-latin
  subsets.
- Each preload link carries `rel="preload"`, `as="font"`, `type="font/woff2"`,
  and `crossorigin` (anonymous), matching the CORS-mode fetch the
  `@font-face` rules issue.
- In the production build (`pnpm --filter @solidmaterial/landing-page build`,
  inspected via `pnpm preview` or `dist/index.html`), each preload `href` is
  the hashed URL that the emitted CSS's `@font-face` `src` requests, so the
  preload is reused and no font is downloaded twice.
- Each of the three preloaded URLs returns HTTP 200 in dev and preview.
- No `@font-face` rules were added or duplicated: `App.tsx`, `index.css`, and
  `MaterialTheme.tsx` CSS imports are unchanged; `@fontsource` imports remain
  the single source of font wiring.
- `pnpm --filter @solidmaterial/landing-page lint` and landing-page browser
  tests (`pnpm --filter @solidmaterial/landing-page test`) pass.

## Risks and open questions

- **`crossorigin` attribute rendering:** a bare `crossorigin` prop must emit
  the attribute (empty value = anonymous) through Solid JSX in the document
  shell. If Solid strips the empty attribute, render `crossorigin="anonymous"`
  explicitly. Checkable in the served HTML during Step 3.
- **Vite asset dedupe assumption:** the plan relies on Vite keying emitted
  assets by resolved file path so the `?url` import in `Document.tsx` and the
  CSS `url()` reference share one hashed asset (dev already serves both at the
  same URL). If the build emitted two hashes, the preload would be wasted and
  the font fetched twice — that failure is caught by the Step 3 build check.
- **Roboto Flex version spec:** the plan matches material's `^5.2.8` range so
  pnpm resolves one shared instance. If maintainers prefer a catalog entry or
  an exact pin (the landing page currently pins `@fontsource/google-sans-flex`
  exactly at `5.2.3`), it changes only `apps/landing-page/package.json` — flag
  for the maintainer before merging.
