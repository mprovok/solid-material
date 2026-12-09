import type { VoidComponent } from 'solid-js';

import { render } from '@solidjs/testing-library';
import { createMemo } from 'solid-js';
import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';

import { MaterialTheme } from '../../styling/material-theme/MaterialTheme';

import { MaterialSkeletonLoading } from './MaterialSkeletonLoading';

// Only the settled state is captured: the pulse's background-color animation
// is infinite and timing dependent, so the pending state's screenshots would
// not be stable (its behavior is covered by the interaction tests instead)

const Load: VoidComponent<{ data: Promise<string> }> = props => {
  const data = createMemo(async () => props.data);
  return (
    <div style={{ width: '200px', height: '100px', padding: '1rem', 'box-sizing': 'border-box' }}>
      <span>{data()}</span>
    </div>
  );
};

const Placeholder = () => <div style={{ width: '200px', height: '100px' }} />;

const renderComponent = async (data: Promise<string>) => {
  const { baseElement } = render(
    () => (
      <MaterialSkeletonLoading placeholder={<Placeholder />}>
        <Load data={data} />
      </MaterialSkeletonLoading>
    ),
    { wrapper: MaterialTheme }
  );
  await document.fonts.ready;
  return page.elementLocator(baseElement);
};

describe('MaterialSkeletonLoading', () => {
  describe('Visual', () => {
    it('renders the settled content', async () => {
      const screen = await renderComponent(Promise.resolve('Loaded'));

      const text = screen.getByText('Loaded');
      await expect.element(text).toBeVisible();
      await expect.element(screen).toMatchScreenshot();
    });
  });
});
