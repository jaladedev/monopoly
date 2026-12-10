'use client';

import { useState } from 'react';
import { BOARD, CARD_BY_ID, HOUSE_COST, INCOME_TAX_INDEX, JAIL_FEE, incomeTaxShare, mortgageValue, rentTable, stuckFee } from '@lagos/engine';
import type { Action, GameState } from '@lagos/engine';
import { Die } from '../Dice';
import { Dot, Line, Screen } from './ui';
import { clockText, useCountdown } from '@/lib/countdown';
import { naira } from '@/lib/geo';
import { squareColor } from '@/lib/property';
import { describeSide, ownedBy } from '@/lib/trade';

export const AUCTION_SECONDS = 12;
export const TRADE_SECONDS = 60;

interface Props { state: GameState; seat: number; send: (a: Action) => void }

export function BuyScreen({ state, seat, send }: Props) {
  const me = state.players[seat]!;
  const sq = BOARD[me.pos]!; const price = sq.price!;
  const pass = state.rules.auctionOnDecline === false ? 'Skip' : 'Auction';
  const after = me.cash >= price ? `After buying: ${naira(me.cash - price)}.` : 'Not enough to buy it.';
  const buttons = (buy: string, pass: string) => (
    <>
      <button className="btn orange spacer" disabled={me.cash < price} onClick={() => send({ type: 'BUY' })}>{buy}</button>
      <button className="btn ghost" onClick={() => send({ type: 'DECLINE' })}>{pass}</button>
    </>
  );

  if (sq.kind === 'prop') {
    const rents = rentTable(sq.i);
    return (
      <Screen tone="dark">
        <p>{me.name} landed on</p>
        <div className="card deed">
          <div className="band" style={{ background: squareColor(sq) }}>{sq.name}</div>
          <div className="body">
            <Line label="Price">{naira(price)}</Line>
            <Line label="Rent">{naira(rents[0]!)}</Line>
            <Line label="With 1 house">{naira(rents[1]!)}</Line>
          </div>
        </div>
        <p className="center">You have {naira(me.cash)}. {after}</p>
        {buttons(`Buy for ${naira(price)}`, pass === 'Skip' ? 'Skip, leave unsold' : 'Send to auction')}
      </Screen>
    );
  }

  const station = sq.kind === 'station';
  return (
    <Screen tone="dark">
      <h1>{sq.name}</h1>
      <p>{station ? 'Transport' : 'Utility'} · Price {naira(price)}</p>
      <div className="hero" aria-hidden="true">{station ? '🚌' : sq.name === 'Water' ? '💧' : '💡'}</div>
      {station ? (
        <div className="card">
          {[25, 50, 100, 200].map((rent, n) => <Line key={rent} label={n === 0 ? '1 station owned' : `${n + 1} stations`}>Rent {naira(rent)}</Line>)}
        </div>
      ) : (
        <div className="card">Rent is 4 × the dice roll if you own one utility, or 10 × if you own both.</div>
      )}
      <p className="center">You have {naira(me.cash)}. {after}</p>
      {buttons(`Buy ${naira(price)}`, pass)}
    </Screen>
  );
}

/** Each bidder's latest bid in the auction that is running, read from the log. */
function latestBids(state: GameState): Map<string, number> {
  const bids = new Map<string, number>();
  for (let n = state.log.length - 1; n >= 0 && !state.log[n]!.startsWith('Auction started'); n--) {
    const m = state.log[n]!.match(/^(.+) bids ₦(\d+)$/);
    if (m && !bids.has(m[1]!)) bids.set(m[1]!, Number(m[2]));
  }
  return bids;
}

