import type { GameState } from './types';

/** Data saver: a room sends a saver client only this many of the newest log lines with each update. */
export const SAVER_LOG = 40;

/**
 * The state as a Data saver client receives it: the same game with only the newest log lines.
 * `logFrom` is how many lines came before them, so the client can keep its own copy of the older ones.
 */
export function slimState(state: GameState, keep = SAVER_LOG): { state: GameState; logFrom: number } {
  const logFrom = Math.max(0, state.log.length - keep);
  return { state: logFrom === 0 ? state : { ...state, log: state.log.slice(logFrom) }, logFrom };
}

/**
 * Rebuild the full-length log from a slim one: lines the client already has are kept, lines it never
 * downloaded (it joined late, or missed more than the window while offline) become empty strings.
 * The result is always `logFrom + slim.length` long, so code that compares log lengths still works.
 */
export function restoreLog(have: readonly string[] | undefined, slim: readonly string[], logFrom: number): string[] {
  const head = (have ?? []).slice(0, logFrom);
  while (head.length < logFrom) head.push('');
  return head.concat(slim);
}
