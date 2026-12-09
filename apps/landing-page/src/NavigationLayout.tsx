import type { MaterialNavigationItemType } from '@solidmaterial/material/components/navigation-item';
import type { MaterialNavigationRailSecondaryItems } from '@solidmaterial/material/components/navigation-rail';
import type { FlowComponent } from 'solid-js';

import { useLocation } from '@solidjs/router';
import { MaterialSkeleton, MaterialSkeletonLoading } from '@solidmaterial/material/components/skeleton';
import { MaterialNavigationLayout } from '@solidmaterial/material/layouts';
import { Breakpoints } from '@solidmaterial/material/utils';
import { createMemo, latest } from 'solid-js';

import styles from './NavigationLayout.module.css';

import AppsFillIcon from '@solidmaterial/icons/400/outlined/apps-fill.svg';
import AppsIcon from '@solidmaterial/icons/400/outlined/apps.svg';
import CodeBlocksFillIcon from '@solidmaterial/icons/400/outlined/code_blocks-fill.svg';
import CodeBlocksIcon from '@solidmaterial/icons/400/outlined/code_blocks.svg';
import ForkRightFillIcon from '@solidmaterial/icons/400/outlined/fork_right-fill.svg';
import ForkRightIcon from '@solidmaterial/icons/400/outlined/fork_right.svg';
import HomeFillIcon from '@solidmaterial/icons/400/outlined/home-fill.svg';
import HomeIcon from '@solidmaterial/icons/400/outlined/home.svg';
import LibraryBooksFillIcon from '@solidmaterial/icons/400/outlined/library_books-fill.svg';
import LibraryBooksIcon from '@solidmaterial/icons/400/outlined/library_books.svg';
import StartIcon from '@solidmaterial/icons/400/outlined/start.svg';

const getStorybookBaseURL = () => {
  const isDev = import.meta.env.MODE === 'development';
  return isDev ? `http://${globalThis.location.hostname}:6006` : `${globalThis.location.origin}/storybook/`;
};

export const NavigationLayout: FlowComponent = props => {
  const location = useLocation();
  // While a navigation's async work (the lazy route chunk) is in flight, the
  // location write is held: `latest` already reports the target path while the
  // committed read still serves the previous one. The skeleton then overlays
  // the previous route, fading out over the new content when the hold commits.
  const routePending = createMemo(() => latest(() => location.pathname) !== location.pathname);
  // Inline-end gap follows the body layouts' pane margins: no leading margin
  // while the rail is present, margins on both inline sides at compact widths.
  const skeletonInset = () =>
    Breakpoints.isCompactWidth()
      ? 'var(--md-user-spacing-md) var(--md-user-spacing-md) var(--md-user-spacing-md) var(--md-user-spacing-md)'
      : 'var(--md-user-spacing-md) var(--md-user-spacing-lg) var(--md-user-spacing-md) 0';
  const items: MaterialNavigationItemType[] = [
    {
      label: 'Home',
      icon: HomeIcon,
      activeIcon: HomeFillIcon,
      href: '/',
      end: true
    },
    {
      label: 'Get started',
      icon: StartIcon,
      activeIcon: StartIcon,
      href: '/get-started'
    },
    {
      label: 'Components',
      icon: CodeBlocksIcon,
      activeIcon: CodeBlocksFillIcon,
      href: '/components'
    },
    {
      label: 'Examples',
      icon: AppsIcon,
      activeIcon: AppsFillIcon,
      href: '/examples'
    }
  ];

  const secondaryItems: MaterialNavigationItemType[] = [
    {
      label: 'Storybook',
      icon: LibraryBooksIcon,
      activeIcon: LibraryBooksFillIcon,
      href: getStorybookBaseURL(),
      target: '_blank'
    },
    {
      label: 'Repository',
      icon: ForkRightIcon,
      activeIcon: ForkRightFillIcon,
      href: 'https://github.com/mprovok/solid-material',
      target: '_blank'
    }
  ];

  const secondaryItemsData: MaterialNavigationRailSecondaryItems = {
    label: 'Links',
    items: secondaryItems
  };

  return (
    <MaterialNavigationLayout
      items={items}
      secondary={secondaryItemsData}
      menuButton={{
        title: 'Open menu',
        titleSelected: 'Close menu'
      }}
      snackbarAlignment="start"
    >
      <div class={styles['route-region']} style={{ '--md-comp-skeleton-inset': skeletonInset() }}>
        <MaterialSkeleton show={routePending()}>
          {/* A cold lazy route reads its chunk in no navigation, so its pending
              read lands on this boundary; held navigations commit only after
              their chunk landed and stay with the overlay above. */}
          <MaterialSkeletonLoading placeholder={<div style={{ 'min-height': '100dvh' }} />}>
            {props.children}
          </MaterialSkeletonLoading>
        </MaterialSkeleton>
      </div>
    </MaterialNavigationLayout>
  );
};
