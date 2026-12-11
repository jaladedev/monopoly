import { describe, expect, it } from 'vitest';
import { DICTS, makeT } from '@/lib/i18n';
import { en } from '@/lib/i18n/en';

const holes = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join(',');
const KEYS = Object.keys(en) as (keyof typeof en)[];

describe('translations', () => {
  for (const lang of ['pcm', 'yo', 'ig', 'ha'] as const) {
    describe(lang, () => {
      it('has every key, and no key English does not have', () => {
        expect(KEYS.filter((k) => !(k in DICTS[lang]))).toEqual([]);
        expect(Object.keys(DICTS[lang]).filter((k) => !(k in en))).toEqual([]);
      });
      it('keeps the {placeholders} of the English text, and has no empty text', () => {
        for (const k of KEYS) {
          const t = DICTS[lang][k]!;
          expect(t.trim(), k).not.toBe('');
          expect(holes(t), k).toBe(holes(en[k]));
        }
      });
    });
  }
  it('fills in placeholders and falls back to English', () => {
    expect(makeT('en')('pause.sub', { round: 4, name: 'Tunde' })).toBe('Round 4 · Tunde’s turn');
    expect(makeT('pcm')('home.continueNote', { round: 2, players: 3 })).toBe('Round 2, 3 players');
    const partial = DICTS.ha['home.howto'];
    expect(makeT('ha')('home.howto')).toBe(partial);
    const yo = DICTS.yo as Record<string, string>; const kept = yo['home.howto']!;
    delete yo['home.howto'];
    try { expect(makeT('yo')('home.howto')).toBe('How to play'); } finally { yo['home.howto'] = kept; }
  });
});
