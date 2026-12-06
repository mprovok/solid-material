import type { ParentComponent } from 'solid-js';

import robotoFlexLatinUrl from '@fontsource-variable/roboto-flex/files/roboto-flex-latin-wght-normal.woff2?url';
import googleSansFlexLatin400Url from '@fontsource/google-sans-flex/files/google-sans-flex-latin-400-normal.woff2?url';
import googleSansFlexLatin500Url from '@fontsource/google-sans-flex/files/google-sans-flex-latin-500-normal.woff2?url';
import { HydrationScript, isServer } from '@solidjs/web';
import { TYPOGRAPHY_CSS, getThemeStyleSheet } from '@solidmaterial/material/styling';

const initialThemeStyle = () => {
  if (isServer) {
    return getThemeStyleSheet(undefined, 'tonal-spot');
  }

  return document.querySelector<HTMLStyleElement>('style[data-material-theme]')?.textContent ?? '';
};

const Document: ParentComponent = props => {
  return (
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="description" content="Material 3 Expressive for SolidJS" />
        <meta name="referrer" content="same-origin" />
        <link rel="preload" as="font" type="font/woff2" crossorigin="anonymous" href={googleSansFlexLatin400Url} />
        <link rel="preload" as="font" type="font/woff2" crossorigin="anonymous" href={googleSansFlexLatin500Url} />
        <link rel="preload" as="font" type="font/woff2" crossorigin="anonymous" href={robotoFlexLatinUrl} />
        <style>{TYPOGRAPHY_CSS}</style>
        <style data-material-theme>{initialThemeStyle()}</style>
        <HydrationScript />
      </head>
      <body>{props.children}</body>
    </html>
  );
};

// oxlint-disable-next-line import/no-default-export
export default Document;
