import type { VoidComponent } from 'solid-js';

import { render } from '@solidjs/testing-library';
import { flush } from 'solid-js';
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import { MaterialTheme } from '../../../../../styling/material-theme/MaterialTheme';

import type { SpacerProps } from './Spacer';

import { Spacer } from './Spacer';

// Written by GLM 5.3 Flash

interface SpacerFixtureProps {
  spacer: Omit<SpacerProps, 'onMove' | 'onDrag'>;
  onMove: (position: number, delta: number) => void;
  onDrag: (isDragging: boolean) => void;
}

// The drag handle sits centered in the 24px-wide spacer
const SpacerFixture: VoidComponent<SpacerFixtureProps> = props => (
  <div style={{ height: '400px', 'padding-inline': '1rem' }}>
    <Spacer {...props.spacer} onMove={props.onMove} onDrag={props.onDrag} />
  </div>
);

const renderSpacer = async (spacer?: Partial<Omit<SpacerProps, 'onMove' | 'onDrag'>>) => {
  const onMove = vi.fn();
  const onDrag = vi.fn();

  const { baseElement } = render(
    () => (
      <SpacerFixture
        spacer={{
          orientation: 'horizontal',
          position: 200,
          maximum: 400,
          snapWidths: [100, 300],
          dragHandleAriaLabel: 'Resize',
          ...spacer
        }}
        onMove={onMove}
        onDrag={onDrag}
      />
    ),
    { wrapper: MaterialTheme }
  );

  await document.fonts.ready;

  return { screen: page.elementLocator(baseElement), onMove, onDrag };
};

