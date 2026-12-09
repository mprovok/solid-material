import type { VoidComponent } from 'solid-js';

import { createMemo, createSignal } from 'solid-js';
import { createJSXDecorator } from 'storybook-solidjs-vite';

import preview from '../../../.storybook/preview';
import { MaterialButton } from '../button/MaterialButton';

import { MaterialSkeletonLoading } from './MaterialSkeletonLoading';
import { MaterialSkeletonManager } from './MaterialSkeletonManager';

const meta = preview.meta({
  title: 'Components/MaterialSkeletonLoading',
  component: MaterialSkeletonLoading,
  decorators: [
    createJSXDecorator(Story => (
      <MaterialSkeletonManager>
        <Story />
      </MaterialSkeletonManager>
    ))
  ],
  globals: {
    backgrounds: {
      value: 'surface'
    }
  }
});

const Placeholder: VoidComponent = () => <div style={{ width: '200px', height: '100px' }} />;

type Flight = { promise: Promise<string> };

const Load: VoidComponent<{ flight: Flight }> = props => {
  // The boundary catches the pending read of `flight`: an accessor read
  // inside the boundary's subtree is what suspends (a promise-valued memo).
  const data = createMemo(async () => props.flight.promise);
  return (
    <div style={{ width: '200px', height: '100px', padding: '1rem', 'box-sizing': 'border-box' }}>
      <span>{data()}</span>
    </div>
  );
};

const startLoad = (ms: number, value = 'Loaded'): Flight => {
  // A promise that never settles keeps a story pending indefinitely
  const { promise, resolve } = Promise.withResolvers<string>();
  if (ms !== Number.POSITIVE_INFINITY) {
    setTimeout(() => resolve(value), ms);
  }
  return { promise };
};

const never = startLoad(Number.POSITIVE_INFINITY);

export const Pending = meta.story({
  render: () => (
    <MaterialSkeletonLoading placeholder={<Placeholder />}>
      <Load flight={never} />
    </MaterialSkeletonLoading>
  )
});

export const Settled = meta.story({
  render: () => (
    <MaterialSkeletonLoading placeholder={<Placeholder />}>
      <Load flight={startLoad(0)} />
    </MaterialSkeletonLoading>
  )
});

export const SettlesLater = meta.story({
  render: () => (
    <MaterialSkeletonLoading placeholder={<Placeholder />}>
      <Load flight={startLoad(1500)} />
    </MaterialSkeletonLoading>
  )
});

export const Refetch = meta.story({
  render: () => {
    let count = 0;
    const [flight, setFlight] = createSignal<Flight>(startLoad(600, 'Loaded'));
    return (
      <div style={{ display: 'grid', gap: '1rem', 'justify-items': 'start' }}>
        <MaterialSkeletonLoading on={flight().promise} placeholder={<Placeholder />}>
          <Load flight={flight()} />
        </MaterialSkeletonLoading>
        <MaterialButton
          variant="tonal"
          onClick={() => {
            count += 1;
            setFlight(startLoad(800, `Loaded (${count} reloads)`));
          }}
        >
          Reload
        </MaterialButton>
      </div>
    );
  }
});

export const DeclaredPending = meta.story({
  render: () => {
    const [show, setShow] = createSignal(false);
    return (
      <div style={{ display: 'grid', gap: '1rem', 'justify-items': 'start' }}>
        <MaterialSkeletonLoading show={show()} placeholder={<Placeholder />}>
          <Load flight={startLoad(0)} />
        </MaterialSkeletonLoading>
        <MaterialButton variant="tonal" onClick={() => setShow(held => !held)}>
          Declare pending
        </MaterialButton>
      </div>
    );
  }
});
