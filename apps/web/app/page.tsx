'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { GROUP_COLOR } from '@/lib/geo';
import { loadSession } from '@/lib/session';

const SOON = [
  { title: 'Host on Wi-Fi or hotspot', note: 'No internet needed' },
  { title: 'Join with QR code', note: 'Scan a friend’s screen' },
  { title: 'Play online with friends', note: 'Needs data' },
];

export default function Home() {
  const [saved, setSaved] = useState<{ round: number; players: number } | null>(null);
  useEffect(() => {
    const s = loadSession();
    if (s && s.state.phase !== 'over') setSaved({ round: s.state.round, players: s.seats.length });
  }, []);

  return (
    <main className="screen light" style={{ paddingTop: 44 }}>
      <div className="bands" aria-hidden="true">
        {Object.values(GROUP_COLOR).map((c) => <span key={c} style={{ background: c }} />)}
      </div>
      <h1 className="title-big">Lagos<br />Tycoon</h1>
      <p style={{ fontSize: 16, marginBottom: 12 }}>Buy the city, one street at a time.</p>

      {saved && (
        <Link href="/play" className="btn orange stack" style={{ textDecoration: 'none' }}>
          Continue game<small>Round {saved.round}, {saved.players} players</small>
        </Link>
      )}
      <Link href="/setup" className="btn stack" style={{ textDecoration: 'none' }}>
        Pass and play<small>One phone, 2 to 6 players</small>
      </Link>
      {SOON.map((m) => (
        <button key={m.title} className="btn stack" aria-disabled="true" disabled>
          {m.title}<small>{m.note} · Coming soon</small>
        </button>
      ))}
    </main>
  );
}
