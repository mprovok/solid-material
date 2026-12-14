# Material: icon removal

## Summary

`MaterialIcon` is a thin wrapper around `@material/web`'s `<md-icon>` whose only real
value — `--md-icon-size` box sizing, `fill: currentColor`, slot attributes, automatic
`aria-hidden` — is either provided by the icon SVGs themselves (`width="24" height="24"`
attributes, verified e.g. `packages/icons/icons/400/outlined/stars.svg`), by the upstream
`md-*` host components for their icon slots, or by repo CSS. This plan removes
`MaterialIcon`, `md-icon`, and `@material/web/icon` from the repo entirely, and changes
icon-bearing material components to accept icons as **component values**
(`MaterialIconSvg`) rendered via `dynamic()`, attaching `slot` attributes themselves.
Breaking public-API cleanup of `@solidmaterial/material`.

## Current state

- `packages/material/src/components/icon/MaterialIcon.tsx` — the `FlowComponent` wrapping
  `<md-icon>` (sole `@material/web/icon/icon.js` import in the repo); also defines
  `MaterialIconSvg = Component<ComponentProps<'svg'>>`, `MaterialIconSize`, and the
  automatic `aria-hidden`/`aria-label` mapping. `MaterialIcon.module.css` holds the
  `.size-*` → `--md-icon-size` classes (small 20 / medium 24 / large 40 /
  extra-large 48). `Materialicon.stories.tsx` and `index.ts` re-export all of it.
- `MaterialIcon` is embedded as a hidden detail in: `button/MaterialButton.tsx` (icon
  via flow children, no slot), `chip/MaterialChip.tsx` (`slot="icon"` /
  `slot="selected-icon"`, `icon?: JSX.Element` props), `dialog/MaterialDialog.tsx`
  (`slot="icon"`), `search/MaterialSearchBar.tsx` (standalone default search icon),
  `menu/MaterialSubMenu.tsx` (internal `ArrowRightIcon`, `slot="end"`),
  `tab/MaterialTab.tsx` (`slot="icon"`, `icon?: JSX.Element`),
  `text-field/MaterialTextField.tsx` (`slot="leading-icon"|"trailing-icon"`),
  `navigation-item/MaterialNavigationItem.tsx` (already component-typed
  `icon`/`activeIcon: MaterialIconSvg`, but wraps them in `<MaterialIcon size="medium">`).
- Icon props typed as `JSX.Element` (to become `MaterialIconSvg`):
  `MaterialButtonProps.icon`, `MaterialIconButtonProps.icon`, `MaterialFabProps.icon`,
  `MaterialFabMenuProps.icon` + `MaterialFabMenuItem.icon`, `MaterialChipProps.icon` /
  `.selectedIcon` (plus internal `BaseChipProps`/`MaterialFilterChipProps`),
  `MaterialTabProps.icon` + the tab data type in `MaterialTabs.tsx` (line 17),
  `MaterialDialogProps.icon`, `MaterialTextFieldProps.icon`,
  `MaterialSplitButtonProps.icon`.
- Internal element-passing call sites (`icon={<XIcon />}` → `icon={XIcon}`):
  `MaterialNavigationRailFabButton.tsx` (`icon={<Icon />}` into `MaterialFab`),
  `MaterialFabMenu.tsx` (`isOpen() ? <CloseIcon /> : props.icon`, item buttons),
  `MaterialCarousel.tsx`, `MaterialSplitButton.tsx` (chevron into `MaterialIconButton`),
  `MaterialSideSheet.tsx`, `MaterialDialog.tsx` (close button),
  `MaterialSearchBar.tsx` (back/clear buttons), `MaterialSnackbar.tsx`,
  `MaterialPasswordField.tsx` (`isVisible() ? <VisibilityOffIcon /> : <VisibilityIcon />`).
