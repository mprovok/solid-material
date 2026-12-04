import type { ParentComponent } from 'solid-js';

import { HydrationScript } from '@solidjs/web';

const Document: ParentComponent = props => {
  return (
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="description" content="Material 3 Expressive for SolidJS" />
        <meta name="theme-color" content="#6750a4" />
        <meta name="referrer" content="same-origin" />
        <meta name="color-scheme" content="light dark" />
        <style>@layer material.reset, material.theme, material.transitions, material.components;</style>
        <HydrationScript />
      </head>
      <body>{props.children}</body>
    </html>
  );
};

// oxlint-disable-next-line import/no-default-export
export default Document;
