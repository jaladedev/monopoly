'use client';

import { TURN_CHOICES, turnLabel } from '@/lib/countdown';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { createGame } from '@lagos/engine';
import type { BotLevel } from '@lagos/engine';
import { TOKEN_COLORS, naira } from '@/lib/geo';
import { loadName, loadProfile } from '@/lib/profile';
import { saveSession } from '@/lib/session';
import type { SeatConfig } from '@/lib/session';

const CASH = [1000, 1500, 2500];
const label = (b: BotLevel | null): string => (b ? `Bot · ${b[0]!.toUpperCase()}${b.slice(1)}` : 'Human');
const LEVELS: { id: BotLevel; name: string; note: string }[] = [
  { id: 'cautious', name: 'Cautious', note: 'Saves cash, builds slowly.' },
  { id: 'balanced', name: 'Balanced', note: 'Buys most tiles, bids fairly.' },
  { id: 'aggressive', name: 'Aggressive', note: 'Buys everything and bids high.' },
];

const DEFAULTS: SeatConfig[] = [
  { name: 'Tunde', color: TOKEN_COLORS[0]!, bot: null },
  { name: 'Amaka', color: TOKEN_COLORS[1]!, bot: null },
  { name: 'Chidi', color: TOKEN_COLORS[2]!, bot: 'cautious' },
  { name: 'Bisi', color: TOKEN_COLORS[3]!, bot: 'balanced' },
];

