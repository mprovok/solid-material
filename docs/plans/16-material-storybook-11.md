# Material: Storybook 11 upgrade

## Summary

The `catalogs.storybook` entries in `pnpm-workspace.yaml` pin the Storybook
toolchain to version 10 (`storybook` 10.6.7, `@storybook/addon-a11y` 10.6.7,
`@storybook/addon-docs` 10.6.7, `storybook-solidjs-vite` 10.7.4).
`storybook-solidjs-vite` has published a Storybook 11 line (v11.0.0 on 02 Dec
2026, v11.0.1 later the same day), and the official packages are on 11.0.6, so
the whole catalog is bumped to the newest 11.x releases that satisfy the repo's
`minimumReleaseAge`/`strictPeerDependencies` policies, with only the minimal
`.storybook/` and story-file changes the upgrade strictly requires.

## Current state

- `pnpm-workspace.yaml` lines 24–28 — `catalogs.storybook` pins the four
  packages at 10.x. All four are consumed exclusively via `catalog:storybook`
  specifiers in `packages/material/package.json` devDependencies
  (`@storybook/addon-a11y`, `@storybook/addon-docs`, `storybook`,
  `storybook-solidjs-vite`), so the material manifest itself does not change;
  only the catalog versions and `pnpm-lock.yaml` do.
- Package versions as of drafting (15 Dec 2026): `storybook`,
  `@storybook/addon-a11y`, `@storybook/addon-docs` — latest 11.0.6 (published
  within the last ~1–2 days per npm, i.e. **too fresh for
  `minimumReleaseAge: 4320`**; the newest patch at least 3 days old — e.g.
  11.0.5 — must be confirmed on the day of implementation).
  `storybook-solidjs-vite` — latest 11.0.1 (02 Dec 2026, age-compliant), peer
  `storybook: ^11.0.0`, Vite peer `^6.3 || ^7 || ^8` (repo uses
  `catalogs.vite` vite 8.3.8 — inside the range).
- `packages/material/package.json` scripts: `storybook` (dev server on 6006),
  `storybook:build` (static build into `storybook-static/`). Root scripts
  `build:storybook`, `site:copy-storybook`, `site:build` (`package.json`) copy
  `packages/material/storybook-static` into
  `apps/landing-page/dist/client/storybook`.
- `packages/material/.storybook/main.ts` — `defineMain` with stories glob
  `../src/**/*.stories.tsx`, addons `@storybook/addon-docs` +
  `@storybook/addon-a11y` (registered here in v10 style), framework
  `storybook-solidjs-vite`, and a `viteFinal` that sets `base:
  '/storybook/'` for production and `cssMinify: 'esbuild'`.
- `packages/material/.storybook/preview.tsx` — `definePreview` already passes
  `addons: [addonDocs(), addonA11y()]` (v11 makes `addons` required — already
  satisfied), a `createJSXDecorator` wrapping stories in `MaterialTheme`,
  `tags: ['autodocs']`, `backgrounds`/`viewport` parameters, and an a11y config
  that disables the `region`, `empty-heading`, `button-name` rules.
- `packages/material/.storybook/manager.ts` + `theme.ts` — `addons.setConfig`
  with a theme from `storybook/theming/create` (subpath still exported by
  storybook 11.0.6).
- `packages/material/vite.config.ts` — already declares `solidPlugin()` from
  `@solidjs/vite-plugin` and `solidSvg()` — the plugin that
  `storybook-solidjs-vite` v11 **stops auto-injecting**; builder-vite merges the
  project's `vite.config.ts`, so this is expected to cover the removal, but it
  must be verified by smoke-running the dev server.
- Story files use the CSF factory pattern throughout: `preview.meta({ ... })`
  imported from `../../../.storybook/preview` and `meta.story({ ... })`, with
  `fn()` from `storybook/test` in args (~40 story files). v11's breaking CSF-4
  meta-args typing may flag `fn()` args; the v11 MIGRATION.md ("CSF 4 types")
  says args set to `fn()` are typed as the component declares and `mocked()`
  replaces the mock API where typing demands it.
- Removals in v11 that could affect us: preview `__docgenInfo` injection and
  `experimental_enrichCsf` are gone (autodocs/Controls now come from the docgen
  server, on by default); `storybook/internal/babel` removed; renderer ids
  renamed to `solid1`/`solid2` with `solid2` the default (repo uses
  solid-js ^2.0.5 via `catalogs.solid`, matching the default — no explicit
  renderer config exists in the repo).
- Browser tests (`packages/material` `components`/`visual` projects) never
  import Storybook; only the lockfile change can touch them.
