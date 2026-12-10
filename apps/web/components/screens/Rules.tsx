'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { BOARD, GO_SALARY, INCOME_TAX_INDEX, INCOME_TAX_PERCENT, JAIL_FEE } from '@lagos/engine';
import { loadSession } from '@/lib/session';
import { naira } from '@/lib/geo';

/** What the game enforces. Only the jackpot is a choice, and it is made in Setup before the game starts. */
export function RulesPage() {
  const router = useRouter();
  const [jackpot, setJackpot] = useState<boolean | null>(null);
  useEffect(() => { setJackpot(loadSession()?.state.rules.jackpot ?? null); }, []);
  const fixed = [
    ['Start', `Everyone begins on GO. Passing GO pays ${naira(GO_SALARY)}.`],
    ['Buying', 'Land on free land and you may buy it at the price shown.'],
    ['Auction', 'If you pass, every player bids. The highest bid wins.'],
    ['Rent', 'Land on someone’s property and you pay rent. Owning a full colour group doubles the rent on bare land.'],
    ['Building', 'Build houses evenly across a set, up to four, then a hotel.'],
    ['Mortgage', 'Raise cash by mortgaging land. Pay it back to collect rent again.'],
    ['Jail', `Pay ${naira(JAIL_FEE)}, roll a double or use a Get out of jail free card. Three doubles in a row sends you in.`],
    ['Income tax', `Pay ${naira(BOARD[INCOME_TAX_INDEX]!.amount ?? 0)} or ${INCOME_TAX_PERCENT}% of your cash, your choice.`],
    ['Bankrupt', 'Can’t pay what you owe and you’re out. The last player standing wins.'],
  ];
  return (
    <main className="screen light" style={{ paddingTop: 44 }}>
      <h1>House rules</h1>
      <p>Starting cash and the jackpot are chosen in Setup, before a game begins.</p>
      <div className="card">
        {jackpot !== null && (
          <div className="row"><span style={{ flex: 1, fontSize: 15 }}>Free Parking jackpot<span className="sub">This game</span></span><b>{jackpot ? 'On' : 'Off'}</b></div>
        )}
        {fixed.map(([k, v]) => (
          <div className="row" key={k} style={{ alignItems: 'flex-start' }}>
            <b style={{ width: 84, flex: 'none', fontSize: 14 }}>{k}</b>
            <span style={{ fontSize: 14 }}>{v}</span>
          </div>
        ))}
      </div>
      <button className="btn orange spacer" onClick={() => router.back()}>Back</button>
    </main>
  );
}
