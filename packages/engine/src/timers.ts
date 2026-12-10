import { actingPlayer, timeoutAction } from './engine';
import type { Action, GameState } from './types';

export const AUCTION_SECONDS = 12;
export const TRADE_SECONDS = 60;

/** Something the room server must do for a player if they do not act in time. */
export interface Due {
  /** Identifies this exact moment of the game; it changes whenever anything happens, which restarts the clock. */
  key: string;
  ms: number;
  action: Action;
}

/**
 * The clock that is running in this state, if any, and what to play when it runs out: a trade offer lapses,
 * a bidder passes, and with a time per move set the current player gets the cautious default. The browser
 * shows the same clocks; the server is the one that enforces them online.
 */
export function dueAction(s: GameState): Due | null {
  if (s.phase === 'over') return null;
  if (s.phase === 'trade' && s.trade) {
    return { key: `trade:${s.trade.from}:${s.trade.to}:${s.log.length}`, ms: TRADE_SECONDS * 1000, action: { type: 'CANCEL_TRADE' } };
  }
  if (s.phase === 'auction' && s.auction) {
    const a = s.auction;
    return { key: `auction:${a.square}:${a.toAct}:${a.high}:${a.passed.length}`, ms: AUCTION_SECONDS * 1000, action: { type: 'PASS_BID' } };
  }
  const action = timeoutAction(s);
  if (action && s.rules.turnSeconds) return { key: `turn:${s.turn}:${s.phase}:${s.log.length}`, ms: s.rules.turnSeconds * 1000, action };
  return null;
}

/** The seat a running clock is waiting on: the invited player in a trade, the bidder in an auction, else whoever's move it is. */
export function dueSeat(s: GameState): number {
  return s.phase === 'trade' && s.trade ? s.trade.to : actingPlayer(s);
}
