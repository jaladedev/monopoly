#!/usr/bin/env node
// Host Lagos Tycoon on this machine so phones on the same Wi-Fi or hotspot can play with no internet.
//   npm run host            (builds the web app the first time)
//   npm run host -- --rebuild
// Runs the rooms server (wrangler dev, local mode) on :8787 and the web app on :3000, both on every interface.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const WEB_PORT = Number(process.env.WEB_PORT ?? 3000);
const ROOMS_PORT = 8787; // the web app looks for the rooms server on this port of the same address
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';

/** Private IPv4 addresses of this machine (what phones on the same network should type). */
export function lanAddresses(ifaces = networkInterfaces()) {
  const out = [];
  for (const [name, list] of Object.entries(ifaces)) {
    for (const a of list ?? []) {
      if (a.family === 'IPv4' && !a.internal && /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.)/.test(a.address)) out.push({ name, address: a.address });
    }
  }
  return out;
}

async function waitFor(url, ms = 90000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try { const r = await fetch(url); if (r.status < 500) return true; } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 500));
  }
  return false;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const needBuild = process.argv.includes('--rebuild') || !existsSync(join(root, 'apps/web/.next/BUILD_ID'));
  if (needBuild) {
    console.log('Building the web app (first run only, takes a minute)…');
    const b = spawnSync(npm, ['run', 'build:web'], { cwd: root, stdio: 'inherit', env: { ...process.env, NEXT_PUBLIC_ROOMS_URL: '' } });
    if (b.status !== 0) { console.error('Build failed.'); process.exit(b.status ?? 1); }
  }

  const children = [
    spawn(npx, ['wrangler', 'dev', '--local', '--ip', '0.0.0.0', '--port', String(ROOMS_PORT)], { cwd: join(root, 'apps/rooms'), stdio: ['ignore', 'ignore', 'inherit'] }),
    spawn(npx, ['next', 'start', '-H', '0.0.0.0', '-p', String(WEB_PORT)], { cwd: join(root, 'apps/web'), stdio: ['ignore', 'ignore', 'inherit'] }),
  ];
  const stop = () => { for (const c of children) c.kill(); process.exit(0); };
  process.on('SIGINT', stop); process.on('SIGTERM', stop);
  for (const c of children) c.on('exit', (code) => { if (code) { console.error(`A server stopped (exit ${code}).`); stop(); } });

  const [rooms, web] = await Promise.all([waitFor(`http://127.0.0.1:${ROOMS_PORT}/rooms`), waitFor(`http://127.0.0.1:${WEB_PORT}/`)]);
  if (!rooms || !web) { console.error(`Could not start: rooms ${rooms ? 'ok' : 'failed'}, web ${web ? 'ok' : 'failed'}.`); stop(); }

  const addrs = lanAddresses();
  console.log('\nLagos Tycoon is running. No internet needed.\n');
  if (!addrs.length) console.log('No Wi-Fi or hotspot address found. Connect this machine to a network first, then run this again.\n');
  for (const a of addrs) console.log(`  Open on every phone:  http://${a.address}:${WEB_PORT}   (${a.name})`);
  console.log(`\nOn this machine you can also use http://localhost:${WEB_PORT}`);
  console.log('Then: Host on Wi-Fi or hotspot, Create a room, and share the QR code or room code.');
  console.log(`If phones cannot connect, allow ports ${WEB_PORT} and ${ROOMS_PORT} through this machine's firewall.\n`);
  console.log('Press Ctrl+C to stop.');
}
