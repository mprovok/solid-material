# Material CSS cascade layer order owned by the package

## Summary

The material package stops relying on each app to declare the cascade layer
order in its document shell. A statement-only stylesheet
(`packages/material/src/styling/material-layers.css`) declares
`@layer material.reset, material.theme, material.transitions, material.components;`
and every top-level stylesheet — each css source that shipped TypeScript
imports directly — imports it as its first line. Whichever material stylesheet
reaches a consumer document first then pins the full layer order ahead of its
own rules, regardless of import order, render mode, and chunking. The shipped
apps drop their document-shell statements.

## Current state

- Layer order only exists because each app carries
  `<style>@layer material.reset, material.theme, material.transitions, material.components;</style>`:
  `apps/landing-page/src/Document.tsx` (line 13), `apps/calculator/src/Document.tsx` (line 24),
  `apps/hero/index.html` (line 11). The get-started page codifies this as a
  consumer step: `apps/landing-page/src/routes/get-started.tsx` (lines 134–140)
  renders `apps/landing-page/src/assets/example-css-layers.txt` and tells users
  to define the layer order in their `index.html`.
- Theme/reset CSS is tied to the `MaterialTheme` module graph:
  `packages/material/src/styling/material-theme/MaterialTheme.tsx` imports
  `../index.css`, `../material.css`, `../reset.css` (lines 13–15);
  `material-theme-baseline.tsx` imports `./material-theme-baseline.css`.
- Plain styling sheets: `styling/index.css` (reset aggregate, starts with
  `@layer material.reset`), `styling/material.css` (starts with an `@import`
  chain pulling in `material-motion-easings.css`, `material-motion-springs.css`,
  `material-colors-static-palette.css`, `material-transitions.css`),
  `styling/reset.css`. None of them contain `@charset`.
- Component/layout stylesheets: every shipped component/layout `.tsx` imports its
  stylesheet via `import styles from './X.module.css'`; parent module css files
  start with `@import` chains to nested variant stylesheets (e.g.
  `MaterialButton.module.css` lines 1–15, `MaterialIconButton.module.css`
  lines 1–3). Nested variant css is loaded only through those `@import`s.
  `*.stories.module.css` files are used only by stories/tests and are excluded
  from the build.
- Build: `packages/material/tsdown.config.ts` builds one dist tree with two
  variants — DOM (`css: { inject: true, splitting: true }`) and JSX (css
  externalized; `copy: { from: ['src/**/*.module.css', 'src/styling/index.css',
  '!src/**/*.stories.module.css'], flatten: false }`). The comment above `copy`
  (lines 67–76) states only module stylesheets and the plain `index.css`
  aggregate are copied; plain stylesheets are emitted in compiled form by the
  DOM build.
- Layer semantics verified in Chromium (recorded in the goal): order = first
  appearance; a late full-list statement appends only new names, never reorders;
  `document.adoptedStyleSheets` sorts after regular stylesheets and joins an
  existing `material.theme` layer.

## Task breakdown

The goal and file list are copied verbatim into the worker brief.

- [x] Step 1: Create the statement-only stylesheet
      `packages/material/src/styling/material-layers.css` whose entire content is
      the exact line `@layer material.reset, material.theme, material.transitions, material.components;` (`packages/material/src/styling/material-layers.css`)
- [x] Step 2: Add `@import './material-layers.css';` as the first line of the
      four plain top-level styling sheets: `packages/material/src/styling/index.css`,
      `packages/material/src/styling/material.css` (ahead of its existing `@import`
      chain), `packages/material/src/styling/reset.css`, and
      `packages/material/src/styling/material-theme/material-theme-baseline.css`
      (`packages/material/src/styling/index.css`, `packages/material/src/styling/material.css`, `packages/material/src/styling/reset.css`, `packages/material/src/styling/material-theme/material-theme-baseline.css`); depends on Step 1
