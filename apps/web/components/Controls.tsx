import type { Action, GameState } from '@lagos/engine';
import { ownedBy, tradePartners } from '@/lib/trade';
import { useT } from '@/lib/use-t';

interface Props { state: GameState; seat: number; send: (a: Action) => void; onManage: () => void; onTrade: () => void }

/** The buttons under the board at the start and end of a human's turn. Other decisions have their own screens. */
export function Controls({ state, seat, send, onManage, onTrade }: Props) {
  const t = useT();
  const me = state.players[seat]!;
  if (state.phase !== 'roll' && state.phase !== 'end') return null;
  return (
    <>
      {state.phase === 'end'
        ? <button className="btn orange" onClick={() => send({ type: 'END_TURN' })}>{t('controls.endTurn')}</button>
        : <button className="btn orange" onClick={() => send({ type: 'ROLL' })}>{me.skipNext ? t('controls.wait') : t('controls.roll')}</button>}
      <div className="btns">
        {ownedBy(state, seat).length > 0 && <button className="btn ghost" style={{ minHeight: 44 }} onClick={onManage}>{t('controls.properties')}</button>}
        {tradePartners(state, seat).length > 0 && <button className="btn ghost" style={{ minHeight: 44 }} onClick={onTrade}>{t('controls.trade')}</button>}
      </div>
    </>
  );
}
