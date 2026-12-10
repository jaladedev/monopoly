import { describe, expect, it } from 'vitest';
import { SAVER_LOG, createGame, playBots, restoreLog, slimState } from '../src';

const longGame = () => playBots(createGame(['A', 'B', 'C'], 7), { 0: 'balanced', 1: 'balanced', 2: 'balanced' }, 400).state;

describe('Data saver log', () => {
  it('keeps only the newest lines and says how many came before', () => {
    const s = longGame();
    expect(s.log.length).toBeGreaterThan(SAVER_LOG);
    const { state, logFrom } = slimState(s);
    expect(state.log).toEqual(s.log.slice(-SAVER_LOG));
    expect(logFrom).toBe(s.log.length - SAVER_LOG);
    expect({ ...state, log: [] }).toEqual({ ...s, log: [] }); // nothing else changes
    expect(JSON.stringify(state).length).toBeLessThan(JSON.stringify(s).length / 2);
  });

  it('sends a short log whole', () => {
    const s = createGame(['A', 'B'], 1);
    expect(slimState(s)).toEqual({ state: s, logFrom: 0 });
  });

  it('a client that saw every update rebuilds the exact log', () => {
    const s = longGame();
    let have: string[] | undefined;
    for (let n = 1; n <= s.log.length; n += 7) { // updates arrive in several steps
      const part = { ...s, log: s.log.slice(0, n) };
      const m = slimState(part);
      have = restoreLog(have, m.state.log, m.logFrom);
      expect(have).toEqual(part.log);
    }
  });

  it('a client that joined late gets blanks for lines it never downloaded, at the right length', () => {
    const s = longGame();
    const m = slimState(s);
    const have = restoreLog(undefined, m.state.log, m.logFrom);
    expect(have).toHaveLength(s.log.length);
    expect(have.slice(0, m.logFrom).every((l) => l === '')).toBe(true);
    expect(have.slice(m.logFrom)).toEqual(s.log.slice(-SAVER_LOG));
  });
});
