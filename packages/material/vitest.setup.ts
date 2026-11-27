import '@fontsource-variable/roboto-flex/wght.css';
import { cleanup } from '@solidjs/testing-library';
import { afterEach } from 'vitest';
import { locators } from 'vitest/browser';

import { TYPOGRAPHY_CSS } from './src/styling/typography';
import './vitest.setup.d';

// MaterialTheme no longer applies typography: adopt the typography classes
// here so component tests and screenshot baselines are styled as before
const typographySheet = new CSSStyleSheet();
typographySheet.replaceSync(TYPOGRAPHY_CSS);
document.adoptedStyleSheets = [...document.adoptedStyleSheets, typographySheet];

// Suppress annoying "Lit is in dev mode" warning from Lit (from https://github.com/lit/lit/issues/4877#issuecomment-3190989270)
// oxlint-disable-next-line typescript/no-unsafe-type-assertion
(globalThis as { litIssuedWarnings?: Set<string> }).litIssuedWarnings = new Set([
  'Lit is in dev mode. Not recommended for production! See https://lit.dev/msg/dev-mode for more information.'
]);

locators.extend({
  getByElement(tag: string) {
    return tag;
  }
});

afterEach(() => {
  cleanup();
});
