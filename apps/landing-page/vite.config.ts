import solidPlugin from '@solidjs/vite-plugin';
import solidSvg from '@solidmaterial/vite-plugin-solid-svg';
import { defineConfig } from 'vite';

// oxlint-disable-next-line import/no-default-export
export default defineConfig({
  plugins: [solidPlugin({ start: true }), solidSvg()],
  server: {
    port: 4000
  },
  build: {
    license: true,
    target: 'es2025',

    // Minification using Lightning CSS breaks animations in carousel
    cssMinify: 'esbuild'
  },
  resolve: {
    conditions: ['browser'],
    extensions: ['.tsx', '.ts', '.js', '.json']
  }
});
