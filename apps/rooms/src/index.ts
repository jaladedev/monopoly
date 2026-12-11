import { DurableObject } from 'cloudflare:workers';
import { CHAT_GAP_MS, CHAT_KEEP, IDLE_MS, MISSED_TURNS_LIMIT, PUBLIC_ROOM_TTL_MS, clone, LobbyError, assertCanStart, botSeats, canAct, createGame, disconnect, dueAction, dueSeat, earliest, emptyLobby, expire, holdLeft, isQuickChat, join, listing, nextDeadline, openRooms, playBots, waitingFor, botAction, recordActivity, recordMiss, reduce, resign, setReady, slimState, takeBack, takeover, toPublic } from '@lagos/engine';
import type { Action, BotLevel, ChatMsg, ClientMsg, GameOptions, GameState, LobbyData, Member, RegistryEntry, RoomSeat, ServerMsg } from '@lagos/engine';

interface Env { /** Comma separated site origins allowed to open rooms from a browser, e.g. https://lagos-tycoon.vercel.app. Empty: any (local play, tests). */ ALLOWED_ORIGINS?: string; ROOM: DurableObjectNamespace<Room>; REGISTRY: DurableObjectNamespace<Registry>; /** Test override for how long an empty room is kept (ms). */ IDLE_MS?: string; /** Test override for the pause between bot moves (ms). */ BOT_STEP_MS?: string }

const CODE = /^\/room\/([A-Z0-9]{6})$/;
const MAX_MESSAGE = 4000;
/** Pause before each bot move, so clients can animate one move at a time. */
const BOT_STEP_MS = 800;

/** Front Worker: routing only. Keep CPU use tiny (free plan allows 10 ms per request). */
export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const path = new URL(req.url).pathname;
    // Browsers send an Origin header on cross-site requests and on WebSockets. If ALLOWED_ORIGINS is set, other sites are refused,
    // so a stranger's web page cannot use this server for its own games. Tools with no Origin header still work.
    const allowed = (env.ALLOWED_ORIGINS ?? '').split(',').map((o) => o.trim().replace(/\/$/, '')).filter(Boolean);
    const origin = req.headers.get('Origin');
    const originOk = allowed.length === 0 || origin === null || allowed.includes(origin);
    if (path === '/rooms' && req.method === 'GET') {
      // The public room list: open lobbies whose host chose to show them.
      const res = await env.REGISTRY.get(env.REGISTRY.idFromName('all')).fetch('https://registry/list');
      const headers: Record<string, string> = { 'content-type': 'application/json', 'cache-control': 'no-store', vary: 'Origin' };
      if (allowed.length === 0) headers['access-control-allow-origin'] = '*';
      else if (origin !== null && originOk) headers['access-control-allow-origin'] = origin;
      return new Response(res.body, { headers });
    }
    const m = path.match(CODE);
    if (!m) return new Response('Not found', { status: 404 });
    if (!originOk) return new Response('Origin not allowed', { status: 403 });
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('Expected WebSocket', { status: 426 });
    return env.ROOM.get(env.ROOM.idFromName(m[1]!)).fetch(req);
  },
};

/**
 * The public room list. One Durable Object holds a listing per open public lobby; rooms update it as people come and go.
 * Listings carry no tokens or player ids, just the code, the host's name and the head count.
 */
export class Registry extends DurableObject<Env> {
  async fetch(req: Request): Promise<Response> {
    const url = new URL(req.url);
    if (url.pathname === '/list') {
      const all = [...(await this.ctx.storage.list<RegistryEntry>({ prefix: 'r:' })).entries()];
      const rooms = openRooms(all.map(([, v]) => v), Date.now());
      const live = new Set(rooms.map((r) => `r:${r.code}`));
      const stale = all.filter(([k, v]) => !live.has(k) && v.at + PUBLIC_ROOM_TTL_MS <= Date.now()).map(([k]) => k);
      if (stale.length) await this.ctx.storage.delete(stale);
      return Response.json({ rooms });
    }
    const body = await req.json<{ code?: string } & Partial<RegistryEntry>>();
    if (typeof body.code !== 'string' || !/^[A-Z0-9]{6}$/.test(body.code)) return new Response('bad code', { status: 400 });
    if (url.pathname === '/upsert') await this.ctx.storage.put(`r:${body.code}`, { ...body, at: Date.now() });
    else if (url.pathname === '/remove') await this.ctx.storage.delete(`r:${body.code}`);
    return new Response('ok');
  }
}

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
 * A socket's attachment is `{ id, saver }`: the member id it joined as, and whether it asked for Data saver updates. Tokens are random and only ever sent to their owner.
 */
