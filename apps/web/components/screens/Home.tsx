'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { GROUP_COLOR, naira } from '@/lib/geo';
import { clearSession, loadSession } from '@/lib/session';
import type { Session } from '@/lib/session';

const SOON = [
  { title: 'Host on Wi-Fi or hotspot', note: 'No internet needed' },
];

const SPLASH_KEY = 'lagos-tycoon:splash-seen';
const SPLASH_MS = 1200;

export function ago(then: number | undefined, now: number): string {
  if (!then) return 'Saved on this phone';
  const m = Math.max(0, Math.round((now - then) / 60000));
  if (m < 1) return 'Saved just now';
  if (m < 60) return `Saved ${m} minute${m === 1 ? '' : 's'} ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `Saved ${h} hour${h === 1 ? '' : 's'} ago`;
  const d = Math.round(h / 24);
  return `Saved ${d} day${d === 1 ? '' : 's'} ago`;
}

export function Splash() {
  return (
    <main className="screen dark splash" aria-label="Lagos Tycoon" aria-busy="true">
      <div className="bands" aria-hidden="true">{Object.values(GROUP_COLOR).map((c) => <span key={c} style={{ background: c }} />)}</div>
      <h1 className="title-big">Lagos<br />Tycoon</h1>
      <p style={{ fontSize: 16 }}>Buy the city. Collect the rent.</p>
      <p className="spacer center">Loading board…</p>
    </main>
  );
}

export function ResumeScreen({ session, onNew }: { session: Session; onNew: () => void }) {
  const { state, seats } = session;
  // "Your cash": the player whose turn it is if human, otherwise the first human.
  const mine = !seats[state.turn]?.bot ? state.turn : seats.findIndex((s) => !s.bot);
  const humans = seats.filter((s) => !s.bot).length;
  return (
    <main className="screen dark" style={{ paddingTop: 44 }}>
      <h1>Resume your game?</h1>
      <p>{ago(session.savedAt, Date.now())}</p>
      <div className="card">
        <div className="row"><span style={{ flex: 1 }}>Game</span><b>Round {state.round} · {seats.length} players</b></div>
        {mine >= 0 && humans < 2 && <div className="row"><span style={{ flex: 1 }}>Your cash</span><b>{naira(state.players[mine]!.cash)}</b></div>}
      </div>
      <div className="spacer" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <Link href="/play" className="btn orange">Resume</Link>
        <button className="btn ghost" onClick={onNew}>Start new game</button>
      </div>
    </main>
  );
}

export default function HomeScreen() {
  const router = useRouter();
  const [splash, setSplash] = useState(true);
  const [saved, setSaved] = useState<Session | null>(null);
  const [asking, setAsking] = useState(false);

  useEffect(() => {
    const s = loadSession();
    const live = s && s.state.phase !== 'over' ? s : null;
    setSaved(live);
    let seen = false;
    try { seen = window.sessionStorage.getItem(SPLASH_KEY) === '1'; window.sessionStorage.setItem(SPLASH_KEY, '1'); } catch { /* no storage: show it each time */ }
    if (seen) { setSplash(false); setAsking(!!live); return; }
    const t = setTimeout(() => { setSplash(false); setAsking(!!live); }, SPLASH_MS);
    return () => clearTimeout(t);
  }, []);

  if (splash) return <Splash />;
  if (asking && saved) return <ResumeScreen session={saved} onNew={() => { clearSession(); setSaved(null); setAsking(false); router.push('/setup'); }} />;

  return (
    <main className="screen light" style={{ paddingTop: 44 }}>
      <div className="bands" aria-hidden="true">
        {Object.values(GROUP_COLOR).map((c) => <span key={c} style={{ background: c }} />)}
      </div>
      <h1 className="title-big">Lagos<br />Tycoon</h1>
      <p style={{ fontSize: 16, marginBottom: 12 }}>Buy the city, one street at a time.</p>

      {saved && (
        <Link href="/play" className="btn orange stack" style={{ textDecoration: 'none' }}>
          Continue game<small>Round {saved.state.round}, {saved.seats.length} players</small>
        </Link>
      )}
      <Link href="/setup" className="btn stack" style={{ textDecoration: 'none' }}>
        Pass and play<small>One phone, 2 to 6 players</small>
      </Link>
      <Link href="/join" className="btn stack" style={{ textDecoration: 'none' }}>
        Join with QR code<small>Scan a friend’s screen or type a code</small>
      </Link>
      <Link href="/online" className="btn stack" style={{ textDecoration: 'none' }}>
        Play online with friends<small>Needs data</small>
      </Link>
      {SOON.map((m) => (
        <button key={m.title} className="btn stack" aria-disabled="true" disabled>
          {m.title}<small>{m.note} · Coming soon</small>
        </button>
      ))}
      <div className="btns spacer">
        <Link href="/tutorial" className="btn ghost" style={{ minHeight: 44 }}>How to play</Link>
        <Link href="/profile" className="btn ghost" style={{ minHeight: 44 }}>Profile</Link>
        <Link href="/settings" className="btn ghost" style={{ minHeight: 44 }}>Settings</Link>
      </div>
    </main>
  );
}
