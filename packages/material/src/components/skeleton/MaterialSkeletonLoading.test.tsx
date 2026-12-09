import type { VoidComponent } from 'solid-js';

import { render } from '@solidjs/testing-library';
import { createMemo, createSignal } from 'solid-js';
import { describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';

import { axe } from '../../../vitest.axe';
import { MaterialTheme } from '../../styling/material-theme/MaterialTheme';

import { MaterialSkeletonLoading } from './MaterialSkeletonLoading';
import { MaterialSkeletonManager } from './MaterialSkeletonManager';

const deferResolution = () => Promise.withResolvers<string>();

const Loader: VoidComponent<{ flight: Promise<string> }> = props => {
  const data = createMemo(async () => props.flight);
  return (
    <div data-testid="content" style={{ width: '200px', height: '100px' }}>
      <span>{data()}</span>
    </div>
  );
};

const Placeholder = () => <div data-testid="placeholder" style={{ width: '200px', height: '100px' }} />;

const renderComponent = (flight: Promise<string>, show?: () => boolean) => {
  const { container, baseElement } = render(
    () => (
      <MaterialSkeletonManager>
        <MaterialSkeletonLoading show={show?.()} placeholder={<Placeholder />}>
          <Loader flight={flight} />
        </MaterialSkeletonLoading>
      </MaterialSkeletonManager>
    ),
    { wrapper: MaterialTheme }
  );
  return { container, screen: page.elementLocator(baseElement) };
};

describe('MaterialSkeletonLoading', () => {
  describe('Visual', () => {
    it('renders the content once the async read has settled', async () => {
      const { screen, container } = renderComponent(Promise.resolve('Loaded'));

      // When the async read has already settled
      // Then the content shows and no pulse is visible
      await vi.waitFor(() => expect(container.querySelectorAll('sm-skeleton[data-show]')).toHaveLength(0));

      const content = screen.getByText('Loaded');
      await expect.element(content).toBeVisible();
    });

    it('pulses while the async read is pending', async () => {
      const { resolve, promise } = deferResolution();
      const { screen, container } = renderComponent(promise);

      // Given the async read has not settled
      // Then the pulse shows and the content never mounts
      await expect.element(screen.getByElement('sm-skeleton').first()).toBeVisible();
      await expect.element(screen.getByTestId('content')).not.toBeInTheDocument();

      // The placeholder box provides the pulse's size
      expect(container.querySelector('[data-testid="placeholder"]')).not.toBeNull();

      resolve('Loaded');
    });
  });

  describe('Interaction', () => {
    it('reveals the content and drops the pulse when the async read settles', async () => {
      const { resolve, promise } = deferResolution();
      const { screen, container } = renderComponent(promise);

      // Given the component is showing the pulse over the placeholder
      await expect.element(screen.getByElement('sm-skeleton').first()).toBeVisible();
      await expect.element(screen.getByTestId('content')).not.toBeInTheDocument();

      // When the async read resolves
      resolve('Loaded');

      // Then the pulse disappears and the content replaces the placeholder
      await vi.waitFor(() => expect(container.querySelectorAll('sm-skeleton')).toHaveLength(0));
      await expect.element(screen.getByText('Loaded')).toBeVisible();
      await expect.element(screen.getByTestId('placeholder')).not.toBeInTheDocument();
    });

    it('pulses on the declared show alone', async () => {
      const [show, setShow] = createSignal(true);
      const { baseElement } = render(
        () => (
          <MaterialSkeletonManager>
            <MaterialSkeletonLoading show={show()} placeholder={<Placeholder />}>
              <div data-testid="static">settled content</div>
            </MaterialSkeletonLoading>
          </MaterialSkeletonManager>
        ),
        { wrapper: MaterialTheme }
      );
      const screen = page.elementLocator(baseElement);

      // Given no async read is pending but the caller declares pending
      // Then the pulse shows over the content, hidden under it
      await expect.element(screen.getByElement('sm-skeleton').first()).toBeVisible();
      await expect.element(screen.getByTestId('static')).not.toBeVisible();

      // When the declared pending clears
      // Then the pulse drops with no boundary write involved and the content reveals
      setShow(false);
      await expect.element(screen.getByElement('sm-skeleton').first()).not.toBeInTheDocument();
      await expect.element(screen.getByTestId('static')).toBeVisible();
    });

    it('shows the pulse again while an on-triggered refetch is pending', async () => {
      const [source, setSource] = createSignal(deferResolution());

      const Refetch: VoidComponent<{ source: () => { promise: Promise<string> } }> = props => {
        const data = createMemo(async () => props.source().promise);
        return (
          <div data-testid="content" style={{ width: '200px', height: '100px' }}>
            <span>{data()}</span>
          </div>
        );
      };

      const { container, baseElement } = render(
        () => (
          <MaterialSkeletonManager>
            <MaterialSkeletonLoading on={source().promise} placeholder={<Placeholder />}>
              <Refetch source={() => source()} />
            </MaterialSkeletonLoading>
          </MaterialSkeletonManager>
        ),
        { wrapper: MaterialTheme }
      );
      const screen = page.elementLocator(baseElement);

      // Given the first load has settled into content
      source().resolve('first');
      await vi.waitFor(() => expect(container.querySelectorAll('sm-skeleton[data-show]')).toHaveLength(0));
      await expect.element(screen.getByText('first')).toBeVisible();

      // When a re-armed refetch starts
      const second = deferResolution();
      setSource(second);

      // Then the pulse shows over the placeholder again
      await vi.waitFor(() => expect(container.querySelectorAll('sm-skeleton[data-show]')).toHaveLength(1));
      await expect.element(screen.getByTestId('content')).not.toBeInTheDocument();

      // and it drops once the new content lands, replacing the old
      second.resolve('second');
      await vi.waitFor(() => expect(container.querySelectorAll('sm-skeleton[data-show]')).toHaveLength(0));
      await expect.element(screen.getByText('second')).toBeVisible();
      expect(container.textContent).not.toContain('first');
    });

    it('re-drives the pulse on a later declared show after the boundary wrote its pendings', async () => {
      const [show, setShow] = createSignal(false);
      const { resolve, promise } = deferResolution();
      const { screen } = renderComponent(promise, show);

      // Given the boundary has written pending true then false and the content landed
      await expect.element(screen.getByElement('sm-skeleton').first()).toBeVisible();
      resolve('Loaded');
      await expect.element(screen.getByElement('sm-skeleton').first()).not.toBeInTheDocument();
      await expect.element(screen.getByText('Loaded')).toBeVisible();

      // When the caller declares pending afterwards
      // Then the show derivation re-runs over the written pendings and pulses again
      setShow(true);
      await expect.element(screen.getByElement('sm-skeleton').first()).toBeVisible();

      // And drops when the declared pending clears
      setShow(false);
      await expect.element(screen.getByElement('sm-skeleton').first()).not.toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('has no axe violations once the content has settled', async () => {
      const { screen, container } = renderComponent(Promise.resolve('Loaded'));

      await vi.waitFor(() => expect(container.querySelectorAll('sm-skeleton[data-show]')).toHaveLength(0));
      await expect.element(screen.getByText('Loaded')).toBeVisible();

      await expect(await axe(container)).toHaveNoViolations();
    });

    it('has no axe violations while the async read is pending', async () => {
      const { resolve, promise } = deferResolution();
      const { screen, container } = renderComponent(promise);

      // Given the pulse is visible over the placeholder
      await expect.element(screen.getByElement('sm-skeleton').first()).toBeVisible();

      await expect(await axe(container)).toHaveNoViolations();

      resolve('Loaded');
    });
  });
});