export class Room extends DurableObject<Env> {
  private code = '';
  /** When each player last spoke (memory only: losing it on hibernation just resets a one second limit). */
  private lastChat = new Map<number, number>();

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    // Memory is lost when the room hibernates, so the code is kept in storage and restored on waking.
    ctx.blockConcurrencyWhile(async () => { this.code = (await ctx.storage.get<string>('code')) ?? ''; });
  }

  private lobby = async (): Promise<LobbyData> => (await this.ctx.storage.get<LobbyData>('lobby')) ?? emptyLobby();
  private idOf = (ws: WebSocket): number | null => (ws.deserializeAttachment() as { id?: number } | null)?.id ?? null;
  private send = (ws: WebSocket, msg: ServerMsg): void => { try { ws.send(JSON.stringify(msg)); } catch { /* socket already gone */ } };
  private everyone = (msg: ServerMsg): void => { for (const ws of this.ctx.getWebSockets()) this.send(ws, msg); };

  async fetch(req: Request): Promise<Response> {
    const m = new URL(req.url).pathname.match(CODE);
    if (m && m[1] !== this.code) { this.code = m[1]!; await this.ctx.storage.put('code', this.code); }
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

  /**
   * Bots move one action per alarm (see botDeadline and playBotStep), never in a burst, so the UI can show each move.
   * The bot level of the seat the game is waiting on, or null when a human (or nobody) has to act.
   */
  private async botToAct(l: LobbyData, state: GameState): Promise<{ seat: number; level: BotLevel } | null> {
    if (state.phase === 'over') return null;
    const seatIds = (await this.ctx.storage.get<number[]>('seatIds')) ?? [];
    const seat = waitingFor(state);
    const level = botSeats(l, seatIds)[seat];
    return level === undefined || !botAction(state, seat, level) ? null : { seat, level };
  }

  private botStepMs = (): number => Number(this.env.BOT_STEP_MS) || BOT_STEP_MS;

  /**
   * When the next bot move is due. Kept in storage under the move it belongs to, so rescheduling for another
   * reason (a chat, someone disconnecting) does not push the move back.
   */
  private async botDeadline(l: LobbyData): Promise<number | null> {
    const state = await this.ctx.storage.get<GameState>('state');
    const who = state ? await this.botToAct(l, state) : null;
    if (!state || !who) { await this.ctx.storage.delete('botAt'); return null; }
    const key = `${state.log.length}:${who.seat}:${state.phase}`;
    const cur = await this.ctx.storage.get<{ key: string; at: number }>('botAt');
    if (cur?.key === key) return cur.at;
    const at = Date.now() + this.botStepMs();
    await this.ctx.storage.put('botAt', { key, at });
    return at;
  }

  /** A bot move is due: play exactly one. */
  private async playBotStep(l: LobbyData): Promise<void> {
    const at = await this.ctx.storage.get<{ key: string; at: number }>('botAt');
    if (!at || at.at > Date.now()) return;
    const state = await this.ctx.storage.get<GameState>('state');
    const who = state ? await this.botToAct(l, state) : null;
    if (state && who) await this.ctx.storage.put('state', playBots(state, { [who.seat]: who.level }, 1).state);
    await this.ctx.storage.delete('botAt');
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
    const d = earliest(nextDeadline(l), open === 0 ? last + this.idleMs() : null, await this.gameDeadline(), await this.botDeadline(l));
    if (d === null) await this.ctx.storage.deleteAlarm(); else await this.ctx.storage.setAlarm(Math.max(d, Date.now() + 1));
  }

  async alarm(): Promise<void> {
    const last = (await this.ctx.storage.get<number>('lastActive')) ?? 0;
    if (this.ctx.getWebSockets().length === 0 && last + this.idleMs() <= Date.now()) {
      await this.ctx.storage.deleteAll(); // the code is free again
      if (this.code) { try { await this.env.REGISTRY.get(this.env.REGISTRY.idFromName('all')).fetch('https://registry/remove', { method: 'POST', body: JSON.stringify({ code: this.code }) }); } catch { /* best effort */ } }
      return;
    }
    const l = await this.lobby();
    if (expire(l, Date.now()).length) await this.ctx.storage.put('lobby', l); // seats handed to bots move on their own alarms
    await this.playDue(l);
    await this.playBotStep(l);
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
      await this.ctx.storage.put('state', next);
    }
    await this.ctx.storage.delete('due');
  }

  /** Keep the public room list in step with this lobby. Best effort: the game never waits on the list. */
  private async syncRegistry(l: LobbyData): Promise<void> {
    if (!this.code || (!l.public && !(await this.ctx.storage.get('listed')))) return;
    try {
      const reg = this.env.REGISTRY.get(this.env.REGISTRY.idFromName('all'));
      const entry = listing(l, this.code);
      const post = (path: string, body: object) => reg.fetch(`https://registry${path}`, { method: 'POST', body: JSON.stringify(body) });
      if (entry) { await post('/upsert', entry); await this.ctx.storage.put('listed', true); }
      else { await post('/remove', { code: this.code }); await this.ctx.storage.delete('listed'); }
    } catch { /* the list is a convenience */ }
  }

  private async broadcast(l: LobbyData): Promise<void> {
    await this.syncRegistry(l);
    if (!l.started) { this.everyone({ t: 'lobby', lobby: toPublic(l, this.code) }); return; }
    const state = await this.ctx.storage.get<GameState>('state');
    const seatIds = (await this.ctx.storage.get<number[]>('seatIds')) ?? [];
    if (!state) return;
    // Data saver sockets get the newest log lines only (built once, shared by every saver socket).
    const seats = this.seatsOf(l, seatIds);
    const full = JSON.stringify({ t: 'state', state, seats, hostId: l.hostId } satisfies ServerMsg);
    let slim: string | undefined;
    for (const ws of this.ctx.getWebSockets()) {
      const saver = (ws.deserializeAttachment() as { saver?: boolean } | null)?.saver === true;
      try { ws.send(saver ? (slim ??= JSON.stringify({ t: 'state', ...slimState(state), seats, hostId: l.hostId } satisfies ServerMsg)) : full); } catch { /* socket already gone */ }
    }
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
        recordActivity(l, id);
        await this.ctx.storage.put('lobby', l);
        await this.ctx.storage.put('state', reduce(state, action));
        await this.schedule(l);
        await this.broadcast(l);
      } else if (msg.t === 'resign') {
        const state = await this.ctx.storage.get<GameState>('state');
        const seatIds = (await this.ctx.storage.get<number[]>('seatIds')) ?? [];
        const seat = seatIds.indexOf(id);
        if (!state || seat < 0) throw new LobbyError('started', 'The game has not started.');
        await this.ctx.storage.put('state', resign(state, seat));
        await this.schedule(l);
        await this.broadcast(l);
      } else if (msg.t === 'chat') {
        const me = l.members.find((m) => m.id === id);
        if (!l.started || !me) throw new LobbyError('started', 'The game has not started.');
        if (!isQuickChat(msg.q)) throw new Error('Pick one of the quick replies.');
        const now = Date.now();
        if (now - (this.lastChat.get(id) ?? 0) < CHAT_GAP_MS) throw new Error('Slow down a little.');
        this.lastChat.set(id, now);
        const chat: ChatMsg = { from: id, name: me.name, q: msg.q, at: now };
        const kept = ((await this.ctx.storage.get<ChatMsg[]>('chat')) ?? []).concat(chat).slice(-CHAT_KEEP);
        await this.ctx.storage.put('chat', kept);
        this.everyone({ t: 'chat', msg: chat });
      } else if (msg.t === 'back') {
        takeBack(l, id);
        await this.ctx.storage.put('lobby', l);
        await this.schedule(l);
        await this.broadcast(l);
      } else if (msg.t === 'bot') {
        takeover(l, id, msg.id);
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
    if (l.members.length === 1 && msg.create === true) l.public = msg.public === true; // the room maker decides
    ws.serializeAttachment({ id: member.id, saver: msg.saver === true });
    await this.ctx.storage.put('lobby', l);
    await this.schedule(l);
    this.send(ws, { t: 'welcome', id: member.id, token: member.token });
    if (l.started) this.send(ws, { t: 'chats', list: (await this.ctx.storage.get<ChatMsg[]>('chat')) ?? [] });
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
