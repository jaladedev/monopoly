'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { PLAYER_COLORS } from '@lagos/engine';
import { authConfigured, loadAuth, signOut } from '@/lib/auth';
import type { AuthSession } from '@/lib/auth';
import { pushSoon, syncProfile } from '@/lib/cloud';
import { NAME_MAX, loadName, loadProfile, saveColor, saveName, sinceLabel, winRate } from '@/lib/profile';
import type { Profile } from '@/lib/profile';

const COLOR_NAME: Record<string, string> = { '#0B6B3A': 'Green', '#D4468B': 'Pink', '#F28C28': 'Orange', '#7EC8E3': 'Sky blue', '#2D4F9E': 'Blue', '#D9342B': 'Red' };

function Stat({ figure, label }: { figure: string; label: string }) {
  return (
    <div className="card" style={{ textAlign: 'center', padding: '14px 6px' }}>
      <div style={{ font: '700 26px "Space Grotesk", sans-serif' }}>{figure}</div>
      <p style={{ fontSize: 12 }}>{label}</p>
    </div>
  );
}

/** Name, token colour and record, saved on this phone. Wins and games are counted when a game ends. */
export function ProfileScreen() {
  const [name, setName] = useState('');
  const [p, setP] = useState<Profile | null>(null);
  const [editing, setEditing] = useState<string | null>(null); // the draft while the name is being edited
  const [auth, setAuth] = useState<AuthSession | null>(null);
  useEffect(() => {
    setName(loadName()); setP(loadProfile()); setAuth(loadAuth());
    // Signed in: bring the record up to date with the cloud (a bigger record on another phone shows up here).
    if (loadAuth()) void syncProfile().then((r) => { if (r === 'pulled') { setName(loadName()); setP(loadProfile()); } });
  }, []);
  if (!p) return <main className="screen light" style={{ paddingTop: 44 }} aria-busy="true" />;

  const shown = name.trim() || 'Player';
  const commit = () => {
    if (editing === null) return;
    const n = editing.trim().slice(0, NAME_MAX);
    if (n) { saveName(n); setName(n); pushSoon(); }
    setEditing(null);
  };
  const since = sinceLabel(p.since);

  return (
    <main className="screen light" style={{ paddingTop: 44 }} aria-label="Profile">
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 10 }}>
        <span className="dot" aria-hidden="true" style={{ width: 64, height: 64, background: p.color }} />
        <div>
          <h1>{shown}</h1>
          <p>{since ? `Plays since ${since}` : 'New player'}</p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }} aria-label="Your record">
        <Stat figure={String(p.games)} label="Games" />
        <Stat figure={String(p.wins)} label="Wins" />
        <Stat figure={`${winRate(p)}%`} label="Win rate" />
      </div>

      <div className="card">
        <b style={{ fontSize: 13 }}>Token</b>
        <div role="radiogroup" aria-label="Token colour" style={{ display: 'flex', gap: 12, marginTop: 10, flexWrap: 'wrap' }}>
          {PLAYER_COLORS.map((c) => (
            <button key={c} role="radio" aria-checked={p.color === c} aria-label={COLOR_NAME[c] ?? c}
              className="dot" onClick={() => { setP(saveColor(c)); pushSoon(); }}
              style={{ width: 40, height: 40, background: c, padding: 0, boxShadow: p.color === c ? '0 0 0 3px var(--ink)' : undefined }} />
          ))}
        </div>
        <p style={{ fontSize: 12, marginTop: 10 }}>Used for you in new games, on this phone and online.</p>
      </div>

      {!authConfigured() && <p style={{ fontSize: 12 }}>Your record is saved on this phone.</p>}
      {authConfigured() && (auth
        ? (
          <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ flex: 1, fontSize: 13 }}>Signed in as <b>{auth.email}</b>. Your record is kept for you online.</span>
            <button className="btn ghost" style={{ minHeight: 40, width: 'auto', padding: '0 14px' }} onClick={() => { void signOut(); setAuth(null); }}>Sign out</button>
          </div>
        )
        : <Link href="/signin" className="btn ghost">Save your progress</Link>)}

      {editing === null ? (
        <div className="btns spacer">
          <Link href="/" className="btn ghost">Back</Link>
          <button className="btn orange" onClick={() => setEditing(name)}>Edit name</button>
        </div>
      ) : (
        <div className="spacer" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <label className="card" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 14, color: 'var(--muted)' }}>Your name</span>
            <input className="name-input" autoFocus value={editing} maxLength={NAME_MAX} autoComplete="nickname"
              onChange={(e) => setEditing(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') commit(); }} />
          </label>
          <div className="btns">
            <button className="btn ghost" onClick={() => setEditing(null)}>Cancel</button>
            <button className="btn orange" onClick={commit} disabled={!editing.trim()}>Save</button>
          </div>
        </div>
      )}
    </main>
  );
}
