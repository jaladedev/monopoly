import { DurableObject } from 'cloudflare:workers';
import { IDLE_MS, MISSED_TURNS_LIMIT, clone, LobbyError, assertCanStart, botSeats, canAct, createGame, disconnect, dueAction, dueSeat, earliest, emptyLobby, expire, holdLeft, join, nextDeadline, playBots, recordActivity, recordMiss, reduce, resign, setReady, takeBack, takeover, toPublic } from '@lagos/engine';
import type { Action, ClientMsg, GameOptions, GameState, LobbyData, Member, RoomSeat, ServerMsg } from '@lagos/engine';

interface Env { ROOM: DurableObjectNamespace<Room>; /** Test override for how long an empty room is kept (ms). */ IDLE_MS?: string }

const CODE = /^\/room\/([A-Z0-9]{6})$/;
const MAX_MESSAGE = 4000;

/** Front Worker: routing only. Keep CPU use tiny (free plan allows 10 ms per request). */
export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const m = new URL(req.url).pathname.match(CODE);
    if (!m) return new Response('Not found', { status: 404 });
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('Expected WebSocket', { status: 426 });
    return env.ROOM.get(env.ROOM.idFromName(m[1]!)).fetch(req);
  },
};

const clamp = (n: unknown, lo: number, hi: number, fallback: number): number =>
  typeof n === 'number' && Number.isFinite(n) ? Math.min(hi, Math.max(lo, Math.round(n))) : fallback;

function cleanOptions(o: GameOptions | undefined): GameOptions {
  return {
    startCash: clamp(o?.startCash, 500, 5000, 1500),
    jackpot: o?.jackpot === true,
    auctionOnDecline: o?.auctionOnDecline !== false,
    buildEvenly: o?.buildEvenly !== false,
    turnSeconds: [30, 60, 90, 120].includes(o?.turnSeconds as number) ? o!.turnSeconds : 0,
  };
}

/**
 * One Durable Object per room. Uses the WebSocket Hibernation API (acceptWebSocket) so an idle
 * room costs nothing. Do NOT use setInterval here; use alarms for turn timers (and to auto-send CANCEL_TRADE after 60 s on behalf of the proposer).
 *
 * Stored: `lobby` (members, tokens, host), `seatIds` (member id per engine seat, fixed at start), `state` (engine state).
 * A socket's attachment is `{ id }`, the member id it joined as. Tokens are random and only ever sent to their owner.
 */
export class Room extends DurableObject<Env> {
  private code = '';

  private lobby = async (): Promise<LobbyData> => (await this.ctx.storage.get<LobbyData>('lobby')) ?? emptyLobby();
  private idOf = (ws: WebSocket): number | null => (ws.deserializeAttachment() as { id?: number } | null)?.id ?? null;
  private send = (ws: WebSocket, msg: ServerMsg): void => { try { ws.send(JSON.stringify(msg)); } catch { /* socket already gone */ } };
  private everyone = (msg: ServerMsg): void => { for (const ws of this.ctx.getWebSockets()) this.send(ws, msg); };

  async fetch(req: Request): Promise<Response> {
    const m = new URL(req.url).pathname.match(CODE);
    if (m) this.code = m[1]!;
    const pair = new WebSocketPair();
    this.ctx.acceptWebSocket(pair[1]);
    return new Response(null, { status: 101, webSocket: pair[0] });
  }

  private seatsOf(l: LobbyData, seatIds: number[]): RoomSeat[] {
    return seatIds.map((id) => {
      const m = l.members.find((x) => x.id === id)!;
      return { id, name: m.name, color: m.color, connected: m.connected, bot: !!m.bot, holdLeft: holdLeft(m, Date.now()) };
    });
  }

  /** Tell everyone where things stand: the lobby before the start, the game after. */
  /** Bots play any seat they hold until a human has to act. */
  private async drive(l: LobbyData, state: GameState): Promise<GameState> {
    const seatIds = (await this.ctx.storage.get<number[]>('seatIds')) ?? [];
    const bots = botSeats(l, seatIds);
    return Object.keys(bots).length ? playBots(state, bots).state : state;
  }

  /** One alarm, set for the next seat hold that runs out. */
  private idleMs = (): number => Number(this.env.IDLE_MS) || IDLE_MS;

  /** Remember when anyone last did anything, so an abandoned room can be deleted. */
  private async touch(): Promise<void> { await this.ctx.storage.put('lastActive', Date.now()); }

