import type { MaterialButtonProps } from '@solidmaterial/material/components/button';
import type { MaterialIconSvg } from '@solidmaterial/material/components/icon';
import type { FlowProps, VoidComponent } from 'solid-js';

import { dynamic } from '@solidjs/web';
import { MaterialButton } from '@solidmaterial/material/components/button';
import { H1, Span } from '@solidmaterial/material/components/typography';
import { Show } from 'solid-js';

import styles from './EmptyState.module.css';

export interface EmptyStateProps {
  label: string;
  supportingText?: string;
  icon?: MaterialIconSvg;
  action?: FlowProps<MaterialButtonProps>;
}

export const EmptyState: VoidComponent<EmptyStateProps> = props => {
  const Icon = dynamic(() => props.icon);

  return (
    <main class={styles['container']}>
      <Show when={props.icon}>
        <Icon width="40" height="40" fill="currentColor" aria-hidden="true" />
      </Show>
      <H1 role="headline" size="medium">
        {props.label}
      </H1>
      <Show when={props.supportingText}>
        <Span role="body" size="medium">
          {props.supportingText}
        </Span>
      </Show>
      <Show when={props.action}>{action => <MaterialButton {...action()} />}</Show>
    </main>
  );
};
