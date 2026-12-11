# @solidmaterial/calculator

## 2.0.2

### Patch Changes

- Fix dev SSR by inlining material-color-utilities through Vite ssr.noExternal

- Add Roboto Flex as a direct dependency so rendering is unchanged now that the library no longer ships fonts

- Generate service worker precache manifest from client build

- Migrate calculator to vite plugin start mode

- Layer global typography styling into the document head

- Drop manual material cascade layer statements now that the material package pins them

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

### Patch Changes

- Migrate deprecated Dynamic usages to the dynamic factory

- Update solid, solid primitives, testing library, and storybook dependencies and switch hero to @solidjs/vite-plugin

- Updated dependencies:
  - @solidmaterial/material@2.0.0

## 1.3.2

### Patch Changes

- Fix clipping of input/output text

- Update vitest and solid-js because of CVE's

- Update oxlint/oxfmt and solid-js because of CVE's in dependencies

- Bump playwright devDependency to 1.64.1 to unblock Node.js 26 installs

- Update vite and storybook because of CVE's

- Updated dependencies:
  - @solidmaterial/material@1.4.0

## 1.3.1

### Patch Changes

- Use new component for back button in app bar

- Decrease duration of vibration when pressing buttons in calculator

- Updated dependencies:
  - @solidmaterial/material@1.3.0

## 1.3.0

### Minor Changes

- Implement automatic font size adjustment of input

### Patch Changes

- Avoid moving digits upwards when user presses x^2 button

- Fix JavaScript error in browser which do not support Navigator.vibrate()

- Fix rendering of superscript in display

- Remember "Inv" button state when changing orientation

- Vibrate when pressing any of the toggle buttons

- Updated dependencies:
  - @solidmaterial/material@1.2.0

## 1.2.0

### Minor Changes

- Use a distinct button layout for landscape orientation

### Patch Changes

- Fix visibility of logo in dark mode

- Updated dependencies:
  - @solidmaterial/material@1.1.1

## 1.1.0

### Minor Changes

- Vibrate once when enabling it in Settings

- Add setting to toggle vibration

- Remember toggle state of scientific buttons

- Add About page

### Patch Changes

- Shorten vibration duration when pressing buttons

- Fix light theme color of non-digit buttons

- Handle dynamic viewport height on mobile

- Horizontally center text of some scientific buttons

- Use forward/backward transition for Settings page

- Fix font rendering of some scientific buttons

- Prevent pinch zoom to more closely emulate Android apps

- Updated dependencies:
  - @solidmaterial/material@1.1.0

## 1.0.2

### Patch Changes

- Set base public path so it can be part of a static site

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
