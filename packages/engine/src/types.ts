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

export type Phase = 'roll' | 'buy' | 'end' | 'over';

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
}

export type Action =
  | { type: 'ROLL' }
  | { type: 'BUY' }
  | { type: 'DECLINE' }
  | { type: 'PAY_JAIL' }
  | { type: 'END_TURN' };
