# @solidmaterial/landing-page

## 2.0.2

### Patch Changes

- Fix dev SSR by inlining material-color-utilities through Vite ssr.noExternal

- Show a skeleton while lazy route navigation is pending

- Add Roboto Flex as a direct dependency so rendering is unchanged now that the library no longer ships fonts

- Convert list navigation to real anchors with view transitions

- Migrate the landing page from the hand-wired SPA entry to the @solidjs/vite-plugin client start mode, emitting dist/client and moving site copies under dist/client

- Preload latin font files in the document head

- Layer global typography styling into the document head

- Update docs snippets to solid start mode and restyle home feature cards

- Drive held-navigation pulse via skeleton loading show prop

- Pre-declare transitive browser deps of built material in landing-page test config

- Enable intentPreload link preloading on the landing-page router

- Inset the routed pane skeleton pulse like body layout panes

- Wrap the routed pane in the skeleton loading boundary

- Import @solidmaterial/material through package exports instead of relative source paths

- Drop manual material cascade layer statements now that the material package pins them

- Set light dark color scheme in styling reset and drop landing-page theme-color metas

- Updated dependencies:
  - @solidmaterial/material@2.2.0

## 2.0.1

### Patch Changes

- Fix navigation paths: calculator back navigation uses the /calculator base path and landing-page example back navigation goes to /examples

- Updated dependencies:
  - @solidmaterial/material@2.1.0

## 2.0.0

### Major Changes

- Port to Solid 2

### Minor Changes

- Replace content on landing page with a grid of features

### Patch Changes

- Update solid, solid primitives, testing library, and storybook dependencies and switch hero to @solidjs/vite-plugin

- Migrate deprecated Dynamic usages to the dynamic factory

- Updated dependencies:
  - @solidmaterial/material@2.0.0

## 1.3.0

### Minor Changes

- Add action button to EmptyState component

### Patch Changes

- Update vitest and solid-js because of CVE's

- Update oxlint/oxfmt and solid-js because of CVE's in dependencies

- Fix font size of code and file blocks on Getting Started page on iOS

- Bump playwright devDependency to 1.64.1 to unblock Node.js 26 installs

- Update vite and storybook because of CVE's

- Updated dependencies:
  - @solidmaterial/material@1.4.0

## 1.2.0

### Minor Changes

- Add app bars with menu button to pages

### Patch Changes

- Avoid unstable text reflow in hero section when changing the orientation on mobile

- Fix link to Storybook in navigation rail

- Use new component for back button in app bar

- Fix visibility of copy-to-clipboard button on mobile devices

- Updated dependencies:
  - @solidmaterial/material@1.3.0

## 1.1.2

### Patch Changes

- Updated dependencies:
  - @solidmaterial/material@1.2.0

## 1.1.1

### Patch Changes

- Fix Storybook URL in development build

- Reduce the required minimum width of calculator to properly be displayed in small detail panes

- Updated dependencies:
  - @solidmaterial/material@1.1.1

## 1.1.0

### Minor Changes

- Add button to calculator webapp in app bar

### Patch Changes

- Enable component grid in hero on mobile

- Fix showing selected component on mobile and tablets

- Use top-level and forward/backward transitions

- Improve styling of fonts in hero a bit

- Center header of empty state component

- Updated dependencies:
  - @solidmaterial/material@1.1.0

## 1.0.2

### Patch Changes

- Enable viewing most Storybook pages

- Updated dependencies:
  - @solidmaterial/material@1.0.2

## 1.0.1

### Patch Changes

- Change icon for auto light/dark mode

- Updated dependencies:
  - @solidmaterial/icons@1.0.1
  - @solidmaterial/material@1.0.1

## 1.0.0

### Major Changes

- Unpublished initial release
