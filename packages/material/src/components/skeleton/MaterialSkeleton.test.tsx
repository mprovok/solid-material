import { render } from '@solidjs/testing-library';
import { createSignal } from 'solid-js';
import { describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';

import { axe } from '../../../vitest.axe';
import { MaterialTheme } from '../../styling/material-theme/MaterialTheme';

import { MaterialSkeleton } from './MaterialSkeleton';

const renderComponent = () => {
  const [show, setShow] = createSignal(false);

  const { baseElement, container } = render(() => (
    <MaterialTheme theme="tonal-spot">
      <MaterialSkeleton show={show()}>
        <div data-testid="content" style={{ width: '200px', height: '100px' }}>
          content
        </div>
      </MaterialSkeleton>
    </MaterialTheme>
  ));
  return { container, screen: page.elementLocator(baseElement), setShow };
};

describe('MaterialSkeleton', () => {
  describe('Interaction', () => {
    it('removes the pulse when show settles false in a microtask before the pulse paints', async () => {
      const { container, screen, setShow } = renderComponent();

      // Given the skeleton is hidden
      expect(container.querySelector('sm-skeleton')).toBeNull();

      // When show settles false in a microtask, after the pulse entered but
      // before any paint computed its shown style
      setShow(true);
      // Yield one microtask tick so the enter callback commits the shown state
      // before the exit coalesces it into the same style pass
      await Promise.resolve();
      setShow(false);

      // Then the pulse node is dropped entirely, not left behind mounted
      await vi.waitFor(() => expect(container.querySelectorAll('sm-skeleton')).toHaveLength(0));
      await expect.element(screen.getByTestId('content')).toBeVisible();
    });

    it('fades the pulse out when show settles false after it has rendered', async () => {
      const { container, screen, setShow } = renderComponent();

      // Given the pulse has rendered
      setShow(true);
      await expect.element(screen.getByElement('sm-skeleton').first()).toBeVisible();

      // When show settles false after the pulse has been painted
      setShow(false);

      // Then the pulse fades out and is removed once the exit transition completes
      await vi.waitFor(() => expect(container.querySelectorAll('sm-skeleton')).toHaveLength(0));
      await expect.element(screen.getByTestId('content')).toBeVisible();
    });
  });

  describe('Accessibility', () => {
    it('has no axe violations with the pulse hidden', async () => {
      const { container } = render(() => (
        <MaterialTheme theme="tonal-spot">
          <MaterialSkeleton show={false}>content</MaterialSkeleton>
        </MaterialTheme>
      ));

      await expect(await axe(container)).toHaveNoViolations();
    });
  });
});
