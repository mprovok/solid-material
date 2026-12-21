import { isServer } from '@solidjs/web';

/** Always `false` on the server, so server-rendered output is baked LTR. */
export const isRTL = (): boolean => !isServer && document.dir === 'rtl';
