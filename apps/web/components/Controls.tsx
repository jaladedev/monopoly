import { BOARD, JAIL_FEE } from '@lagos/engine';
import type { Action, GameState } from '@lagos/engine';
import { naira } from '@/lib/geo';
import { describeSide, tradePartners } from '@/lib/trade';

interface Props { state: GameState; seat: number; send: (a: Action) => void; managing: boolean; toggleManage: () => void; onTrade: () => void }

/** The buttons for whatever the game is waiting on. Only rendered for a human seat. */
export function Controls({ state, seat, send, managing, toggleManage, onTrade }: Props) {
  const me = state.players[seat]!;
  const owns = Object.values(state.holdings).some((h) => h.owner === seat);
  const manageBtn = owns && (
    <button className="btn ghost" style={{ minHeight: 44 }} aria-expanded={managing} onClick={toggleManage}>{managing ? 'Hide properties' : 'Manage properties'}</button>
  );

  const tradeBtn = tradePartners(state, seat).length > 0 && (
    <button className="btn ghost" style={{ minHeight: 44 }} onClick={onTrade}>Propose trade</button>
  );

  switch (state.phase) {
    case 'roll':
      return (
        <>
          {me.inJail && <div className="msg"><span className="new">Held at Alausa</span><span className="old">Turn {me.jailTurns + 1} of 3. Roll doubles to walk free, pay {naira(JAIL_FEE)}, or use a card.</span></div>}
          {me.inJail && (
            <div className="btns">
              <button className="btn ghost" disabled={me.cash < JAIL_FEE} onClick={() => send({ type: 'PAY_JAIL' })}>Pay {naira(JAIL_FEE)}</button>
              {me.jailCards.length > 0 && <button className="btn ghost" onClick={() => send({ type: 'USE_JAIL_CARD' })}>Use jail card</button>}
            </div>
          )}
          <button className="btn orange" onClick={() => send({ type: 'ROLL' })}>{me.inJail ? 'Roll for doubles' : 'Roll dice'}</button>
          {manageBtn}
          {tradeBtn}
        </>
      );
    case 'buy': {
      const sq = BOARD[me.pos]!; const price = sq.price ?? 0;
      return (
        <>
          <div className="msg"><span className="new">{sq.name} costs {naira(price)}.</span><span className="old">You have {naira(me.cash)}. If you pass, everyone bids for it.</span></div>
          <div className="btns">
            <button className="btn orange" disabled={me.cash < price} onClick={() => send({ type: 'BUY' })}>Buy {naira(price)}</button>
            <button className="btn ghost" onClick={() => send({ type: 'DECLINE' })}>Auction</button>
          </div>
        </>
      );
    }
    case 'auction': {
      const a = state.auction!; const sq = BOARD[a.square]!;
      const leader = a.highBidder === null ? 'No bids yet' : `${state.players[a.highBidder]!.name} leads`;
      return (
        <>
          <div className="msg"><span className="new">Auction: {sq.name}</span><span className="old">{a.high > 0 ? `${naira(a.high)}. ` : ''}{leader}. You have {naira(me.cash)}.</span></div>
          <div className="btns">
            {[10, 20, 50].map((inc) => (
              <button key={inc} className="btn orange" disabled={a.high + inc > me.cash} onClick={() => send({ type: 'BID', amount: a.high + inc })}>+{naira(inc)}</button>
            ))}
          </div>
          <button className="btn ghost" onClick={() => send({ type: 'PASS_BID' })}>Pass</button>
        </>
      );
    }
    case 'debt': {
      const d = state.debt!;
      const to = d.to === null ? 'the bank' : state.players[d.to]!.name;
      return d.amount <= me.cash ? (
        <>
          <div className="msg"><span className="new">You owe {naira(d.amount)} to {to}.</span></div>
          <button className="btn orange" onClick={() => send({ type: 'PAY_DEBT' })}>Pay {naira(d.amount)}</button>
        </>
      ) : (
        <>
          <div className="msg"><span className="new">You owe {naira(d.amount)} to {to} and have {naira(me.cash)}.</span><span className="old">Mortgage properties or sell houses to raise the rest.</span></div>
          {manageBtn}
          <button className="btn ghost" onClick={() => send({ type: 'DECLARE_BANKRUPT' })}>Declare bankruptcy</button>
        </>
      );
    }
    case 'trade': {
      const t = state.trade!;
      return (
        <>
          <div className="msg"><span className="new">{state.players[t.from]!.name} offers a trade</span><span className="old">They give: {describeSide(t.give)}. You give: {describeSide(t.get)}.</span></div>
          <div className="btns">
            <button className="btn orange" onClick={() => send({ type: 'ACCEPT_TRADE' })}>Accept</button>
            <button className="btn ghost" onClick={() => send({ type: 'REJECT_TRADE' })}>Reject</button>
          </div>
        </>
      );
    }
    case 'end':
      return (
        <>
          <button className="btn orange" onClick={() => send({ type: 'END_TURN' })}>End turn</button>
          {manageBtn}
          {tradeBtn}
        </>
      );
    default:
      return null;
  }
}
