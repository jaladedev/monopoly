'use client';

import Link from 'next/link';
import type { GameState } from '@lagos/engine';
import { JAIL_FEE } from '@lagos/engine';
import { Line } from './screens/ui';
import type { GameEvent } from '@/lib/events';
import { naira } from '@/lib/geo';

type Tone = 'light' | 'dark';
interface View { tone: Tone; eyebrow: string; title: string; button: string; body: React.ReactNode }

const figure = (text: string, color: string) => <div className="figure" style={{ color }}>{text}</div>;

function view(e: GameEvent, state: GameState): View {
  const name = state.players[e.seat]!.name;
  switch (e.kind) {
    case 'card': {
      const keep = e.title === 'Get out of jail free';
      const owambe = e.deck === 'owambe';
      return {
        tone: 'dark', eyebrow: `${keep ? 'Keep this card' : owambe ? 'Owambe' : 'Lagos Go-Slow'} · ${name}`, title: e.title, button: keep ? 'Keep card' : 'Okay',
        body: (
          <div className={`playing ${keep ? 'keep' : owambe ? 'owambe' : 'goslow'}`}>
            <div className="icon" aria-hidden="true">{keep ? '✓' : owambe ? '₦' : '🚦'}</div>
            <h2>{e.title}</h2>
            <p>{e.text}</p>
          </div>
        ),
      };
    }
    case 'rent':
      return {
        tone: 'light', eyebrow: `${name} landed on ${e.owner}’s property`, title: 'Rent due', button: 'Pay rent',
        body: (
          <>
            <div className="card center" style={{ padding: 26 }}>
              <b>{e.place}</b>
              {figure(`−${naira(e.amount)}`, '#D9342B')}
              <p>Paid to {e.owner}</p>
            </div>
            <div className="card">
              <Line label="Your cash">{naira(e.balance + e.amount)}</Line>
              <Line label="After rent">{naira(e.balance)}</Line>
            </div>
          </>
        ),
      };
    case 'tax':
      return {
        tone: 'light', eyebrow: `${name} landed on`, title: e.name, button: 'Okay',
        body: <div className="card center" style={{ padding: 30 }}><div className="hero" aria-hidden="true">🧾</div><h2>{e.name}</h2>{figure(`−${naira(e.amount)}`, '#D9342B')}<p>Paid to the bank.</p></div>,
      };
    case 'go':
      return {
        tone: 'dark', eyebrow: `Round ${e.round}`, title: `${name} passed GO`, button: 'Continue',
        body: (
          <div className="center">
            <div className="figure" style={{ color: '#F2C230' }} aria-hidden="true">GO</div>
            <h2>{name} passed GO</h2>
            <p>Salary collected from the bank.</p>
            {figure(`+${naira(e.amount)}`, '#7BD89B')}
            <p>New balance {naira(e.balance)}</p>
          </div>
        ),
      };
    case 'jackpot':
      return {
        tone: 'dark', eyebrow: 'Free Parking', title: `${name} wins the jackpot`, button: `Collect ${naira(e.amount)}`,
        body: (
          <div className="center">
            <div className="hero" aria-hidden="true">🅿️</div>
            {figure(naira(e.amount), '#F2C230')}
            <h2>{name} wins the jackpot</h2>
            <p>Tax and fines build the pot. It resets to ₦0 after it is collected.</p>
            <p style={{ marginTop: 12 }}>New balance {naira(e.balance)}</p>
          </div>
        ),
      };
    case 'park':
      return {
        tone: 'light', eyebrow: `${name} landed on`, title: 'Free Parking', button: 'End turn',
        body: (
          <div className="card center" style={{ padding: 30 }}>
            <div className="park-badge" aria-hidden="true">P</div>
            <h2 style={{ marginTop: 14 }}>Free Parking</h2>
            <p style={{ marginTop: 8, fontSize: 16 }}>
              {state.rules.jackpot ? 'The pot is empty. Taxes and fines build it, so check back later.' : 'Take a breather. Nothing to pay and nothing to collect.'}
            </p>
          </div>
        ),
      };
    case 'jail':
      return {
        tone: 'dark', eyebrow: 'Alausa checkpoint', title: `${name} goes to jail`, button: 'Okay',
        body: <div className="center"><div className="hero" aria-hidden="true">🚔</div><h2>{name} goes to jail</h2><p>Do not pass GO. Next turn, roll doubles, pay {naira(JAIL_FEE)}, or use a Get out of jail free card.</p></div>,
      };
    case 'bankrupt':
      return {
        tone: 'dark', eyebrow: name, title: `${name} is bankrupt`, button: 'Watch the rest',
        body: (
          <>
            <div className="center">
              {figure('₦0', '#D9342B')}
              <h2>{name} is bankrupt</h2>
              <p>Couldn’t cover {naira(e.owed)} owed to {e.to ?? 'the bank'}.</p>
            </div>
            <div className="card">
              <Line label={e.to ? `Properties go to ${e.to}` : 'Properties go back to the bank'}>{e.properties}</Line>
              {e.to && <Line label="Cash handed over">{naira(e.cash)}</Line>}
              <Line label="Players left">{e.left}</Line>
            </div>
          </>
        ),
      };
  }
}

/** A full screen for something that just happened to a human player. */
export function EventCard({ event, state, onClose }: { event: GameEvent; state: GameState; onClose: () => void }) {
  const v = view(event, state);
  return (
    <main className={`screen ${v.tone}`} role="dialog" aria-modal="true" aria-label={v.title}>
      <p className="center">{v.eyebrow}</p>
      <div className="event-body">{v.body}</div>
      <button className="btn orange" autoFocus onClick={onClose}>{v.button}</button>
      {event.kind === 'bankrupt' && <Link href="/" className="btn ghost">Leave game</Link>}
    </main>
  );
}
