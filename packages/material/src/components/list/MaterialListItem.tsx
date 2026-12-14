import type { JSX } from '@solidjs/web';
import type { FlowComponent } from 'solid-js';

import { dynamic } from '@solidjs/web';
import { Show, createMemo, createUniqueId, useContext } from 'solid-js';

import { MaterialFocusRing } from '../focus-ring/MaterialFocusRing';
import { MaterialRipple } from '../ripple/MaterialRipple';
import { Span } from '../typography/Typography';

import { MaterialListSelectableContext } from './MaterialList';

import styles from './MaterialListItem.module.css';

export type MaterialListItemAlignment = 'top' | 'center';

export interface MaterialListItemProps {
  overlineText?: JSX.Element;
  supportingText?: JSX.Element;
  trailingText?: JSX.Element;

  start?: JSX.Element;
  end?: JSX.Element;

  align?: MaterialListItemAlignment;

  selected?: boolean;
  disabled?: boolean;
  onClick?: (event: PointerEvent) => void;

  // Links
  href?: string;
  target?: '_self' | '_blank' | '_parent' | '_top';
  download?: string;
  transition?: string;

  ariaLabel?: string;
}

type MaterialListItemType = 'link' | 'button' | 'text';

const ELEMENTS: Record<MaterialListItemType, string> = {
  link: 'a',
  button: 'button',
  text: 'div'
};

export const MaterialListItem: FlowComponent<MaterialListItemProps> = props => {
  const getType = () => {
    if (props.href !== undefined) {
      return 'link';
    } else if (props.onClick) {
      return 'button';
    }
    return 'text';
  };

  // oxlint-disable-next-line no-unassigned-vars
  let ref!: HTMLDivElement;

  const isInteractive = () => props.disabled !== true && getType() !== 'text';

  const isSelectable = useContext(MaterialListSelectableContext);

  const id = createUniqueId();

  const Content = dynamic(() => ELEMENTS[getType()]);

  // Memoize to keep a single instance at the same owner position in SSR and hydration
  const overlineText = createMemo(() => props.overlineText);
  const supportingText = createMemo(() => props.supportingText);
  const trailingText = createMemo(() => props.trailingText);
  const start = createMemo(() => props.start);
  const end = createMemo(() => props.end);

  return (
    <sm-list-element
      data-selected={isSelectable && props.selected}
      data-disabled={props.disabled}
      data-interactive={isInteractive()}
      data-align={props.align}
      role={isSelectable ? 'option' : 'listitem'}
      inert={props.disabled}
      aria-label={props.ariaLabel}
      aria-labelledby={props.ariaLabel === undefined && props.children !== undefined ? id : undefined}
      aria-selected={isSelectable ? Boolean(props.selected).toString() : undefined}
      class={styles['item']}
    >
      <Content
        disabled={props.disabled}
        tabindex={isInteractive() ? 0 : -1}
        type={getType() === 'button' ? 'button' : undefined}
        href={props.href}
        target={props.target}
        download={props.download}
        state={props.transition !== undefined ? JSON.stringify({ transition: props.transition }) : undefined}
        class={styles['content']}
        ref={ref}
        onClick={(event: PointerEvent) => props.onClick?.(event)}
      >
        <MaterialFocusRing attachTo={ref} inward />
        <Show when={isInteractive()}>
          <MaterialRipple attachTo={ref} disabled={props.disabled} />
        </Show>
        <Show when={start()}>
          <div slot="start">{start()}</div>
        </Show>
        <Show when={props.children !== undefined || overlineText() !== undefined || supportingText() !== undefined}>
          <div class={styles['text']}>
            <Show when={overlineText()}>
              <Span role="label" size="small" class={styles['overline']}>
                {overlineText()}
              </Span>
            </Show>
            <Span role="body" size="large" id={id} class={styles['label']}>
              {props.children}
            </Span>
            <Show when={supportingText()}>
              <Span role="body" size="medium" class={styles['supporting-text']}>
                {supportingText()}
              </Span>
            </Show>
          </div>
        </Show>
        <Show when={trailingText()}>
          <Span role="label" size="small" class={styles['trailing-supporting-text']}>
            {trailingText()}
          </Span>
        </Show>
        <Show when={end()}>
          <div slot="end">{end()}</div>
        </Show>
      </Content>
    </sm-list-element>
  );
};
