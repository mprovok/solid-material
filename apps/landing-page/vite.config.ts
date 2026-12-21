import type { Plugin } from 'vite';

import solidPlugin from '@solidjs/vite-plugin';
import solidSvg from '@solidmaterial/vite-plugin-solid-svg';
// oxlint-disable-next-line no-nodejs-modules
import { createReadStream, existsSync } from 'node:fs';
// oxlint-disable-next-line no-nodejs-modules
import path from 'node:path';
import { prerender, sitemap } from 'prerender-crawler/vite';
import { defineConfig } from 'vite';

const SITE_ORIGIN = 'https://solid-material.sites.deploybase.eu';

const COPIED_APP_ROOT_PATHS = new Set(['/calculator', '/calculator/', '/storybook', '/storybook/']);

// Preview sends every request through the start-mode server handler after the
// static middleware has already skipped directories, so the copied apps'
// index.html files must be served here; the router's *404 route would answer
// those directory paths with the home page.
const previewDirectoryIndex = (): Plugin => ({
  name: 'landing-page-preview-directory-index',
  enforce: 'pre',
  configurePreviewServer(server) {
    return () => {
      server.middlewares.use((req, res, next) => {
        const url = new URL(req.url ?? '/', 'http://localhost');
        if (!COPIED_APP_ROOT_PATHS.has(url.pathname)) {
          next();
          return;
        }
        const clientOutDir = server.config.environments.client.build.outDir ?? server.config.build.outDir;
        const file = path.join(server.config.root, clientOutDir, url.pathname.replace(/\/?$/u, '/'), 'index.html');
        if (!existsSync(file)) {
          next();
          return;
        }
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        createReadStream(file).pipe(res);
      });
    };
  }
});

// The *404 wildcard answers these paths with homepage HTML, which the crawl
// would bake over the calculator PWA and storybook builds placed there by
// later site-assembly steps.
const crawlExcluded = (path: string) =>
  ['/calculator', '/storybook'].some(prefix => path === prefix || path.startsWith(`${prefix}/`));

// oxlint-disable-next-line import/no-default-export
export default defineConfig({
  plugins: [
    previewDirectoryIndex(),
    solidPlugin({
      ssr: true,
      start: {
        serverRenderSetup: './src/server-render-setup.tsx',
        clientSetup: './src/client-setup.ts'
      }
    }),
    solidSvg(),
    prerender({
      mode: 'static',
      origin: SITE_ORIGIN,
      filter: path => !crawlExcluded(path),
      integrations: [sitemap({ hostname: `${SITE_ORIGIN}/` })]
    })
  ],
  server: {
    port: 4000
  },
  ssr: {
    // material-color-utilities' internal imports omit file extensions; Vite
    // must transform it so its resolver applies, instead of leaving the
    // import to Node's ESM loader, which requires them.
    noExternal: ['@material/material-color-utilities']
  },
  build: {
    license: true,
    target: 'es2025',

    // Minification using Lightning CSS breaks animations in carousel
    cssMinify: 'esbuild'
  },
  environments: {
    client: {
      resolve: {
        conditions: ['browser'],
        extensions: ['.tsx', '.ts', '.js', '.json']
      }
    }
  }
});
