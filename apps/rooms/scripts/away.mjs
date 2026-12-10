// Away check: the move clock does not run for a player who is offline, and restarts in full when they return.
//   npx wrangler dev --local     then: npm run e2e:away -w @lagos/rooms      (takes about 75 s)
const BASE = process.env.ROOMS_URL ?? 'ws://localhost:8787/room';
const rand = () => Array.from({ length: 6 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const open = (code, hello) => new Promise((resolve) => {
  const ws = new WebSocket(`${BASE}/${code}`); const log = [];
  ws.onmessage = (e) => log.push(JSON.parse(e.data));
  ws.onopen = () => { ws.send(JSON.stringify(hello)); resolve({ ws, log }); };
});
const ok = (c, m) => { console.log(c ? 'PASS' : 'FAIL', m); if (!c) process.exitCode = 1; };
const last = (p) => [...p.log].reverse().find((m) => m.t === 'state')?.state;
const rolled = (p) => last(p).log.some((l) => /rolled/.test(l));

const code = rand();
const host = await open(code, { t: 'hello', name: 'Host', create: true });
const guest = await open(code, { t: 'hello', name: 'Guest' });
await wait(300);
const token = host.log.find((m) => m.t === 'welcome').token;
guest.ws.send(JSON.stringify({ t: 'ready', ready: true }));
await wait(200);
host.ws.send(JSON.stringify({ t: 'start', options: { turnSeconds: 30 } }));
await wait(500);
await wait(10_000);
host.ws.close(); // it is the host's move, and the host drops 10 s into the 30 s clock
await wait(35_000);
ok(!rolled(guest), 'no move is played for a player who is offline');
const back = await open(code, { t: 'hello', token });
await wait(20_000);
ok(!rolled(back), 'the clock restarted in full on return (nothing 20 s after returning)');
await wait(12_000);
ok(rolled(back), 'then the move is played when the new 30 s run out');
process.exit(process.exitCode ?? 0);