- Repo CSS targeting `md-icon` (must re-target `svg` with equivalent behavior):
  `MaterialButton.module.css` — `@property --md-icon-size` (lines 26–30, keep),
  `.button` sets `--md-icon-size: var(--md-comp-button-icon-size)` and transitions it
  (lines 35, 40, keep), `& > md-icon { color; opacity }` (line 141, re-target + add
  `fill: currentColor` and `width/height: var(--md-icon-size)` so the svg keeps being
  sized/animated by the registered property); `MaterialSplitButton.module.css`
  (lines 157–194: arrow `translate`/`rotate` transitions and per-size offsets);
  `MaterialFab.module.css` (`&:has(md-icon)`, line 146);
  `MaterialListItem.module.css` (lines 356–384: `[slot='start']`/`[slot='end']` set
  `--md-icon-size` and color `md-icon` — the svg needs explicit sizing + `fill:
  currentColor` re-targeted at `[slot] svg`);
  `MaterialButtonGroupVariantStandard.module.css` (line 41: transition list already
  includes `--md-icon-size` — unchanged, survives).
  `MaterialIcon.module.css`'s `.size-*` classes are deleted with the component; consumers
  switch to svg `width`/`height` attributes.
- `packages/material/src/components/jsx-intrinsic-elements.d.ts` line 48: `'md-icon':
  MdIcon;` JSX declaration (plus its `MdIcon` type import) to remove.
- Text field: no `MaterialTextField.module.css` exists; upstream field styles impose
  no icon sizing, so repo-side sizing rules must be created for the leading/trailing
  slots (24px, matching the old `md-icon` default).
- Standalone (non-slotted) icon consumers relying on `md-icon`'s internal
  `fill: currentColor`: `MaterialSearchBar`'s default search icon,
  `MaterialBadge.stories.tsx` `SmallDot`, calculator backspace icon (rendered as a
  `MaterialButton` _child_, inside the `.label` div), landing-page `EmptyState`
  (`size="large"` → 40px, `& > md-icon` CSS hook in `EmptyState.module.css`), `Info`
  and `ExternalLink` (`size="small"` → 20px), `MaterialNavigationItem`'s
  active/inactive icons.
- Material stories/tests using `<MaterialIcon>` JSX or `icon={<X />}` elements:
  button, icon-button (`.stories/.test/.vrt`), fab, fab-menu (+`MaterialFabWebMenu`),
  chip (`MaterialChip.vrt`, `MaterialChipSet.{stories,test,vrt}`,
  `MaterialFilterChip/AssistChip/InputChip/SuggestionChip.stories`), tab
  (`MaterialTabs.{stories,test,vrt}`), dialog (`.{stories,test,vrt}`), text-field
  (`.{stories,test,vrt}` + `MaterialPasswordField.stories`; tests assert
  `getByElement('md-icon')`), split-button (`.{stories,test,vrt}`,
  `MaterialSplitButtonMenu.stories`; tests use `getByElement('md-icon')`), search
  (`MaterialSearch.{stories,test}`, `MaterialSearchBar.vrt`), list
  (`MaterialList.stories`, `MaterialListItem.stories`, `MaterialList.vrt`),
  badge (`MaterialBadge.stories`), toolbar (`.{stories,vrt}`), app-bar
  (`.{stories,test,vrt}`), progress (`MaterialProgress.vrt`), tooltip
  (`MaterialTooltip.stories`), navigation-layout (`.{stories,vrt}`), list-detail-layout
  (`.{stories,test,vrt}` — list-item start icons), navigation-rail
  (`MaterialNavigationRailFabButton.test` already passes `icon={EditIcon}`).
- Apps: calculator (`routes/settings.tsx` list-item start icon, `routes/index.tsx`,
  `MainButtonsPortrait.tsx` / `MainButtonsLandscape.tsx` backspace child icon +
  `ICON_SIZE` in `Calculator.types.ts`, `buttons/ExpandButton.tsx`), hero
  (`components/examples/ExampleList.tsx`, `ExampleSearchBar.tsx`, `routes/index.tsx`),
  landing-page (`pages/home/sections/hero/components/examples/ExampleList.tsx` +
  `ExampleSearchBar.tsx`, `components/empty-state/EmptyState.tsx` + `.module.css`,
  `components/info/Info.tsx`, `components/external-link/ExternalLink.tsx`,
  `components/list/List.tsx`, `pages/home/components/ColorButton.tsx`,
  `SettingsToolbar.tsx`, `routes/index.tsx`, `examples/calculator/Calculator.tsx`,
  `examples/todo-list/TodoList.tsx`, `copy-to-clipboard-button/CopyToClipboardButton.tsx`,
  `pages/components/ComponentList.tsx` — 'MaterialIcon' entry lines 98–103 links to a
  storybook docs page that will be deleted).
