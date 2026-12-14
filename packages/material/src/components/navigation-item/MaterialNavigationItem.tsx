import type { VoidComponent } from 'solid-js';

import { dynamic } from '@solidjs/web';

import type { MaterialIconSvg } from '../icon/MaterialIcon.types';

import { MaterialBadge } from '../badge/MaterialBadge';
import { MaterialFocusRing } from '../focus-ring/MaterialFocusRing';
import { MaterialRipple } from '../ripple/MaterialRipple';

import styles from './MaterialNavigationItem.module.css';

export const isEnabledNavigationItem = (target: EventTarget): target is HTMLAnchorElement =>
  target instanceof HTMLAnchorElement && target.dataset['disabled'] !== '';

export type MaterialNavigationItemType = {
  label: string;
  icon: MaterialIconSvg;
  activeIcon: MaterialIconSvg;
  end?: boolean;
  badge?: {
    value: string | number;
    ariaLabel?: string;
  };
  disabled?: boolean;
  ariaLabel?: string;

  // Links
  href: string;
  target?: '_self' | '_blank' | '_parent' | '_top';
};

export interface MaterialNavigationItemProps extends MaterialNavigationItemType {
  expanded?: boolean;
  ariaControls?: string;
}

export const MaterialNavigationItem: VoidComponent<MaterialNavigationItemProps> = props => {
  // oxlint-disable-next-line no-unassigned-vars
  let refAnchor!: HTMLAnchorElement;
  // oxlint-disable-next-line no-unassigned-vars
  let refIndicator!: HTMLDivElement;

  const ariaLabel = () => props.ariaLabel ?? props.label;

  const ActiveIcon = dynamic(() => props.activeIcon);
  const InactiveIcon = dynamic(() => props.icon);

  return (
    <a
      ref={refAnchor}
      href={props.href}
      target={props.target}
      state={JSON.stringify({ transition: 'top-level' })}
      role="menuitem"
      tabindex={props.disabled === true ? -1 : 0}
      data-end={props.end}
      data-disabled={props.disabled}
      data-expanded={props.expanded}
      aria-label={props.badge?.ariaLabel !== undefined ? `[${ariaLabel()}] ${props.badge?.ariaLabel}` : ariaLabel()}
      aria-controls={props.ariaControls}
      class={styles['button']}
    >
      <MaterialFocusRing attachTo={refAnchor} />
      <div ref={refIndicator} class={styles['indicator']}>
        <MaterialRipple attachTo={refIndicator} disabled={props.disabled} />
        <div class={styles['icon']}>
          <MaterialBadge value={props.badge?.value} ariaLabel={props.badge?.ariaLabel}>
            <ActiveIcon class={styles['active']} aria-hidden="true" />
            <InactiveIcon class={styles['inactive']} aria-hidden="true" />
          </MaterialBadge>
        </div>
        <span class={styles['indicator-label']}>{props.label}</span>
      </div>
      <div class={styles['label-wrapper']}>
        <span class={styles['label']}>{props.label}</span>
      </div>
    </a>
  );
};
