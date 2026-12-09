import type { Component } from 'solid-js';

import { createRouter, memoryHistory } from '@solidjs/router';
import { render } from '@solidjs/testing-library';
import { MaterialSkeletonManager } from '@solidmaterial/material/components/skeleton';
import { MaterialTheme } from '@solidmaterial/material/styling';
import { lazy } from 'solid-js';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';

import { NavigationLayout } from './NavigationLayout';

const LazyPage: Component = lazy(async () => {
  const { promise, resolve } = Promise.withResolvers<{ default: Component }>();
  setTimeout(() => resolve({ default: () => <div data-testid="lazy-page">lazy page</div> }), 500);
  return promise;
});

const renderColdRoute = () => {
  const TestApp = createRouter({
    routes: [{ path: '/lazy', component: LazyPage }],
    history: memoryHistory('/lazy')
  });

  const { baseElement, container } = render(() => (
    <MaterialTheme theme="tonal-spot">
      <MaterialSkeletonManager>
        <TestApp>{props => <NavigationLayout>{props.children}</NavigationLayout>}</TestApp>
      </MaterialSkeletonManager>
    </MaterialTheme>
  ));
  return { container, screen: page.elementLocator(baseElement) };
};

describe('NavigationLayout', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Interaction', () => {
    it('covers a cold lazy route with the boundary pulse instead of deferring the mount', async () => {
      vi.spyOn(console, 'warn');

      const { container, screen } = renderColdRoute();

      // Given the lazy route chunk is still in flight after mount
      // Then the loading boundary pulses over the placeholder-sized pane,
      // exactly once — the navigation overlay stays off with no previous route
      await expect.element(screen.getByElement('sm-skeleton').first()).toBeVisible();
      expect(container.querySelectorAll('sm-skeleton[data-show]')).toHaveLength(1);

      // And the pulse borrows the pane geometry: rounded like the panes, with
      // margins on all four sides at the compact width (Vitest default viewport)
      const pulse = container.querySelector('sm-skeleton')!;
      const region = pulse.closest('[class*="route-region"]')!;
      const pulseRect = pulse.getBoundingClientRect();
      const regionRect = region.getBoundingClientRect();
      expect(pulseRect.top - regionRect.top).toBeCloseTo(16);
      expect(regionRect.right - pulseRect.right).toBeCloseTo(16);
      expect(pulseRect.left - regionRect.left).toBeCloseTo(16);
      expect(getComputedStyle(pulse).borderRadius).toBe('28px');

      // And with the rail present, the pulse matches the two-pane layouts:
      // the panes' trailing margin and flush against the rail
      await page.viewport(1024, 768);
      const widePulseRect = pulse.getBoundingClientRect();
      const wideRegionRect = region.getBoundingClientRect();
      expect(wideRegionRect.right - widePulseRect.right).toBeCloseTo(24);
      expect(widePulseRect.left - wideRegionRect.left).toBeCloseTo(0);
      expect(widePulseRect.top - wideRegionRect.top).toBeCloseTo(16);

      // When the chunk lands
      // Then the content reveals, the pulse fades, and no out-of-boundary
      // diagnostic is reported for the async read
      await expect.element(screen.getByTestId('lazy-page')).toBeVisible();
      await vi.waitFor(() => expect(container.querySelectorAll('sm-skeleton')).toHaveLength(0));

      expect(console.warn).not.toHaveBeenCalledWith(expect.stringContaining('ASYNC_OUTSIDE_LOADING_BOUNDARY'));
    });
  });
});
