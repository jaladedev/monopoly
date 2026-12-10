'use client';

import { useEffect, useRef, useState } from 'react';

/** Counts down from `seconds`, restarting whenever `key` changes, and calls `onExpire` once at zero. */
export function useCountdown(seconds: number, key: string, active: boolean, onExpire: () => void): number {
  const [left, setLeft] = useState(seconds);
  const expire = useRef(onExpire);
  expire.current = onExpire;

  useEffect(() => {
    setLeft(seconds);
    if (!active) return;
    const ends = Date.now() + seconds * 1000;
    const tick = setInterval(() => {
      const next = Math.max(0, Math.ceil((ends - Date.now()) / 1000));
      setLeft(next);
      if (next === 0) { clearInterval(tick); expire.current(); }
    }, 250);
    return () => clearInterval(tick);
  }, [seconds, key, active]);

  return left;
}

export const clockText = (s: number): string => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
