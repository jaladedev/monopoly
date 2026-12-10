import { BOARD, HOUSE_COST, mortgageValue, unmortgageCost } from '@lagos/engine';
import type { Action, GameState } from '@lagos/engine';
import { GROUP_COLOR, naira } from '@/lib/geo';

export function Manage({ state, seat, send, onClose }: { state: GameState; seat: number; send: (a: Action) => void; onClose: () => void }) {
  const mine = BOARD.filter((sq) => state.holdings[sq.i]?.owner === seat);
  return (
    <section className="sheet" aria-label="Your properties">
      <h2>Your properties</h2>
      {mine.length === 0 && <p>You don’t own anything yet. Buy a square when you land on one.</p>}
      <div>
        {mine.map((sq) => {
          const h = state.holdings[sq.i]!;
          const color = sq.group ? GROUP_COLOR[sq.group] : '#14201A';
          const detail = h.mortgaged ? 'Mortgaged' : sq.kind === 'prop' ? (h.houses === 5 ? 'Hotel' : h.houses ? `${h.houses} house${h.houses > 1 ? 's' : ''}` : 'No houses') : sq.kind === 'station' ? 'Station' : 'Utility';
          return (
            <div className="own" key={sq.i}>
              <span className="swatch" style={{ background: color }} aria-hidden="true" />
              <span className="nm">{sq.name}<small>{detail}</small></span>
              {sq.kind === 'prop' && !h.mortgaged && <button className="btn small" onClick={() => send({ type: 'BUILD', square: sq.i })} aria-label={`Build on ${sq.name}, ${naira(HOUSE_COST[sq.group!]!)}`}>Build</button>}
              {sq.kind === 'prop' && h.houses > 0 && <button className="btn small ghost" onClick={() => send({ type: 'SELL_HOUSE', square: sq.i })} aria-label={`Sell a house on ${sq.name}`}>Sell</button>}
              {h.mortgaged
                ? <button className="btn small orange" onClick={() => send({ type: 'UNMORTGAGE', square: sq.i })} aria-label={`Unmortgage ${sq.name}, ${naira(unmortgageCost(sq.price!))}`}>Unmortgage</button>
                : <button className="btn small ghost" onClick={() => send({ type: 'MORTGAGE', square: sq.i })} aria-label={`Mortgage ${sq.name} for ${naira(mortgageValue(sq.price!))}`}>Mortgage</button>}
            </div>
          );
        })}
      </div>
      <button className="btn ghost" style={{ minHeight: 44 }} onClick={onClose}>Done</button>
    </section>
  );
}