- Type-only importers of `MaterialIconSvg` via `'../icon/MaterialIcon'` deep paths:
  `MaterialNavigationItem.tsx`, `MaterialNavigationRailFabButton.tsx`,
  `MaterialNavigationLayout.vrt.test.tsx` (apps import via
  `'@solidmaterial/material/components/icon'`, which survives as the type-only index).
- `.agents/skills/write-tests/SKILL.md` lines 17 and 325 recommend
  `getByElement('md-icon')` for wrapped-component internals.
- Icon SVGs ship `width="24" height="24"` and **no** `fill` attribute (default black);
  `vite-plugin-solid-svg` output is unchanged (non-goal).

## Task breakdown

- [x] Step 1: Add a type-only home for `MaterialIconSvg` — create
      `components/icon/MaterialIcon.types.ts` with `export type MaterialIconSvg =
  Component<ComponentProps<'svg'>>`, have `MaterialIcon.tsx` import and re-export it
      (behavior unchanged), export it from `index.ts` via the new module, and repoint the
      deep type-only imports in `MaterialNavigationItem.tsx`,
      `MaterialNavigationRailFabButton.tsx`, and
      `layouts/navigation-layout/MaterialNavigationLayout.vrt.test.tsx` to
      `../icon/MaterialIcon.types` (`packages/material/src/components/icon/MaterialIcon.types.ts`,
      `packages/material/src/components/icon/MaterialIcon.tsx`,
      `packages/material/src/components/icon/index.ts`,
      `packages/material/src/components/navigation-item/MaterialNavigationItem.tsx`,
      `packages/material/src/components/navigation-rail/MaterialNavigationRailFabButton.tsx`,
      `packages/material/src/layouts/navigation-layout/MaterialNavigationLayout.vrt.test.tsx`)
- [x] Step 2: Switch the button family to component icons — retype `icon` to
      `MaterialIconSvg` in `MaterialButton`/`MaterialIconButton`, render via
      `const Icon = dynamic(() => props.icon)` inside `<Show when={props.icon}>` (no slot
      for buttons), drop the `MaterialIcon` wrapper from `MaterialButton.tsx`, re-target
      `MaterialButton.module.css` line 141 from `& > md-icon` to `& > svg` adding
      `fill: currentColor` and `width/height: var(--md-icon-size)` (keep the `@property`
      registration and the `--md-icon-size` transition untouched), and flip every
      `icon={<X />}`/conditional call site into these components in material src
      (`MaterialCarousel.tsx`, `MaterialSplitButton.tsx`, `MaterialSideSheet.tsx`,
      `MaterialDialog.tsx`, `MaterialSearchBar.tsx`, `MaterialSnackbar.tsx`,
      `MaterialPasswordField.tsx`) plus their stories/tests
      (`MaterialButton.{stories,test,vrt}.tsx`, `MaterialIconButton.{stories,test,vrt}.tsx`,
      `MaterialToolbar.{stories,vrt}.tsx`, `MaterialAppBar.{stories,test,vrt}.tsx`,
      `MaterialProgress.vrt.test.tsx`, `MaterialTooltip.stories.tsx`,
      `MaterialSearch.stories.tsx`, `MaterialSearchBar.vrt.test.tsx`,
      `MaterialSearchBar.test.tsx`, plus the internal call sites
      `app-bar/MaterialAppBarBackButton.tsx` and
      `navigation-rail/MaterialNavigationRailMenuButton.tsx`); depends on Step 1
