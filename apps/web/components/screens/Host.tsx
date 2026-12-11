'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { hostKind } from '@/lib/lan';
import type { HostKind } from '@/lib/lan';
import { QR } from '../QR';

const Step = ({ n, children }: { n: number; children: React.ReactNode }) => (
  <div className="row"><span className="badge">{n}</span><span style={{ flex: 1 }}>{children}</span></div>
);

/** Host on Wi-Fi or hotspot: play with no internet by running the game server on one device in the room. */
export function HostScreen({ kind: forced, origin: forcedOrigin }: { kind?: HostKind; origin?: string }) {
  const [kind, setKind] = useState<HostKind | null>(forced ?? null);
  const [origin, setOrigin] = useState(forcedOrigin ?? '');
  useEffect(() => {
    if (forced) return;
    setKind(hostKind(window.location.hostname));
    setOrigin(window.location.origin);
  }, [forced]);

  return (
    <main className="screen light" style={{ paddingTop: 44 }}>
      <h1>Host on Wi-Fi or hotspot</h1>
      <p>No internet needed. One device runs the game, and everyone else joins it over the same Wi-Fi or hotspot.</p>

      {kind === 'lan' && (
        <>
          <div className="card" style={{ textAlign: 'center' }}>
            <QR text={origin} size={170} label={`Game address ${origin}`} />
            <p style={{ marginTop: 10 }}>Friends scan this with their camera, or open</p>
            <b style={{ wordBreak: 'break-all' }}>{origin}</b>
          </div>
          <div className="btns" style={{ flexDirection: 'column' }}>
            <Link href="/online" className="btn orange">Create a room</Link>
            <Link href="/join" className="btn ghost" style={{ minHeight: 46 }}>Join with code</Link>
          </div>
        </>
      )}

      {kind === 'loopback' && (
        <div className="card" role="note">
          <b>You opened this as localhost</b>
          <p style={{ marginTop: 6 }}>Only this device can reach that address. Open the address that <code>npm run host</code> printed (it looks like http://192.168.0.12:3000) so friends can join, and this page will show a QR code for it.</p>
        </div>
      )}

      {kind === 'internet' && (
        <div className="card">
          <b>To play without internet</b>
          <Step n={1}>On a laptop or PC, run <code>npm run host</code> in the game folder.</Step>
          <Step n={2}>Turn on a hotspot, or use the room’s Wi-Fi, and connect the laptop and every phone to it.</Step>
          <Step n={3}>Open the address the laptop prints. Create a room there, and friends scan the QR code or type the room code.</Step>
          <p className="sub" style={{ marginTop: 8 }}>A phone cannot host yet. That needs the Android app.</p>
        </div>
      )}

      {kind === 'lan' && (
        <div className="card">
          <b>For friends</b>
          <Step n={1}>Connect to the same Wi-Fi or hotspot as this device.</Step>
          <Step n={2}>Scan the QR code, or open the address above.</Step>
          <Step n={3}>Enter the room code, or tap Join with QR code.</Step>
        </div>
      )}

      <div className="btns spacer"><Link href="/" className="link">Back</Link></div>
    </main>
  );
}
