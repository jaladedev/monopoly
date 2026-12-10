'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { reduce, waitingFor } from '@lagos/engine';
import type { Action } from '@lagos/engine';
import { Board } from './Board';
import { Controls } from './Controls';
import { Dice } from './Dice';
import { EventCard } from './EventCard';
import { Manage } from './Manage';
import { TradeBuilder } from './TradeBuilder';
import { stepBot } from '@/lib/bot-step';
import { naira } from '@/lib/geo';
import { detectEvent } from '@/lib/events';
import type { GameEvent } from '@/lib/events';
import { describeSide } from '@/lib/trade';
import { loadSession, saveSession } from '@/lib/session';
import type { Session } from '@/lib/session';

const BOT_DELAY = 850;

export default function Game() {
  const [session, setSession] = useState<Session | null | undefined>(undefined); // undefined = still loading
  const ref = useRef<Session | null>(null);
  const [rolls, setRolls] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const [handoff, setHandoff] = useState<number | null>(null);
  const [managing, setManaging] = useState(false);
  const [trading, setTrading] = useState(false);
  const [event, setEvent] = useState<GameEvent | null>(null);
  const lastHuman = useRef<number | null>(null);

  useEffect(() => { const s = loadSession(); ref.current = s; setSession(s); }, []);

  const commit = useCallback((next: Session) => {
    const prev = ref.current;
    ref.current = next; setSession(next); saveSession(next);
    // Cards, tax, GO, jail and the jackpot get a card of their own when a human is the one it happened to.
    const ev = prev ? detectEvent(prev.state, next.state) : null;
    if (ev && !next.seats[ev.seat]?.bot) setEvent(ev);
  }, []);

  const send = useCallback((a: Action) => {
    const cur = ref.current; if (!cur) return;
    try {
      commit({ ...cur, state: reduce(cur.state, a) });
      if (a.type === 'ROLL') setRolls((r) => r + 1);
      setToast(null);
    } catch (e) {
      setToast(e instanceof Error ? e.message : 'That move is not allowed.');
    }
  }, [commit]);

  // Bots move one step at a time so the dice and tokens can animate.
  useEffect(() => {
    if (!session || handoff !== null || event !== null || session.state.phase === 'over') return;
    const seat = waitingFor(session.state);
    const level = session.seats[seat]?.bot;
    if (!level) return;
    const t = setTimeout(() => {
      const cur = ref.current; if (!cur) return;
      const step = stepBot(cur.state, seat, level);
      if (!step) return;
      commit({ ...cur, state: step.state });
      if (step.action.type === 'ROLL') setRolls((r) => r + 1);
    }, BOT_DELAY);
    return () => clearTimeout(t);
  }, [session, handoff, event, commit]);

  // With two or more humans, hide the screen between turns so players don’t see each other’s moves.
  useEffect(() => {
    if (!session || session.state.phase === 'over' || handoff !== null) return;
    if (event !== null || session.seats.filter((s) => !s.bot).length < 2) return;
    const seat = waitingFor(session.state);
    if (!session.seats[seat]?.bot && lastHuman.current !== seat) setHandoff(seat);
  }, [session, handoff, event]);

  useEffect(() => { if (session && !['roll', 'end', 'debt'].includes(session.state.phase)) { setManaging(false); setTrading(false); } }, [session]);

  if (session === undefined) return <main className="screen dark" aria-busy="true" />;
  if (session === null) {
    return (
      <main className="screen dark" style={{ justifyContent: 'center' }}>
        <h1>No game in progress</h1>
        <p>Start a new game and it will be saved on this phone.</p>
        <Link href="/setup" className="btn orange">Set up a game</Link>
      </main>
    );
  }

  const { state, seats } = session;
  const colors = seats.map((s) => s.color);
  const seat = waitingFor(state);
  const acting = state.players[seat]!;
  const botActing = !!seats[seat]?.bot;
  const lines = state.log.slice(-3).reverse();

  if (state.phase === 'over' && state.winner !== null) {
    const ranked = state.players.map((p, i) => ({ p, i })).sort((a, b) => Number(a.p.bankrupt) - Number(b.p.bankrupt) || b.p.cash - a.p.cash);
    return (
      <main className="overlay" style={{ position: 'static', minHeight: '100dvh' }}>
        <div className="inner">
          <p>Game over · round {state.round}</p>
          <h1>{state.players[state.winner]!.name} owns Lagos</h1>
          <div className="card">
            {ranked.map(({ p, i }, n) => (
              <div className="row" key={p.id}>
                <span className="dot" style={{ background: colors[i] }} aria-hidden="true" />
                <span style={{ flex: 1 }}>{n + 1}. {p.name}</span>
                <span>{p.bankrupt ? 'Bankrupt' : naira(p.cash)}</span>
              </div>
            ))}
          </div>
          <Link href="/setup" className="btn orange">Play again</Link>
          <Link href="/" className="btn ghost">Back to home</Link>
        </div>
      </main>
    );
  }

  if (handoff !== null) {
    const who = state.players[handoff]!;
    return (
      <main className="overlay">
        <div className="inner">
          <span className="dot" style={{ background: colors[handoff], width: 44, height: 44 }} aria-hidden="true" />
          <h1>Pass the phone to {who.name}</h1>
          <p>Tap when you have it.</p>
          <button className="btn orange" autoFocus onClick={() => { lastHuman.current = handoff; setHandoff(null); }}>I’m {who.name}</button>
        </div>
      </main>
    );
  }

  return (
    <main className="screen dark" style={{ paddingTop: 20, paddingBottom: 24 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <h1>Lagos Tycoon</h1>
        <Link href="/" style={{ color: 'var(--sage)', fontSize: 14 }}>Menu</Link>
      </div>
      <p>Round {state.round}{state.rules.jackpot ? ` · Jackpot ${naira(state.jackpot)}` : ''}</p>

      <div className="players">
        {state.players.map((p, i) => (
          <div key={p.id} className={`pcard${i === seat ? ' active' : ''}${p.bankrupt ? ' out' : ''}`}>
            <span className="dot" style={{ background: colors[i] }} aria-hidden="true" />
            <div style={{ minWidth: 0 }}>
              <b>{p.name}{seats[i]?.bot ? ' (bot)' : ''}</b>
              <span className="cash">{p.bankrupt ? 'Out' : naira(p.cash)}</span>
            </div>
          </div>
        ))}
      </div>

      <Board state={state} colors={colors} active={seat}>
        <Dice values={state.dice} rollKey={rolls} />
      </Board>

      <div className="msg" aria-live="polite">
        {lines.length === 0 ? <span className="new">{acting.name}, roll to begin.</span> : lines.map((l, i) => <span key={`${state.log.length}-${i}`} className={i === 0 ? 'new' : 'old'}>{l}</span>)}
      </div>
      {toast && <div className="toast" role="alert">{toast}</div>}

      {botActing && state.phase === 'trade' && state.trade && !seats[state.trade.from]?.bot ? (
        <>
          <div className="msg"><span className="new">Offer sent to {acting.name}</span><span className="old">You give: {describeSide(state.trade.give)}. You get: {describeSide(state.trade.get)}.</span></div>
          <button className="btn ghost" onClick={() => send({ type: 'CANCEL_TRADE' })}>Cancel offer</button>
        </>
      ) : botActing
        ? <p style={{ textAlign: 'center' }}>{acting.name} is playing…</p>
        : <Controls state={state} seat={seat} send={send} managing={managing} toggleManage={() => { setTrading(false); setManaging((m) => !m); }} onTrade={() => { setManaging(false); setTrading(true); }} />}
      {!botActing && managing && <Manage state={state} seat={seat} send={send} onClose={() => setManaging(false)} />}
      {!botActing && trading && ['roll', 'end'].includes(state.phase) && <TradeBuilder state={state} seat={seat} colors={colors} send={send} onClose={() => setTrading(false)} />}
      {event && <EventCard event={event} state={state} onClose={() => setEvent(null)} />}
    </main>
  );
}
