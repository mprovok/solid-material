import type { FlowComponent } from 'solid-js';

import { createRouter, memoryHistory } from '@solidjs/router';
import { render } from '@solidjs/testing-library';
import { MaterialTheme, ThemeColorMode } from '@solidmaterial/material/styling';
import { createSignal } from 'solid-js';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import { ThemeColorModeContext } from '../contexts';
import PageHome from './index';

// Runs against the built material package, so it guards behaviors like the
// Popover API wiring in dist/ that the material tests (importing src) miss.
const Wrapper: FlowComponent = props => {
  const [themeColorMode, setThemeColorMode] = createSignal<ThemeColorMode>(ThemeColorMode.SYSTEM);

  const MemoryRouter = createRouter({
    routes: [{ path: '/', component: () => props.children }],
    history: memoryHistory('/')
  });

  return (
    <ThemeColorModeContext value={[themeColorMode, setThemeColorMode]}>
      <MaterialTheme>
        <MemoryRouter>{props => <>{props.children}</>}</MemoryRouter>
      </MaterialTheme>
    </ThemeColorModeContext>
  );
};

describe('PageHome', () => {
  describe('Interaction', () => {
    it('shows the settings icon button tooltip on hover', async () => {
      const { baseElement } = render(() => <PageHome />, { wrapper: Wrapper });
      const screen = page.elementLocator(baseElement);

      // Given the settings icon button in the app bar
      const settingsButton = screen.getByRole('button', { name: 'Settings' });
      await expect.element(settingsButton).toBeVisible();

      // When hovering over the button
      await userEvent.hover(settingsButton);

      // Then the tooltip becomes visible (element assertions poll until the
      // test's own timeout, covering the 450ms open delay)
      const tooltip = screen.getByRole('tooltip', { name: 'Settings' });
      await expect.element(tooltip).toBeVisible();

      // When the pointer moves away
      await userEvent.unhover(settingsButton);

      // Then the tooltip is no longer visible
      await expect.element(tooltip).not.toBeInTheDocument();
    });
  });
});
