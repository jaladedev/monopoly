'use client';

import { useSyncExternalStore } from 'react';

/** Matches the `min-width: 900px` tablet breakpoint in globals.css. */
export const TABLET_QUERY = '(min-width: 900px)';

function subscribe(cb: () => void): () => void {
  const mq = window.matchMedia(TABLET_QUERY);
  mq.addEventListener('change', cb);
  return () => mq.removeEventListener('change', cb);
}

/** True on tablet-width screens. False on the server and on first render, so markup matches. */
export function useIsTablet(): boolean {
  return useSyncExternalStore(subscribe, () => window.matchMedia(TABLET_QUERY).matches, () => false);
}
