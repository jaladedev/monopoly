import Link from 'next/link';
import { BOARD } from '@lagos/engine';
import type { GameState } from '@lagos/engine';
import { Dot, Line, Screen } from './ui';
import { naira } from '@/lib/geo';

export function GameOverScreen({ state, colors, bots }: { state: GameState; colors: string[]; bots: boolean[] }) {
  // Winner first, then whoever lasted longest.
  const ranked = state.players
    .map((p, i) => ({ p, i }))
    .sort((a, b) => Number(b.i === state.winner) - Number(a.i === state.winner) || (b.p.bankruptRound ?? 0) - (a.p.bankruptRound ?? 0));
  const landlord = [...state.players].sort((a, b) => (b.rentCollected ?? 0) - (a.rentCollected ?? 0))[0]!;
  const lastOut = Math.max(...state.players.map((p) => p.bankruptRound ?? 0));
  return (
    <Screen tone="dark">
      <div className="center" style={{ marginTop: 12 }}>
        <div className="hero" aria-hidden="true">🏆</div>
        <p>Game over · round {state.round}</p>
        <h1>{state.players[state.winner!]!.name} owns Lagos</h1>
        {lastOut > 0 && <p style={{ marginTop: 6 }}>Last rival bankrupt in round {lastOut}.</p>}
      </div>
      <div className="card">
        {ranked.map(({ p, i }, n) => (
          <div className="row" key={p.id}>
            <Dot color={colors[i]!} />
            <span style={{ flex: 1 }}>{n + 1}. {p.name}{bots[i] ? ' (bot)' : ''}</span>
            {p.bankrupt ? <span className="tag out">Bankrupt{p.bankruptRound ? `, round ${p.bankruptRound}` : ''}</span> : <b>{naira(p.cash)}</b>}
          </div>
        ))}
      </div>
      {((landlord.rentCollected ?? 0) > 0 || state.biggestBuy) && (
        <div className="card">
          {(landlord.rentCollected ?? 0) > 0 && <Line label="Most rent collected">{landlord.name} {naira(landlord.rentCollected!)}</Line>}
          {state.biggestBuy && <Line label="Biggest buy">{BOARD[state.biggestBuy.square]!.name} {naira(state.biggestBuy.price)}</Line>}
        </div>
      )}
      <Link href="/setup" className="btn orange spacer">Play again</Link>
      <Link href="/" className="btn ghost">Back to home</Link>
    </Screen>
  );
}
