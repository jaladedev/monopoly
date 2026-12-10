export type SquareKind = 'go' | 'prop' | 'station' | 'utility' | 'tax' | 'card' | 'jail' | 'park' | 'gotojail';

export interface Square {
  i: number;
  name: string;
  kind: SquareKind;
  price?: number;   // props, stations, utilities
  group?: string;   // colour set for props
  amount?: number;  // tax
  deck?: 'owambe' | 'goslow';
}

export interface Player {
  id: string;
  name: string;
  cash: number;
  pos: number;
  inJail: boolean;
  jailTurns: number;
  bankrupt: boolean;
}

export interface Holding { owner: number; houses: number; mortgaged: boolean }

export type Phase = 'roll' | 'buy' | 'auction' | 'debt' | 'end' | 'over';

export interface Auction { square: number; high: number; highBidder: number | null; passed: number[]; toAct: number }
export interface Debt { to: number | null; amount: number; resume: 'roll' | 'end' }

export interface GameState {
  players: Player[];
  holdings: Record<number, Holding>;
  turn: number;            // index into players
  phase: Phase;
  dice: [number, number];
  doublesInRow: number;
  lastRollDouble: boolean;
  rng: number;             // deterministic RNG state, advanced by the reducer
  round: number;
  log: string[];
  winner: number | null;
  auction: Auction | null;
  debt: Debt | null;
}

export type Action =
  | { type: 'ROLL' }
  | { type: 'BUY' }
  | { type: 'DECLINE' }
  | { type: 'PAY_JAIL' }
  | { type: 'END_TURN' }
  | { type: 'MORTGAGE'; square: number }
  | { type: 'UNMORTGAGE'; square: number }
  | { type: 'BUILD'; square: number }
  | { type: 'SELL_HOUSE'; square: number }
  | { type: 'BID'; amount: number }
  | { type: 'PASS_BID' }
  | { type: 'PAY_DEBT' }
  | { type: 'DECLARE_BANKRUPT' };
