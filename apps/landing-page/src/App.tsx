import '@fontsource-variable/roboto-flex/wght.css';
import '@fontsource/google-sans-flex/latin-400.css';
import '@fontsource/google-sans-flex/latin-500.css';
import type { JSX } from '@solidjs/web';
import type { ThemeVariant } from '@solidmaterial/material/styling';
import type { RouterInstance } from '@solidjs/router';
import type { ParentComponent } from 'solid-js';

import { Link } from '@solidjs/meta';
import { MaterialSkeletonManager } from '@solidmaterial/material/components/skeleton';
import { MaterialTheme, ThemeColorMode } from '@solidmaterial/material/styling';
import { enableViewTransitions } from '@solidmaterial/material/utils';
import { createSignal } from 'solid-js';

import { ColorContext, ThemeColorModeContext, ThemeVariantContext } from './contexts';
import { NavigationLayout } from './NavigationLayout';

import './index.css';
import { Router } from './router';

import totalDissolvedSolidsIcon from '@solidmaterial/icons/400/outlined/total_dissolved_solids.svg?raw';

type AppProps = {
  router?: RouterInstance;
};

const RootLayout: ParentComponent = props => {
  enableViewTransitions();

  const [mode, setMode] = createSignal(ThemeColorMode.SYSTEM);
  const [color, setColor] = createSignal<string>();
  const [theme, setTheme] = createSignal<ThemeVariant | undefined>('tonal-spot');

  return (
    <MaterialTheme theme={theme()} color={color()} mode={mode()}>
      <ThemeColorModeContext value={[mode, setMode]}>
        <ThemeVariantContext value={[theme, setTheme]}>
          <ColorContext value={[color, setColor]}>
            <MaterialSkeletonManager>
              <Link rel="icon" href={`data:image/svg+xml;utf8,${totalDissolvedSolidsIcon}`} />
              <NavigationLayout>{props.children}</NavigationLayout>
            </MaterialSkeletonManager>
          </ColorContext>
        </ThemeVariantContext>
      </ThemeColorModeContext>
    </MaterialTheme>
  );
};

const App: ParentComponent<AppProps> = props => {
  const ChosenRouter = props.router ?? Router;

  return <ChosenRouter>{routeProps => <RootLayout {...routeProps} />}</ChosenRouter>;
};

// oxlint-disable-next-line import/no-default-export
export default App;
