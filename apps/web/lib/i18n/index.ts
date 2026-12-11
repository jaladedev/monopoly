import { en } from './en';
import type { Dict, Key } from './en';
import { ha } from './ha';
import { ig } from './ig';
import { pcm } from './pcm';
import { yo } from './yo';
import type { Lang } from '../settings';

export type { Key } from './en';
export const DICTS: Record<Lang, Dict> = { en, pcm, yo, ig, ha };
export type Vars = Record<string, string | number>;
export type T = (key: Key, vars?: Vars) => string;

/** A translator for one language. A key a language does not have yet falls back to English. */
export function makeT(lang: Lang): T {
  const d = DICTS[lang] ?? en;
  return (key, vars) => {
    const text = d[key] ?? en[key];
    return vars ? text.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m)) : text;
  };
}