  /**
   * When the clock running in the game right now (trade offer, auction bid, time per move) runs out.
   * The deadline is kept in storage under the key of that moment, so rescheduling for another reason
   * (someone disconnecting, say) does not give the player extra time.
   */
  private async gameDeadline(): Promise<number | null> {
    const state = await this.ctx.storage.get<GameState>('state');
    let due = state ? dueAction(state) : null;
    if (state && due) {
      // A player who is away is not on the clock: their seat follows the 5 minute hold instead, and they get a fresh clock when they return.
      const seatIds = (await this.ctx.storage.get<number[]>('seatIds')) ?? [];
      const who = (await this.lobby()).members.find((m) => m.id === seatIds[dueSeat(state)]);
      if (who && !who.connected && !who.bot) due = null;
    }
    if (!due) { await this.ctx.storage.delete('due'); return null; }
    const cur = await this.ctx.storage.get<{ key: string; at: number }>('due');
    if (cur?.key === due.key) return cur.at;
    const at = Date.now() + due.ms;
    await this.ctx.storage.put('due', { key: due.key, at });
    return at;
  }

  /** One alarm: the next seat hold or game clock to run out, or (with nobody connected) the end of the idle time. */
  private async schedule(l: LobbyData, closing?: WebSocket): Promise<void> {
    const open = this.ctx.getWebSockets().filter((s) => s !== closing).length;
    const last = (await this.ctx.storage.get<number>('lastActive')) ?? Date.now();
    const d = earliest(nextDeadline(l), open === 0 ? last + this.idleMs() : null, await this.gameDeadline());
    if (d === null) await this.ctx.storage.deleteAlarm(); else await this.ctx.storage.setAlarm(Math.max(d, Date.now() + 1));
  }

  async alarm(): Promise<void> {
    const last = (await this.ctx.storage.get<number>('lastActive')) ?? 0;
    if (this.ctx.getWebSockets().length === 0 && last + this.idleMs() <= Date.now()) {
      await this.ctx.storage.deleteAll(); // the code is free again and the room reads as "not found"
      return;
    }
    const l = await this.lobby();
    if (expire(l, Date.now()).length) {
      const state = await this.ctx.storage.get<GameState>('state');
      if (state) await this.ctx.storage.put('state', await this.drive(l, state));
      await this.ctx.storage.put('lobby', l);
    }
    await this.playDue(l);
    await this.schedule(l);
    await this.broadcast(l);
  }

  /** The game clock ran out: play the default for the player who was too slow, unless the game has moved on. */
  private async playDue(l: LobbyData): Promise<void> {
    const due = await this.ctx.storage.get<{ key: string; at: number }>('due');
    if (!due || due.at > Date.now()) return;
    const state = await this.ctx.storage.get<GameState>('state');
    const d = state ? dueAction(state) : null;
    if (state && d && d.key === due.key) {
      let next = state;
      try { next = reduce(state, d.action); } catch { /* nothing legal to play: the clock simply restarts */ }
      if (d.key.startsWith('turn:')) {
        // The player let their own move clock run out. Two turns in a row and a bot takes the seat.
        const seatIds = (await this.ctx.storage.get<number[]>('seatIds')) ?? [];
        const id = seatIds[state.turn];
        if (id !== undefined && recordMiss(l, id, `${state.round}:${state.turn}`)) {
          next = clone(next); next.log.push(`${state.players[state.turn]!.name} missed ${MISSED_TURNS_LIMIT} turns, so a bot is playing`);
        }
        await this.ctx.storage.put('lobby', l);
      }
      await this.ctx.storage.put('state', await this.drive(l, next));
    }
    await this.ctx.storage.delete('due');
  }

  private async broadcast(l: LobbyData): Promise<void> {
    if (!l.started) { this.everyone({ t: 'lobby', lobby: toPublic(l, this.code) }); return; }
    const state = await this.ctx.storage.get<GameState>('state');
    const seatIds = (await this.ctx.storage.get<number[]>('seatIds')) ?? [];
    if (state) this.everyone({ t: 'state', state, seats: this.seatsOf(l, seatIds), hostId: l.hostId });
  }

