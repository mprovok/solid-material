# @solidmaterial/material

## 2.2.0

### Minor Changes

- Declare material cascade layer order in a shipped stylesheet

- Add MaterialSkeletonLoading component

- Ship design tokens, not fonts: remove the bundled Roboto Flex `@font-face` import and dependency

- Add show prop to MaterialSkeletonLoading for declared pending

- MaterialTheme no longer applies typography styles; apps embed `TYPOGRAPHY_CSS` from the styling export in their document head

- Expose `--md-comp-skeleton-inset` as a skeleton pulse geometry hook

### Patch Changes

- Export MaterialSnackbar from the snackbar module; in-repo package exports now resolve to the built dist instead of src

- Adopt typescale styles while MaterialTheme is mounted instead of on module import, fix the adoptedStyleSheets cleanup to remove only its own sheets, and document that MaterialTheme must be rendered exactly once

- List items do not underline text

- Fix navigation rail width relay tear by deriving it from the resize source with a memo

- Keep pane and skeleton content geometry stable while a skeleton fades out

- Fix tooltips broken by rolldown dead-code elimination in the dist build by using a signal-backed popover ref

- Complete the Transition exit when no CSS transition is created

- Fix drag-handle spacer effect-relay tears with event-driven onDrag and owned signal writes

- Update Solid and Solid Primitives dependencies

- Set light dark color scheme in styling reset and drop landing-page theme-color metas

## 2.1.0

### Minor Changes

- Publish Solid JSX source under the solid condition and compiled DOM JS under default so SSR, SSG, and non-Solid consumers work

### Patch Changes

- Fix a typo in the JSX intrinsic element declarations that made sm-button and sm-button-group reference the non-existent HTMLDivnAttributes type instead of HTMLDivAttributes

- The list-detail layout detail pane now inherits the background color of its parent element so background color changes transition smoothly

## 2.0.0

### Major Changes

- Port to Solid 2

### Patch Changes

- Migrate deprecated Dynamic usages to the dynamic factory

- Replace focus ref factory with onFocus/onFocusOut event props to stay compatible with Solid 2.0 ref cleanup rules

- Relax dependency pins and fix peer dependency ranges for solid 2 and vite 8

- Fix Solid 2 event and attribute handling in chip, list, layout, and bottom sheet components

- Update solid, solid primitives, testing library, and storybook dependencies and switch hero to @solidjs/vite-plugin

- Updated dependencies:
  - @solidmaterial/vite-plugin-solid-svg@2.0.0

## 1.4.0

### Minor Changes

- Add supporting-pane canonical layout

### Patch Changes

- Fix bottom sheet closing immediately after opening on Chromium

- Remove the Storybook vitest testing integration

- Stabilize bottom sheet visibility handling

- Update vitest and solid-js because of CVE's

- Update oxlint/oxfmt and solid-js because of CVE's in dependencies

- Fix bottom sheet closing immediately when initially opened

- Prevent selecting button labels on iOS

- Bump playwright devDependency to 1.64.1 to unblock Node.js 26 installs

- Add axe-core dev dependency for component accessibility tests

- Decrease duration of forward/backward transition

- Ignore long-press on carousel items

- Update vite and storybook because of CVE's

- Decrease scroll speed centered hero carousel

- Updated dependencies:
  - @solidmaterial/vite-plugin-solid-svg@1.0.2

## 1.3.0

### Minor Changes

- Add separate components for leading buttons in app bar

### Patch Changes

- Fix the toolbar to appear fully above the navigation bar

- Prevent canceling dragging spacer after double-click

- Reduce gap between snackbar and navigation bar

- Avoid capturing clicks just below the toolbar and navigation bar

- Move spacer to correct snap width when using keyboard

- Avoid layout shift when toolbar enters/exits the viewport

- Fix computing width and position of spacer near edges of fixed-flexible layout

- Ignore long-press on buttons

- Remove extra padding on left side of FAB with no icon

- Fix modal hidden navigation rail blinking when navigating to a page

- Avoid blinking snackbar when navigating to another page

## 1.2.0

### Minor Changes

- MaterialTheme no longer uses meta theme-color

### Patch Changes

- Fix navigation in browsers not supporting the View Transition API

- Add missing aria-value to drag handle of bottom sheet

## 1.1.1

### Patch Changes

- Fix top-level transition from list-detail layout

- Apply transition to content of detail pane, not the pane itself

## 1.1.0

### Minor Changes

- Support specifying view transition for list items

- Support specifying view transition for anchor buttons

### Patch Changes

- Reverse the direction of forward/backward transition for RTL languages

- Apply transition to just the detail pane of a list-detail layout

- Slightly reduce duration of forward/backward transition

- Fix clicking and dragging drag handle on mobile

- Handle dynamic viewport height on mobile

## 1.0.2

### Patch Changes

- Fix rendering of MaterialCard

## 1.0.1

### Patch Changes

- Fix repository.url in package.json files

- Updated dependencies:
  - @solidmaterial/icons@1.0.1
  - @solidmaterial/vite-plugin-solid-svg@1.0.1

## 1.0.0

### Major Changes

- Initial release
