import Link from 'next/link';
import type { GameState } from '@lagos/engine';
import { Dot } from './ui';

export function PauseScreen({ state, seat, canManage, onResume, onLog, onManage, onLeave }: {
  state: GameState; seat: number; canManage: boolean;
  onResume: () => void; onLog: () => void; onManage: () => void; onLeave: () => void;
}) {
  const row = { color: 'inherit', textDecoration: 'none', background: 'none', border: 0, width: '100%', fontSize: 15, textAlign: 'left' as const };
  return (
    <main className="screen dark" style={{ paddingTop: 44 }} aria-label="Paused">
      <h1>Paused</h1>
      <p>Round {state.round} · {state.players[seat]!.name}’s turn</p>
      <div className="card">
        <Link href="/rules" className="row" style={row}><span style={{ flex: 1 }}>Rules</span><b aria-hidden="true">›</b></Link>
        <Link href="/settings" className="row" style={row}><span style={{ flex: 1 }}>Settings</span><b aria-hidden="true">›</b></Link>
        <button className="row" style={row} onClick={onLog}><span style={{ flex: 1 }}>Game log</span><b aria-hidden="true">›</b></button>
        {canManage && <button className="row" style={row} onClick={onManage}><span style={{ flex: 1 }}>My properties</span><b aria-hidden="true">›</b></button>}
      </div>
      <div className="spacer" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <button className="btn orange" autoFocus onClick={onResume}>Resume</button>
        <button className="btn ghost" onClick={onLeave}>Leave game</button>
        <p className="center">Your game stays saved on this phone.</p>
      </div>
    </main>
  );
}

export function LogScreen({ state, colors, onBack }: { state: GameState; colors: string[]; onBack: () => void }) {
  const lines = [...state.log].reverse();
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
      <button className="btn orange" onClick={onBack}>Back to game</button>
    </main>
  );
}
