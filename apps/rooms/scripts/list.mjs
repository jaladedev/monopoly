// Public room list check.
//   npx wrangler dev --local     then: npm run e2e:list -w @lagos/rooms
const WS = process.env.ROOMS_URL ?? 'ws://localhost:8787/room';
const HTTP = WS.replace(/^ws/, 'http').replace(/\/room$/, '');
const rand = () => Array.from({ length: 6 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const open = (code, hello) => new Promise((resolve) => {
  const ws = new WebSocket(`${WS}/${code}`); const log = [];
  ws.onmessage = (e) => log.push(JSON.parse(e.data));
  ws.onopen = () => { ws.send(JSON.stringify(hello)); resolve({ ws, log }); };
});
const list = async () => (await (await fetch(`${HTTP}/rooms`)).json()).rooms;
const ok = (c, m) => { console.log(c ? 'PASS' : 'FAIL', m); if (!c) process.exitCode = 1; };

const pub = rand(); const priv = rand();
const a = await open(pub, { t: 'hello', name: 'Tunde', create: true, public: true });
await open(priv, { t: 'hello', name: 'Secret', create: true });
await wait(500);
let rooms = await list();
ok(rooms.some((r) => r.code === pub && r.host === 'Tunde' && r.players === 1), 'a public room is listed with its host and head count');
ok(!rooms.some((r) => r.code === priv), 'a private room is never listed');
ok(rooms.every((r) => !('token' in r) && !('at' in r)), 'listings carry nothing but code, host and counts');

const b = await open(pub, { t: 'hello', name: 'Amaka' });
await wait(500);
ok((await list()).find((r) => r.code === pub)?.players === 2, 'the head count follows people joining');

b.ws.send(JSON.stringify({ t: 'ready', ready: true }));
await wait(200);
a.ws.send(JSON.stringify({ t: 'start' }));
await wait(500);
ok(!(await list()).some((r) => r.code === pub), 'a room leaves the list when its game starts');

const gone = rand();
const c = await open(gone, { t: 'hello', name: 'Brief', create: true, public: true });
await wait(400);
ok((await list()).some((r) => r.code === gone), 'another public room appears');
c.ws.close();
await wait(600);
ok(!(await list()).some((r) => r.code === gone), 'and leaves when its last player does');
process.exit(process.exitCode ?? 0);
