'use client';

import { useCallback, useEffect, useState } from 'react';
import { DEFAULT_SETTINGS, loadSettings, saveSettings } from './settings';
import type { Settings } from './settings';

export function useSettings(): [Settings, (p: Partial<Settings>) => void, boolean] {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [ready, setReady] = useState(false);
  useEffect(() => { setSettings(loadSettings()); setReady(true); }, []);
  const update = useCallback((p: Partial<Settings>) => {
    setSettings((cur) => { const next = { ...cur, ...p }; saveSettings(next); return next; });
  }, []);
  return [settings, update, ready];
}
