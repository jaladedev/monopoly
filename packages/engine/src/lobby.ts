/**
 * Room lobby rules, kept pure so the Durable Object stays thin and these can be unit tested.
 * Members have a stable `id` (never reused in a room). Seats are assigned from the member order when the game starts.
 */
export const PLAYER_COLORS = ['#0B6B3A', '#D4468B', '#F28C28', '#7EC8E3', '#2D4F9E', '#D9342B'];
export const MAX_PLAYERS = 6;
export const MIN_PLAYERS = 2;
export const NAME_MAX = 14;

export interface Member { id: number; name: string; color: string; token: string; ready: boolean; connected: boolean }
export interface LobbyData { members: Member[]; hostId: number | null; nextId: number; started: boolean }

/** What clients see. Never includes tokens. */
export interface PublicMember { id: number; name: string; color: string; ready: boolean; connected: boolean; host: boolean }
export interface PublicLobby { code: string; max: number; started: boolean; members: PublicMember[] }

export type LobbyErrorCode = 'full' | 'started' | 'not_host' | 'need_players' | 'not_ready' | 'unknown_member';
export class LobbyError extends Error {
  constructor(public code: LobbyErrorCode, message: string) { super(message); }
}

export const emptyLobby = (): LobbyData => ({ members: [], hostId: null, nextId: 1, started: false });

export function cleanName(raw: unknown, taken: string[], fallbackNo: number): string {
  const base = (typeof raw === 'string' ? raw.replace(/\s+/g, ' ').trim() : '').slice(0, NAME_MAX) || `Player ${fallbackNo}`;
  const used = new Set(taken.map((n) => n.toLowerCase()));
  if (!used.has(base.toLowerCase())) return base;
  for (let k = 2; ; k++) {
    const suffix = ` ${k}`;
    const candidate = base.slice(0, NAME_MAX - suffix.length) + suffix;
    if (!used.has(candidate.toLowerCase())) return candidate;
  }
}

export function pickColor(want: unknown, taken: string[]): string {
  const free = PLAYER_COLORS.filter((c) => !taken.includes(c));
  if (typeof want === 'string' && free.includes(want)) return want;
  return free[0] ?? PLAYER_COLORS[0]!;
}

export interface JoinResult { member: Member; reconnected: boolean }

/**
 * Add a player, or reattach one who already holds `token`.
 * Throws LobbyError('full') / ('started') for newcomers.
 */
export function join(l: LobbyData, hello: { name?: unknown; color?: unknown; token?: unknown }, newToken: string): JoinResult {
  if (typeof hello.token === 'string') {
    const m = l.members.find((x) => x.token === hello.token);
    if (m) { m.connected = true; return { member: m, reconnected: true }; }
  }
  if (l.started) throw new LobbyError('started', 'That game has already started.');
  if (l.members.length >= MAX_PLAYERS) throw new LobbyError('full', 'This room is full.');
  const member: Member = {
    id: l.nextId++,
    name: cleanName(hello.name, l.members.map((m) => m.name), l.members.length + 1),
    color: pickColor(hello.color, l.members.map((m) => m.color)),
    token: newToken,
    ready: false,
    connected: true,
  };
  l.members.push(member);
  if (l.hostId === null) { l.hostId = member.id; member.ready = true; }
  return { member, reconnected: false };
}

export function setReady(l: LobbyData, id: number, ready: boolean): void {
  const m = l.members.find((x) => x.id === id);
  if (!m) throw new LobbyError('unknown_member', 'You are not in this room.');
  if (!l.started && id !== l.hostId) m.ready = ready;
}

/** The player a host passes the room to: first connected member in join order, else first member. */
function successor(l: LobbyData, leavingId: number): Member | undefined {
  const others = l.members.filter((m) => m.id !== leavingId);
  return others.find((m) => m.connected) ?? others[0];
}

/**
 * A socket closed. Before the game starts the player leaves the room; once it has started their seat is kept
 * (marked offline) so they can reconnect with their token. Returns the new host when hosting moved.
 */
export function disconnect(l: LobbyData, id: number): Member | null {
  const m = l.members.find((x) => x.id === id);
  if (!m) return null;
  let next: Member | null = null;
  if (l.hostId === id) {
    next = successor(l, id) ?? null;
    if (next && l.started && !next.connected) next = null; // nobody online to hand it to
    l.hostId = next ? next.id : (l.started ? id : null);
    if (next) next.ready = true;
  }
  if (l.started) m.connected = false;
  else l.members = l.members.filter((x) => x.id !== id);
  if (!l.started && l.members.length === 0) l.hostId = null;
  return next;
}

/** Throws unless `id` may start the game now. */
export function assertCanStart(l: LobbyData, id: number): void {
  if (l.started) throw new LobbyError('started', 'The game has already started.');
  if (id !== l.hostId) throw new LobbyError('not_host', 'Only the host can start the game.');
  if (l.members.length < MIN_PLAYERS) throw new LobbyError('need_players', 'Wait for at least one more player.');
  const waiting = l.members.find((m) => !m.ready);
  if (waiting) throw new LobbyError('not_ready', `${waiting.name} is not ready yet.`);
}

export const toPublic = (l: LobbyData, code: string): PublicLobby => ({
  code, max: MAX_PLAYERS, started: l.started,
  members: l.members.map((m) => ({ id: m.id, name: m.name, color: m.color, ready: m.ready, connected: m.connected, host: m.id === l.hostId })),
});
