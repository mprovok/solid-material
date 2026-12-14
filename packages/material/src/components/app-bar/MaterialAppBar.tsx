import type { JSX } from '@solidjs/web';
import type { VoidComponent } from 'solid-js';

import { createViewportObserver } from '@solid-primitives/intersection-observer';
import { Match, Show, Switch, createMemo, createSignal, onSettled } from 'solid-js';

import { H1, H2 } from '../typography/Typography';

import styles from './MaterialAppBar.module.css';

export type MaterialAppBarVariant = 'small' | 'medium' | 'large';

export interface MaterialAppBarProps {
  variant: MaterialAppBarVariant;
  title: string;
  subtitle?: string;
  center?: boolean;
  /**
   * A leading button, placed in front of the title and subtitle
   *
   * Use this prop to render a {@link MaterialAppBarBackButton} or {@link MaterialNavigationRailLayoutMenuButton}.
   */
  leadingButton?: JSX.Element;
  trailingButtons?: JSX.Element;
}

export const MaterialAppBar: VoidComponent<MaterialAppBarProps> = props => {
  const [intersectionRatio, setIntersectionRatio] = createSignal(1);

  // Memoize to keep a single instance at the same owner position in SSR and hydration
  const leadingButton = createMemo(() => props.leadingButton);
  const trailingButtons = createMemo(() => props.trailingButtons);

  const onIntersectAppendix = (e: IntersectionObserverEntry) => {
    setIntersectionRatio(e.intersectionRatio);
  };

  // oxlint-disable-next-line no-unassigned-vars
  let refAppendix!: HTMLDivElement;

  const [add, { remove }] = createViewportObserver({
    scrollMargin: '-64px 0px 0px 0px',
    threshold: Array.from({ length: 101 }).map((_, i) => i * 0.01)
  });

  onSettled(() => {
    add(refAppendix, onIntersectAppendix);
    return () => remove(refAppendix);
  });

  const isScrolling = () => intersectionRatio() < 0.9;
  const isElevated = () => intersectionRatio() < 0.4;

  const hasAppendixContent = () => props.variant !== 'small';

  const appBarTextOpacity = () => (hasAppendixContent() ? (0.4 - Math.min(0.4, intersectionRatio())) / 0.4 : 1);
  const appendixTextOpacity = () => (Math.max(0.5, intersectionRatio()) - 0.5) / 0.5;

  return (
    <>
      <sm-app-bar class={styles['app-bar']} data-scrolling={isScrolling()} data-elevated={isElevated()}>
        <md-elevation></md-elevation>
        <Show when={leadingButton() !== undefined}>
          <div class={styles['leading-button']}>{leadingButton()}</div>
        </Show>
        <div
          class={[styles['text'], { [styles['center']!]: props.center !== undefined }]}
          style={{ opacity: appBarTextOpacity() }}
        >
          <H1 role="title" size="large">
            {props.title}
          </H1>
          <H2 role="label" size="medium">
            {props.subtitle}
          </H2>
        </div>
        <Show when={trailingButtons() !== undefined}>
          <div class={styles['trailing-buttons']}>{trailingButtons()}</div>
        </Show>
      </sm-app-bar>
      <div class={styles['app-bar-background']}>
        <div class={styles['app-bar-background-inner']}></div>
      </div>
      <div ref={refAppendix} class={styles['appendix']}>
        <Show when={hasAppendixContent()}>
          <div
            class={[styles['appendix-inner'], { [styles['center']!]: props.center !== undefined }]}
            data-variant={props.variant}
          >
            <div style={{ opacity: appendixTextOpacity() }}>
              <Switch>
                <Match when={props.variant === 'medium'}>
                  <H1 role="headline" size="medium">
                    {props.title}
                  </H1>
                  <H2 role="label" size="large">
                    {props.subtitle}
                  </H2>
                </Match>
                <Match when={props.variant === 'large'}>
                  <H1 role="display" size="small">
                    {props.title}
                  </H1>
                  <H2 role="title" size="medium">
                    {props.subtitle}
                  </H2>
                </Match>
              </Switch>
            </div>
          </div>
        </Show>
      </div>
    </>
  );
};
