import type { ParentComponent } from 'solid-js';

import { HydrationScript } from '@solidjs/web';

const Document: ParentComponent = props => {
  return (
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="description" content="Material 3 Expressive for SolidJS" />
        <meta name="referrer" content="same-origin" />
        <style>@layer material.reset, material.theme, material.transitions, material.components;</style>
        <HydrationScript />
      </head>
      <body>{props.children}</body>
    </html>
  );
};

// oxlint-disable-next-line import/no-default-export
export default Document;
