// Table talk check.
//   npx wrangler dev --local     then: npm run e2e:chat -w @lagos/rooms
const BASE = process.env.ROOMS_URL ?? 'ws://localhost:8787/room';
const rand = () => Array.from({ length: 6 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const open = (code, hello) => new Promise((resolve) => {
  const ws = new WebSocket(`${BASE}/${code}`); const log = [];
  ws.onmessage = (e) => log.push(JSON.parse(e.data));
  ws.onopen = () => { ws.send(JSON.stringify(hello)); resolve({ ws, log }); };
});
const ok = (c, m) => { console.log(c ? 'PASS' : 'FAIL', m); if (!c) process.exitCode = 1; };
const say = (p, q) => p.ws.send(JSON.stringify({ t: 'chat', q }));
const chats = (p) => p.log.filter((m) => m.t === 'chat').map((m) => m.msg);

const code = rand();
const host = await open(code, { t: 'hello', name: 'Host', create: true });
const guest = await open(code, { t: 'hello', name: 'Guest' });
await wait(300);
say(host, 0); await wait(200);
ok(chats(host).length === 0, 'no talk before the game starts');
ok(host.log.some((m) => m.t === 'error'), '...and the sender is told');

guest.ws.send(JSON.stringify({ t: 'ready', ready: true })); await wait(200);
host.ws.send(JSON.stringify({ t: 'start' })); await wait(400);

say(host, 3); await wait(300);
ok(chats(host).length === 1 && chats(guest).length === 1, 'a quick reply reaches everyone, sender included');
ok(chats(guest)[0].name === 'Host' && chats(guest)[0].q === 3, 'it carries the sender name and the reply index');

say(host, 4); await wait(200);
ok(chats(guest).length === 1, 'a second message inside a second is refused (slow down)');
await wait(1100);
say(host, 99); say(guest, -1); say(guest, 'hi'); await wait(300);
ok(chats(guest).length === 1, 'anything that is not a quick reply index is refused');

say(guest, 5); await wait(300);
ok(chats(host).length === 2, 'the other player can answer');

const token = guest.log.find((m) => m.t === 'welcome').token;
guest.ws.close(); await wait(300);
const back = await open(code, { t: 'hello', token }); await wait(400);
const hist = back.log.find((m) => m.t === 'chats');
ok(hist && hist.list.length === 2 && hist.list[0].q === 3, 'someone who rejoins gets the recent talk');
process.exit(process.exitCode ?? 0);
