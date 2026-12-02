import type { ParentComponent } from 'solid-js';

import { HydrationScript } from '@solidjs/web';
import { TYPOGRAPHY_CSS } from '@solidmaterial/material/styling';

import manifestUrl from '../manifest.json?url';

const baseUrl = import.meta.env.BASE_URL;
const faviconUrl = `${baseUrl}/assets/favicon.svg`;

const swUrl = `${baseUrl}/sw.js`;
const registerSwScript = `if ('serviceWorker' in navigator) { navigator.serviceWorker.register('${swUrl}'); }`;

const Document: ParentComponent = props => {
  return (
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <title>Calculator</title>
        <meta name="viewport" content="width=device-width, initial-scale=1, user-scalable=no" />
        <meta name="description" content="A calculator using Solid Material" />
        <meta name="referrer" content="same-origin" />
        <link rel="manifest" href={manifestUrl} />
        <link rel="icon" href={faviconUrl} sizes="any" />
        <style>{TYPOGRAPHY_CSS}</style>
        <HydrationScript />
      </head>
      <body>
        {props.children}
        <script>{registerSwScript}</script>
      </body>
    </html>
  );
};

// oxlint-disable-next-line import/no-default-export
export default Document;
