// Data saver check: a saver client gets only the newest log lines, a normal client gets all of them.
//   npx wrangler dev --local     then: npm run e2e:saver -w @lagos/rooms
const BASE = process.env.ROOMS_URL ?? 'ws://localhost:8787/room';
const rand = () => Array.from({ length: 6 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const open = (code, hello) => new Promise((resolve) => {
  const ws = new WebSocket(`${BASE}/${code}`); const log = [];
  ws.onmessage = (e) => log.push(JSON.parse(e.data));
  ws.onopen = () => { ws.send(JSON.stringify(hello)); resolve({ ws, log }); };
});
const ok = (c, m) => { console.log(c ? 'PASS' : 'FAIL', m); if (!c) process.exitCode = 1; };
const last = (p) => [...p.log].reverse().find((m) => m.t === 'state');

const code = rand();
const host = await open(code, { t: 'hello', name: 'Host', create: true });
const guest = await open(code, { t: 'hello', name: 'Saver', saver: true });
await wait(300);
guest.ws.send(JSON.stringify({ t: 'ready', ready: true }));
await wait(200);
host.ws.send(JSON.stringify({ t: 'start', options: {} }));
await wait(400);
// Both humans play the cautious move for whoever is up (the wrong socket's try is refused, which is harmless).
for (let i = 0; i < 90 && last(host).state.log.length < 70; i++) {
  const s = last(host).state;
  const type = { roll: 'ROLL', buy: 'DECLINE', end: 'END_TURN', tax: 'PAY_TAX', goslow: 'WAIT_IT_OUT', auction: 'PASS_BID', trade: 'REJECT_TRADE' }[s.phase] ?? 'END_TURN';
  const action = type === 'PAY_TAX' ? { type, choice: 'percent' } : { type };
  for (const p of [host, guest]) p.ws.send(JSON.stringify({ t: 'act', action }));
  await wait(120);
}
await wait(300);
const h = last(host), g = last(guest);
ok(h.state.log.length > 40, `the game has a long log (${h.state.log.length} lines)`);
ok(h.logFrom === undefined, 'a normal client gets the whole log and no logFrom');
ok(g.logFrom > 0 && g.state.log.length === 40, `the saver client gets 40 lines and logFrom ${g.logFrom}`);
ok(g.logFrom + g.state.log.length === h.state.log.length, 'logFrom plus the lines sent adds up to the full log');
ok(JSON.stringify(g.state.log) === JSON.stringify(h.state.log.slice(-40)), 'they are the newest lines');
ok(JSON.stringify(g).length < JSON.stringify(h).length, `the saver update is smaller (${JSON.stringify(g).length} B against ${JSON.stringify(h).length} B)`);
process.exit(process.exitCode ?? 0);
