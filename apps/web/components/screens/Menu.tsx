import { useState } from 'react';
import Link from 'next/link';
import { CARDS } from '@lagos/engine';
import type { Card, DeckName, GameState } from '@lagos/engine';
import { Dot } from './ui';
import { useT } from '@/lib/use-t';

export function PauseScreen({ state, seat, canManage, onResume, onLog, onDeck, onManage, onLeave, onResign }: {
  state: GameState; seat: number; canManage: boolean;
  onResume: () => void; onLog: () => void; onDeck: () => void; onManage: () => void; onLeave: () => void;
  /** Online games only: leave for good. Asks to confirm first. */
  onResign?: () => void;
}) {
  const t = useT();
  const [confirming, setConfirming] = useState(false);
  const row = { color: 'inherit', textDecoration: 'none', background: 'none', border: 0, width: '100%', fontSize: 15, textAlign: 'left' as const };
  return (
    <main className="screen dark" style={{ paddingTop: 44 }} aria-label={t('pause.title')}>
      <h1>{t('pause.title')}</h1>
      <p>{t('pause.sub', { round: state.round, name: state.players[seat]!.name })}</p>
      <div className="card">
        <Link href="/rules" className="row" style={row}><span style={{ flex: 1 }}>{t('pause.rules')}</span><b aria-hidden="true">›</b></Link>
        <Link href="/settings" className="row" style={row}><span style={{ flex: 1 }}>{t('pause.settings')}</span><b aria-hidden="true">›</b></Link>
        <button className="row" style={row} onClick={onLog}><span style={{ flex: 1 }}>{t('pause.log')}</span><b aria-hidden="true">›</b></button>
        <button className="row" style={row} onClick={onDeck}><span style={{ flex: 1 }}>{t('pause.deck')}</span><b aria-hidden="true">›</b></button>
        {canManage && <button className="row" style={row} onClick={onManage}><span style={{ flex: 1 }}>{t('pause.properties')}</span><b aria-hidden="true">›</b></button>}
      </div>
      <div className="spacer" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <button className="btn orange" autoFocus onClick={onResume}>{t('pause.resume')}</button>
        {onResign ? (confirming
          ? <>
              <p className="center" role="alert">{t('pause.confirm')}</p>
              <button className="btn ghost" onClick={onResign}>{t('pause.yesResign')}</button>
              <button className="btn ghost" onClick={() => setConfirming(false)}>{t('pause.stay')}</button>
            </>
          : <button className="btn ghost" onClick={() => setConfirming(true)}>{t('pause.resign')}</button>)
          : <>
              <button className="btn ghost" onClick={onLeave}>{t('pause.leave')}</button>
              <p className="center">{t('pause.saved')}</p>
            </>}
      </div>
    </main>
  );
}

export function LogScreen({ state, colors, onBack }: { state: GameState; colors: string[]; onBack: () => void }) {
  const lines = [...state.log].reverse().filter((l) => l !== ''); // Data saver leaves older lines blank
  const skipped = state.log.length - lines.length;
  return (
    <main className="screen dark" style={{ paddingTop: 44 }} aria-label="Game log">
      <h1>Game log</h1>
      <p>Latest first · {state.players.length} players · round {state.round}</p>
      <div className="card" style={{ flex: 1, overflowY: 'auto', maxHeight: 'calc(100dvh - 230px)' }}>
        {lines.length === 0 && <p>Nothing has happened yet.</p>}
        {lines.map((l, i) => {
          const who = state.players.findIndex((p) => l.startsWith(p.name));
          return (
            <div className="row" key={`${state.log.length - i}`} style={{ fontSize: 14, alignItems: 'flex-start' }}>
              {who >= 0 ? <Dot color={colors[who] ?? '#999'} /> : <span style={{ width: 28, flex: 'none' }} />}
              <span style={{ flex: 1 }}>{l}</span>
            </div>
          );
        })}
      </div>
      {skipped > 0 && <p style={{ fontSize: 12 }}>{skipped} older lines were not downloaded (Data saver).</p>}
      <button className="btn orange" onClick={onBack}>Back to game</button>
    </main>
  );
}

const tagOf = (c: Card): string => (c.effect.k === 'keep' ? 'KEEP' : c.deck === 'goslow' ? 'GO-SLOW' : 'COMMUNITY');
const DECKS: { id: DeckName; name: string }[] = [{ id: 'goslow', name: 'Go-Slow' }, { id: 'owambe', name: 'Owambe' }];

/** Every card in the game, and how many of each deck are still to be drawn. Order and next card are never shown. */
export function DeckScreen({ state, onBack }: { state: GameState; onBack: () => void }) {
  return (
    <main className="screen dark" style={{ paddingTop: 44 }} aria-label="Card deck">
      <h1>Card deck</h1>
      <p>Drawn when you land on Go-Slow or Owambe.</p>
      <div className="card" style={{ overflowY: 'auto', maxHeight: 'calc(100dvh - 250px)' }}>
        {DECKS.map((d) => {
          const cards = CARDS.filter((c) => c.deck === d.id);
          const held = state.players.reduce((n, p) => n + p.jailCards.filter((x) => x === d.id).length, 0);
          const left = state.decks[d.id].draw.length;
          return (
            <section key={d.id} aria-label={`${d.name} cards`}>
              <h2 style={{ fontSize: 16, padding: '6px 0' }}>{d.name} · {left} of {cards.length - held} left to draw</h2>
              {cards.map((c) => (
                <div className="row" key={c.id} style={{ alignItems: 'flex-start' }}>
                  <span className="tag" style={{ minWidth: 92, textAlign: 'center', flex: 'none' }}>{tagOf(c)}</span>
                  <span style={{ flex: 1, fontSize: 14 }}><b>{c.title}</b><span className="sub">{c.text}</span></span>
                </div>
              ))}
            </section>
          );
        })}
      </div>
      <p>Used cards go to the bottom and the deck reshuffles when it runs out.</p>
      <button className="btn orange spacer" onClick={onBack}>Back to board</button>
    </main>
  );
}