export function AuctionScreen({ state, colors, bots, labels = bots, send }: { state: GameState; colors: string[]; bots: boolean[]; labels?: boolean[]; send: (a: Action) => void }) {
  const [step, setStep] = useState(10);
  const a = state.auction!; const sq = BOARD[a.square]!;
  const bidder = state.players[a.toAct]!;
  const mine = !bots[a.toAct];
  const amount = a.high + step;
  const bids = latestBids(state);
  const left = useCountdown(AUCTION_SECONDS, `${a.square}:${a.toAct}:${a.high}:${a.passed.length}`, mine, () => send({ type: 'PASS_BID' }));

  return (
    <Screen tone="dark">
      <p>Auction</p>
      <h1>{sq.name}</h1>
      <div className="card center" style={{ padding: 24 }}>
        <p>{a.highBidder === null ? 'No bids yet' : `Highest bid · ${state.players[a.highBidder]!.name}`}</p>
        <div className="figure">{naira(a.high)}</div>
        {mine && <span className="timer" role="timer">{clockText(left)} left</span>}
      </div>
      <p className="center">{mine ? `${bidder.name}, your bid. You have ${naira(bidder.cash)}.` : `${bidder.name} is bidding…`}</p>
      <div className="btns" role="group" aria-label="Raise by">
        {[10, 20, 50].map((inc) => (
          <button key={inc} className="btn ghost choice" aria-pressed={step === inc} onClick={() => setStep(inc)}>+{naira(inc)}</button>
        ))}
      </div>
      <div className="card">
        {state.players.map((p, i) => p.bankrupt ? null : (
          <div className="row" key={p.id}>
            <Dot color={colors[i]!} />
            <span style={{ flex: 1 }}>{p.name}{labels[i] ? ' (bot)' : ''}</span>
            {a.passed.includes(i) ? <span className="tag">Passed</span> : <b>{bids.has(p.name) ? naira(bids.get(p.name)!) : '—'}</b>}
          </div>
        ))}
      </div>
      <div className="btns spacer">
        <button className="btn ghost" style={{ flex: '0 0 35%' }} disabled={!mine} onClick={() => send({ type: 'PASS_BID' })}>Pass</button>
        <button className="btn orange" disabled={!mine || amount > bidder.cash} onClick={() => send({ type: 'BID', amount })}>Bid {naira(amount)}</button>
      </div>
    </Screen>
  );
}

export function JailScreen({ state, seat, send, onManage }: Props & { onManage: () => void }) {
  const me = state.players[seat]!;
  return (
    <Screen tone="light">
      <h1>Held at Alausa</h1>
      <p>{me.name} · turn {me.jailTurns + 1} of 3 in jail. Choose how to get out.</p>
      <div className="card center" style={{ padding: 24 }}>
        <div className="dice" style={{ justifyContent: 'center' }} aria-hidden="true"><Die n={state.dice[0]} /><Die n={state.dice[1]} /></div>
        <p style={{ marginTop: 14 }}>Roll doubles to walk free</p>
      </div>
      <button className="btn spacer" disabled={me.cash < JAIL_FEE} onClick={() => send({ type: 'PAY_JAIL' })}>Pay {naira(JAIL_FEE)}</button>
      <button className="btn ghost" disabled={me.jailCards.length === 0} onClick={() => send({ type: 'USE_JAIL_CARD' })}>Use Get out of jail card</button>
      <button className="btn orange" onClick={() => send({ type: 'ROLL' })}>Roll for doubles</button>
      {ownedBy(state, seat).length > 0 && <button className="link" onClick={onManage}>My properties</button>}
    </Screen>
  );
}

export function TaxScreen({ state, seat, send }: Props) {
  const me = state.players[seat]!;
  const share = incomeTaxShare(me.cash); const flat = BOARD[INCOME_TAX_INDEX]!.amount!;
  const cheaper = share <= flat ? 'percent' : 'flat';
  const [choice, setChoice] = useState<'percent' | 'flat'>(cheaper);
  const amount = choice === 'percent' ? share : flat;
  return (
    <Screen tone="light">
      <p className="center">{me.name} landed on</p>
      <div className="card center" style={{ padding: 30, margin: 'auto 0' }}>
        <div className="hero" aria-hidden="true">🧾</div>
        <h1 style={{ margin: '8px 0' }}>Income tax</h1>
        <p>Pay 10% of your cash or a flat {naira(flat)}.</p>
        <div className="btns" style={{ marginTop: 20 }} role="group" aria-label="How to pay">
          <button className="option" aria-pressed={choice === 'percent'} onClick={() => setChoice('percent')}>
            <b>{naira(share)}</b><small>10% of {naira(me.cash)}</small>
          </button>
          <button className="option" aria-pressed={choice === 'flat'} onClick={() => setChoice('flat')}>
            <b>{naira(flat)}</b><small>Flat</small>
          </button>
        </div>
      </div>
      <button className="btn orange" onClick={() => send({ type: 'PAY_TAX', choice })}>Pay {naira(amount)}{choice === cheaper ? ' (cheaper)' : ''}</button>
    </Screen>
  );
}

export function GoSlowScreen({ state, seat, send }: Props) {
  const me = state.players[seat]!;
  const card = CARD_BY_ID[state.lastCard!]!; const fee = stuckFee(state);
  return (
    <Screen tone="dark">
      <h1>{card.title}</h1>
      <p>Event card · Traffic · {me.name}</p>
      <div className="hero" aria-hidden="true">🚗</div>
      <div className="card">{card.text}</div>
      <button className="btn orange spacer" disabled={me.cash < fee} onClick={() => send({ type: 'PAY_OKADA' })}>Pay {naira(fee)} for okada</button>
      <button className="btn ghost" onClick={() => send({ type: 'WAIT_IT_OUT' })}>Wait it out</button>
    </Screen>
  );
}

