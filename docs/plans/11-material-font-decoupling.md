# Material font decoupling

## Summary

Remove the `@fontsource-variable/roboto-flex` dependency and its `@font-face` import from
`@solidmaterial/material` so the library ships neither font files nor font CSS. Typography rests on the existing design tokens (`Roboto Flex Variable, system-ui` stacks), so consumers
get clean system rendering and load the typeface they want. The landing page, calculator, and
hero apps add the font as their own dependency so their rendered output is unchanged, and the
Get Started docs document the new "material ships tokens, not fonts" contract.

## Current state

- `packages/material/package.json` — `dependencies` includes
  `@fontsource-variable/roboto-flex: ^5.2.8`, making every consumer bundle Roboto Flex woff2
  files transitively.
- `packages/material/src/styling/material-theme/MaterialTheme.tsx` line 13 —
  `import '@fontsource-variable/roboto-flex/wght.css';` under an `// Import fonts` comment is
  the only font CSS import in the library.
- `packages/material/src/styling/index.css` — `--md-ref-typeface-brand` and
  `--md-ref-typeface-plain` are both `Roboto Flex Variable, system-ui`, and `body` uses
  `var(--md-ref-typeface-plain)`; these tokens carry all rendering after the change and are
  NOT touched.
- `apps/landing-page/src/App.tsx` lines 1–2 — imports `@fontsource/google-sans-flex/…` only;
  it currently renders Roboto Flex solely through material's transitive dependency.
  `apps/landing-page/package.json` has no roboto-flex dependency.
- `apps/calculator/src/sw.ts` line 3 — the service worker precaches
  `../../../packages/material/node_modules/@fontsource-variable/roboto-flex/files/roboto-flex-latin-wght-normal.woff2`,
  a direct path into material's node_modules that breaks the moment the dependency is removed.
- `apps/hero/src/index.tsx` — imports `@fontsource/google-sans-flex/latin-400.css`/`500.css`
  and rebinds only `--md-ref-typeface-brand` (in `apps/hero/src/index.css`) to Google Sans
  Flex; its plain typeface still comes transitively from material, so the README screenshot
  app would lose Roboto Flex rendering.
- `apps/landing-page/src/routes/get-started.tsx` — the Fonts section (H3 at line 96) documents
  only the optional Google Sans Flex setup; it does not yet state that material ships no fonts.
- Precedent: `@material/web` paints bare family names via
  `@material/web/typography/md-typescale-styles.js` (already imported in `MaterialTheme.tsx`)
  and ships no fonts.

## Task breakdown

- [x] Step 1: Remove the `@fontsource-variable/roboto-flex` dependency from
      `packages/material/package.json`, delete the font import (with its `// Import fonts`
      comment) from `packages/material/src/styling/material-theme/MaterialTheme.tsx`, then
      re-add the package as a devDependency and import `wght.css` in the two dev surfaces
      that render `MaterialTheme` — `vitest.setup.ts` (both test projects) and
      `.storybook/preview.tsx` — so tests, VRT baselines, and stories keep rendering Roboto
      Flex while nothing ships; run `pnpm install` to update `pnpm-lock.yaml`
      (`packages/material/package.json`,
      `packages/material/src/styling/material-theme/MaterialTheme.tsx`,
      `packages/material/vitest.setup.ts`, `packages/material/.storybook/preview.tsx`)
- [x] Step 2: Add `@fontsource-variable/roboto-flex` to `apps/landing-page/package.json`
      dependencies and import `@fontsource-variable/roboto-flex/wght.css` at the top of
      `apps/landing-page/src/App.tsx` so the landing page keeps rendering Roboto Flex
      (`apps/landing-page/package.json`, `apps/landing-page/src/App.tsx`); depends on Step 1
- [x] Step 3: Add `@fontsource-variable/roboto-flex` to `apps/calculator/package.json`
      dependencies and repoint the precache import in `apps/calculator/src/sw.ts` at the
      calculator's own dependency instead of material's node_modules
      (`apps/calculator/package.json`, `apps/calculator/src/sw.ts`); depends on Step 1
- [x] Step 4: Add `@fontsource-variable/roboto-flex` to `apps/hero/package.json` dependencies
      and import `@fontsource-variable/roboto-flex/wght.css` in `apps/hero/src/index.tsx` so
      the README screenshot keeps its current plain typeface
      (`apps/hero/package.json`, `apps/hero/src/index.tsx`); depends on Step 1
- [x] Step 5: Extend the Fonts section in `apps/landing-page/src/routes/get-started.tsx` to
      state that material ships design tokens, not fonts, add the
      `pnpm add @fontsource-variable/roboto-flex` / `yarn` / `npm` install prompts and an
      `import '@fontsource-variable/roboto-flex/wght.css';` snippet before the existing
      optional Google Sans Flex guidance (`apps/landing-page/src/routes/get-started.tsx`);
      depends on Step 2 (same package, lockfile install)
- [x] Step 6: Verify the assembled whole: build material (`pnpm --filter
      @solidmaterial/material build`) and confirm no font assets land in `dist/`, run
      material's browser tests and confirm they pass with **no VRT baseline changes** (the
      dev-only font import in Step 1 keeps test rendering identical — consult the
      `run-tests` skill, Chromium on Linux), run landing-page and calculator builds/tests,
      and finish with `pnpm format` (`packages/material/dist/`, repo-wide checks); depends
      on Steps 2, 3, 4, 5

## Acceptance criteria

- Step 1: `MaterialTheme.tsx` no longer references fontsource; after
  `pnpm --filter @solidmaterial/material build`, `dist/` contains no `.woff2`/font CSS and the
  build succeeds; `vitest.setup.ts` and `.storybook/preview.tsx` import the font CSS from the
  devDependency.
- Step 2: `apps/landing-page/package.json` declares `@fontsource-variable/roboto-flex`;
  the built landing page includes Roboto Flex font CSS independent of material.
- Step 3: `apps/calculator/src/sw.ts` imports the Roboto Flex woff2 only from the
  calculator's own node_modules; `pnpm --filter @solidmaterial/calculator build` succeeds.
- Step 4: `apps/hero/src/index.tsx` imports the Roboto Flex CSS from hero's own dependency;
  the hero build succeeds.
- Step 5: the Fonts section of Get Started documents the tokens-not-fonts contract and both
  the Roboto Flex default import and the existing Google Sans Flex option.
- Step 6: `pnpm format:check` passes; material and landing-page browser tests pass with no
  VRT baseline diffs.

## Risks and open questions

- VRT baselines are preserved (dev-only font import in Step 1), so no regeneration is
  expected; a baseline diff after this change signals an unrelated breakage and should be
  reviewed before regenerating.
