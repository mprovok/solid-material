import '@material/web/tabs/primary-tab.js';
import '@material/web/tabs/secondary-tab.js';
import type { ParentComponent } from 'solid-js';

import { dynamic } from '@solidjs/web';
import { children } from 'solid-js';

import type { MaterialIconSvg } from '../icon/MaterialIcon.types';

export type MaterialTabVariant = 'primary' | 'secondary';

export interface MaterialTabProps {
  variant: MaterialTabVariant;
  icon?: MaterialIconSvg;
  ariaLabel?: string;
  ariaControls?: string;
  id?: string;

  /** Whether this tab is the active tab of its set; rendered as a data
      attribute so the pre-upgrade active underline can be styled. */
  active?: boolean;

  // Only applies to tabs of variant `primary`
  inlineIcon?: boolean;
}

const MaterialPrimaryTab: ParentComponent<MaterialTabProps> = props => {
  const hasIcon = () => props.icon !== undefined;
  const tabChildren = children(() => props.children);
  const OptionalIcon = dynamic(() => props.icon);

  return (
    <md-primary-tab
      has-icon={hasIcon()}
      icon-only={tabChildren() === undefined}
      id={props.id}
      aria-label={props.ariaLabel}
      aria-controls={props.ariaControls}
      inline-icon={props.inlineIcon}
      data-active={props.active}
    >
      <OptionalIcon slot="icon" />
      {tabChildren()}
    </md-primary-tab>
  );
};

const MaterialSecondaryTab: ParentComponent<MaterialTabProps> = props => {
  const hasIcon = () => props.icon !== undefined;
  const tabChildren = children(() => props.children);
  const OptionalIcon = dynamic(() => props.icon);

  return (
    <md-secondary-tab
      has-icon={hasIcon()}
      icon-only={tabChildren() === undefined}
      id={props.id}
      aria-label={props.ariaLabel}
      aria-controls={props.ariaControls}
      data-active={props.active}
    >
      <OptionalIcon slot="icon" />
      {tabChildren()}
    </md-secondary-tab>
  );
};

const tabs: Record<MaterialTabVariant, ParentComponent<MaterialTabProps>> = {
  primary: MaterialPrimaryTab,
  secondary: MaterialSecondaryTab
};

export const MaterialTab: ParentComponent<MaterialTabProps> = props => {
  const Tab = dynamic(() => tabs[props.variant]);

  return <Tab {...props} />;
};
