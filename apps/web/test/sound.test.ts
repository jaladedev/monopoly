import { describe, expect, it } from 'vitest';
import { createGame, waitingFor } from '@lagos/engine';
import type { BotLevel } from '@lagos/engine';
import { cueFor } from '@/lib/sound';
import type { Cue } from '@/lib/sound';
import { stepBot } from '@/lib/bot-step';

describe('cueFor', () => {
  const seen = new Set<Cue>();
  const levels: BotLevel[] = ['balanced', 'aggressive', 'cautious'];
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    let s = createGame(['Amaka', 'Chidi', 'Bisi'], seed, { jackpot: seed % 2 === 0 });
    for (let n = 0; n < 20000 && s.phase !== 'over'; n++) {
      const r = stepBot(s, waitingFor(s), levels[waitingFor(s)]!);
      if (!r) break;
      const c = cueFor(s, r.state); if (c) seen.add(c);
      s = r.state;
    }
  }

  it('picks a sound for every kind of move in real games', () => {
    for (const c of ['roll', 'buy', 'pay', 'cash', 'card', 'jail', 'build'] as Cue[]) expect(seen.has(c), c).toBe(true);
  });

  it('stays silent when nothing was logged', () => {
    const s = createGame(['A', 'B'], 1);
    expect(cueFor(s, s)).toBeNull();
  });
});
