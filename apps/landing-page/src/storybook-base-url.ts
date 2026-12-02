import { getRequestEvent, isServer } from '@solidjs/web';

export const getStorybookBaseURL = (): string => {
  const isDev = import.meta.env.MODE === 'development';
  if (isServer) {
    const { hostname, origin } = new URL(getRequestEvent()?.request.url ?? 'http://localhost');
    return isDev ? `http://${hostname}:6006` : `${origin}/storybook`;
  }
  return isDev ? `http://${globalThis.location.hostname}:6006` : `${globalThis.location.origin}/storybook`;
};
