import { botAction, reduce } from '@lagos/engine';
import type { Action, BotLevel, GameState } from '@lagos/engine';

/** Same safety net the engine's playBots uses, so a bot can never freeze the game. */
function fallback(s: GameState): Action {
  switch (s.phase) {
    case 'roll': return { type: 'ROLL' };
    case 'buy': return { type: 'DECLINE' };
    case 'tax': return { type: 'PAY_TAX', choice: 'percent' };
    case 'goslow': return { type: 'WAIT_IT_OUT' };
    case 'auction': return { type: 'PASS_BID' };
    case 'debt': return { type: 'DECLARE_BANKRUPT' };
    case 'trade': return { type: 'REJECT_TRADE' };
    default: return { type: 'END_TURN' };
  }
}

/** One bot move. Returns null when it is not that seat's turn to act. */
export function stepBot(state: GameState, seat: number, level: BotLevel): { state: GameState; action: Action } | null {
  let action = botAction(state, seat, level);
  if (!action) return null;
  try { return { state: reduce(state, action), action }; } catch {
    action = fallback(state);
    return { state: reduce(state, action), action };
  }
}
