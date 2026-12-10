'use client';

import type { GameState } from '@lagos/engine';
import { JAIL_FEE } from '@lagos/engine';
import type { GameEvent } from '@/lib/events';
import { naira } from '@/lib/geo';

interface View { eyebrow: string; icon: string; title: string; body: string; big?: string; sub?: string; button: string }

function view(e: GameEvent, name: string): View {
  switch (e.kind) {
    case 'card':
      return { eyebrow: e.deck === 'owambe' ? 'Owambe' : 'Lagos Go-Slow', icon: e.deck === 'owambe' ? '🎉' : '🚦', title: e.title, body: e.text, button: 'Okay' };
    case 'tax':
      return { eyebrow: `${name} landed on`, icon: '🧾', title: e.name, body: 'Paid to the bank.', big: `−${naira(e.amount)}`, button: 'Okay' };
    case 'go':
      return { eyebrow: `Round ${e.round}`, icon: '🏁', title: `${name} passed GO`, body: 'Salary collected from the bank.', big: `+${naira(e.amount)}`, sub: `New balance ${naira(e.balance)}`, button: 'Continue' };
    case 'jackpot':
      return { eyebrow: 'Free Parking', icon: '🅿️', title: `${name} wins the jackpot`, body: 'Tax and fines build the pot. It resets to ₦0 after it is collected.', big: `+${naira(e.amount)}`, sub: `New balance ${naira(e.balance)}`, button: 'Collect' };
    case 'jail':
      return { eyebrow: 'Alausa checkpoint', icon: '🚔', title: `${name} goes to jail`, body: `Do not pass GO. Next turn, roll doubles, pay ${naira(JAIL_FEE)}, or use a Get out of jail free card.`, button: 'Okay' };
  }
}

export function EventCard({ event, state, onClose }: { event: GameEvent; state: GameState; onClose: () => void }) {
  const v = view(event, state.players[event.seat]!.name);
  return (
    <div className="scrim">
      <div className="event" role="dialog" aria-modal="true" aria-labelledby="ev-title">
        <p>{v.eyebrow}</p>
        <div className="icon" aria-hidden="true">{v.icon}</div>
        <h2 id="ev-title">{v.title}</h2>
        <p style={{ fontSize: 15, color: 'var(--ink)' }}>{v.body}</p>
        {v.big && <div className="big">{v.big}</div>}
        {v.sub && <p>{v.sub}</p>}
        <button className="btn orange" autoFocus onClick={onClose}>{v.button}</button>
      </div>
    </div>
  );
}