  async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer): Promise<void> {
    if (typeof raw !== 'string' || raw.length > MAX_MESSAGE) return;
    let msg: ClientMsg;
    try { msg = JSON.parse(raw) as ClientMsg; } catch { return; }
    await this.touch();
    try {
      if (msg.t === 'hello') { await this.hello(ws, msg); return; }
      const id = this.idOf(ws);
      if (id === null) { this.send(ws, { t: 'error', code: 'bad_request', message: 'Say hello first.' }); return; }
      const l = await this.lobby();

      if (msg.t === 'ready') {
        setReady(l, id, msg.ready === true);
        await this.ctx.storage.put('lobby', l);
        await this.broadcast(l);
      } else if (msg.t === 'start') {
        assertCanStart(l, id);
        // The server picks the seed, so clients can't influence dice.
        const seed = crypto.getRandomValues(new Uint32Array(1))[0]!;
        const state = createGame(l.members.map((m) => m.name), seed, cleanOptions(msg.options));
        l.started = true;
        await this.ctx.storage.put({ lobby: l, state, seatIds: l.members.map((m) => m.id) });
        await this.schedule(l);
        await this.broadcast(l);
      } else if (msg.t === 'act') {
        const state = await this.ctx.storage.get<GameState>('state');
        const seatIds = (await this.ctx.storage.get<number[]>('seatIds')) ?? [];
        if (!state) throw new LobbyError('started', 'The game has not started.');
        const seat = seatIds.indexOf(id);
        const action = msg.action as Action;
        if (seat < 0 || !action || typeof action.type !== 'string' || !canAct(state, seat, action)) {
          this.send(ws, { t: 'error', code: 'not_your_turn', message: 'Not your turn' });
          return;
        }
        // TODO: pace bots/auto-moves with an alarm per move so the UI can animate each action.
        recordActivity(l, id);
        await this.ctx.storage.put('lobby', l);
        await this.ctx.storage.put('state', await this.drive(l, reduce(state, action)));
        await this.schedule(l);
        await this.broadcast(l);
      } else if (msg.t === 'resign') {
        const state = await this.ctx.storage.get<GameState>('state');
        const seatIds = (await this.ctx.storage.get<number[]>('seatIds')) ?? [];
        const seat = seatIds.indexOf(id);
        if (!state || seat < 0) throw new LobbyError('started', 'The game has not started.');
        await this.ctx.storage.put('state', await this.drive(l, resign(state, seat)));
        await this.schedule(l);
        await this.broadcast(l);
      } else if (msg.t === 'back') {
        takeBack(l, id);
        await this.ctx.storage.put('lobby', l);
        await this.schedule(l);
        await this.broadcast(l);
      } else if (msg.t === 'bot') {
        takeover(l, id, msg.id);
        const state = await this.ctx.storage.get<GameState>('state');
        if (state) await this.ctx.storage.put('state', await this.drive(l, state));
        await this.ctx.storage.put('lobby', l);
        await this.schedule(l);
        await this.broadcast(l);
      }
    } catch (e) {
      const code = e instanceof LobbyError ? e.code : 'bad_request';
      this.send(ws, { t: 'error', code, message: e instanceof Error ? e.message : 'error' });
    }
  }

  private async hello(ws: WebSocket, msg: Extract<ClientMsg, { t: 'hello' }>): Promise<void> {
    if (this.idOf(ws) !== null) return;
    const l = await this.lobby();
    // A room only exists once someone has made it; an empty, unknown code is "not found".
    if (l.members.length === 0 && msg.create !== true) {
      this.send(ws, { t: 'error', code: 'not_found', message: 'We could not find that room.' });
      return;
    }
    let member: Member;
    try { member = join(l, msg, crypto.randomUUID()).member; } catch (e) {
      if (e instanceof LobbyError) { this.send(ws, { t: 'error', code: e.code, message: e.message }); return; }
      throw e;
    }
    ws.serializeAttachment({ id: member.id });
    await this.ctx.storage.put('lobby', l);
    await this.schedule(l);
    this.send(ws, { t: 'welcome', id: member.id, token: member.token });
    await this.broadcast(l);
  }

  async webSocketClose(ws: WebSocket, code: number): Promise<void> {
    try { ws.close(code === 1005 || code === 1006 ? 1000 : code); } catch { /* already closed */ }
    await this.gone(ws);
  }

  async webSocketError(ws: WebSocket): Promise<void> { await this.gone(ws); }

  private async gone(ws: WebSocket): Promise<void> {
    const id = this.idOf(ws);
    if (id === null) return;
    // The same player may already be back on a newer socket (phone changed network): then nothing changed.
    if (this.ctx.getWebSockets().some((s) => s !== ws && this.idOf(s) === id)) return;
    const l = await this.lobby();
    const newHost = disconnect(l, id);
    await this.ctx.storage.put('lobby', l);
    await this.touch();
    await this.schedule(l, ws);
    if (newHost) this.everyone({ t: 'host', id: newHost.id, name: newHost.name });
    await this.broadcast(l);
  }
}
