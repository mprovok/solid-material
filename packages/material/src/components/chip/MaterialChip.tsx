import '@material/web/chips/assist-chip.js';
import '@material/web/chips/filter-chip.js';
import '@material/web/chips/input-chip.js';
import '@material/web/chips/suggestion-chip.js';
import type { FlowComponent } from 'solid-js';

import { dynamic } from '@solidjs/web';
import { Match, Show, Switch, createSignal } from 'solid-js';

import type { MaterialIconSvg } from '../icon/MaterialIcon.types';

export type MaterialChipVariant = 'assist' | 'filter' | 'input' | 'suggestion';

export interface MaterialChipProps {
  variant: MaterialChipVariant;

  ariaLabel?: string;
  disabled?: boolean;
  alwaysFocusable?: boolean;
  icon?: MaterialIconSvg;

  // Not used by filter chips
  href?: string;
  target?: '_self' | '_blank' | '_parent' | '_top';

  onClick?: (event: PointerEvent) => void;

  // Not used by input chips
  elevated?: boolean;

  // Used by filter chips only
  selectedIcon?: MaterialIconSvg;

  // Used by input chips only
  avatar?: boolean;
  removeOnly?: boolean;

  // Used by filter and input chips
  selected?: boolean;
  onRemove?: (event: Event) => void;
}

interface LinkChipProps {
  href?: string;
  target?: '_self' | '_blank' | '_parent' | '_top';
}

interface BaseChipProps {
  icon?: MaterialIconSvg;
  ariaLabel?: string;
  disabled?: boolean;
  alwaysFocusable?: boolean;
  onUpdateFocus?: (event: Event) => void;
  onClick?: (event: PointerEvent) => void;
}

interface MaterialAssistChipProps extends BaseChipProps, LinkChipProps {
  elevated?: boolean;
}

interface MaterialSuggestionChipProps extends BaseChipProps, LinkChipProps {
  elevated?: boolean;
}

interface MaterialFilterChipProps extends BaseChipProps {
  selected?: boolean;
  selectedIcon?: MaterialIconSvg;
  elevated?: boolean;
  onRemove?: (event: Event) => void;
}

interface MaterialInputChipProps extends BaseChipProps, LinkChipProps {
  selected?: boolean;
  avatar?: boolean;
  removeOnly?: boolean;
  onRemove?: (event: Event) => void;
}

/**
 * A chip which represents an action
 */
const MaterialAssistChip: FlowComponent<MaterialAssistChipProps> = props => {
  const Icon = dynamic(() => props.icon);
  const hasIcon = () => props.icon !== undefined;

  return (
    <md-assist-chip
      aria-label={props.ariaLabel}
      disabled={props.disabled}
      always-focusable={props.alwaysFocusable}
      has-icon={hasIcon()}
      elevated={props.elevated}
      href={props.href}
      target={props.target}
      onUpdateFocus={(event: Event) => props.onUpdateFocus?.(event)}
      onClick={(event: PointerEvent) => props.onClick?.(event)}
    >
      {props.children}
      <Show when={hasIcon()}>
        <Icon slot="icon" />
      </Show>
    </md-assist-chip>
  );
};

/**
 * A chip which is used to filter content
 *
 * Can be used as an alternative to toggle buttons and checkboxes.
 */
const MaterialFilterChip: FlowComponent<MaterialFilterChipProps> = props => {
  const Icon = dynamic(() => props.icon);
  const SelectedIcon = dynamic(() => props.selectedIcon);
  const [isSelected, setIsSelected] = createSignal(() => Boolean(props.selected));

  const hasIcon = () => props.icon !== undefined && !isSelected();
  const hasSelectedIcon = () => props.selectedIcon !== undefined && isSelected();

  const onClick = (event: PointerEvent) => {
    setIsSelected(value => !value);
    props.onClick?.(event);
  };

  return (
    <md-filter-chip
      aria-label={props.ariaLabel}
      disabled={props.disabled}
      always-focusable={props.alwaysFocusable}
      has-icon={hasIcon()}
      selected={isSelected()}
      has-selected-icon={hasSelectedIcon()}
      elevated={props.elevated}
      removable={props.onRemove !== undefined}
      onRemove={(event: Event) => props.onRemove?.(event)}
      onClick={onClick}
    >
      {props.children}
      <Switch>
        <Match when={hasIcon()}>
          <Icon slot="icon" />
        </Match>
        <Match when={hasSelectedIcon()}>
          <SelectedIcon slot="selected-icon" />
        </Match>
      </Switch>
    </md-filter-chip>
  );
};

/**
 * A chip which represents input from the user like options in a search bar
 */
const MaterialInputChip: FlowComponent<MaterialInputChipProps> = props => {
  const Icon = dynamic(() => props.icon);
  const hasIcon = () => props.icon !== undefined;

  return (
    <md-input-chip
      aria-label={props.ariaLabel}
      disabled={props.disabled}
      always-focusable={props.alwaysFocusable}
      has-icon={hasIcon()}
      selected={props.selected}
      avatar={props.avatar}
      remove-only={props.removeOnly}
      href={props.href}
      target={props.target}
      onRemove={(event: Event) => props.onRemove?.(event)}
      onClick={(event: PointerEvent) => props.removeOnly !== true && props.onClick?.(event)}
    >
      {props.children}
      <Show when={hasIcon()}>
        <Icon slot="icon" />
      </Show>
    </md-input-chip>
  );
};

/**
 * A chip used for dynamically generated suggestions
 */
const MaterialSuggestionChip: FlowComponent<MaterialSuggestionChipProps> = props => {
  const Icon = dynamic(() => props.icon);
  const hasIcon = () => props.icon !== undefined;

  return (
    <md-suggestion-chip
      aria-label={props.ariaLabel}
      disabled={props.disabled}
      always-focusable={props.alwaysFocusable}
      has-icon={hasIcon()}
      elevated={props.elevated}
      href={props.href}
      target={props.target}
      onClick={(event: PointerEvent) => props.onClick?.(event)}
    >
      {props.children}
      <Show when={hasIcon()}>
        <Icon slot="icon" />
      </Show>
    </md-suggestion-chip>
  );
};

const chips: Record<MaterialChipVariant, FlowComponent<MaterialChipProps>> = {
  assist: MaterialAssistChip,
  filter: MaterialFilterChip,
  input: MaterialInputChip,
  suggestion: MaterialSuggestionChip
};

export const MaterialChip: FlowComponent<MaterialChipProps> = props => {
  const Chip = dynamic(() => chips[props.variant]);

  return <Chip {...props} />;
};