describe('Spacer', () => {
  it('moves the pane when dragging the handle with the mouse', async () => {
    const { screen, onMove, onDrag } = await renderSpacer();

    // Given the drag handle inside the spacer is visible
    const spacer = screen.getByElement('sm-spacer');
    const handle = screen.getByRole('separator', { name: 'Resize' });
    await expect.element(handle).toBeVisible();
    expect(onMove).not.toHaveBeenCalled();
    await expect.element(spacer).not.toHaveAttribute('data-active');

    // When the pointer presses the handle and is dragged to the left
    handle.element().dispatchEvent(
      new PointerEvent('pointerdown', {
        pointerId: 1,
        pointerType: 'mouse',
        clientX: 500,
        clientY: 200,
        bubbles: true,
        cancelable: true
      })
    );
    flush();
    expect(onDrag).toHaveBeenCalledWith(true);
    await expect.element(spacer).toHaveAttribute('data-active');

    handle.element().dispatchEvent(
      new PointerEvent('pointermove', {
        pointerId: 1,
        pointerType: 'mouse',
        clientX: 400,
        clientY: 200,
        bubbles: true,
        cancelable: true
      })
    );
    handle.element().dispatchEvent(
      new PointerEvent('pointermove', {
        pointerId: 1,
        pointerType: 'mouse',
        clientX: 300,
        clientY: 200,
        bubbles: true,
        cancelable: true
      })
    );

    // Then the pane follows each move relative to the position at press time
    expect(onMove).toHaveBeenNthCalledWith(1, 200, -100);
    expect(onMove).toHaveBeenNthCalledWith(2, 200, -200);

    // When the pointer is released
    handle
      .element()
      .dispatchEvent(
        new PointerEvent('pointerup', { pointerId: 1, pointerType: 'mouse', clientX: 300, bubbles: true })
      );
    flush();

    // Then the drag is ended
    expect(onDrag).toHaveBeenLastCalledWith(false);
    await expect.element(spacer).not.toHaveAttribute('data-active');
  });

  it('keeps dragging when the pointer leaves the spacer', async () => {
    const { screen, onMove, onDrag } = await renderSpacer();

    // Given the drag handle inside the spacer is visible
    const spacer = screen.getByElement('sm-spacer');
    const handle = screen.getByRole('separator', { name: 'Resize' });
    await expect.element(handle).toBeVisible();

    // When the pointer presses the handle and starts dragging
    handle.element().dispatchEvent(
      new PointerEvent('pointerdown', {
        pointerId: 1,
        pointerType: 'mouse',
        clientX: 500,
        clientY: 200,
        bubbles: true,
        cancelable: true
      })
    );
    handle.element().dispatchEvent(
      new PointerEvent('pointermove', {
        pointerId: 1,
        pointerType: 'mouse',
        clientX: 400,
        clientY: 200,
        bubbles: true,
        cancelable: true
      })
    );

    // and continues dragging outside the spacer, where captured moves are
    // retargeted to the spacer element: dispatching them there stands in for
    // a drag that has left the spacer's 24px bounds
    spacer.element().dispatchEvent(
      new PointerEvent('pointermove', {
        pointerId: 1,
        pointerType: 'mouse',
        clientX: -100,
        clientY: 200,
        bubbles: true,
        cancelable: true
      })
    );

    // Then the pane keeps following the moves
    expect(onMove).toHaveBeenLastCalledWith(200, -600);

    // When the drag is cancelled while outside
    spacer
      .element()
      .dispatchEvent(new PointerEvent('pointercancel', { pointerId: 1, pointerType: 'mouse', bubbles: true }));
    flush();

    // Then the drag is ended
    expect(onDrag).toHaveBeenLastCalledWith(false);
    await expect.element(spacer).not.toHaveAttribute('data-active');
  });

  it('moves the pane when dragging with a touch pointer', async () => {
    const { screen, onMove, onDrag } = await renderSpacer();

    // Given the drag handle inside the spacer is visible
    const handle = screen.getByRole('separator', { name: 'Resize' });
    await expect.element(handle).toBeVisible();
    expect(onMove).not.toHaveBeenCalled();

    // When a touch pointer presses the handle and drags
    handle.element().dispatchEvent(
      new PointerEvent('pointerdown', {
        pointerId: 1,
        pointerType: 'touch',
        clientX: 500,
        clientY: 200,
        bubbles: true,
        cancelable: true
      })
    );
    handle.element().dispatchEvent(
      new PointerEvent('pointermove', {
        pointerId: 1,
        pointerType: 'touch',
        clientX: 450,
        clientY: 200,
        bubbles: true,
        cancelable: true
      })
    );

    // Then the pane follows the move: unlike the carousel, touch resizes
    expect(onMove).toHaveBeenLastCalledWith(200, -50);
    expect(onDrag).toHaveBeenLastCalledWith(true);

    // When the touch pointer is lifted
    handle
      .element()
      .dispatchEvent(
        new PointerEvent('pointerup', { pointerId: 1, pointerType: 'touch', clientX: 450, bubbles: true })
      );
    flush();

    // Then the drag is ended
    expect(onDrag).toHaveBeenLastCalledWith(false);
  });

  it('moves the pane vertically when the spacer is vertical', async () => {
    const { screen, onMove, onDrag } = await renderSpacer({ orientation: 'vertical' });

    // Given the vertical drag handle inside the spacer is visible
    const handle = screen.getByRole('separator', { name: 'Resize' });
    await expect.element(handle).toBeVisible();
    expect(onMove).not.toHaveBeenCalled();

    // When the pointer presses the handle and is dragged upwards
    handle.element().dispatchEvent(
      new PointerEvent('pointerdown', {
        pointerId: 1,
        pointerType: 'mouse',
        clientX: 500,
        clientY: 300,
        bubbles: true,
        cancelable: true
      })
    );
    handle.element().dispatchEvent(
      new PointerEvent('pointermove', {
        pointerId: 1,
        pointerType: 'mouse',
        clientX: 500,
        clientY: 250,
        bubbles: true,
        cancelable: true
      })
    );

    // Then the pane follows the vertical movement only
    expect(onMove).toHaveBeenLastCalledWith(200, -50);
    expect(onDrag).toHaveBeenLastCalledWith(true);

    // When the pointer is released
    handle
      .element()
      .dispatchEvent(
        new PointerEvent('pointerup', { pointerId: 1, pointerType: 'mouse', clientY: 250, bubbles: true })
      );
    flush();

    // Then the drag is ended
    expect(onDrag).toHaveBeenLastCalledWith(false);
  });

  it('survives a capture loss reported by the drag handle', async () => {
    const { screen, onMove, onDrag } = await renderSpacer();

    // Given the drag handle inside the spacer is visible
    const spacer = screen.getByElement('sm-spacer');
    const handle = screen.getByRole('separator', { name: 'Resize' });
    await expect.element(handle).toBeVisible();
    expect(onMove).not.toHaveBeenCalled();

    // When the pointer presses the handle and starts dragging
    handle.element().dispatchEvent(
      new PointerEvent('pointerdown', {
        pointerId: 1,
        pointerType: 'mouse',
        clientX: 500,
        clientY: 200,
        bubbles: true,
        cancelable: true
      })
    );
    handle.element().dispatchEvent(
      new PointerEvent('pointermove', {
        pointerId: 1,
        pointerType: 'mouse',
        clientX: 400,
        clientY: 200,
        bubbles: true,
        cancelable: true
      })
    );

    // and the handle reports losing the pointer capture: on real touch input
    // the browser implicitly captures the pointer to the pressed handle, and
    // the spacer's first-move capture retargets it, so the handle fires this
    // event and it bubbles through the spacer
    handle
      .element()
      .dispatchEvent(new PointerEvent('lostpointercapture', { pointerId: 1, pointerType: 'mouse', bubbles: true }));

    // Then the drag survives a following move of the same pointer
    handle.element().dispatchEvent(
      new PointerEvent('pointermove', {
        pointerId: 1,
        pointerType: 'mouse',
        clientX: 350,
        clientY: 200,
        bubbles: true,
        cancelable: true
      })
    );
    expect(onMove).toHaveBeenLastCalledWith(200, -150);
    expect(onDrag).toHaveBeenLastCalledWith(true);

    // When the pointer is released
    handle
      .element()
      .dispatchEvent(
        new PointerEvent('pointerup', { pointerId: 1, pointerType: 'mouse', clientX: 350, bubbles: true })
      );
    flush();

    // Then the drag is ended
    expect(onDrag).toHaveBeenLastCalledWith(false);
    await expect.element(spacer).not.toHaveAttribute('data-active');
  });

  it('disarms a drag whose pointer leaves the spacer without being captured', async () => {
    const { screen, onMove, onDrag } = await renderSpacer();

    // Given the drag handle inside the spacer is visible
    const spacer = screen.getByElement('sm-spacer');
    const handle = screen.getByRole('separator', { name: 'Resize' });
    await expect.element(handle).toBeVisible();
    expect(onMove).not.toHaveBeenCalled();

    // When the pointer presses the handle and flicks out before the first
    // move: no move captured the drag, and the pointerup lands outside, so
    // only pointerleave is left to clear it
    handle.element().dispatchEvent(
      new PointerEvent('pointerdown', {
        pointerId: 1,
        pointerType: 'mouse',
        clientX: 500,
        clientY: 200,
        bubbles: true,
        cancelable: true
      })
    );
    spacer.element().dispatchEvent(new PointerEvent('pointerleave', { pointerId: 1, pointerType: 'mouse' }));

    // and a stale move of the same pointer follows
    spacer.element().dispatchEvent(
      new PointerEvent('pointermove', {
        pointerId: 1,
        pointerType: 'mouse',
        clientX: 300,
        clientY: 200,
        bubbles: true,
        cancelable: true
      })
    );

    // Then the pane does not move and the drag is fully ended, so the pane
    // width animation cannot stay disabled
    expect(onMove).not.toHaveBeenCalled();
    expect(onDrag).toHaveBeenLastCalledWith(false);
    await expect.element(spacer).not.toHaveAttribute('data-active');
  });

  it('snaps to the preferred width on double-click', async () => {
    const { screen, onMove } = await renderSpacer({ preferredWidth: 150 });

    // Given the drag handle inside the spacer is visible
    const handle = screen.getByRole('separator', { name: 'Resize' });
    await expect.element(handle).toBeVisible();
    expect(onMove).not.toHaveBeenCalled();

    // When the handle is double-clicked
    await userEvent.dblClick(handle);

    // Then the pane snaps to the preferred width
    expect(onMove).toHaveBeenCalledWith(150, 0);
  });

  it('drags again after a drag and a double-click', async () => {
    const { screen, onMove, onDrag } = await renderSpacer({ preferredWidth: 150 });

    // Given the drag handle inside the spacer is visible
    const spacer = screen.getByElement('sm-spacer');
    const handle = screen.getByRole('separator', { name: 'Resize' });
    await expect.element(handle).toBeVisible();
    expect(onMove).not.toHaveBeenCalled();

    // When the pointer presses the handle and is dragged to the left
    handle.element().dispatchEvent(
      new PointerEvent('pointerdown', {
        pointerId: 1,
        pointerType: 'mouse',
        clientX: 500,
        clientY: 200,
        bubbles: true,
        cancelable: true
      })
    );
    handle.element().dispatchEvent(
      new PointerEvent('pointermove', {
        pointerId: 1,
        pointerType: 'mouse',
        clientX: 400,
        clientY: 200,
        bubbles: true,
        cancelable: true
      })
    );
    expect(onMove).toHaveBeenLastCalledWith(200, -100);

    // and the pointer is released
    handle
      .element()
      .dispatchEvent(
        new PointerEvent('pointerup', { pointerId: 1, pointerType: 'mouse', clientX: 400, bubbles: true })
      );
    flush();
    expect(onDrag).toHaveBeenLastCalledWith(false);
    await expect.element(spacer).not.toHaveAttribute('data-active');

    // and the handle is double-clicked: the ended drag reset hasMoved, so the
    // preferred-width snap is still offered after dragging
    await userEvent.dblClick(handle);
    expect(onMove).toHaveBeenCalledWith(150, 0);

    // When the pointer presses the handle and is dragged again
    handle.element().dispatchEvent(
      new PointerEvent('pointerdown', {
        pointerId: 1,
        pointerType: 'mouse',
        clientX: 500,
        clientY: 200,
        bubbles: true,
        cancelable: true
      })
    );
    handle.element().dispatchEvent(
      new PointerEvent('pointermove', {
        pointerId: 1,
        pointerType: 'mouse',
        clientX: 450,
        clientY: 200,
        bubbles: true,
        cancelable: true
      })
    );
    expect(onMove).toHaveBeenLastCalledWith(200, -50);

    // and the pointer is released
    handle
      .element()
      .dispatchEvent(
        new PointerEvent('pointerup', { pointerId: 1, pointerType: 'mouse', clientX: 450, bubbles: true })
      );
    flush();

    // Then the second drag ends without leaving active state
    expect(onDrag).toHaveBeenLastCalledWith(false);
    await expect.element(spacer).not.toHaveAttribute('data-active');
  });

  it('ignores pointers that have not pressed the spacer', async () => {
    const { screen, onMove, onDrag } = await renderSpacer();

    // Given the drag handle inside the spacer is visible
    const spacer = screen.getByElement('sm-spacer');
    const handle = screen.getByRole('separator', { name: 'Resize' });
    await expect.element(handle).toBeVisible();

    // When the pointer only moves over the spacer without pressing it
    spacer.element().dispatchEvent(
      new PointerEvent('pointermove', {
        pointerId: 1,
        pointerType: 'mouse',
        clientX: 400,
        clientY: 200,
        bubbles: true,
        cancelable: true
      })
    );

    // Then the pane does not move and nothing is activated
    expect(onMove).not.toHaveBeenCalled();
    expect(onDrag).not.toHaveBeenCalled();
    await expect.element(spacer).not.toHaveAttribute('data-active');
  });
});
