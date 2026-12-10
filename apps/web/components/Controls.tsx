import type { Action, GameState } from '@lagos/engine';
import { ownedBy, tradePartners } from '@/lib/trade';

interface Props { state: GameState; seat: number; send: (a: Action) => void; onManage: () => void; onTrade: () => void }

/** The buttons under the board at the start and end of a human's turn. Other decisions have their own screens. */
export function Controls({ state, seat, send, onManage, onTrade }: Props) {
  const me = state.players[seat]!;
  if (state.phase !== 'roll' && state.phase !== 'end') return null;
  return (
    <>
      {state.phase === 'end'
        ? <button className="btn orange" onClick={() => send({ type: 'END_TURN' })}>End turn</button>
        : <button className="btn orange" onClick={() => send({ type: 'ROLL' })}>{me.skipNext ? 'Wait in traffic' : 'Roll dice'}</button>}
      <div className="btns">
        {ownedBy(state, seat).length > 0 && <button className="btn ghost" style={{ minHeight: 44 }} onClick={onManage}>My properties</button>}
        {tradePartners(state, seat).length > 0 && <button className="btn ghost" style={{ minHeight: 44 }} onClick={onTrade}>Trade</button>}
      </div>
    </>
  );
}
