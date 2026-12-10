const URL_ = process.env.ROOMS_URL ?? 'ws://localhost:8787/room/KQ7M2X'; // run: npm run dev:rooms, then npm run e2e -w @lagos/rooms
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
process.exit(process.exitCode ?? 0);