- [x] Step 3: Switch the FAB family to component icons — retype `icon` in
      `MaterialFab.tsx`, `MaterialFabMenu.tsx` (`MaterialFabMenuProps.icon` and
      `MaterialFabMenuItem.icon`), and any `MaterialFabWebMenu` icon pass-through, render
      via `dynamic()`, change `MaterialFabMenu.tsx`'s toggle to
      `icon={isOpen() ? CloseIcon : props.icon}` and `MaterialNavigationRailFabButton.tsx`
      to `icon={props.icon}`, re-target `&:has(md-icon)` → `&:has(svg)` in
      `MaterialFab.module.css`, and flip icon-element usages in
      `MaterialFab.{stories,test,vrt}.tsx`, `MaterialFabMenu.{stories,test,vrt}.tsx`,
      `MaterialFabWebMenu.{stories,test}.tsx`, `MaterialToolbar.{stories,vrt}.tsx` (fab
      configs), `MaterialNavigationLayout.{stories,vrt}.tsx`;
      depends on Step 2
- [x] Step 4: Switch chips to component icons — retype `icon`/`selectedIcon` to
      `MaterialIconSvg` across `MaterialChipProps`/`BaseChipProps`/`MaterialFilterChipProps`
      in `MaterialChip.tsx`, render via `dynamic()` with `<Icon slot="icon" />` /
      `<SelectedIcon slot="selected-icon" />` inside the existing `Show`/`Switch`, and flip
      icon-element usages in `MaterialChip.vrt.test.tsx` (simplify its
      `Icon !== undefined ? <Icon /> : undefined` render helper to pass components),
      `MaterialChip.test.tsx`, `MaterialChipSet.{stories,test,vrt}.tsx`,
      `MaterialChipSet.tsx` (if it forwards icon types),
      `MaterialFilterChip.stories.tsx`, `MaterialAssistChip.stories.tsx`,
      `MaterialInputChip.stories.tsx`, `MaterialSuggestionChip.stories.tsx`; depends on
      Step 1
- [x] Step 5: Switch tabs to component icons — retype `icon` to `MaterialIconSvg` in
      `MaterialTab.tsx` and the tab data type in `MaterialTabs.tsx`, render via `dynamic()`
      with `slot="icon"` in both primary/secondary tab bodies, and flip icon-element
      usages in `MaterialTabs.{stories,test,vrt}.tsx`; depends on Step 1
- [x] Step 6: Switch the dialog icon slot to a component icon — retype
      `MaterialDialogProps.icon` to `MaterialIconSvg`, render via `dynamic()` with
      `slot="icon"` (close button already flipped in Step 2), and flip icon-element
      usages in `MaterialDialog.{stories,test,vrt}.tsx`; depends on Step 2
- [x] Step 7: Switch the text field to a component icon with repo-side sizing —
      retype `MaterialTextFieldProps.icon` to `MaterialIconSvg`, render via `dynamic()`
      with `slot={props.iconPosition === 'end' ? 'trailing-icon' : 'leading-icon'}`, create
      `MaterialTextField.module.css` sizing the slotted svg in both slots (24px, matching
      the old `md-icon` default; `fill: currentColor` if upstream field styles don't color
      it — verify against upstream `field/internal/*-styles.css`) and import it from
      `MaterialTextField.tsx`, then flip icon-element usages and the
      `getByElement('md-icon')` assertion (→ `getByElement('svg')`, still asserting the
      `slot` attribute) in `MaterialTextField.{stories,test,vrt}.tsx` and
      `MaterialPasswordField.stories.tsx` / `MaterialPasswordField.test.tsx` (icon-element
      usages only); depends on Step 2
- [x] Step 8: Switch the split button to a component icon — retype
      `MaterialSplitButtonProps.icon` to `MaterialIconSvg` (arrow already a component value
      from Step 2), re-target every `md-icon` selector in
      `MaterialSplitButton.module.css` (lines 157–194) at the trailing `svg` keeping the
      `translate`/`rotate` transitions and per-size offsets, and flip icon-element usages
      and the `getByElement('md-icon')` assertions (→ `getByElement('svg')`) in
      `MaterialSplitButton.{stories,test,vrt}.tsx` and
      `MaterialSplitButtonMenu.stories.tsx`; depends on Step 2
