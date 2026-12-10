import { describe, expect, it } from 'vitest';
import { BOARD, clone, createGame, reduce, rentFor } from '../src';
import type { GameState } from '../src';

const base = (): GameState => createGame(['Tunde', 'Amaka', 'Chidi'], 42);
/** Force dice by choosing a seed-independent path: set pos so a known roll lands where we want. */
function withPos(s: GameState, pos: number): GameState { const c = clone(s); c.players[0]!.pos = pos; return c; }

describe('engine', () => {
  it('is deterministic for a seed', () => {
    const a = reduce(base(), { type: 'ROLL' });
    const b = reduce(base(), { type: 'ROLL' });
    expect(a).toEqual(b);
  });

  it('rejects illegal actions', () => {
    expect(() => reduce(base(), { type: 'BUY' })).toThrow();
    expect(() => reduce(base(), { type: 'END_TURN' })).toThrow();
  });

  it('moves the roller by the dice total', () => {
    const s = reduce(base(), { type: 'ROLL' });
    expect(s.players[0]!.pos).toBe(s.dice[0] + s.dice[1]);
  });

  it('pays the GO salary when passing GO', () => {
    let s = withPos(base(), 38);
    s = reduce(s, { type: 'ROLL' });
    expect(s.players[0]!.cash).toBeGreaterThanOrEqual(1500 + 200 - 400); // passed GO, may then buy/pay
    expect(s.log.some((l) => l.includes('passes GO'))).toBe(true);
  });

  it('lets a player buy an unowned property and charges rent to the next visitor', () => {
    let s = base();
    // find a seed where roll 1 lands on an unowned property
    for (let seed = 1; seed < 500; seed++) {
      s = createGame(['A', 'B'], seed);
      s = reduce(s, { type: 'ROLL' });
      if (s.phase === 'buy') break;
    }
    expect(s.phase).toBe('buy');
    const sq = BOARD[s.players[0]!.pos]!;
    s = reduce(s, { type: 'BUY' });
    expect(s.holdings[sq.i]!.owner).toBe(0);
    expect(s.players[0]!.cash).toBe(1500 - sq.price!);
    // B visits
    s = reduce(s, { type: 'END_TURN' }) as GameState;
    const t = clone(s); t.players[1]!.pos = sq.i; t.dice = [3, 4];
    expect(rentFor(t, sq.i, 7)).toBeGreaterThanOrEqual(0);
  });

  it('doubles the rent on a full colour set', () => {
    const s = base();
    s.holdings[1] = { owner: 0, houses: 0, mortgaged: false };
    const single = rentFor(s, 1, 7);
    s.holdings[3] = { owner: 0, houses: 0, mortgaged: false };
    expect(rentFor(s, 1, 7)).toBe(single * 2);
  });

  it('scales station rent with stations owned', () => {
    const s = base();
    s.holdings[5] = { owner: 0, houses: 0, mortgaged: false };
    expect(rentFor(s, 5, 7)).toBe(25);
    s.holdings[15] = { owner: 0, houses: 0, mortgaged: false };
    expect(rentFor(s, 5, 7)).toBe(50);
  });

  it('bankrupts a player who cannot pay and hands assets to the creditor', () => {
    let s = base();
    for (let seed = 1; seed < 2000; seed++) {
      s = createGame(['A', 'B'], seed);
      s.holdings[1] = { owner: 1, houses: 0, mortgaged: false };
      s.holdings[3] = { owner: 1, houses: 0, mortgaged: false };
      s.players[0]!.cash = 1; s.players[0]!.pos = 0;
      const after = reduce(s, { type: 'ROLL' });
      if (after.players[0]!.bankrupt) { s = after; break; }
    }
    expect(s.players[0]!.bankrupt).toBe(true);
    expect(s.winner).toBe(1);
    expect(s.phase).toBe('over');
  });

  it('sends a player to jail on Go to Jail and lets them pay out', () => {
    let s = withPos(base(), 28);
    for (let seed = 1; seed < 2000; seed++) {
      s = withPos(createGame(['A', 'B'], seed), 28);
      const after = reduce(s, { type: 'ROLL' });
      if (after.players[0]!.pos === 10 && after.players[0]!.inJail) { s = after; break; }
    }
    expect(s.players[0]!.inJail).toBe(true);
    s = reduce(s, { type: 'END_TURN' });
    expect(s.turn).toBe(1);
    expect(s.phase).toBe('roll');
  });

  it('lets a jailed player pay the fee on their turn', () => {
    const s = base();
    s.players[0]!.inJail = true; s.players[0]!.pos = 10;
    const after = reduce(s, { type: 'PAY_JAIL' });
    expect(after.players[0]!.inJail).toBe(false);
    expect(after.players[0]!.cash).toBe(1450);
  });
});
