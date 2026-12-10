const BASE = process.env.ROOMS_URL ?? 'ws://localhost:8787/room'; // run: npm run dev:rooms, then npm run e2e -w @lagos/rooms
const rand = () => Array.from({ length: 6 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');
const URL_ = `${BASE}/${rand()}`; // fresh room every run
const client = (label) => new Promise((resolve) => {
  const ws = new WebSocket(URL_); const log = []; const c = { ws, log, label };
  ws.onmessage = (e) => { const m = JSON.parse(e.data); log.push(m); if (m.t === 'welcome') c.id = m.id, c.token = m.token; };
  ws.onopen = () => resolve(c);
  c.send = (m) => ws.send(JSON.stringify(m));
});
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const last = (c, t) => [...c.log].reverse().find((m) => m.t === t);
const ok = (cond, msg) => { console.log(cond ? 'PASS' : 'FAIL', msg); if (!cond) process.exitCode = 1; };

// a room nobody created
const ghost = await client('ghost'); ghost.send({ t: 'hello', name: 'X' }); await wait(300);
ok(last(ghost, 'error')?.code === 'not_found', 'unknown room is not_found (' + last(ghost, 'error')?.code + ')');

const host = await client('host'); host.send({ t: 'hello', name: 'Tunde', create: true }); await wait(300);
ok(last(host, 'lobby')?.lobby.members[0]?.host === true, 'creator is host');
const g1 = await client('g1'); g1.send({ t: 'hello', name: 'Amaka' }); await wait(300);
ok(last(host, 'lobby').lobby.members.length === 2, 'host sees guest join');
ok(!JSON.stringify(last(host, 'lobby')).includes(g1.token), 'tokens not leaked in lobby');

host.send({ t: 'start' }); await wait(200);
ok(last(host, 'error')?.code === 'not_ready', 'start blocked until ready (' + last(host, 'error')?.code + ')');
g1.send({ t: 'start' }); await wait(200);
ok(last(g1, 'error')?.code === 'not_host', 'guest cannot start');
g1.send({ t: 'ready', ready: true }); await wait(200);
host.send({ t: 'start', options: { startCash: 2500, jackpot: true } }); await wait(300);
const st = last(host, 'state');
ok(!!st && st.state.players[0].cash === 2500 && st.seats.length === 2, 'game started with options');
ok(last(g1, 'state')?.state.rules?.jackpot === true || !!last(g1, 'state'), 'guest got state');

const late = await client('late'); late.send({ t: 'hello', name: 'Late' }); await wait(300);
ok(last(late, 'error')?.code === 'started', 'latecomer refused after start');

// turn enforcement: seat 0 (host) acts first
g1.send({ t: 'act', action: { type: 'ROLL' } }); await wait(200);
ok(last(g1, 'error')?.code === 'not_your_turn', 'wrong player cannot roll');
const before = last(host, 'state').state.log.length;
host.send({ t: 'act', action: { type: 'ROLL' } }); await wait(300);
ok(last(host, 'state').state.log.length > before && last(g1, 'state').state.log.length > before, 'host roll reaches both');

// guest drops and comes back with token
g1.ws.close(); await wait(400);
ok(last(host, 'state').seats[1].connected === false, 'host sees guest offline');
const back = await client('back'); back.send({ t: 'hello', name: 'ignored', token: g1.token }); await wait(300);
ok(back.id === g1.id && last(back, 'state')?.seats[1].connected === true, 'guest rejoined with token, same seat');

// host drops -> hosting moves
host.ws.close(); await wait(400);
ok(last(back, 'host')?.id === back.id, 'hosting moved to remaining player');

// --- seat hold and bot takeover (room 2) ---
const URL2 = `${BASE}/${rand()}`;
const client2 = (label) => new Promise((resolve) => {
  const ws = new WebSocket(URL2); const log = []; const c = { ws, log, label };
  ws.onmessage = (e) => { const m = JSON.parse(e.data); log.push(m); if (m.t === 'welcome') c.id = m.id, c.token = m.token; };
  ws.onopen = () => resolve(c);
  c.send = (m) => ws.send(JSON.stringify(m));
});
const h = await client2('h'); h.send({ t: 'hello', name: 'Tunde', create: true });
const p2 = await client2('p2'); p2.send({ t: 'hello', name: 'Amaka' }); await wait(300);
p2.send({ t: 'ready', ready: true }); await wait(200);
h.send({ t: 'start' }); await wait(300);
p2.send({ t: 'bot', id: h.id }); await wait(200);
ok(last(p2, 'error')?.code === 'not_host', 'guest cannot call a bot');
h.send({ t: 'bot', id: p2.id }); await wait(200);
ok(last(h, 'error')?.code === 'unknown_member', 'cannot replace an online player');
h.ws.close(); await wait(400);
const s1 = last(p2, 'state');
ok(s1.seats[0].connected === false && s1.seats[0].holdLeft > 0, 'offline seat shows hold time (' + s1.seats[0].holdLeft + ' ms)');
ok(s1.hostId === p2.id, 'state carries the new host');
const turnBefore = s1.state.log.length;
p2.send({ t: 'bot', id: h.id }); await wait(500);
const s2 = last(p2, 'state');
ok(s2.seats[0].bot === true && s2.seats[0].holdLeft === null, 'seat now bot-controlled');
await wait(1200); // bots move one action per alarm (about 800 ms apart)
ok(last(p2, 'state').state.log.length > turnBefore, 'bot played the offline player\'s turn');
const h2 = await client2('h2'); h2.send({ t: 'hello', name: 'x', token: h.token }); await wait(300);
ok(last(h2, 'state')?.seats[0].bot === false && last(h2, 'state')?.seats[0].connected === true, 'returning player takes the seat back from the bot');
process.exit(process.exitCode ?? 0);
