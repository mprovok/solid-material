import type { StartServerRenderSetup } from '@solidjs/vite-plugin';

// Returning a wrapper component adds a tree level that exists only on the
// server, shifting positional hydration ids and breaking lazy-route hydration.
// App's module-level Router binds to the ambient request event on the server,
// so App renders as-is on both sides.
// oxlint-disable-next-line no-empty-function
const serverRenderSetup: StartServerRenderSetup = () => {};

// oxlint-disable-next-line import/no-default-export
export default serverRenderSetup;
