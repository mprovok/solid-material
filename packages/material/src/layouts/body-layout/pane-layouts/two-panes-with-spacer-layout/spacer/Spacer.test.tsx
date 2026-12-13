import type { VoidComponent } from 'solid-js';

import { render } from '@solidjs/testing-library';
import { createSignal, flush } from 'solid-js';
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
const SpacerFixture: VoidComponent<SpacerFixtureProps> = props => {
  // The keyboard snapping reads the position prop, so track it like the
  // real pane layout does: drags report the position at press time plus a
  // delta, snaps report the absolute target plus 0. Writes arrive from
  // pointer callbacks that run under an owner scope, so the signal must
  // opt into owned writes
  const [position, setPosition] = createSignal(props.spacer.position, { ownedWrite: true });

  return (
    <div style={{ height: '400px', 'padding-inline': '1rem' }}>
      <Spacer
        {...props.spacer}
        position={position()}
        maximum={props.spacer.maximum}
        snapWidths={props.spacer.snapWidths}
        onMove={(movedPosition, delta) => {
          props.onMove(movedPosition, delta);
          setPosition(Math.max(0, Math.min(props.spacer.maximum, movedPosition + delta)));
        }}
        onDrag={props.onDrag}
      />
    </div>
  );
};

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

  it('ends the drag when the spacer loses its own capture', async () => {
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
    expect(onMove).toHaveBeenLastCalledWith(200, -100);

    // and the spacer itself reports losing the pointer capture
    spacer
      .element()
      .dispatchEvent(new PointerEvent('lostpointercapture', { pointerId: 1, pointerType: 'mouse', bubbles: true }));
    flush();

    // Then the drag is ended and a stale move of the same pointer is ignored
    expect(onDrag).toHaveBeenLastCalledWith(false);
    await expect.element(spacer).not.toHaveAttribute('data-active');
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
    expect(onMove).toHaveBeenLastCalledWith(200, -100);
  });

  it('keeps dragging through the release of a pointer that did not win the drag', async () => {
    const { screen, onMove, onDrag } = await renderSpacer();

    // Given the drag handle inside the spacer is visible
    const spacer = screen.getByElement('sm-spacer');
    const handle = screen.getByRole('separator', { name: 'Resize' });
    await expect.element(handle).toBeVisible();

    // When the first pointer presses the handle and starts dragging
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
    flush();

    // and a second pointer presses the handle and takes over the drag
    handle.element().dispatchEvent(
      new PointerEvent('pointerdown', {
        pointerId: 2,
        pointerType: 'mouse',
        clientX: 600,
        clientY: 200,
        bubbles: true,
        cancelable: true
      })
    );

    // and the first pointer releases
    handle
      .element()
      .dispatchEvent(
        new PointerEvent('pointerup', { pointerId: 1, pointerType: 'mouse', clientX: 400, bubbles: true })
      );
    flush();

    // Then the drag stays active on the second pointer: the loser's release
    // must not end it
    expect(onDrag).not.toHaveBeenCalledWith(false);
    await expect.element(spacer).toHaveAttribute('data-active');

    // and the second pointer keeps driving the pane from its own press
    handle.element().dispatchEvent(
      new PointerEvent('pointermove', {
        pointerId: 2,
        pointerType: 'mouse',
        clientX: 550,
        clientY: 200,
        bubbles: true,
        cancelable: true
      })
    );
    expect(onMove).toHaveBeenLastCalledWith(100, -50);

    // When the second pointer is released
    handle
      .element()
      .dispatchEvent(
        new PointerEvent('pointerup', { pointerId: 2, pointerType: 'mouse', clientX: 550, bubbles: true })
      );
    flush();

    // Then the drag is ended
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
    // The second drag starts from the width the double-click snapped to
    expect(onMove).toHaveBeenLastCalledWith(150, -50);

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

  it('walks the snap widths with the arrow keys from an arbitrary position', async () => {
    const { screen, onMove } = await renderSpacer({ position: 150 });

    // Given the drag handle inside the spacer is visible
    const handle = screen.getByRole('separator', { name: 'Resize' });
    await expect.element(handle).toBeVisible();
    expect(onMove).not.toHaveBeenCalled();

    // When the handle is activated with the keyboard
    await userEvent.click(handle);
    await userEvent.keyboard('{Enter}');

    // and the arrow keys walk the snap widths: stepping away from the
    // arbitrary position inserts it into the snap list to anchor the first
    // step, and later steps walk the plain snap widths
    await userEvent.keyboard('{ArrowRight}');
    await userEvent.keyboard('{ArrowLeft}');
    await userEvent.keyboard('{ArrowRight}');

    // Then the position snaps 150 -> 300 -> 100 -> 300
    expect(onMove).toHaveBeenNthCalledWith(1, 300, 0);
    expect(onMove).toHaveBeenNthCalledWith(2, 100, 0);
    expect(onMove).toHaveBeenNthCalledWith(3, 300, 0);
  });

  it('snaps with the arrow keys after dragging to a position between snaps', async () => {
    const { screen, onMove, onDrag } = await renderSpacer();

    // Given the drag handle inside the spacer is visible
    const handle = screen.getByRole('separator', { name: 'Resize' });
    await expect.element(handle).toBeVisible();
    expect(onMove).not.toHaveBeenCalled();

    // When the pointer drags the handle 20px to the left and releases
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
        clientX: 480,
        clientY: 200,
        bubbles: true,
        cancelable: true
      })
    );
    handle
      .element()
      .dispatchEvent(
        new PointerEvent('pointerup', { pointerId: 1, pointerType: 'mouse', clientX: 480, bubbles: true })
      );
    flush();
    expect(onMove).toHaveBeenLastCalledWith(200, -20);
    expect(onDrag).toHaveBeenLastCalledWith(false);

    // and the handle is activated with the keyboard: the ended drag reset
    // hasMoved, so activation is still offered
    await userEvent.click(handle);
    await userEvent.keyboard('{Enter}');

    // and the arrow keys snap from the dragged position, which the snap
    // list only knows by inserting it before computing the next step
    await userEvent.keyboard('{ArrowRight}');
    await userEvent.keyboard('{ArrowLeft}');

    // Then the position snaps 180 -> 300 -> 100
    expect(onMove).toHaveBeenNthCalledWith(2, 300, 0);
    expect(onMove).toHaveBeenNthCalledWith(3, 100, 0);
    expect(onDrag).toHaveBeenLastCalledWith(false);
  });

  it('stops moving left at the leftmost snap width after dragging past it', async () => {
    const { screen, onMove } = await renderSpacer({ position: 110 });

    // Given the drag handle inside the spacer is visible
    const handle = screen.getByRole('separator', { name: 'Resize' });
    await expect.element(handle).toBeVisible();
    expect(onMove).not.toHaveBeenCalled();

    // When the pointer drags the handle 20px to the left and releases,
    // landing below the leftmost snap width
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
        clientX: 480,
        clientY: 200,
        bubbles: true,
        cancelable: true
      })
    );
    handle
      .element()
      .dispatchEvent(
        new PointerEvent('pointerup', { pointerId: 1, pointerType: 'mouse', clientX: 480, bubbles: true })
      );
    flush();
    expect(onMove).toHaveBeenLastCalledWith(110, -20);

    // and the handle is activated with the keyboard and ArrowRight snaps up
    // to the leftmost snap width
    await userEvent.click(handle);
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard('{ArrowRight}');

    // Then the position is on the leftmost snap width
    expect(onMove).toHaveBeenNthCalledWith(2, 100, 0);

    // When ArrowLeft is pressed on the leftmost snap width
    await userEvent.keyboard('{ArrowLeft}');

    // Then the spacer does not move: hiding the pane is a snap width the
    // pane layout itself adds, not the spacer
    expect(onMove).toHaveBeenCalledTimes(2);
  });

  it('snaps vertically with the up and down arrow keys', async () => {
    const { screen, onMove } = await renderSpacer({ orientation: 'vertical' });

    // Given the vertical drag handle inside the spacer is visible
    const handle = screen.getByRole('separator', { name: 'Resize' });
    await expect.element(handle).toBeVisible();
    expect(onMove).not.toHaveBeenCalled();

    // When the handle is activated with the keyboard and the arrow keys
    // snap down and up
    await userEvent.click(handle);
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard('{ArrowDown}');
    await userEvent.keyboard('{ArrowUp}');

    // Then the position snaps 200 -> 100 -> 300: ArrowDown steps below the
    // pressed position and ArrowUp back above it
    expect(onMove).toHaveBeenNthCalledWith(1, 100, 0);
    expect(onMove).toHaveBeenNthCalledWith(2, 300, 0);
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