- [x] Step 9: Render internal standalone icons directly — in `MaterialSearchBar.tsx`
      replace the default-search-icon `<MaterialIcon><SearchIcon /></MaterialIcon>` with
      `<SearchIcon fill="currentColor" />` (decorative, adjacent labelled input; add
      `aria-hidden="true"` if the a11y tree regresses), in `MaterialSubMenu.tsx` render
      `<ArrowRightIcon slot="end" />` directly (upstream `md-menu-item` colors its end
      slot), and in `MaterialBadge.stories.tsx` replace the `SmallDot` wrapper with
      `<FavoriteIcon fill="currentColor" />` (`packages/material/src/components/search/MaterialSearchBar.tsx`,
      `packages/material/src/components/menu/MaterialSubMenu.tsx`,
      `packages/material/src/components/badge/MaterialBadge.stories.tsx`); depends on
      Step 1
- [x] Step 10: Re-target list-item icon CSS and drop `MaterialIcon` from list
      consumers — in `MaterialListItem.module.css` keep the `--md-icon-size` declarations
      on `[slot='start']`/`[slot='end']` but re-target the `md-icon { color: … }` blocks at
      `svg` adding `width/height: var(--md-icon-size)` and `fill: currentColor`, then
      replace `start={<MaterialIcon><X /></MaterialIcon>}` with `start={<X />}` in
      `MaterialList.stories.tsx`, `MaterialListItem.stories.tsx`,
      `MaterialList.vrt.test.tsx`,
      `layouts/canonical-layouts/list-detail-layout/MaterialListDetailLayout.{stories,test,vrt}.tsx`,
      and the search-result list items in `MaterialSearch.stories.tsx` /
      `MaterialSearch.test.tsx`; depends on Step 1
- [x] Step 11: Drop the `MaterialIcon` wrapper from the navigation item — render
      `<ActiveIcon class={styles['active']} />` / `<InactiveIcon class={styles['inactive']} />`
      directly inside the badge (svg default 24 equals the old `size="medium"`), adding
      `fill: currentColor` in `MaterialNavigationItem.module.css`'s `.icon` block (or a
      `fill="currentColor"` attribute) only if color parity breaks (`packages/material/src/components/navigation-item/MaterialNavigationItem.tsx`,
      `packages/material/src/components/navigation-item/MaterialNavigationItem.module.css`);
      depends on Step 1
- [x] Step 12: Delete the `MaterialIcon` artifacts and the `md-icon` JSX declaration —
      delete `MaterialIcon.tsx`, `MaterialIcon.module.css`, and `Materialicon.stories.tsx`,
      reduce `components/icon/index.ts` to the type-only `MaterialIconSvg` re-export, remove
      the `'md-icon': MdIcon` entry (and its `MdIcon` type import) from
      `jsx-intrinsic-elements.d.ts`, and verify `grep -r "MaterialIcon\|md-icon\|@material/web/icon"
  packages/material/src` only matches `MaterialIconButton`/`MaterialIconSvg` names
      (`packages/material/src/components/icon/MaterialIcon.tsx`,
      `packages/material/src/components/icon/MaterialIcon.module.css`,
      `packages/material/src/components/icon/Materialicon.stories.tsx`,
      `packages/material/src/components/icon/index.ts`,
      `packages/material/src/components/jsx-intrinsic-elements.d.ts`); depends on Steps 2,
      3, 4, 5, 6, 7, 8, 9, 10, 11
