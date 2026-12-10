'use client';

import { useEffect } from 'react';
import { applySettings, loadSettings } from '@/lib/settings';

/** Puts the saved text size and motion choice on the page as soon as any screen loads. */
export function SettingsApplier() {
  useEffect(() => { applySettings(loadSettings()); }, []);
  return null;
}
