// Missed turns check: a player who lets the move clock run out twice in a row is replaced by a bot, and can take the seat back.
//   npx wrangler dev --local     then: npm run e2e:missed -w @lagos/rooms      (takes a few minutes)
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
const guest = await open(code, { t: 'hello', name: 'Guest' });
await wait(300);
guest.ws.send(JSON.stringify({ t: 'ready', ready: true }));
await wait(200);
host.ws.send(JSON.stringify({ t: 'start', options: { turnSeconds: 30 } }));
await wait(500);
ok(last(host).seats.every((s) => !s.bot), 'nobody is a bot at the start');
// A turn can hold several clocks (roll, maybe a decline, end turn), so two missed turns take a few minutes: poll.
for (let i = 0; i < 360 && !last(host).state.log.some((l) => /missed 2 turns/.test(l)); i++) await wait(1000);
const s = last(host);
ok(s.state.log.some((l) => /missed 2 turns, so a bot is playing/.test(l)), 'the log says a bot took over after 2 missed turns');
ok(s.seats.some((x) => x.bot), 'a seat is now bot controlled although its player is still connected');
const mine = host.log.filter((m) => m.t === 'welcome')[0];
const botSeat = s.seats.find((x) => x.bot);
const who = botSeat.id === mine.id ? host : guest;
who.ws.send(JSON.stringify({ t: 'back' }));
await wait(500);
ok(!last(host).seats.find((x) => x.id === botSeat.id).bot, 'the player took the seat back');
process.exit(process.exitCode ?? 0);
