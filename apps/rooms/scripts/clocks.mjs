// Game clock check: with a 30 s time per move the server plays the move for a player who does nothing.
//   npx wrangler dev --local     then: npm run e2e:clocks -w @lagos/rooms      (takes about 35 s)
const BASE = process.env.ROOMS_URL ?? 'ws://localhost:8787/room';
const rand = () => Array.from({ length: 6 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const open = (code, hello) => new Promise((resolve) => {
  const ws = new WebSocket(`${BASE}/${code}`); const log = [];
  ws.onmessage = (e) => log.push(JSON.parse(e.data));
  ws.onopen = () => { ws.send(JSON.stringify(hello)); resolve({ ws, log }); };
});
const ok = (c, m) => { console.log(c ? 'PASS' : 'FAIL', m); if (!c) process.exitCode = 1; };
const lastState = (p) => [...p.log].reverse().find((m) => m.t === 'state')?.state;

const code = rand();
const host = await open(code, { t: 'hello', name: 'Host', create: true });
const guest = await open(code, { t: 'hello', name: 'Guest' });
await wait(300);
guest.ws.send(JSON.stringify({ t: 'ready', ready: true }));
await wait(200);
host.ws.send(JSON.stringify({ t: 'start', options: { turnSeconds: 30 } }));
await wait(500);
ok(lastState(host)?.rules.turnSeconds === 30, 'the room starts with a 30 second move clock');
ok(!lastState(host)?.log.some((l) => /rolled/.test(l)), 'nobody has moved yet');
await wait(31_500);
const s = lastState(host);
ok(s?.log.some((l) => /rolled/.test(l)), 'after 30 s the server rolled for the player who did nothing');
// the clock restarts for the next moment rather than carrying over
const n = s?.log.length ?? 0;
await wait(2000);
ok((lastState(host)?.log.length ?? 0) === n, 'no extra move is played straight after (the clock restarted)');
process.exit(process.exitCode ?? 0);
