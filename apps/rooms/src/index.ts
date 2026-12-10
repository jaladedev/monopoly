import { DurableObject } from 'cloudflare:workers';
import { canAct, createGame, playBots, reduce } from '@lagos/engine';
import type { Action, BotLevel, GameState } from '@lagos/engine';

interface Env { ROOM: DurableObjectNamespace<Room> }

/** Front Worker: routing only. Keep CPU use tiny (free plan allows 10 ms per request). */
export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const m = new URL(req.url).pathname.match(/^\/room\/([A-Z0-9]{6})$/);
    if (!m) return new Response('Not found', { status: 404 });
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('Expected WebSocket', { status: 426 });
    return env.ROOM.get(env.ROOM.idFromName(m[1]!)).fetch(req);
  },
};

/**
 * One Durable Object per room. Uses the WebSocket Hibernation API (acceptWebSocket) so an idle
 * room costs nothing. Do NOT use setInterval here; use alarms for turn timers (and to auto-send CANCEL_TRADE after 60 s on behalf of the proposer).
 */
export class Room extends DurableObject<Env> {
  private async load(): Promise<GameState | null> {
    return (await this.ctx.storage.get<GameState>('state')) ?? null;
  }

  async fetch(_req: Request): Promise<Response> {
    const pair = new WebSocketPair();
    this.ctx.acceptWebSocket(pair[1]);
    const state = await this.load();
    if (state) pair[1].send(JSON.stringify({ t: 'state', state }));
    return new Response(null, { status: 101, webSocket: pair[0] });
  }

  async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer): Promise<void> {
    if (typeof raw !== 'string') return;
    let msg: { t: 'join'; seat: number } | { t: 'start'; names: string[]; bots?: Record<number, BotLevel> } | { t: 'act'; action: Action };
    try { msg = JSON.parse(raw); } catch { return; }
    try {
      if (msg.t === 'join') {
        // TODO: replace with a signed token from Supabase auth; a bare seat number can be spoofed.
        ws.serializeAttachment({ seat: msg.seat });
        return;
      }
      let state = await this.load();
      if (msg.t === 'start' && !state) {
        // The server picks the seed, so clients can't influence dice.
        const seed = crypto.getRandomValues(new Uint32Array(1))[0]!;
        state = createGame(msg.names, seed);
        await this.ctx.storage.put('bots', msg.bots ?? {});
      } else if (msg.t === 'act' && state) {
        const seat = (ws.deserializeAttachment() as { seat?: number } | null)?.seat;
        if (seat === undefined || !canAct(state, seat, msg.action)) throw new Error('Not your turn');
        state = reduce(state, msg.action);
      } else return;
      // Bots answer instantly here. TODO: pace them (alarm per move) so the UI can animate each action.
      const bots = (await this.ctx.storage.get<Record<number, BotLevel>>('bots')) ?? {};
      if (Object.keys(bots).length) state = playBots(state, bots).state;
      await this.ctx.storage.put('state', state);
      const out = JSON.stringify({ t: 'state', state });
      for (const s of this.ctx.getWebSockets()) s.send(out);
    } catch (e) {
      ws.send(JSON.stringify({ t: 'error', message: e instanceof Error ? e.message : 'error' }));
    }
  }

  async webSocketClose(ws: WebSocket, code: number): Promise<void> { ws.close(code); }
}
