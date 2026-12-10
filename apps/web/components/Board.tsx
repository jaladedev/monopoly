import { BOARD } from '@lagos/engine';
import type { GameState, Square } from '@lagos/engine';
import { CELL, GROUP_COLOR, SIZE, cellOf, sideOf } from '@/lib/geo';
import { naira } from '@/lib/geo';

const OFFSETS: [number, number][] = [[-9, -5], [9, -5], [-9, 9], [9, 9], [0, 2], [0, -10]];
const BAND = 9;

export function squareLabel(sq: Square): string {
  switch (sq.kind) {
    case 'go': return 'GO';
    case 'jail': return 'JAIL';
    case 'park': return 'FREE';
    case 'gotojail': return '→JAIL';
    case 'tax': return 'TAX';
    case 'card': return sq.deck === 'owambe' ? 'OWA' : 'SLOW';
    case 'utility': return sq.name.toUpperCase().slice(0, 5);
    default: return sq.name.toUpperCase().slice(0, 3);
  }
}

function tileTitle(sq: Square): string {
  if (sq.price) return `${sq.name}, ${naira(sq.price)}`;
  if (sq.amount) return `${sq.name}, pay ${naira(sq.amount)}`;
  return sq.name;
}

export function Board({ state, colors, active, children }: { state: GameState; colors: string[]; active: number; children?: React.ReactNode }) {
  const summary = state.players.filter((p) => !p.bankrupt).map((p) => `${p.name} is on ${BOARD[p.pos]!.name}`).join('. ');

  return (
    <div className="board-wrap">
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} role="img" aria-label={`Game board. ${summary}.`}>
        <rect width={SIZE} height={SIZE} rx={8} fill="#F6F1E4" />
        <rect x={CELL} y={CELL} width={SIZE - 2 * CELL} height={SIZE - 2 * CELL} fill="#E3EBDD" />
        {BOARD.map((sq) => {
          const { x, y } = cellOf(sq.i); const px = x * CELL; const py = y * CELL;
          const side = sideOf(sq.i); const corner = sq.i % 10 === 0;
          const h = state.holdings[sq.i];
          const band = sq.group ? GROUP_COLOR[sq.group] : undefined;
          const vertical = side === 'left' || side === 'right';
          const bx = side === 'right' ? px : side === 'left' ? px + CELL - BAND : px;
          const by = side === 'bottom' ? py : side === 'top' ? py + CELL - BAND : py;
          let cx = px + CELL / 2; let cy = py + CELL / 2;
          if (band) { if (side === 'bottom') cy += BAND / 2; if (side === 'top') cy -= BAND / 2; if (side === 'left') cx -= BAND / 2; if (side === 'right') cx += BAND / 2; }
          const ownerX = side === 'right' ? px + 34 : px + 6;
          const ownerY = side === 'top' ? py + 6 : py + 34;
          return (
            <g key={sq.i}>
              <title>{tileTitle(sq)}</title>
              <rect x={px} y={py} width={CELL} height={CELL} fill={corner ? '#E3EBDD' : '#F6F1E4'} stroke="#14201A55" strokeWidth={0.8} />
              {band && <rect x={bx} y={by} width={vertical ? BAND : CELL} height={vertical ? CELL : BAND} fill={band} />}
              <text x={cx} y={cy} textAnchor="middle" dominantBaseline="central" fontSize={sq.kind === 'prop' ? 9.5 : 8.5} fontWeight={700} fill="#14201A" style={{ fontFamily: 'var(--display)' }}>{squareLabel(sq)}</text>
              {h && band && h.houses > 0 && h.houses < 5 && Array.from({ length: h.houses }, (_, k) => (
                <rect key={k} x={vertical ? bx + 2 : px + 4 + k * 8} y={vertical ? py + 4 + k * 8 : by + 2} width={5} height={5} fill="#fff" stroke="#14201A" strokeWidth={0.6} />
              ))}
              {h && band && h.houses === 5 && <rect x={vertical ? bx + 1 : px + 12} y={vertical ? py + 12 : by + 1} width={vertical ? 7 : 16} height={vertical ? 16 : 7} fill="#D9342B" stroke="#fff" strokeWidth={0.8} />}
              {h && <circle cx={ownerX} cy={ownerY} r={4.5} fill={colors[h.owner] ?? '#14201A'} stroke="#fff" strokeWidth={1.5} />}
              {h?.mortgaged && <rect x={px} y={py} width={CELL} height={CELL} fill="#14201A" opacity={0.4} />}
            </g>
          );
        })}
        {state.players.map((p, n) => {
          if (p.bankrupt) return null;
          const { x, y } = cellOf(p.pos); const [dx, dy] = OFFSETS[n % OFFSETS.length]!;
          return (
            <g key={p.id} className="token" style={{ transform: `translate(${x * CELL + CELL / 2 + dx}px, ${y * CELL + CELL / 2 + dy}px)` }}>
              {n === active && <circle r={10.5} fill="none" stroke="#F28C28" strokeWidth={2.5} />}
              <circle r={7} fill={colors[n] ?? '#14201A'} stroke="#fff" strokeWidth={2} />
            </g>
          );
        })}
      </svg>
      <div className="board-center">
        <div className="mark">Lagos Tycoon</div>
        {children}
      </div>
    </div>
  );
}
