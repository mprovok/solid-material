import type { Plugin } from 'vite';

import solidPlugin from '@solidjs/vite-plugin';
import solidSvg from '@solidmaterial/vite-plugin-solid-svg';
// oxlint-disable-next-line import/no-nodejs-modules
import { readFileSync } from 'node:fs';
// oxlint-disable-next-line import/no-nodejs-modules
import path from 'node:path';
import { defineConfig } from 'vite';

// oxlint-disable-next-line typescript/no-unsafe-assignment
const packageJson: { version: string } = JSON.parse(
  readFileSync(path.join(import.meta.dirname, 'package.json'), 'utf8')
);

// solidPlugin owns the client input in start mode, so the service worker
// joins it as a second entry instead of a top-level input.
const withServiceWorkerEntry = (): Plugin => {
  return {
    name: 'append-service-worker-entry',
    configEnvironment(name, config) {
      if (name !== 'client') {
        return;
      }

      config.build ??= {};
      config.build.rolldownOptions ??= {};
      const options = config.build.rolldownOptions;
      const { input } = options;

      if (Array.isArray(input)) {
        input.push('src/sw.ts');
      } else if (input === undefined) {
        options.input = ['src/sw.ts'];
      } else if (typeof input === 'string') {
        options.input = [input, 'src/sw.ts'];
      } else {
        options.input = [...Object.values(input), 'src/sw.ts'];
      }
    }
  };
};

// oxlint-disable-next-line import/no-default-export
export default defineConfig({
  plugins: [solidPlugin({ start: true }), solidSvg(), withServiceWorkerEntry()],
  server: {
    port: 4000
  },
  ssr: {
    // material-color-utilities' internal imports omit file extensions; Vite
    // must transform it so its resolver applies, instead of leaving the
    // import to Node's ESM loader, which requires them.
    noExternal: ['@material/material-color-utilities']
  },
  base: '/calculator',
  build: {
    license: true,
    target: 'es2025',
    assetsInlineLimit: 0,

    rolldownOptions: {
      output: {
        entryFileNames: info => {
          return info.name === 'sw' ? 'sw.js' : 'assets/[name]-[hash].js';
        }
      }
    },

    // Minification using Lightning CSS breaks animations in carousel
    cssMinify: 'esbuild'
  },
  define: {
    APP_VERSION: JSON.stringify(packageJson.version)
  },
  resolve: {
    conditions: ['browser'],
    extensions: ['.tsx', '.ts', '.js', '.json']
  }
});
