# Landing page: drop `theme-color` and `color-scheme` metas

## Summary

Remove the `theme-color` and `color-scheme` metas from the landing page's start-mode document shell.
`theme-color` is no longer read by `MaterialTheme` and already has a constant fallback; the
`color-scheme` default moves into the material reset layer as a `light dark` fallback, with
`data-theme`-keyed overrides for forced light/dark modes. This keeps the document shell smaller
and removes the landing page's dependency on a `meta[name="theme-color"]` DOM lookup. The
`get-started` page stops documenting the stale `theme-color` fallback, which `MaterialTheme` no
longer reads, and its now-unused example asset is deleted.

This is a follow-up to `docs/plans/9-landing-page-start-mode.md` and does not change the start-mode
build wiring.

## Current state

- `apps/landing-page/src/Document.tsx` renders six metas: charset, viewport, description,
  `theme-color` (`#6750a4`), `referrer` (`same-origin`), and `color-scheme` (`light dark`).
- `apps/landing-page/src/pages/home/sections/color-schemes/SectionColorSchemes.tsx` reads
  `document.querySelector('meta[name="theme-color"]')` at setup time and falls back to
  `DEFAULT_MATERIAL_THEME_COLOR` for the color button.
- `packages/material/src/styling/material-theme/MaterialTheme.tsx` exports
  `DEFAULT_MATERIAL_THEME_COLOR = '#6750a4'`, no longer reads the theme-color meta, and writes
  `document.documentElement.dataset['theme'] = 'light' | 'dark'` in a client effect.
- `packages/material/src/styling/index.css` has an `@layer material.reset` block with no
  `color-scheme` rules.
- `apps/landing-page/src/routes/get-started.tsx` still documents `theme-color` as a fallback for
  `MaterialTheme` and imports `apps/landing-page/src/assets/example-meta-theme-color.txt`; both are
  stale because `MaterialTheme` now uses `props.color` or `DEFAULT_MATERIAL_THEME_COLOR` only.
- `packages/material/src/styling/index.css` ships in the published package, so this change needs a
  material release intent.

## Task breakdown

- [x] Step 1: Remove the `theme-color` and `color-scheme` metas from the landing page document shell, keeping `lang`, charset, viewport, description, `referrer`, the inline `@layer` bootstrap, and `<HydrationScript />` (`apps/landing-page/src/Document.tsx`)
- [x] Step 2: Add a `:root { color-scheme: light dark; }` fallback plus `:root[data-theme='light'] { color-scheme: light; }` and `:root[data-theme='dark'] { color-scheme: dark; }` inside `@layer material.reset` (`packages/material/src/styling/index.css`)
- [x] Step 3: Remove the `meta[name="theme-color"]` lookup from `SectionColorSchemes` and use `DEFAULT_MATERIAL_THEME_COLOR` directly for the color button (`apps/landing-page/src/pages/home/sections/color-schemes/SectionColorSchemes.tsx`); depends on Step 1
- [x] Step 4: Remove the stale `theme-color` fallback docs from the get-started route and delete its now-unused example asset (`apps/landing-page/src/routes/get-started.tsx`, `apps/landing-page/src/assets/example-meta-theme-color.txt`)
- [x] Step 5: Record patch release intents for `@solidmaterial/material` and `@solidmaterial/landing-page` via the changeset flow (`.changeset/*.md`); depends on Steps 1-4
- [x] Step 6: Run the landing-page build, lint, browser tests, and repo format check, and verify the emitted shell and computed `color-scheme` behavior (`apps/landing-page/src/Document.tsx`, `apps/landing-page/src/pages/home/sections/color-schemes/SectionColorSchemes.tsx`, `apps/landing-page/src/routes/get-started.tsx`, `packages/material/src/styling/index.css`); depends on Steps 1-5

## Acceptance criteria

- After Step 1: `apps/landing-page/src/Document.tsx` renders exactly the charset, viewport,
  description, and `referrer` metas; it contains no `theme-color` or `color-scheme` meta, and keeps
  the inline `@layer` bootstrap and `<HydrationScript />`.
- After Step 2: `packages/material/src/styling/index.css` contains
  `:root { color-scheme: light dark; }`, `:root[data-theme='light'] { color-scheme: light; }`, and
  `:root[data-theme='dark'] { color-scheme: dark; }` inside `@layer material.reset`.
- After Step 3: `SectionColorSchemes` contains no `querySelector('meta[name="theme-color"]')` and
  uses `DEFAULT_MATERIAL_THEME_COLOR` for the initial color button value.
- After Step 4: `apps/landing-page/src/routes/get-started.tsx` has no `theme-color` meta snippet or
  meta-fallback explanation, no `example-meta-theme-color.txt` import, and states that the theme
  color is the `color` prop with `DEFAULT_MATERIAL_THEME_COLOR` as its default;
  `apps/landing-page/src/assets/example-meta-theme-color.txt` is deleted.
- After Step 5: patch intents exist for `@solidmaterial/material` and
  `@solidmaterial/landing-page`; no version, ledger, or changelog files are hand-edited.
- After Step 6, the assembled change:
  - a clean landing-page build emits `apps/landing-page/dist/client/index.html` with no
    `theme-color` or `color-scheme` meta tags
  - the inline `@layer` bootstrap still precedes the stylesheet links in the emitted shell
  - in a browser, removing `data-theme` yields computed `color-scheme` `light dark`, while setting
    `data-theme` to `light` and `dark` yields `light` and `dark` respectively
  - `pnpm --filter @solidmaterial/landing-page build`,
    `pnpm --filter @solidmaterial/landing-page lint`,
    `pnpm --filter @solidmaterial/landing-page test`, and `pnpm format:check` pass
  - the relevant `@solidmaterial/material` theme tests pass.

## Risks and open questions

- **Color-scheme before hydration:** `MaterialTheme` writes `data-theme` in a client effect, so the
  keyed rules do not match before hydration. The `:root { color-scheme: light dark; }` fallback
  preserves the old static meta's behavior: the UA picks light or dark from the system preference
  until `data-theme` arrives. Forced modes can still briefly follow the system preference during
  that window; the keyed rules correct them once the effect runs.
- **Browser chrome color:** dropping `theme-color` removes the browser's `#6750a4` UI tint.
  `MaterialTheme` stopped reading the meta in `f8454f9f`, so no app behavior depends on it.
- **CSS layer order:** the `color-scheme` rules must stay inside `@layer material.reset`, and the
  inline `@layer` bootstrap in `Document.tsx` must continue to precede the stylesheet links in the
  built shell.
- **Consumer documentation:** the `get-started` route now describes the theme color as the `color`
  prop defaulting to `DEFAULT_MATERIAL_THEME_COLOR`, and its example theme-color asset is deleted
  rather than left orphaned.
