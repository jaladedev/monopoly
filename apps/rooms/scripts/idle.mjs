// Idle cleanup check. Start the server with a short idle time first:
//   npx wrangler dev --local --var IDLE_MS:2000     then: npm run e2e:idle -w @lagos/rooms
const BASE = process.env.ROOMS_URL ?? 'ws://localhost:8787/room';
const rand = () => Array.from({ length: 6 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const open = (code, hello) => new Promise((resolve) => {
  const ws = new WebSocket(`${BASE}/${code}`); const log = [];
  ws.onmessage = (e) => log.push(JSON.parse(e.data));
  ws.onopen = () => { ws.send(JSON.stringify(hello)); resolve({ ws, log }); };
});
const ok = (c, m) => { console.log(c ? 'PASS' : 'FAIL', m); if (!c) process.exitCode = 1; };

const kept = rand(); const gone = rand();
const stay = await open(kept, { t: 'hello', name: 'Stays', create: true });
const leave = await open(gone, { t: 'hello', name: 'Leaves', create: true });
await wait(300);
leave.ws.close();
await wait(4500);
const again = await open(gone, { t: 'hello', name: 'Again' }); await wait(300);
ok(again.log.some((m) => m.t === 'error' && m.code === 'not_found'), 'abandoned room is deleted after the idle time');
const still = await open(kept, { t: 'hello', name: 'Friend' }); await wait(300);
ok(still.log.some((m) => m.t === 'welcome'), 'a room with someone connected is kept');
process.exit(process.exitCode ?? 0);
