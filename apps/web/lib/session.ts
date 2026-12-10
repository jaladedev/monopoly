import type { BotLevel, GameState } from '@lagos/engine';

export interface SeatConfig { name: string; color: string; bot: BotLevel | null }
export interface Session { seats: SeatConfig[]; state: GameState; savedAt?: number; /** Names this game for the profile's record, so it is counted once. */ id?: string }

const KEY = 'lagos-tycoon:session:v1';

export function loadSession(): Session | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as Session;
    if (!Array.isArray(s.seats) || !s.state || s.seats.length !== s.state.players.length) return null;
    return s;
  } catch { return null; }
}

export function saveSession(s: Session): void {
  try { window.localStorage.setItem(KEY, JSON.stringify({ ...s, savedAt: Date.now() })); } catch { /* private mode or full: play on without saving */ }
}

export function clearSession(): void {
  try { window.localStorage.removeItem(KEY); } catch { /* ignore */ }
}
