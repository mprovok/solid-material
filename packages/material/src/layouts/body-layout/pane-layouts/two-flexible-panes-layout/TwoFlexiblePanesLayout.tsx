import type { FlowComponent } from 'solid-js';

import { Show, children, createMemo } from 'solid-js';

import styles from './TwoFlexiblePanesLayout.module.css';

export interface TwoFlexiblePanesLayoutProps {
  rounded?: boolean;
  class?: string | undefined;
}

export const TwoFlexiblePanesLayout: FlowComponent<TwoFlexiblePanesLayoutProps> = props => {
  const panes = children(() => props.children);
  const visiblePanesCount = createMemo(() => panes.toArray().filter(item => item !== undefined).length);

  return (
    <sm-body-layout data-rounded={props.rounded} class={[styles['layout'], props.class]}>
      <div class={styles['pane']}>{panes.toArray()[0]}</div>
      <Show when={visiblePanesCount() > 1}>
        <div class={styles['pane']}>{panes.toArray()[1]}</div>
      </Show>
    </sm-body-layout>
  );
};
