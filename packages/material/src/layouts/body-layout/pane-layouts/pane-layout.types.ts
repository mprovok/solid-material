import type { MaterialBodyLayoutWithDragHandleProps } from '../MaterialBodyLayout.types';

export interface PaneLayoutProps extends MaterialBodyLayoutWithDragHandleProps {
  maximumWidth: number;
  class?: string | undefined;
}

// Variant layouts that do spacer-centering math with the margin
export interface TwoPaneLayoutProps extends PaneLayoutProps {
  margin: [number, number];
}

export interface FixedAndFlexiblePaneLayoutProps extends PaneLayoutProps {
  width: number;
  snapWidths: number[];
  preferredWidth?: number;
}
