# Material: font decoupling

## Problem

`@solidmaterial/material` hard-depends on `@fontsource-variable/roboto-flex` and imports its `@font-face` CSS from `MaterialTheme`, so every consumer bundles Roboto Flex woff2 files even if they rebind the typography tokens or use a different typeface. Published component libraries conventionally ship no fonts (`@material/web` document a font link; others offers an optional companion package) — the typeface is a consumer concern. Coupling the library to one also makes changing the default typeface later a breaking change, and ties library CSS to bundler-specific font-asset resolution. The landing page leans on this: it renders Roboto Flex only transitively, through material's dependency.

## Goal

`material` ships neither font files nor font CSS — the `roboto-flex` dependency and its import are gone, and typography is carried entirely by the design tokens (`Roboto Flex Variable, system-ui` fallbacks unchanged), so consumers without a font stack get clean system rendering and load the typeface they want. The landing-page docs (Get Started → Fonts) explain that material does not ship fonts and how to load Roboto Flex. The landing page itself keeps rendering Roboto Flex by importing it as its own dependency.

## Non-goals

- **Font shipping alternatives:** no `@solidmaterial/fonts` companion package and no font bundling of any kind in this goal.
- **Token changes:** no edits to the `--md-ref-typeface-*` family values or fallbacks.
- **Google Sans Flex:** stays app-level; not redistributable via fontsource and not part of material.
- **Font loading strategy in apps:** no preload hints or delivery changes (the earlier font-preload goal stays shelved).

## Ideas & constraints

- **Dependency removal:** material MUST NOT declare or import any `@fontsource/*` / `@fontsource-variable/*` package; no font files end up in its build.
- **Consumer transition:** removing the bundled font changes rendered typography for consumers who relied on it, so the goal MUST record a changeset intent at a bump level reflecting that (breaking-ish semantic change).
- **Landing page look:** it MUST render Roboto Flex after the change by importing `@fontsource-variable/roboto-flex/wght.css` explicitly, so its visual output is unchanged.
- **Docs:** the Get Started Fonts section SHOULD document the new contract — material ships tokens, not fonts; import `@fontsource-variable/roboto-flex/wght.css` for the default typeface, plus the existing optional Google Sans Flex guidance.
- **Verification:** material build, storybook rendering, and the landing page (build + browser tests) keep working; VRT baselines that captured Roboto Flex rendering in storybook MAY need regeneration via `pnpm test:update`.

## Alternatives considered

- **Optional companion package (`@solidmaterial/fonts`):** rejected — more surface than needed; consumers can add fontsource directly and docs cover it.
- **Google Fonts CDN link in docs:** rejected — self-hosting via fontsource keeps the repo third-party-free and matches the existing Get Started pattern.
- **System-font-only tokens (drop the typeface names):** rejected — keeping `Roboto Flex Variable` in the token stack means consumers who load it get it without extra config.

## References

- `packages/material/src/styling/material-theme/MaterialTheme.tsx` — the font import being removed (line 13).
- `packages/material/package.json` — the `@fontsource-variable/roboto-flex` dependency.
- `packages/material/src/styling/index.css` — typography tokens with `system-ui` fallbacks that carry rendering after the change.
- `apps/landing-page/src/routes/get-started.tsx` — Fonts section to extend with the new contract.
- `node_modules/@material/web/typography/md-typescale-styles.js` — precedent: `@material/web` paints bare family names and ships no fonts.
