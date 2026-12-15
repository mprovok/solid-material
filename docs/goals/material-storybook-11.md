# Material: Storybook 11 upgrade

## Problem

The `storybook` catalog in `pnpm-workspace.yaml` pins the Storybook toolchain to
version 10 (`storybook` 10.6.7, `@storybook/addon-a11y` 10.6.7,
`@storybook/addon-docs` 10.6.7, `storybook-solidjs-vite` 10.7.4). Storybook 11 is
out, so the dev server, static docs build (`pnpm storybook`, `pnpm site:build`),
and the a11y addon all run a major version behind, and the gap will only grow.

## Goal

The four catalog entries under `catalogs.storybook` track the Storybook 11 line
with the latest published patch of each package, `pnpm install` succeeds under
the repo's `minimumReleaseAge`, `strictPeerDependencies` policy, and Storybook
for `packages/material` works as before: dev server, `storybook:build`, and the
built storybook rendering correctly inside `apps/landing-page` via
`pnpm site:build`.

## Non-goals

- **Other catalogs:** `tsdown`, `vitest`, `vite`, `solid`, `primitives`, and
  `testing` versions stay untouched.
- **Storybook feature adoption:** no migration to new Storybook 11 APIs or
  configuration idioms beyond whatever the upgrade strictly requires to keep
  the current stories and docs working.
- **Stories content:** no rewrites of existing stories, docs pages, or the
  manager theme beyond adversarial breakage.

## Ideas & constraints

- **Catalog-only consumption:** all four packages MUST keep resolving through
  `catalog:storybook` in `packages/material/package.json` — no per-package
  pins, and shared deps stay out of the material manifest.
- **Check the Solid builder:** `storybook-solidjs-vite` is the piece most
  likely to have version-11-specific requirements (peer ranges, preset/config
  changes); the release notes at
  https://github.com/solidjs-community/storybook/releases MUST be checked to
  determine whether the files in `packages/material/.storybook/` (`main.ts`,
  `preview.tsx`, `manager.ts`) need changes and whether the remaining three
  packages have a compatible 11.x release.
- **Version alignment:** the three official Storybook packages MUST be bumped
  to the same 11.x minor/patch; `storybook-solidjs-vite` takes whatever
  11-compatible version its releases declare.
- **Policy compliance:** the chosen versions MUST satisfy
  `minimumReleaseAge: 4320` (i.e. be at least 3 days old) and install without
  peer-dependency conflicts; if the newest 11.x is too fresh, fall back to the
  most recent compliant release.
- **Verification:** `pnpm install`, `pnpm storybook` (dev server smoke),
  `pnpm build:storybook`, and `pnpm site:build` MUST pass; component and visual
  tests SHOULD run to confirm no snapshot-visible regressions (Storybook itself
  is not under VRT, but the build must not drift app output).

## References

- `pnpm-workspace.yaml` (`catalogs.storybook`) — the four versions to bump.
- https://github.com/solidjs-community/storybook/releases — release notes for
  `storybook-solidjs-vite`; determines whether `.storybook/` config files need
  updating and whether a 11-compatible release exists at all.
- `packages/material/.storybook/` (`main.ts`, `preview.tsx`, `manager.ts`,
  `theme.ts`, `storybook.d.ts`) — framework config that may need migration.
- `packages/material/package.json` — the four `catalog:storybook` dev
  dependencies and the `storybook`/`storybook:build` scripts.
- `package.json` root scripts (`build:storybook`, `site:*`) — the static
  build pipeline that must keep working end-to-end.
