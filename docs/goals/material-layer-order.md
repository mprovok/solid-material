# Material: cascade layer order owned by the package

## Problem

Material's CSS is divided into cascade layers with a fixed intended precedence:
`material.reset` < `material.theme` < `material.transitions` < `material.components`.
Layer order is fixed by first appearance in the document, and a later layer
statement cannot reorder existing layers. Today that order is only guaranteed by
each app carrying `<style>@layer material.reset, material.theme,
material.transitions, material.components;</style>` in its document shell
(calculator and landing page `Document.tsx`, hero `index.html`). The requirement
is documented nowhere in the package, and it is load-bearing: component CSS
legitimately reaches the document before `MaterialTheme`'s CSS (the README
quick-start itself imports components before styling), and the one binding
conflict is real — `material.reset` element rules (`a`, `body`, `h1`–`h6`, `*`)
would then beat component class rules, e.g. button-as-`<a>` labels taking the
link color.

The CSS imports of the theme/reset sheets live on the `MaterialTheme` module
graph (`MaterialTheme.tsx`), which every app mounts, so the theme sheets are
always loaded — but their position relative to component CSS stays
consumer-controlled.

## Goal

The material package owns the layer order: `src/styling/material-layers.css`
declares `@layer material.reset, material.theme, material.transitions, material.components;`,
and every top-level stylesheet — each css source shipped TypeScript imports
directly — imports it as its first line, so its rules (and everything loading
through its `@import` chains) sit under the pinned order. Whichever material
stylesheet reaches a consumer document first pins the full order ahead of its own
rules — regardless of import order, render mode (SPA, client start mode, SSR start
mode), and chunking. Apps no longer need the document-shell statement; the shipped
apps drop theirs.

## Non-goals

- **Restructuring CSS ownership:** the `index.css`/`material.css`/`reset.css`
  imports stay tied to the `MaterialTheme` module graph. Moving them elsewhere
  (e.g. a CSS entry consumers must import) is a separate decision; the imported
  statement-only file works either way but the `MaterialTheme`-always guarantee
  must not be broken silently.
- **Component CSS architecture:** no changes to which rules live in which
  layer, no merging of layers, no unlayered fallbacks.
- **`@solidjs/meta`-based injection:** rejected (see alternatives).
- **Polyfills/fallbacks:** target browsers (Chrome 131, Safari 26.2) all
  implement cascade layers; no fallback styles.

## Ideas & constraints

- **First line of every top-level sheet:** `@import` must precede all rules other
  than `@charset` and `@layer` statements, and several sheets start with `@import`
  chains — the layers import goes ahead of them, which is legal because the
  statement-only file contains a bare `@layer` declaration and no material CSS
  source contains `@charset`.
- **Cover every top-level stylesheet, not a minimal subset:** every css source that
  shipped TypeScript imports directly gets the layers import — the component/layout
  module stylesheets and the plain styling sheets. Nested variant stylesheets load
  only via `@import` under a parent that carries the statement, so they are covered
  transitively. The coverage rule derives from the source import graph rather than
  from emission categories, so it does not depend on implicit facts of the build
  that a tsdown upgrade could silently change; new components must carry the import,
  and the dist coverage check fails loudly otherwise.
- **Idempotent:** each source imports the layers file once, and a repeated
  statement in compiled output never reorders existing layers.
- **Semantics backed by verification (2026-12):** existing layers keep their
  first-appearance position (verified in Chromium: a late full-list statement
  appends only new names); `document.adoptedStyleSheets` (dynamic theme CSS)
  sorts after all regular stylesheets and joins an existing `material.theme`
  layer, which the statement pins anywhere in material CSS; runtime injection
  from a component cannot outrun the first material CSS module, so build-time
  prepend is the only package-side mechanism.
- **Statement text is exact and shared:** `@layer material.reset, material.theme,
  material.transitions, material.components;` — the same string the apps use.
- **Shipped apps:** remove the now-redundant statement from
  `apps/landing-page/src/Document.tsx`, `apps/calculator/src/Document.tsx`, and
  `apps/hero/index.html` in the same change (the package statement precedes any
  app CSS anyway; keeping both invites divergence).
- **Changeset:** touches `packages/material` stylesheets and shipped output —
  record a release intent per the changeset flow before committing; the app
  edits are private-app changes and also need intents.
- **Verify:** `pnpm --filter @solidmaterial/material build`, inspect dist so every
  top-level stylesheet carries the layers import or the statement it defines,
  `pnpm dev`/`build`/`preview` of the landing
  page, VRT baselines on Chromium (matching CI), lint and format.

## Alternatives considered

- **Keep the consumer document-shell statement (status quo):** rejected — an
  undocumented, per-app requirement that the README quick-start itself would
  trip over; it also keeps cascade-ownership with consumers, which docs
  currently don't explain.
- **Prepend only to the minimal sufficient subset:** rejected — smaller output
  but depends on the current emission categories; tsdown upgrades could move
  files between categories silently.
- **`<Style>`/`Stylesheet` from `@solidjs/meta` inside `MaterialTheme`:**
  rejected — in client start mode and SPA mode the tag mounts client-side after
  module CSS injection and can only append layers, never reorder; only SSR
  mode works, via two undocumented implementation details (meta head-registry
  flush order, plugin's `</head>`-anchored injection). Also adds a
  `@solidjs/meta` dependency to material.
- **Statement at the top of every source module CSS file:** rejected — every
  source stylesheet repeats the noise; centralizing in one shared file that each
  top-level sheet imports keeps sources clean while the guarantee stays visible in
  the sources themselves.
- **tsdown build plugin prepending to every emitted/copied dist stylesheet:**
  drafted and implemented first (then stashed); it owned the order at build time but
  required post-write rewrites across both concurrent build variants, with the hook
  surface verified only against a pinned tsdown. Superseded by the source-level
  import — the same guarantee from the source graph, one statement file, no build
  machinery.

## References

- `packages/material/src/styling/material-layers.css` — the statement-only
  stylesheet every top-level sheet imports; `packages/material/tsdown.config.ts`
  defines both build variants (DOM CSS emission with css `{ inject, splitting }`,
  JSX `copy` of raw `*.module.css` and `styling/index.css`).
- `packages/material/src/styling/material-theme/MaterialTheme.tsx` — the module
  graph that always carries the theme sheets.
- `apps/calculator/src/Document.tsx`,
  `apps/landing-page/src/Document.tsx`, `apps/hero/index.html` — the
  consumer-side statements being removed.
- `docs/goals/landing-page-start-mode.md` — where the document-shell statement
  convention was established.
- Verified layer semantics: order = first appearance; late statements only
  append new names; adopted stylesheets sort last.
