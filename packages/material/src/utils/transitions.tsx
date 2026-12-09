import type { TransitionMode } from '@solid-primitives/transition-group';
import type { BeforeLeaveEventArgs } from '@solidjs/router';
import type { JSX } from '@solidjs/web';
import type { FlowComponent } from 'solid-js';

import { resolveFirst } from '@solid-primitives/refs';
import { createSwitchTransition } from '@solid-primitives/transition-group';
import { useBeforeLeave } from '@solidjs/router';

/**
 * Enable animated transitions between pages using the View Transitions API
 *
 * Use the 'transition' key from the navigation state to specify the
 * view transition to use.
 */
export const enableViewTransitions = (): void => {
  useBeforeLeave((event: BeforeLeaveEventArgs) => {
    // Do not prevent default navigation if browser does not support
    // View Transition API
    if (document.startViewTransition === undefined) {
      return;
    }

    event.preventDefault();

    // Use the 'transition' key from the navigation state to specify
    // the view transition to use
    // oxlint-disable-next-line no-unsafe-type-assertion
    const state = event.options?.state as Record<string, unknown> | undefined;
    const transition = state?.['transition'];

    document.startViewTransition({
      update: () => event.retry(true),
      // oxlint-disable-next-line unicorn/no-null
      types: typeof transition === 'string' ? [transition] : null
    });
  });
};

export interface TransitionProps {
  mode?: TransitionMode;
}

/**
 * A component which adds or removes the data-show attribute to its
 * children when they are added or removed from the component tree
 *
 * Entering or exiting the tree ends when the CSS transitions of the
 * child element have ended or have been canceled.
 */
export const Transition: FlowComponent<TransitionProps> = props => {
  const transition = createSwitchTransition<HTMLElement | null>(
    resolveFirst(
      () => props.children,
      (item: JSX.Element): item is HTMLElement => item instanceof HTMLElement
    ),
    {
      mode: props.mode ?? 'parallel',
      appear: true,
      onEnter(el, done) {
        queueMicrotask(() => {
          if (!el.parentNode) {
            done();
            return;
          }

          el.dataset['show'] = '';
          el.addEventListener('transitionend', done, { once: true });
          el.addEventListener('transitioncancel', done, { once: true });
        });
      },
      onExit(el, done) {
        if (!el.parentNode) {
          done();
          return;
        }

        delete el.dataset['show'];

        // When the shown state was never computed (show flipped before the
        // first paint), the browser starts no transition and the events below
        // never fire. Settle the exit once a style pass has had the chance.
        let started = false;
        let settled = false;
        const finish = () => {
          if (!settled) {
            settled = true;
            done();
          }
        };
        el.addEventListener(
          'transitionrun',
          () => {
            started = true;
          },
          { once: true }
        );
        el.addEventListener('transitionend', finish, { once: true });
        el.addEventListener('transitioncancel', finish, { once: true });
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            if (!started) {
              finish();
            }
          });
        });
      }
    }
  );

  return <>{transition()}</>;
};
