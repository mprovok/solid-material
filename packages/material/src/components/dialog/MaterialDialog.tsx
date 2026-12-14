import '@material/web/dialog/dialog.js';
import type { JSX } from '@solidjs/web';
import type { FlowComponent } from 'solid-js';

import { createMediaQuery } from '@solid-primitives/media';
import { dynamic } from '@solidjs/web';
import { Show, createMemo } from 'solid-js';

import type { MaterialIconSvg } from '../icon/MaterialIcon.types';

import { MaterialIconButton } from '../icon-button/MaterialIconButton';

import styles from './MaterialDialog.module.css';

import CloseIcon from '@solidmaterial/icons/400/outlined/close.svg';

export interface MaterialDialogProps {
  open: boolean;
  icon?: MaterialIconSvg;
  title?: string;
  ariaLabel?: string;
  actions?: JSX.Element[];
  closeButton?: boolean;
  closebuttonAriaLabel?: string;
  alert?: boolean;
  onClose?: (event: Event) => void;
}

export const MaterialDialog: FlowComponent<MaterialDialogProps> = props => {
  // oxlint-disable-next-line no-unassigned-vars
  let ref!: HTMLDialogElement;

  const onClickCloseButton = () => ref?.close();

  const prefersReducedMotion = createMediaQuery('(prefers-reduced-motion: reduce)');

  const OptionalIcon = dynamic(() => props.icon);

  // Memoize to keep a single instance at the same owner position in SSR and hydration
  const actions = createMemo(() => props.actions);

  return (
    <Show when={props.open}>
      <md-dialog
        ref={ref}
        class={styles['dialog']}
        open=""
        quick={prefersReducedMotion()}
        no-focus-trap={props.closeButton}
        type={props.alert === true ? 'alert' : undefined}
        aria-label={props.ariaLabel}
        onClosed={(event: Event) => props.onClose?.(event)}
      >
        <OptionalIcon slot="icon" />
        <Show when={props.title}>
          <div slot="headline">
            <span>{props.title}</span>
            <Show when={props.closeButton}>
              <MaterialIconButton
                variant="text"
                icon={CloseIcon}
                ariaLabel={props.closebuttonAriaLabel}
                onClick={onClickCloseButton}
              />
            </Show>
          </div>
        </Show>
        <div slot="content">{props.children}</div>
        <Show when={(actions() ?? []).length > 0}>
          <div slot="actions">{actions()}</div>
        </Show>
      </md-dialog>
    </Show>
  );
};