- Only `pnpm-workspace.yaml` + `pnpm-lock.yaml` are production-repo diffs
  (material's `package.json` keeps its `catalog:storybook` specifiers, and
  turbo's build inputs exclude `.storybook/**`), so no changeset release intent
  is required unless a package manifest or `packages/material/src/**`
  production file ends up edited — re-check if that happens.

## Task breakdown

- [x] Step 1: Verify publish ages via `pnpm view <pkg> time --json`, bump all
      three official packages in `catalogs.storybook` to the same newest 11.x
      patch at least 3 days old (falling back below 11.0.6 if it is still inside
      `minimumReleaseAge: 4320`) and `storybook-solidjs-vite` to its 11.x latest
      (11.0.1), then run `pnpm install` and confirm it passes
      `strictPeerDependencies` (addons pin `storybook` peers to their own patch,
      so the three official versions must stay identical)
      (`pnpm-workspace.yaml`, `pnpm-lock.yaml`)
- [x] Step 2: Smoke-run `pnpm storybook`, then fix adversarial v11 breakage in
      the `.storybook/` config and story files only where it is required to keep
      them working — known candidates: Solid Vite plugin no longer auto-injected
      (add `solidPlugin()` to `viteFinal` in `main.ts` only if
      `packages/material/vite.config.ts` does not reach the Storybook build),
      CSF-4 typing fallout around `fn()` args (switch to `mocked()` from
      `storybook/test` only where types demand), and any removed/renamed
      `storybook/*` subpaths or `definePreview` requirements — then confirm
      `pnpm --filter @solidmaterial/material lint` passes and the dev server loads
      stories with working Controls and autodocs pages
      (`packages/material/.storybook/main.ts`, `packages/material/.storybook/preview.tsx`, `packages/material/src/**/*.stories.tsx`);
      depends on Step 1
- [x] Step 3: Run `pnpm build:storybook` and `pnpm site:build` and verify the
      built storybook serves correctly under `/storybook/` inside
      `apps/landing-page/dist/client/storybook` (index loads, a story iframe
      renders, no `/storybook/` base-path regressions); depends on Step 1, Step 2
- [x] Step 4: Run the material browser test suite (components + visual
      projects, Chromium per CI/VRT baselines, per the run-tests skill) to confirm
      the lockfile change causes no snapshot-visible or interaction regressions;
      depends on Step 1

## Acceptance criteria

- All four `catalogs.storybook` entries in `pnpm-workspace.yaml` point at 11.x
  versions: the three official packages at one identical patch, compliant with
  `minimumReleaseAge: 4320`, and `storybook-solidjs-vite` at its 11-compatible
  release; nothing in `packages/material/package.json` resolves a storybook
  package outside `catalog:storybook`.
- `pnpm install` completes with no `minimumReleaseAge`, `strictPeerDependencies`,
  or `verifyDepsBeforeRun` errors (checkable after Step 1).
- `pnpm storybook` starts on port 6006 and stories render with live Controls
  and autodocs; `pnpm --filter @solidmaterial/material lint` passes
  (checkable after Step 2).
- `pnpm build:storybook` succeeds and `pnpm site:build` produces
  `apps/landing-page/dist/client/storybook` whose index and story iframes load
  under the `/storybook/` base path; no story content, docs page, or manager
  theme is rewritten beyond what the upgrade strictly requires (checkable
  after Step 3).
- The material component and visual test projects pass on Chromium with
  existing VRT baselines (checkable after Step 4).

## Risks and open questions

- **11.0.6 freshness (resolvable at implementation time):** npm's publish
  timestamps place 11.0.6 within ~1–2 days of 15 Dec 2026; if the install is
  blocked by `minimumReleaseAge`, Step 1 falls back to the previous patch
  (e.g. 11.0.5) for all three official packages. No maintainer input needed —
  `pnpm view`/the installer error decides.
- **Vite plugin injection:** v11 stops auto-injecting the Solid plugin. If
  builder-vite does not apply `packages/material/vite.config.ts` (or applies it
  differently, now that the framework no longer deduplicates its own
  injection), Step 2 adds `solidPlugin()` via `viteFinal` in `main.ts`
  instead. Resolved by the dev-server smoke run.
- **Docgen server regressions:** v11 replaces preview docgen with a server;
  stories whose meta loses its `component` match now surface errors instead of
  silently degrading. All current stories set `component`, but autodocs pages
  must be spot-checked in Step 2 (Controls/props tables populated).
- **`fn()` → `mocked()` scope:** if the CSF-4 typing flags most story files, the
  fix could grow beyond "adversarial breakage". Bounded by the goal's
  non-goal (no rewrites beyond what keeps stories working): only story files
  that fail lint/type checking are touched; if the fallout seems larger than
  that, the worker reports back to the orchestrator instead of rewriting
  stories wholesale.
