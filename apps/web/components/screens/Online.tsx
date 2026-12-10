'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import type { GameOptions, PublicLobby, PublicRoom } from '@lagos/engine';
import { naira } from '@/lib/geo';
import { loadSettings } from '@/lib/settings';
import { TURN_CHOICES, turnLabel } from '@/lib/countdown';
import { CODE_LENGTH, cleanCode, codeFromScan, fetchPublicRooms, isCode, joinLink, loadName, makeCode, saveName } from '@/lib/online';
import type { RoomError } from '@/lib/online';
import { QR } from '../QR';
import { Alert, Dot } from './ui';

const CASH = [1000, 1500, 2500];
const NAME_MAX = 14;

function NameField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <label className="card" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <span style={{ fontSize: 14, color: 'var(--muted)' }}>Your name</span>
      <input className="name-input" value={value} maxLength={NAME_MAX} placeholder="Tunde" autoComplete="nickname" onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

/** The saved player name, kept between visits. */
export function useName(): [string, (v: string) => void] {
  const [name, setName] = useState('');
  useEffect(() => setName(loadName()), []);
  return [name, (v) => { setName(v); saveName(v); }];
}

export function OnlineScreen() {
  const router = useRouter();
  const [name, setName] = useName();
  const [listed, setListed] = useState(false);
  const create = () => {
    saveName(name.trim());
    router.push(`/room/${makeCode()}?new=1${listed ? '&public=1' : ''}`);
  };
  return (
    <main className="screen light" style={{ paddingTop: 44 }}>
      <h1>Play online</h1>
      <p>Make a room and share its code or QR, or join a friend’s. Uses mobile data.</p>
      <NameField value={name} onChange={setName} />
      <div className="card">
        <div className="row" style={{ borderBottom: 0, paddingBottom: 0 }}>
          <span style={{ flex: 1, fontSize: 15 }}>Show my room in the public list<span className="sub">Anyone can see it and join. Off: only people with your code.</span></span>
          <button className="toggle" role="switch" aria-checked={listed} aria-label="Show my room in the public list" onClick={() => setListed(!listed)} />
        </div>
      </div>
      <div className="btns spacer" style={{ flexDirection: 'column' }}>
        <button className="btn orange" onClick={create}>Create a room</button>
        <Link href="/join" className="btn ghost" style={{ minHeight: 46, display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' }}>Join with code</Link>
        <Link href="/" className="link">Back</Link>
      </div>
    </main>
  );
}

type Detector = { detect: (v: HTMLVideoElement) => Promise<{ rawValue: string }[]> };
const detectorCtor = (): (new (o: { formats: string[] }) => Detector) | null =>
  typeof window !== 'undefined' && 'BarcodeDetector' in window ? (window as unknown as { BarcodeDetector: new (o: { formats: string[] }) => Detector }).BarcodeDetector : null;

/** Camera preview that looks for a QR code. The camera only starts when the player taps the button. */
function Scanner({ onCode }: { onCode: (code: string) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [on, setOn] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const supported = useRef(true);
  useEffect(() => { supported.current = !!detectorCtor() && !!navigator.mediaDevices?.getUserMedia; }, []);

  useEffect(() => {
    if (!on) return;
    let stream: MediaStream | undefined;
    let timer: ReturnType<typeof setInterval> | undefined;
    let dead = false;
    (async () => {
      try {
        const Detector = detectorCtor()!;
        const det = new Detector({ formats: ['qr_code'] });
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        if (dead || !video.current) { stream.getTracks().forEach((t) => t.stop()); return; }
        video.current.srcObject = stream;
        await video.current.play();
        timer = setInterval(async () => {
          try {
            const hits = await det.detect(video.current!);
            for (const h of hits) { const c = codeFromScan(h.rawValue); if (c) { onCode(c); return; } }
          } catch { /* a frame failed: try the next one */ }
        }, 400);
      } catch {
        setNote('We could not open the camera. Type the code instead.');
        setOn(false);
      }
    })();
    return () => { dead = true; if (timer) clearInterval(timer); stream?.getTracks().forEach((t) => t.stop()); };
  }, [on, onCode]);

  return (
    <div style={{ height: 260, borderRadius: 20, background: '#14201A', position: 'relative', display: 'grid', placeItems: 'center', overflow: 'hidden', flex: 'none' }}>
      <video ref={video} muted playsInline aria-label="Camera preview" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', display: on ? 'block' : 'none' }} />
      {on && <div style={{ width: 170, height: 170, border: '3px dashed #F2C230', borderRadius: 16, position: 'relative' }} aria-hidden="true" />}
      {!on && (
        <div style={{ textAlign: 'center', padding: 16, color: '#B9CDB8', fontSize: 13, display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center' }}>
          {detectorCtor()
            ? <button className="btn orange small" onClick={() => { setNote(null); setOn(true); }}>Scan QR code</button>
            : <span>This browser can’t scan QR codes. Type the room code below.</span>}
          {note && <span role="alert">{note}</span>}
        </div>
      )}
      {on && <span style={{ position: 'absolute', bottom: 12, color: '#B9CDB8', fontSize: 13 }}>Looking for a code…</span>}
    </div>
  );
}

/** Open public rooms, refreshed every few seconds while the screen is up (every 30 s with Data saver; never while the tab is hidden). Shows nothing at all when there are none. */
export function PublicRooms({ onJoin }: { onJoin: (code: string) => void }) {
  const [rooms, setRooms] = useState<PublicRoom[] | null>(null);
  useEffect(() => {
    const ctl = new AbortController();
    const load = () => { if (document.hidden) return; void fetchPublicRooms(ctl.signal).then((r) => { if (!ctl.signal.aborted) setRooms(r); }); };
    load();
    const t = setInterval(load, loadSettings().dataSaver ? 30000 : 5000);
    return () => { ctl.abort(); clearInterval(t); };
  }, []);
  if (!rooms || rooms.length === 0) return null;
  return (
    <section aria-label="Open rooms">
      <b style={{ fontSize: 13 }}>Open rooms</b>
      <div className="card">
        {rooms.map((r) => (
          <div className="row" key={r.code}>
            <span style={{ flex: 1, fontSize: 15 }}>{r.host}’s room<span className="sub">{r.players} of {r.max} players</span></span>
            <button className="btn orange small" onClick={() => onJoin(r.code)}>Join</button>
          </div>
        ))}
      </div>
    </section>
  );
}

export function JoinScreen({ initialCode = '' }: { initialCode?: string }) {
  const router = useRouter();
  const [name, setName] = useName();
  const [code, setCode] = useState(cleanCode(initialCode));
  const go = (c: string) => { saveName(name.trim()); router.push(`/room/${c}`); };
  const chars = code.padEnd(CODE_LENGTH, '_').split('');
  return (
    <main className="screen light" style={{ paddingTop: 44 }}>
      <h1>Join a game</h1>
      <p>Point your camera at the host’s QR code.</p>
      <Scanner onCode={(c) => go(c)} />
      <p style={{ textAlign: 'center' }}>or type the room code</p>
      <label style={{ position: 'relative', display: 'block' }}>
        <span className="sr-only" style={{ position: 'absolute', left: -9999 }}>Room code</span>
        <div style={{ display: 'flex', gap: 8 }} aria-hidden="true">
          {chars.map((ch, i) => <div key={i} className="card" style={{ flex: 1, height: 56, display: 'grid', placeItems: 'center', font: '700 24px var(--font-display, Space Grotesk), sans-serif', padding: 0 }}>{ch}</div>)}
        </div>
        <input value={code} onChange={(e) => setCode(cleanCode(e.target.value))} aria-label="Room code" autoCapitalize="characters" autoComplete="off" spellCheck={false} maxLength={CODE_LENGTH}
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0, fontSize: 16 }} />
      </label>
      <PublicRooms onJoin={(c) => { if (name.trim()) go(c); else setCode(c); }} />
      <NameField value={name} onChange={setName} />
      <button className="btn orange spacer" disabled={!isCode(code)} onClick={() => go(code)}>Join room</button>
      <Link href="/online" className="link">Back</Link>
    </main>
  );
}

export function LobbyScreen({ lobby, me, reconnecting, problem, onReady, onStart, onLeave }: {
  lobby: PublicLobby; me: number; reconnecting: boolean; problem: string | null;
  onReady: (ready: boolean) => void; onStart: (o: GameOptions) => void; onLeave: () => void;
}) {
  const mine = lobby.members.find((m) => m.id === me);
  const isHost = !!mine?.host;
  const [cash, setCash] = useState(1500);
  const [jackpot, setJackpot] = useState(false);
  const [auctionOnDecline, setAuction] = useState(true);
  const [buildEvenly, setEvenly] = useState(true);
  const [turnSeconds, setTurnSeconds] = useState(0);
  const [copied, setCopied] = useState(false);
  const link = typeof window === 'undefined' ? '' : joinLink(lobby.code);
  const waiting = lobby.members.find((m) => !m.ready);
  const canStart = lobby.members.length >= 2 && !waiting;

  const share = async () => {
    try {
      if (navigator.share) { await navigator.share({ title: 'Lagos Tycoon', text: `Join my Lagos Tycoon game with code ${lobby.code}`, url: link }); return; }
      await navigator.clipboard.writeText(link);
      setCopied(true); setTimeout(() => setCopied(false), 2000);
    } catch { /* share cancelled */ }
  };

  return (
    <main className="screen light" style={{ paddingTop: 44 }}>
      <p>Lagos Tycoon</p>
      <h1>{isHost ? 'Host a game' : 'Waiting to start'}</h1>
      <p>Friends scan this code or type the room code. {lobby.members.length} of {lobby.max} players.</p>

      <div className="card" style={{ textAlign: 'center', padding: 22 }}>
        {link && <QR text={link} label={`QR code to join room ${lobby.code}`} />}
        <div style={{ font: '700 34px var(--font-display, Space Grotesk), sans-serif', letterSpacing: 6, marginTop: 14 }} aria-label={`Room code ${lobby.code.split('').join(' ')}`}>{lobby.code}</div>
        <button className="link" onClick={share}>{copied ? 'Link copied' : 'Share invite link'}</button>
      </div>

      <div className="card">
        {lobby.members.map((m) => (
          <div className="row" key={m.id}>
            <Dot color={m.color} />
            <span style={{ flex: 1 }}>{m.name}{m.id === me ? ' (you)' : ''}{m.host ? ' (host)' : ''}</span>
            <span className="tag" style={{ background: m.ready ? '#E3EBDD' : '#FFF3DC' }}>{m.ready ? 'Ready' : 'Not ready'}</span>
          </div>
        ))}
      </div>

      {isHost && (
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
      )}

      <Alert text={reconnecting ? 'Connection lost. Reconnecting…' : problem} />
      {isHost
        ? <>
            <p style={{ textAlign: 'center' }}>{lobby.members.length < 2 ? 'Waiting for another player to join.' : waiting ? `Waiting for ${waiting.name} to be ready.` : 'Everyone is ready.'}</p>
            <button className="btn orange spacer" disabled={!canStart || reconnecting} onClick={() => onStart({ startCash: cash, jackpot, auctionOnDecline, buildEvenly, turnSeconds })}>Start game</button>
          </>
        : <button className="btn orange spacer" aria-pressed={!!mine?.ready} disabled={reconnecting} onClick={() => onReady(!mine?.ready)}>{mine?.ready ? 'Not ready' : 'I’m ready'}</button>}
      <button className="link" onClick={onLeave}>Leave room</button>
    </main>
  );
}

/** Why a room would not let someone in. Mirrors the Room full / Room not found designs. */
export function RoomProblem({ error, code }: { error: RoomError; code: string }) {
  const copy = {
    full: { big: '6/6', title: 'Room is full', text: `Room ${code} already has 6 players. Ask the host to free a seat, or start your own room.` },
    started: { big: '…', title: 'Game already started', text: `Room ${code} is already playing. Ask the host to start a new room.` },
    not_found: { big: '?', title: 'Room not found', text: `We couldn’t find room ${code}. Check the code with the host and try again.` },
  } as const;
  const c = copy[error.code as keyof typeof copy] ?? { big: '!', title: 'Can’t join', text: error.message };
  return (
    <main className="screen light" style={{ paddingTop: 44, justifyContent: 'center', textAlign: 'center' }}>
      <div style={{ font: '700 54px var(--font-display, Space Grotesk), sans-serif' }} aria-hidden="true">{c.big}</div>
      <h1>{c.title}</h1>
      <p>{c.text}</p>
      <div className="btns spacer" style={{ flexDirection: 'column' }}>
        <Link href="/online" className="btn orange" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' }}>Create a room</Link>
        <Link href="/join" className="btn ghost" style={{ minHeight: 46, display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' }}>Re-enter code</Link>
      </div>
    </main>
  );
}

const clock = (ms: number): string => `${Math.floor(ms / 60000)}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, '0')}`;

/** Shown in place of the turn controls while the player whose turn it is has dropped (the Reconnect design). */
export function OfflineNotice({ name, until, isHost, onBot }: { name: string; until: number; isHost: boolean; onBot: () => void }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const left = Math.max(0, until - now);
  return (
    <div className="card" role="status" style={{ color: 'var(--ink)' }}>
      <b>{name} disconnected</b>
      <span className="sub" style={{ marginTop: 4 }}>Their seat is held for {clock(left)}. A bot plays if they don’t come back.</span>
      <p style={{ marginTop: 8 }}>Waiting for {name} to play.</p>
      {isHost && <button className="btn orange small" style={{ marginTop: 10 }} onClick={onBot}>Let a bot play</button>}
    </div>
  );
}

/** Shown to the player hosting moves to (the New host design). */
export function NewHostScreen({ previous, onClose }: { previous?: string; onClose: () => void }) {
  return (
    <main className="screen dark" style={{ justifyContent: 'center', textAlign: 'center' }}>
      <h1>You are now the host</h1>
      <p>{previous ? `${previous} left, so hosting moved to you.` : 'Hosting moved to you.'} The game continues.</p>
      <button className="btn orange spacer" autoFocus onClick={onClose}>Got it</button>
    </main>
  );
}
