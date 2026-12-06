# Landing page: font preload

## Problem

The landing page renders in Google Sans Flex 400/500 and Roboto Flex, but the
three `.woff2` files are only discovered after the browser parses the imported
CSS and its `@font-face` rules. The fonts therefore start downloading late,
right when the first paint needs them, so headings and body text can flash in a
fallback face. Preloading them lets the browser fetch all three in parallel with
the stylesheets and reuse those responses when the `@font-face` rules resolve.

## Goal

The landing page's document shell emits `<link rel="preload">` hints in `<head>`
for exactly the three font files it uses — Google Sans Flex latin 400, Google
Sans Flex latin 500, and Roboto Flex latin variable — with Vite-resolved URLs
that work unchanged in dev and in the hashed production build. Fonts arrive
earlier, are downloaded once, and the rendered typography stays identical.

## Non-goals

- **Font selection:** no new families, weights, styles, or subsets; latin only,
  same three files.
- **Loading behavior:** no change to `font-display: swap`, no fallback-font
  metric overrides, no FOUT/FOIT elimination.
- **Server rendering:** no SSR, prerendering, or per-route font logic; the
  document stays a client-mode shell.
- **Other surfaces:** storybook, calculator, and material component fonts are
  unaffected.
- **Delivery:** no self-hosted font copying, CDN, or base64 inlining.

## Ideas & constraints

- **Document shell:** `apps/landing-page/src/Document.tsx` MUST render the hints
  inside `<head>`; it SHOULD stay a plain document shell with URL imports only.
- **Exact files:** MUST preload
  `google-sans-flex-latin-400-normal.woff2`,
  `google-sans-flex-latin-500-normal.woff2`, and
  `roboto-flex-latin-wght-normal.woff2`. MUST NOT preload the `.woff` fallbacks
  or non-latin subsets.
- **URL resolution:** hints MUST use Vite-resolved asset URLs so dev serves them
  and the build emits preload hrefs that match the assets requested by the
  existing `@font-face` CSS. MUST NOT hard-code `node_modules` paths or copy
  files.
- **Attributes:** each hint MUST carry `rel="preload"`, `as="font"`,
  `type="font/woff2"`, and `crossorigin`; without `crossorigin` the browser will
  not reuse the preloaded response for the font's CORS-mode fetch.
- **Single source of faces:** the existing `@fontsource` CSS imports MUST remain
  the only `@font-face` declarations; preloads are additive and MUST NOT
  duplicate font wiring.
- **Dependency access:** the landing page SHOULD resolve the Roboto Flex asset
  through its own dependency graph (a matching dependency or a material
  re-export), not by reaching into another package's `node_modules`.
- **Verify:** `pnpm dev` and `pnpm --filter @solidmaterial/landing-page build`
  show three preload links, each asset returns 200, and no font is fetched
  twice; landing-page browser tests and lint still pass.

## Alternatives considered

- **Preload from client JavaScript after mount:** rejected — too late to affect
  first paint.
- **Inline fonts as base64 or copy them into `public/`:** rejected — larger
  payloads and no cache/hash reuse with the CSS-referenced assets.
- **Preload only Roboto Flex:** rejected — both Google Sans weights are equally
  on the critical path for the page's typography.

## References

- `apps/landing-page/src/Document.tsx` — the document shell that gains the hints.
- `apps/landing-page/src/App.tsx` — imports the Google Sans Flex 400/500 CSS.
- `packages/material/src/styling/material-theme/MaterialTheme.tsx` — imports the
  Roboto Flex `wght.css` used by `MaterialTheme`.
- `apps/landing-page/src/index.css` — sets Google Sans Flex as the brand face.
