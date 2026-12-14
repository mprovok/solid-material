# Material: icon removal

## Problem

`MaterialIcon`'s only job is wrapping `<md-icon>` from `@material/web` around a slotted
svg. `<md-icon>` exists for the Material Symbols variable **font** (ligatures, codepoints,
weight/fill/grade axes); this repo is SVG-only via `@solidmaterial/icons`, so that
machinery is dead weight. What the wrapper adds — `--md-icon-size` box sizing plus
small/medium/large classes, `fill: currentColor`, and the `slot` attribute — is already
provided: the icon SVGs ship `width="24" height="24"` attributes, and the upstream
`md-*` components size and color any element slotted into their icon slots themselves.

`MaterialIcon` is public API and embedded in most icon-bearing components as a hidden
implementation detail, so removing it is a deliberate, breaking cleanup rather than a
rename.

## Goal

`material` no longer ships `MaterialIcon` or any `md-icon` usage: the component and its
CSS/stories, the `md-icon` JSX declaration, `md-icon`-targeting repo CSS, and
`@material/web/icon` imports are gone. Icon-bearing components instead receive icons as
**icon components** (`MaterialIconSvg = Component<ComponentProps<'svg'>>`, kept as a
type-only export from `components/icon`) and attach `slot` attributes themselves.
Consumers render icon components directly: sizes beyond 24px via `width`/`height` svg
attributes, `fill="currentColor"` in standalone (non-slotted) positions — slotted icons
inherit size and color from the upstream `md-*` styles — and decorative/label semantics
via the svg's own ARIA attributes.

## Non-goals

- **md-icon elsewhere:** other `@material/web` components stay untouched; only
  `@material/web/icon` is removed.
- **Icon asset changes:** `@solidmaterial/icons`, `vite-plugin-solid-svg`, and the SVGs
  are unchanged; no `fill="currentColor"` baked into files or plugin output.
- **Web-font icons:** no Material Symbols ligature/codepoint path is kept or documented;
  the project is SVG-only.
- **ARIA auto-wiring:** no replacement for `MaterialIcon`'s automatic
  `aria-hidden`/`aria-label` mapping; slotted contexts are already labeled by their
  components.

## Ideas & constraints

- **Full removal:** every `MaterialIcon`/`md-icon` artifact in the repo — component,
  module CSS, stories, JSX declaration, `@material/web/icon` imports, app usages —
  MUST be gone.
- **Icon props as components:** icon-bearing material components MUST accept icons as
  component values and attach `slot` themselves via the `dynamic()` factory
  (`const Icon = dynamic(() => props.icon)` → `<Icon slot="…" />`), never capturing
  `props.icon` into a local; the `<Dynamic>` JSX wrapper is deprecated
  (`solid-js` CHEATSHEET).
- **CSS equivalence:** rules that sized/colored/animated `md-icon` MUST keep equivalent
  behavior re-targeted at the slotted svg; the `--md-icon-size` `@property` registration
  and its transitions survive.
- **Text-field sizing:** `MaterialTextField`'s leading/trailing icon slots MUST get
  repo-side sizing rules — upstream field styles impose none.
- **Apps:** hero, landing-page, and calculator follow the same contract — no
  `MaterialIcon`, no slot attributes on consumer icons, sizes as svg attributes,
  `fill="currentColor"` only where upstream styles don't provide it.
- **Surface cleanup:** the landing-page component docs and the `write-tests` skill's
  `getByElement('md-icon')` guidance SHOULD move to the replacement selector (`svg`).
- **Verification:** Chromium interaction tests plus storybook/app builds; VRT baselines
  MUST NOT be regenerated — nothing should change visually, so a VRT diff signals a real
  regression to fix in the change itself.

## Alternatives considered

- **Native-element wrapper (styled `<span>`, no web component):** rejected — keeps a
  public-API component for three plain attributes/props.
- **Keep `md-icon` internally, drop only the public component:** rejected — the internal
  indirection is exactly what's being deleted.
- **Slot attributes on consumer icons (`<StarIcon slot="icon" />`):** rejected — pushes
  `md-*` slot names into consumers; material's components own the slot contract.
- **Bake `fill`/sizing into the SVGs or plugin output:** rejected — changes the icons
  package contract; `fill`/size are per-use concerns.

## References

- `packages/material/src/components/icon/` — `MaterialIcon.tsx`, module CSS, stories,
  `index.ts` re-exports.
- `packages/material/src/components/jsx-intrinsic-elements.d.ts` — the `md-icon` JSX
  declaration to remove.
- Upstream icon-slot styles in `@material/web` (button/tab/dialog/fab/menu-item
  `internal/*-styles.css`) — evidence upstream sizes/fills slotted icons; the text field
  is the exception.
- `node_modules/solid-js/CHEATSHEET.md` — props-as-values and `dynamic()` guidance the
  icon-prop API follows.
- `apps/calculator/src/calculator/components/MainButtonsPortrait.tsx` /
  `MainButtonsLandscape.tsx` — `size` prop → width/height attributes.
- `apps/landing-page/src/components/empty-state/EmptyState.tsx` (+ module CSS) —
  standalone icon: `size="large"`, `& > md-icon` CSS hook.
