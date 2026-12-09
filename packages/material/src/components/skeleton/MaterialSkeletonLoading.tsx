import type { JSX } from '@solidjs/web';
import type { FlowComponent, VoidComponent } from 'solid-js';

import { Loading, createSignal, onSettled } from 'solid-js';

import { MaterialSkeleton } from './MaterialSkeleton';

export interface MaterialSkeletonLoadingProps {
  /**
   * Declared pending: while true, the pulse shows even when the children's
   * async reads are not, for holds the caller runs outside this boundary.
   * The boundary's own pendings take over from each write until the next
   * change to this prop.
   */
  show?: boolean;
  /**
   * Sets the size the pulse covers while pending. Never visible — the
   * skeleton's styles hide it under the pulse until the content lands.
   */
  placeholder: JSX.Element;
  /**
   * A dependency list for reloads (the `on` of `<Loading>`): a value, not an
   * accessor — `on={source()}`, not `on={source}`. When it changes and the
   * new content is not ready, the skeleton shows again while it loads.
   * Without it, later pendings keep the current content.
   */
  on?: unknown;
}

/**
 * The boundary's fallback: mounts once per pending flight and brackets it
 * for the skeleton. The wrapper keeps the sizing placeholder out of the
 * accessibility tree.
 */
const PendingMark: VoidComponent<{ placeholder: JSX.Element; onPending: (pending: boolean) => void }> = props => {
  onSettled(() => {
    props.onPending(true);
    return () => props.onPending(false);
  });

  return <div aria-hidden="true">{props.placeholder}</div>;
};

/**
 * Wraps async content in a skeleton: while the children's async reads are
 * pending, a pulse covers the placeholder-sized box; when they settle, the
 * content swaps in and the pulse fades over it.
 */
export const MaterialSkeletonLoading: FlowComponent<MaterialSkeletonLoadingProps> = props => {
  const [pending, setPending] = createSignal(() => props.show ?? false);

  return (
    <MaterialSkeleton show={pending()}>
      <Loading fallback={<PendingMark placeholder={props.placeholder} onPending={setPending} />} on={props.on}>
        {props.children}
      </Loading>
    </MaterialSkeleton>
  );
};