export default function Setup() {
  const router = useRouter();
  const [seats, setSeats] = useState<SeatConfig[]>(DEFAULTS);
  const [cash, setCash] = useState(1500);
  const [jackpot, setJackpot] = useState(false);
  const [auctionOnDecline, setAuction] = useState(true);
  const [buildEvenly, setEvenly] = useState(true);
  const [turnSeconds, setTurnSeconds] = useState(0);
  const [picking, setPicking] = useState<number | null>(null); // seat whose bot level is being chosen
  const [level, setLevel] = useState<BotLevel>('balanced');

  // Seat 1 is the profile owner: their name and token colour, when they have set them.
  useEffect(() => {
    const name = loadName().trim(); const color = loadProfile().color;
    setSeats((all) => all.map((x, n) => {
      if (n === 0) return { ...x, ...(name ? { name } : {}), color };
      return x.color === color ? { ...x, color: all[0]!.color } : x; // hand the old colour on so nobody shares one
    }));
  }, []);

  const patch = (i: number, p: Partial<SeatConfig>) => setSeats((s) => s.map((x, n) => (n === i ? { ...x, ...p } : x)));

  const nextColor = (i: number) => {
    const used = new Set(seats.map((s) => s.color));
    const start = TOKEN_COLORS.indexOf(seats[i]!.color);
    for (let k = 1; k <= TOKEN_COLORS.length; k++) {
      const c = TOKEN_COLORS[(start + k) % TOKEN_COLORS.length]!;
      if (!used.has(c)) return c;
    }
    return seats[i]!.color;
  };

  const add = () => {
    if (seats.length >= 6) return;
    const color = TOKEN_COLORS.find((c) => !seats.some((s) => s.color === c)) ?? TOKEN_COLORS[0]!;
    setSeats([...seats, { name: `Player ${seats.length + 1}`, color, bot: null }]);
  };

  const start = () => {
    const seen = new Map<string, number>();
    const cleaned = seats.map((s, n) => {
      const base = s.name.trim() || `Player ${n + 1}`;
      const k = (seen.get(base.toLowerCase()) ?? 0) + 1;
      seen.set(base.toLowerCase(), k);
      return { ...s, name: k > 1 ? `${base} ${k}` : base };
    });
    const seed = Math.floor(Math.random() * 2 ** 31);
    const state = createGame(cleaned.map((s) => s.name), seed, { startCash: cash, jackpot, auctionOnDecline, buildEvenly, turnSeconds });
    saveSession({ seats: cleaned, state, id: `local:${Date.now().toString(36)}${seed.toString(36)}` });
    router.push('/play');
  };

  const humans = seats.filter((s) => !s.bot).length;

  const pick = (i: number) => { setLevel(seats[i]!.bot ?? 'balanced'); setPicking(i); };

  if (picking !== null && seats[picking]) {
    const who = seats[picking]!.name.trim() || `Player ${picking + 1}`;
    return (
      <main className="screen light" style={{ paddingTop: 44 }}>
        <h1>Bot difficulty</h1>
        <p>Pick how {who} plays.</p>
        <div className="card" role="radiogroup" aria-label={`Difficulty for ${who}`}>
          {LEVELS.map((l) => (
            <button key={l.id} role="radio" aria-checked={level === l.id} className="row lang" onClick={() => setLevel(l.id)}>
              <span style={{ flex: 1, textAlign: 'left', fontSize: 15 }}><b>{l.name}</b><span className="sub">{l.note}</span></span>
              <span className="radio" aria-hidden="true" />
            </button>
          ))}
        </div>
        {seats[picking]!.bot && <button className="link" onClick={() => { patch(picking, { bot: null }); setPicking(null); }}>Make {who} a human instead</button>}
        <div className="btns spacer">
          <button className="btn ghost" onClick={() => setPicking(null)}>Cancel</button>
          <button className="btn orange" onClick={() => { patch(picking, { bot: level }); setPicking(null); }}>Save</button>
        </div>
      </main>
    );
  }

  return (
    <main className="screen light" style={{ paddingTop: 44 }}>
      <h1>Who’s playing?</h1>
      <p>Pass the phone. Tap a colour to change a token.</p>

      <div className="card">
        {seats.map((s, i) => (
          <div className="row" key={i}>
            <button className="dot" style={{ background: s.color }} aria-label={`Change colour for ${s.name || `player ${i + 1}`}`} onClick={() => patch(i, { color: nextColor(i) })} />
            <input className="name-input" value={s.name} maxLength={14} aria-label={`Name for player ${i + 1}`} onChange={(e) => patch(i, { name: e.target.value })} />
            <button className="tag" aria-label={`${s.name || `Player ${i + 1}`} is ${label(s.bot)}. Tap to change.`} onClick={() => pick(i)}>
              {label(s.bot)}
            </button>
            <button className="x" aria-label={`Remove ${s.name || `player ${i + 1}`}`} disabled={seats.length <= 2} onClick={() => setSeats(seats.filter((_, n) => n !== i))}>×</button>
          </div>
        ))}
      </div>

      <button className="btn ghost" style={{ color: 'var(--ink)', minHeight: 46 }} disabled={seats.length >= 6} onClick={add}>+ Add player</button>

      <div className="card">
        <b style={{ fontSize: 13 }}>Starting cash</b>
        <div className="btns" style={{ marginTop: 8 }}>
          {CASH.map((c) => <button key={c} className="chip" aria-pressed={cash === c} onClick={() => setCash(c)}>{naira(c)}</button>)}
        </div>
        <div className="row" style={{ marginTop: 8, borderBottom: 0, paddingBottom: 0 }}>
          <span style={{ flex: 1, fontSize: 15 }}>Free Parking jackpot</span>
          <button className="toggle" role="switch" aria-checked={jackpot} aria-label="Free Parking jackpot" onClick={() => setJackpot(!jackpot)} />
        </div>
        <div className="row" style={{ borderBottom: 0, paddingBottom: 0 }}>
          <span style={{ flex: 1, fontSize: 15 }}>Auction when a player declines</span>
          <button className="toggle" role="switch" aria-checked={auctionOnDecline} aria-label="Auction when a player declines" onClick={() => setAuction(!auctionOnDecline)} />
        </div>
        <div className="row" style={{ borderBottom: 0, paddingBottom: 0 }}>
          <span style={{ flex: 1, fontSize: 15 }}>Build evenly across a set</span>
          <button className="toggle" role="switch" aria-checked={buildEvenly} aria-label="Build evenly across a set" onClick={() => setEvenly(!buildEvenly)} />
        </div>
        <b style={{ fontSize: 13, display: 'block', marginTop: 12 }}>Time per move</b>
        <div className="btns" style={{ marginTop: 8 }}>
          {TURN_CHOICES.map((c) => <button key={c} className="chip" aria-pressed={turnSeconds === c} onClick={() => setTurnSeconds(c)}>{turnLabel(c)}</button>)}
        </div>
      </div>

      {humans === 0 && <p>All players are bots, so you will be watching. Change one to Human to play.</p>}
      <button className="btn orange spacer" onClick={start}>Start game</button>
    </main>
  );
}