- [x] Step 13: Migrate the calculator app — drop `ICON_SIZE` usage by rendering
      `<BackspaceIcon fill="currentColor" />` directly as the button child (inside the
      `.label` div, default 24px), replace `start={<MaterialIcon><ThemeIcon /></MaterialIcon>}`
      with `start={<ThemeIcon />}` in `routes/settings.tsx`, remove the now-unused
      `ICON_SIZE` from `Calculator.types.ts`, and flip `icon={<X />}` → `icon={X}` in
      `routes/index.tsx` and `buttons/ExpandButton.tsx`
      (`apps/calculator/src/calculator/components/MainButtonsPortrait.tsx`,
      `apps/calculator/src/calculator/components/MainButtonsLandscape.tsx`,
      `apps/calculator/src/calculator/Calculator.types.ts`,
      `apps/calculator/src/routes/settings.tsx`, `apps/calculator/src/routes/index.tsx`,
      `apps/calculator/src/calculator/components/buttons/ExpandButton.tsx`); depends on
      Step 12
- [x] Step 14: Migrate the hero and landing-page apps — hero: `start={<StarIcon />}`
      in `ExampleList.tsx` and `icon={<X />}` → `icon={X}` in `ExampleSearchBar.tsx` /
      `routes/index.tsx`; landing-page: same flips in
      `pages/home/sections/hero/components/examples/Example{List,SearchBar}.tsx`,
      `pages/home/components/ColorButton.tsx`, `pages/home/components/SettingsToolbar.tsx`,
      `routes/index.tsx`, `examples/calculator/Calculator.tsx`,
      `examples/todo-list/TodoList.tsx`,
      `copy-to-clipboard-button/CopyToClipboardButton.tsx`, `components/prompt-block/PromptBlock.tsx`
      (tabs: `icon: <PNPMIcon />` style element props → component values); render standalone icons
      directly with svg attributes — `EmptyState.tsx` icon `width="40" height="40"
  fill="currentColor"` (was `size="large"`) and re-target `& > md-icon` → `& > svg` in
      `EmptyState.module.css`, `Info.tsx` / `ExternalLink.tsx` icons
      `width="20" height="20" fill="currentColor"` (was `size="small"`),
      `List.tsx` `start={<Icon />}` — and remove the 'MaterialIcon' entry (lines 98–103,
      plus its `ImageIcon` import if unused) from `pages/components/ComponentList.tsx`
      (`apps/hero/src/components/examples/ExampleList.tsx`,
      `apps/hero/src/components/examples/ExampleSearchBar.tsx`,
      `apps/hero/src/routes/index.tsx`,
      `apps/landing-page/src/pages/home/sections/hero/components/examples/ExampleList.tsx`,
      `apps/landing-page/src/pages/home/sections/hero/components/examples/ExampleSearchBar.tsx`,
      `apps/landing-page/src/pages/home/components/ColorButton.tsx`,
      `apps/landing-page/src/pages/home/components/SettingsToolbar.tsx`,
      `apps/landing-page/src/routes/index.tsx`,
      `apps/landing-page/src/examples/calculator/Calculator.tsx`,
      `apps/landing-page/src/examples/todo-list/TodoList.tsx`,
      `apps/landing-page/src/components/copy-to-clipboard-button/CopyToClipboardButton.tsx`,
      `apps/landing-page/src/components/empty-state/EmptyState.tsx`,
      `apps/landing-page/src/components/empty-state/EmptyState.module.css`,
      `apps/landing-page/src/components/info/Info.tsx`,
      `apps/landing-page/src/components/external-link/ExternalLink.tsx`,
      `apps/landing-page/src/components/list/List.tsx`,
      `apps/landing-page/src/pages/components/ComponentList.tsx`,
      `apps/landing-page/src/components/prompt-block/PromptBlock.tsx`); depends on Step 12
- [x] Step 15: Update the `write-tests` skill guidance — replace the two
      `getByElement('md-icon')` recommendations (lines 17 and 325) with
      `getByElement('svg')` for icon internals of wrapped components
      (`.agents/skills/write-tests/SKILL.md`); depends on Step 12
- [x] Step 16: Verify — run `pnpm --filter @solidmaterial/material build`, `pnpm lint`,
      `pnpm format`, Chromium `components` and `visual` projects for `packages/material`
      plus the app browser tests, `pnpm storybook` build and the landing-page production
      build (`pnpm site:build` path), with **no VRT baseline regeneration** — any visual
      diff is a regression to fix in this change; depends on Steps 13, 14, 15

