'use client';

import { useEffect, useMemo, useState } from 'react';
import { makeT } from './i18n';
import type { T } from './i18n';
import { loadSettings } from './settings';
import type { Lang } from './settings';

/** The translator for the language saved in Settings. Starts in English and switches once the saved choice is read. */
export function useT(): T {
  const [lang, setLang] = useState<Lang>('en');
  useEffect(() => { setLang(loadSettings().language); }, []);
  return useMemo(() => makeT(lang), [lang]);
}
