import solidPlugin from '@solidjs/vite-plugin';
import solidSvg from '@solidmaterial/vite-plugin-solid-svg';
import { defineConfig } from 'vite';

// oxlint-disable-next-line import/no-default-export
export default defineConfig({
  plugins: [solidPlugin({ start: true }), solidSvg()],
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
