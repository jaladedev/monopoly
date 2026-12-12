// Checks the ALLOWED_ORIGINS rule. Run against a server started with that variable:
//   cd apps/rooms && npx wrangler dev --local --port 8788 --var ALLOWED_ORIGINS:https://good.example
//   BASE=http://localhost:8788 npm run e2e:origin -w @lagos/rooms
import http from 'node:http';
import { randomBytes } from 'node:crypto';

const BASE = new URL(process.env.BASE ?? 'http://localhost:8788');
const GOOD = process.env.GOOD_ORIGIN ?? 'https://good.example';
const code = () => Array.from({ length: 6 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');
const ok = (cond, msg) => { console.log(cond ? 'PASS' : 'FAIL', msg); if (!cond) process.exitCode = 1; };

/** Raw WebSocket upgrade request, so the Origin header can be chosen. Resolves to 'upgraded' or the HTTP status. */
const upgrade = (origin) => new Promise((resolve) => {
  const headers = { Connection: 'Upgrade', Upgrade: 'websocket', 'Sec-WebSocket-Version': '13', 'Sec-WebSocket-Key': randomBytes(16).toString('base64') };
  if (origin) headers.Origin = origin;
  const req = http.request({ host: BASE.hostname, port: BASE.port, path: `/room/${code()}`, headers });
  req.on('upgrade', (_res, socket) => { socket.destroy(); resolve('upgraded'); });
  req.on('response', (res) => { res.resume(); resolve(res.statusCode); });
  req.on('error', () => resolve('error'));
  req.end();
});

const rooms = async (origin) => {
  const res = await fetch(`${BASE.origin}/rooms`, { headers: origin ? { Origin: origin } : {} });
  return res.headers.get('access-control-allow-origin');
};

ok((await upgrade(GOOD)) === 'upgraded', 'allowed origin can open a room');
ok((await upgrade('https://evil.example')) === 403, 'other origin is refused with 403');
ok((await upgrade(undefined)) === 'upgraded', 'a client with no Origin header still works (apps, tools, tests)');
ok((await rooms(GOOD)) === GOOD, 'room list allows the allowed origin');
ok((await rooms('https://evil.example')) === null, 'room list does not allow another origin');
