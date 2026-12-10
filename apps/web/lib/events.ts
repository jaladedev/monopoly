import { BOARD, CARD_BY_ID } from '@lagos/engine';
import type { GameState } from '@lagos/engine';
import { naira } from './geo';

export type GameEvent =
  | { kind: 'card'; seat: number; deck: 'owambe' | 'goslow'; title: string; text: string }
  | { kind: 'tax'; seat: number; name: string; amount: number }
  | { kind: 'go'; seat: number; amount: number; balance: number; round: number }
  | { kind: 'jackpot'; seat: number; amount: number; balance: number }
  | { kind: 'jail'; seat: number };

const escape = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * What just happened to the player whose turn it was, worked out from the engine's new log lines.
 * Returns the most important event (card, jail, jackpot, tax, then passing GO), or null.
 */
export function detectEvent(prev: GameState, next: GameState): GameEvent | null {
  if (next.log.length <= prev.log.length) return null;
  const seat = prev.turn;
  const me = next.players[seat];
  if (!me) return null;
  const lines = next.log.slice(prev.log.length).filter((l) => l.startsWith(`${me.name} `));
  const find = (re: RegExp): RegExpMatchArray | null => { for (const l of lines) { const m = l.match(re); if (m) return m; } return null; };
  const n = escape(me.name);

  if (find(new RegExp(`^${n} drew "`)) && next.lastCard && next.lastCard !== prev.lastCard) {
    const c = CARD_BY_ID[next.lastCard];
    if (c) return { kind: 'card', seat, deck: c.deck, title: c.title, text: c.text };
  }
  if (find(new RegExp(`^${n} (goes to jail|rolled three doubles)`))) return { kind: 'jail', seat };
  const jack = find(new RegExp(`^${n} wins the ₦(\\d+) Free Parking jackpot`));
  if (jack) return { kind: 'jackpot', seat, amount: Number(jack[1]), balance: me.cash };
  const tax = find(new RegExp(`^${n} pays ₦(\\d+) (.+)$`));
  if (tax && BOARD.some((s) => s.kind === 'tax' && s.name === tax[2])) return { kind: 'tax', seat, name: tax[2]!, amount: Number(tax[1]) };
  const go = find(new RegExp(`^${n} passes GO \\(\\+₦(\\d+)\\)`));
  if (go) return { kind: 'go', seat, amount: Number(go[1]), balance: me.cash, round: next.round };
  return null;
}

export const money = naira;
