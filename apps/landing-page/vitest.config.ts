import solidPlugin from '@solidjs/vite-plugin';
import solidSvg from '@solidmaterial/vite-plugin-solid-svg';
import { playwright } from '@vitest/browser-playwright';
// oxlint-disable-next-line import/no-nodejs-modules
import { readFileSync, readdirSync } from 'node:fs';
import { defineConfig } from 'vitest/config';

// The browser optimizer discovers the transitive deps of the built material
// package only mid-run, which reloads the browser and aborts in-flight test
// imports. Pre-declare them from the actual import surface of the dist build,
// written as nested entries because those deps resolve from material's own
// node_modules, not the app root.
const bareImportsPattern = /(?<specifier>['"]@(?:material\/|solid-primitives\/)[^'"]+['"])/gu;

const optimizedDeps = (distDir: string): string[] => {
  const specifiers: string[] = [];

  for (const entry of readdirSync(distDir, { recursive: true, withFileTypes: true })) {
    if (entry.isFile() && entry.name.endsWith('.js')) {
      for (const match of readFileSync(`${entry.parentPath}/${entry.name}`, 'utf8').matchAll(bareImportsPattern)) {
        specifiers.push(match.groups!.specifier.slice(1, -1));
      }
    }
  }

  // Fresh array; in-place sort keeps the optimizer cache key stable
  // oxlint-disable-next-line unicorn/no-array-sort
  return [...new Set(specifiers)].sort().map(specifier => `@solidmaterial/material > ${specifier}`);
};

// oxlint-disable-next-line import/no-default-export
export default defineConfig({
  plugins: [solidPlugin(), solidSvg()],
  optimizeDeps: {
    include: optimizedDeps(`${import.meta.dirname}/../../packages/material/dist`)
  },
  test: {
    name: 'components',
    include: ['src/**/*.test.tsx'],
    setupFiles: 'vitest.setup.ts',
    environment: 'node',
    globals: true,
    browser: {
      provider: playwright(),
      enabled: true,
      headless: true,
      // At least one instance is required
      instances: [{ browser: 'chromium' }]
    },
    reporters: ['default', 'junit'],
    outputFile: 'coverage/tests.junit.xml',
    coverage: {
      provider: 'istanbul',
      reporter: [['cobertura', { file: 'coverage.xml' }], ['text']],
      reportOnFailure: true
    }
  }
});