- [x] Step 3: Add the layers `@import` as the first line of every top-level
      component/layout module stylesheet — the source set derived by scanning
      shipped `src/**/*.tsx` for `import styles from '…module.css'` (excluding
      `*.stories.*` and `*.test.*`), covering all of
      `packages/material/src/components/**/Material*.module.css`,
      `packages/material/src/layouts/**/*.module.css`, and
      `packages/material/src/styling/color-roles/ColorRoles.module.css`; the relative
      specifier resolves up to `styling/material-layers.css` (e.g.
      `@import '../../styling/material-layers.css';` from a component module css) —
      do this as a scripted bulk edit and review the diff
      (`packages/material/src/components/**/*.module.css`, `packages/material/src/layouts/**/*.module.css`, `packages/material/src/styling/color-roles/ColorRoles.module.css`); depends on Step 1
- [x] Step 4: Extend the JSX-variant `copy` list in
      `packages/material/tsdown.config.ts` with `src/styling/material-layers.css`
      (raw copied module css must be able to resolve its `@import` inside dist) and
      update the comment above `copy` to explain the exception
      (`packages/material/tsdown.config.ts`); depends on Step 1
- [x] Step 5: Build the package (`pnpm --filter @solidmaterial/material build`)
      and inspect the emitted dist layout for both variants (compiled css artifacts
      from the DOM build, raw copies from the JSX build) to confirm the layer
      statement survives the pipeline in both
      (`packages/material/dist/**` — inspection only); depends on Steps 2–4
- [x] Step 6: Remove the now-redundant document-shell layer statement from
      `apps/landing-page/src/Document.tsx`, `apps/calculator/src/Document.tsx`, and
      `apps/hero/index.html` (`apps/landing-page/src/Document.tsx`, `apps/calculator/src/Document.tsx`, `apps/hero/index.html`); depends on Steps 2–3
- [x] Step 7: Remove the get-started "define the layers in your index.html"
      consumer step — delete the code block and its list item, delete
      `apps/landing-page/src/assets/example-css-layers.txt` and its import, and
      adjust the surrounding copy so the setup list starts at `MaterialTheme`
      (`apps/landing-page/src/routes/get-started.tsx`, `apps/landing-page/src/assets/example-css-layers.txt`); depends on Step 6
- [x] Step 8: Document the layer ownership with a short note in the material
      README styling/quick-start section (one sentence: the package pins the
      `material.*` layer order itself; consumers must not redeclare it)
      (`packages/material/README.md`); depends on Step 1
- [x] Step 9: Verify the assembled whole: `pnpm --filter @solidmaterial/material build`,
      landing-page dev/`site:build`/preview,
      VRT baselines on Chromium (matching CI), scoped lint and `pnpm format`
      (`packages/material`, `apps/landing-page`, `apps/calculator`, `apps/hero`); depends on Steps 5, 7, 8

## Acceptance criteria

- `packages/material/src/styling/material-layers.css` contains exactly the
  statement line and nothing else (Step 1).
- Every top-level css source — the four plain styling sheets plus every module
  stylesheet imported directly by shipped TS — starts with the material-layers
  `@import`; nested variant stylesheets and `*.stories.module.css` do not carry
  it (Steps 2–3).
- `packages/material/tsdown.config.ts` JSX copy list includes
  `src/styling/material-layers.css`, so raw copied module css resolves the
  import inside dist (Step 4).
- The three app files no longer contain the `@layer material.reset, …`
  statement; the whole repo still renders correctly (`pnpm dev`,
  `pnpm site:build`, `pnpm preview` of landing-page), with component styles
  beating `material.reset` element rules — e.g. button-as-`<a>` labels do not
  take the link color (Steps 6–7, 9).
- The get-started page no longer instructs consumers to declare layer order
  (Step 7).
- VRT on Chromium is green (or baselines intentionally unchanged); lint and
  `pnpm format` pass (Step 9).

## Risks and open questions

- **oxfmt may reformat css imports:** if oxfmt sorts `@import`s inside css, it
  could move the layers import away from line 1. Resolve during Steps 2–3 by
  running `pnpm format` and re-checking placement; if oxfmt reorders, disable
  sorting for these files or adjust the oxfmt config — do not leave formatted
  output that violates the first-line rule.
- **Vite css-module handling of a bare `@layer` statement import:** inlining a
  statement-only file into a css module must preserve the statement through
  both the raw JSX path and the DOM pipeline. Verified conceptually in the
  goal's semantics, but confirm on the first build (Step 5) that the statement
  survives in both variants' output.
