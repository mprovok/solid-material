import type { Plugin, ViteBuilder } from 'vite';

import solidPlugin from '@solidjs/vite-plugin';
import solidSvg from '@solidmaterial/vite-plugin-solid-svg';
// oxlint-disable-next-line import/no-nodejs-modules
import { createHash } from 'node:crypto';
// oxlint-disable-next-line import/no-nodejs-modules
import { readFileSync } from 'node:fs';
// oxlint-disable-next-line import/no-nodejs-modules
import { readFile, readdir, writeFile } from 'node:fs/promises';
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

const POST_BUILD_EXCLUDED = new Set(['sw.js', 'precache-manifest.json']);
const REVISION_COMMENT = /\n?\/\/ precache revision: [0-9a-f]{64}\n?$/u;

const collectFiles = async (dir: string, subdir = ''): Promise<string[]> => {
  const entries = await readdir(path.join(dir, subdir), { withFileTypes: true });
  const nested = await Promise.all(
    entries.map(async entry => {
      const relative = path.join(subdir, entry.name);

      if (entry.isDirectory()) {
        return entry.name === '.vite' ? [] : collectFiles(dir, relative);
      }
      return POST_BUILD_EXCLUDED.has(relative) ? [] : [relative];
    })
  );

  return nested.flat();
};

// Reads the build output from disk after every environment build, not from the
// in-memory bundle, so copied public/ files are covered too. The post-ordered
// hook runs after the solid start prerender has written the final index.html
// and after the ssr build removed its build-only files (.vite/manifest.json).
const generatePrecacheManifest = (): Plugin => ({
  name: 'generate-precache-manifest',
  apply: 'build',
  buildApp: {
    order: 'post',
    async handler(builder: ViteBuilder) {
      const { client } = builder.environments;
      if (client === undefined) {
        return;
      }
      const {
        base,
        build: { outDir }
      } = client.config;

      const prefix = base.endsWith('/') ? base : `${base}/`;

      const collected = await collectFiles(outDir);
      const files = collected
        .map(relative => relative.split(path.sep).join('/'))
        // oxlint-disable-next-line unicorn/no-array-sort -- Array#toSorted is not visible to the type-aware linter for this file
        .sort();

      const revision = createHash('sha256');
      const hashed = await Promise.all(
        files.map(async relative => {
          const url = `${prefix}${relative}`;
          const content = await readFile(path.join(outDir, relative));
          return { url, content };
        })
      );
      for (const { url, content } of hashed) {
        revision.update(url).update(content);
      }
      await writeFile(path.join(outDir, 'precache-manifest.json'), JSON.stringify(hashed.map(({ url }) => url)));

      const swPath = path.join(outDir, 'sw.js');
      const sw = await readFile(swPath, 'utf8');
      await writeFile(swPath, `${sw.replace(REVISION_COMMENT, '')}\n// precache revision: ${revision.digest('hex')}\n`);
    }
  }
});

// oxlint-disable-next-line import/no-default-export
export default defineConfig({
  plugins: [solidPlugin({ start: true }), solidSvg(), generatePrecacheManifest(), withServiceWorkerEntry()],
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