/** Shown while the player owes more than they hold, and when they pay once they have raised it. */
export function RaiseCashScreen({ state, seat, send }: Props) {
  const me = state.players[seat]!; const d = state.debt!;
  const to = d.to === null ? 'the bank' : state.players[d.to]!.name;
  const short = d.amount - me.cash;
  const mine = ownedBy(state, seat);
  return (
    <Screen tone="light">
      <h1>Raise cash</h1>
      <p>{me.name}, you owe {naira(d.amount)} to {to}. You have {naira(me.cash)}.{short > 0 ? ` Short by ${naira(short)}.` : ''}</p>
      <div className="card">
        {mine.length === 0 && <p>Nothing left to mortgage or sell.</p>}
        {mine.map((i) => {
          const sq = BOARD[i]!; const h = state.holdings[i]!;
          const sale = h.houses > 0 ? Math.floor(HOUSE_COST[sq.group!]! / 2) : 0;
          return (
            <div className="row" key={i}>
              <Dot color={squareColor(sq)} />
              <span style={{ flex: 1 }}>
                <b>{sq.name}</b>
                <small className="sub">{h.mortgaged ? 'Mortgaged' : sale ? `Sell 1 house for ${naira(sale)}` : `Mortgage value ${naira(mortgageValue(sq.price!))}`}</small>
              </span>
              {sale > 0
                ? <button className="btn small ghost" aria-label={`Sell a house on ${sq.name}`} onClick={() => send({ type: 'SELL_HOUSE', square: i })}>Sell</button>
                : !h.mortgaged && <button className="btn small ghost" aria-label={`Mortgage ${sq.name}`} onClick={() => send({ type: 'MORTGAGE', square: i })}>Mortgage</button>}
            </div>
          );
        })}
      </div>
      <div className="card note">Mortgaged land earns no rent. Unmortgage for the loan plus 10%.</div>
      <button className="btn orange spacer" disabled={short > 0} onClick={() => send({ type: 'PAY_DEBT' })}>Pay {naira(d.amount)}</button>
      <button className="link" onClick={() => send({ type: 'DECLARE_BANKRUPT' })}>Declare bankruptcy</button>
    </Screen>
  );
}

function Side({ title, tone, state, who, side }: { title: string; tone: 'give' | 'get'; state: GameState; who: string; side: NonNullable<GameState['trade']>['give'] }) {
  return (
    <div className={`card offer ${tone}`}>
      <p className="eyebrow">{title}</p>
      <div className="amount">{describeSide(side)}</div>
      <p>
        {[...side.squares.map((i) => `${BOARD[i]!.name}${state.holdings[i]?.mortgaged ? ' (mortgaged)' : ` · ${naira(BOARD[i]!.price!)}`}`),
          ...(side.cash ? [`Cash ${naira(side.cash)}`] : [])].join(' · ') || `From ${who}`}
      </p>
    </div>
  );
}

/** A pending offer: the invited player accepts or rejects; the proposer watches a bot decide. */
export function TradeReviewScreen({ state, bots, send, onEdit }: { state: GameState; bots: boolean[]; send: (a: Action) => void; onEdit: () => void }) {
  const t = state.trade!;
  const invited = !bots[t.to]; // a human invitee answers on this screen; otherwise the proposer is looking
  const from = state.players[t.from]!.name; const to = state.players[t.to]!.name;
  const left = useCountdown(TRADE_SECONDS, `${t.from}:${t.to}:${state.log.length}`, true, () => send({ type: 'CANCEL_TRADE' }));
  return (
    <Screen tone="light">
      <h1>Trade with {invited ? from : to}</h1>
      <Side title="You give" tone="give" state={state} who={invited ? to : from} side={invited ? t.get : t.give} />
      <div className="swap" aria-hidden="true">⇅</div>
      <Side title="You get" tone="get" state={state} who={invited ? from : to} side={invited ? t.give : t.get} />
      <div className="card note">
        {invited ? `${to}, ${from} is waiting for your answer.` : `${to} is reviewing.`} Offer valid for <b role="timer">{clockText(left)}</b>.
      </div>
      <div className="btns spacer">
        {invited ? (
          <>
            <button className="btn ghost" onClick={() => send({ type: 'REJECT_TRADE' })}>Reject</button>
            <button className="btn orange" onClick={() => send({ type: 'ACCEPT_TRADE' })}>Accept</button>
          </>
        ) : (
          <>
            <button className="btn ghost" onClick={() => send({ type: 'CANCEL_TRADE' })}>Cancel offer</button>
            <button className="btn orange" onClick={onEdit}>Edit offer</button>
          </>
        )}
      </div>
    </Screen>
  );
}

