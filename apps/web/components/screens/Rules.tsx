'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { GameState } from '@lagos/engine';
import { BOARD, GO_SALARY, INCOME_TAX_INDEX, INCOME_TAX_PERCENT, JAIL_FEE } from '@lagos/engine';
import { loadSession } from '@/lib/session';
import { naira } from '@/lib/geo';

/** What the game enforces. The jackpot, auctions and even building are choices made in Setup before the game starts. */
export function RulesPage() {
  const router = useRouter();
  const [rules, setRules] = useState<GameState['rules'] | null>(null);
  useEffect(() => { setRules(loadSession()?.state.rules ?? null); }, []);
  const fixed = [
    ['Start', `Everyone begins on GO. Passing GO pays ${naira(GO_SALARY)}.`],
    ['Buying', 'Land on free land and you may buy it at the price shown.'],
    ['Auction', rules?.auctionOnDecline === false ? 'If you pass, the square stays unsold.' : 'If you pass, every player bids. The highest bid wins.'],
    ['Rent', 'Land on someone’s property and you pay rent. Owning a full colour group doubles the rent on bare land.'],
    ['Building', rules?.buildEvenly === false ? 'Build on any street of a full set, up to four houses, then a hotel.' : 'Build houses evenly across a set, up to four, then a hotel.'],
    ['Time per move', rules?.turnSeconds ? `${rules.turnSeconds} seconds. When time runs out the cautious choice is played: roll, don’t buy, pay the percentage tax, wait out the go-slow, end the turn.` : 'No limit.'],
    ['Mortgage', 'Raise cash by mortgaging land. Pay it back to collect rent again.'],
    ['Jail', `Pay ${naira(JAIL_FEE)}, roll a double or use a Get out of jail free card. Three doubles in a row sends you in.`],
    ['Income tax', `Pay ${naira(BOARD[INCOME_TAX_INDEX]!.amount ?? 0)} or ${INCOME_TAX_PERCENT}% of your cash, your choice.`],
    ['Bankrupt', 'Can’t pay what you owe and you’re out. The last player standing wins.'],
  ];
  return (
    <main className="screen light" style={{ paddingTop: 44 }}>
      <h1>House rules</h1>
      <p>Starting cash, the jackpot, auctions and even building are chosen in Setup, before a game begins.</p>
      <div className="card">
        {rules !== null && ([
          ['Free Parking jackpot', rules.jackpot], ['Auction when a player declines', rules.auctionOnDecline !== false], ['Build evenly across a set', rules.buildEvenly !== false],
        ] as [string, boolean][]).map(([k, on]) => (
          <div className="row" key={k}><span style={{ flex: 1, fontSize: 15 }}>{k}<span className="sub">This game</span></span><b>{on ? 'On' : 'Off'}</b></div>
        ))}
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
