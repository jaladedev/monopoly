import { BOARD, HOUSE_COST, MAX_HOUSES, groupMembers, mortgageValue, rentFor } from '@lagos/engine';
import type { GameState, Square } from '@lagos/engine';
import { GROUP_COLOR, naira } from './geo';
import { ownedBy } from './trade';

export const GROUP_NAME: Record<string, string> = {
  brown: 'brown', lblue: 'light blue', pink: 'pink', orange: 'orange', red: 'red', yellow: 'yellow', green: 'green', blue: 'blue',
};

export const squareColor = (sq: Square): string => (sq.group ? GROUP_COLOR[sq.group]! : sq.kind === 'station' ? '#14201A' : '#F2C230');

export const hasFullSet = (state: GameState, seat: number, group: string): boolean =>
  groupMembers(group).every((i) => state.holdings[i]?.owner === seat);

export const levelText = (houses: number): string =>
  houses === MAX_HOUSES ? 'Hotel' : houses === 0 ? 'No houses' : `${houses} house${houses > 1 ? 's' : ''}`;

/** The line under a property's name in the lists. */
export function holdingSummary(state: GameState, i: number): string {
  const sq = BOARD[i]!; const h = state.holdings[i]!;
  if (h.mortgaged) return 'Mortgaged · no rent';
  if (sq.kind === 'utility') {
    const both = BOARD.filter((b) => b.kind === 'utility').every((b) => state.holdings[b.i]?.owner === h.owner && !state.holdings[b.i]!.mortgaged);
    return `Rent ${both ? 10 : 4} × dice`;
  }
  const rent = `Rent ${naira(rentFor(state, i, 0))}`;
  if (sq.kind === 'station') return rent;
  const full = hasFullSet(state, h.owner, sq.group!);
  return `${rent} · ${h.houses === 0 && full ? 'Full set' : levelText(h.houses)}`;
}

/** Cash, plus what the player's land and buildings cost, less what is still owed on mortgages. */
export function netWorth(state: GameState, seat: number): number {
  return ownedBy(state, seat).reduce((total, i) => {
    const sq = BOARD[i]!; const h = state.holdings[i]!;
    return total + sq.price! - (h.mortgaged ? mortgageValue(sq.price!) : 0) + (h.houses ? h.houses * HOUSE_COST[sq.group!]! : 0);
  }, state.players[seat]!.cash);
}
