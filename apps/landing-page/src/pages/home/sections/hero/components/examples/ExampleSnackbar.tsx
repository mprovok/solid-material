import type { VoidComponent } from 'solid-js';

import { MaterialSnackbar } from '@solidmaterial/material/components/snackbar';
import { onSettled } from 'solid-js';

export const ExampleSnackbar: VoidComponent = () => {
  // oxlint-disable-next-line no-unassigned-vars
  let ref!: HTMLDivElement;

  onSettled(() => {
    const snackbar = ref.querySelector('sm-snackbar');

    if (snackbar instanceof HTMLElement) {
      snackbar.dataset['show'] = '';
    }
  });

  return (
    <div ref={ref}>
      <MaterialSnackbar
        actionLabel="Action"
        onAction={() => {
          /* empty */
        }}
      >
        Supporting text
      </MaterialSnackbar>
    </div>
  );
};
