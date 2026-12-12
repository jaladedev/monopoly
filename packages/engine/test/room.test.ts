import { describe, expect, it } from 'vitest';
import { RoomCore } from '../src';
import type { RoomIO, RoomSocket, RoomStorage, ServerMsg } from '../src';

/** A room with in-memory storage and fake sockets: no network, no timers. */
function harness(idleMs?: number) {
  const data = new Map<string, unknown>();
  let alarm: number | null = null;
  const storage: RoomStorage = {
    get: async <T,>(k: string) => data.get(k) as T | undefined,
    put: async (a: string | Record<string, unknown>, b?: unknown) => { if (typeof a === 'string') data.set(a, structuredClone(b)); else for (const [k, v] of Object.entries(a)) data.set(k, structuredClone(v)); },
    delete: async (k: string) => { data.delete(k); },
    deleteAll: async () => { data.clear(); },
    setAlarm: async (at: number) => { alarm = at; },
    deleteAlarm: async () => { alarm = null; },
  } as RoomStorage;
  const sockets = new Set<RoomSocket>();
  const listed = new Set<string>();
  const io: RoomIO = { storage, sockets: () => [...sockets], registry: { upsert: async (e) => { listed.add(e.code); }, remove: async (c) => { listed.delete(c); } }, idleMs, botStepMs: 1 };
  const core = new RoomCore(io);
  const connect = () => {
    const got: ServerMsg[] = []; let note: { id?: number; saver?: boolean } | null = null;
    const s: RoomSocket = { send: (d) => got.push(JSON.parse(d)), close: () => {}, attach: (n) => { note = n; }, attachment: () => note };
    sockets.add(s);
    const say = (m: object) => core.message(s, JSON.stringify(m));
    return { s, got, say, last: <T extends ServerMsg['t']>(t: T) => [...got].reverse().find((m) => m.t === t) as Extract<ServerMsg, { t: T }> | undefined };
  };
  return { core, data, sockets, connect, listed, get alarm() { return alarm; } };
}

describe('RoomCore', () => {
  it('refuses an unknown room, then lets someone create it and a friend join', async () => {
    const h = harness(); await h.core.setCode('ABC234');
    const stray = h.connect(); await stray.say({ t: 'hello', name: 'X' });
    expect(stray.last('error')?.code).toBe('not_found');
    const host = h.connect(); await host.say({ t: 'hello', name: 'Tunde', create: true, public: true });
    const guest = h.connect(); await guest.say({ t: 'hello', name: 'Amaka' });
    expect(host.last('lobby')?.lobby.members.map((m) => m.name)).toEqual(['Tunde', 'Amaka']);
    expect(JSON.stringify(host.last('lobby'))).not.toContain(guest.last('welcome')!.token);
    expect([...h.listed]).toEqual(['ABC234']);
  });

  it('starts a game, rejects a move out of turn and plays the right one', async () => {
    const h = harness(); await h.core.setCode('ABC234');
    const a = h.connect(); await a.say({ t: 'hello', name: 'Tunde', create: true });
    const b = h.connect(); await b.say({ t: 'hello', name: 'Amaka' });
    await b.say({ t: 'ready', ready: true });
    await a.say({ t: 'start' });
    const first = a.last('state')!.state.turn;
    const [mover, other] = first === 0 ? [a, b] : [b, a];
    await other.say({ t: 'act', action: { type: 'ROLL' } });
    expect(other.last('error')?.code).toBe('not_your_turn');
    await mover.say({ t: 'act', action: { type: 'ROLL' } });
    expect(a.last('state')!.state.log.some((l) => l.includes('rolled'))).toBe(true);
  });

  it('holds a dropped player’s seat on an alarm, and wipes an abandoned room', async () => {
    const h = harness(1); await h.core.setCode('ABC234');
    const a = h.connect(); await a.say({ t: 'hello', name: 'Tunde', create: true, public: true });
    await h.core.closed(a.s, 1001);
    h.sockets.delete(a.s); // the host forgets a socket once it is gone
    expect(h.alarm).not.toBeNull();
    await new Promise((r) => setTimeout(r, 5));
    await h.core.alarm();
    expect(h.data.size).toBe(0);
    expect(h.listed.size).toBe(0);
  });
});