## Acceptance criteria

- `grep -r 'MaterialIcon\b\|md-icon\|@material/web/icon' packages/material/src apps
  .agents` returns no hits other than `MaterialIconButton`/`MaterialIconSvg`-named
  symbols and this plan/goal doc; `components/icon/` contains only
  `MaterialIcon.types.ts` and an `index.ts` exporting `MaterialIconSvg` (type-only).
- Every icon-bearing material component (`MaterialButton`, `MaterialIconButton`,
  `MaterialFab`, `MaterialFabMenu`, `MaterialChip`, `MaterialTab`/`MaterialTabs`,
  `MaterialDialog`, `MaterialTextField`, `MaterialSplitButton`) types its icon prop(s)
  as `MaterialIconSvg` and renders them via `dynamic(() => props.icon)` — no
  `props.icon` captured into a local, no `<Dynamic>` wrapper, no `icon={<… />}` element
  props anywhere in the repo.
- Slotted icons carry their `slot` attribute from the component (text field
  `leading-icon`/`trailing-icon`, chip `icon`/`selected-icon`, tab `icon`, dialog
  `icon`, sub-menu `end`); `MaterialTextField.test.tsx` and the split-button tests
  assert the slot on the `svg` element via `getByElement('svg')`.
- CSS equivalence holds: `@property --md-icon-size` and its transitions survive in
  `MaterialButton.module.css` (and the button-group transition list), and the re-targeted
  `svg` rules in `MaterialButton.module.css`, `MaterialSplitButton.module.css`,
  `MaterialFab.module.css` (`:has(svg)`), `MaterialListItem.module.css`, the new
  `MaterialTextField.module.css`, and `EmptyState.module.css` keep equivalent
  size/color/motion behavior.
- Chromium `visual` and `components` projects pass against the **existing** VRT
  baselines (no `pnpm test:update`); storybook builds (no `MaterialIcon` story left and
  no broken docs link from `ComponentList`); hero, calculator, and landing-page build.
- Standalone icons render with `fill="currentColor"` and explicit `width`/`height`
  svg attributes (calculator backspace, EmptyState 40, Info/ExternalLink 20, search-bar
  default icon), and decorative ones don't surface in the a11y tree (axe scans in the
  `components` project stay clean).

## Risks and open questions

- **ARIA parity:** `MaterialIcon` auto-set `aria-hidden` when unlabeled; nothing
  replaces it. Slotted contexts are labeled by their host components (per goal), but
  standalone decorative icons (calculator backspace, search-bar default icon,
  EmptyState/Info/ExternalLink icons) may need explicit `aria-hidden="true"` — decide
  per axe-scan result during Steps 9/13/14; whether `vite-plugin-solid-svg` output
  already carries ARIA defaults should be checked while there.
- **Upstream slotted-icon styling:** the plan trusts that upstream `md-*` hosts
  (button-slotted web components aside — chips, tabs, dialogs, menu items, fields) size
  and color arbitrary slotted svg; the text field is the known exception (Step 7 adds
  repo sizing). If a VRT diff appears on another host, the fix is a repo-side rule in
  that step, not a baseline regen.
- **`MaterialButton` child icons:** icons passed as children (calculator backspace)
  land inside the `.label` div, outside the `& > svg` color rule — `fill="currentColor"`
  plus the inherited `.label` color must match the old rendering; VRT on the calculator
  app verifies.
- **`--sm-icon-button-icon-size`** is set in `MaterialListItem.module.css` but has no
  consumer in the repo — leave it untouched (out of scope).
- **Breaking release:** this removes public API (`MaterialIcon`, `MaterialIconSize`,
  `MaterialIconProps`, and every `icon?: JSX.Element` → `MaterialIconSvg` flip) from
  `@solidmaterial/material`; committing requires a changeset intent (major bump) per
  the repo's release rules — the orchestrator records it at commit time via the
  changeset flow.
